import { httpsCallable } from 'firebase/functions';
import {
  collection,
  addDoc,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import { db, functions, storage, isFirebaseConfigured } from './config';

function requireFirebase() {
  if (!isFirebaseConfigured || !functions || !db || !storage) {
    throw new Error(
      'Firebase is not configured yet. Please add your real Firebase credentials to .env and deploy Cloud Functions.'
    );
  }
}

// --- Ensure Google/Authenticated Customer Profile Exists (No Duplicates) ---

const inFlightProfileSync = new Map();

export async function ensureCustomerProfile(user) {
  requireFirebase();
  if (!user?.uid) return null;

  if (inFlightProfileSync.has(user.uid)) {
    return inFlightProfileSync.get(user.uid);
  }

  const task = (async () => {
    const cleanEmail = (user.email || '').trim().toLowerCase();
    const displayName = (user.displayName || cleanEmail.split('@')[0] || 'Customer').slice(0, 80);
    const photoURL = user.photoURL || '';

    const customerRef = doc(db, 'customers', user.uid);
    const loyaltyRef = doc(db, 'loyalty', user.uid);
    const [customerSnap, loyaltySnap] = await Promise.all([
      getDoc(customerRef),
      getDoc(loyaltyRef),
    ]);

    if (!customerSnap.exists()) {
      await setDoc(customerRef, {
        customerId: user.uid,
        fullName: displayName,
        email: cleanEmail,
        photoURL,
        phoneNumber: '',
        rawPhone: '',
        profilePhotoPath: '',
        idProofPath: '',
        collegeIdPath: '',
        documentStatus: 'Not Uploaded',
        rejectionReason: '',
        consentAccepted: false,
        consentTimestamp: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = customerSnap.data();
      const updates = { updatedAt: serverTimestamp() };
      if (displayName && !existing.fullName) updates.fullName = displayName;
      if (photoURL && existing.photoURL !== photoURL) updates.photoURL = photoURL;
      await updateDoc(customerRef, updates);
    }

    if (!loyaltySnap.exists()) {
      await setDoc(loyaltyRef, {
        customerId: user.uid,
        completedBookings: 0,
        totalCompletedAllTime: 0,
        totalRewardsEarned: 0,
        totalRewardsRedeemed: 0,
        rewardEligible: false,
        rewardStatus: 'in_progress',
        lastUpdated: serverTimestamp(),
      });
    }

    return { uid: user.uid, displayName, email: cleanEmail, photoURL };
  })().finally(() => {
    inFlightProfileSync.delete(user.uid);
  });

  inFlightProfileSync.set(user.uid, task);
  return task;
}

// --- Cloud Function Callables (Trusted Backend) ---

export async function callRegisterWithPhoneAndPassword(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'registerWithPhoneAndPassword');
  const res = await fn(payload);
  return res.data;
}

export async function callLoginWithPhoneAndPassword(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'loginWithPhoneAndPassword');
  const res = await fn(payload);
  return res.data;
}

export async function callResetPasswordWithPhoneOtp(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'resetPasswordWithPhoneOtp');
  const res = await fn(payload);
  return res.data;
}

export async function callCreateBooking(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'createBooking');
  const res = await fn(payload);
  return res.data;
}

export async function callCancelBooking(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'cancelBooking');
  const res = await fn(payload);
  return res.data;
}

export async function callAdminUpdateBookingStatus(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'adminUpdateBookingStatus');
  const res = await fn(payload);
  return res.data;
}

export async function callAdminCorrectLoyalty(payload) {
  requireFirebase();
  const fn = httpsCallable(functions, 'adminCorrectLoyalty');
  const res = await fn(payload);
  return res.data;
}

export async function callGetSignedDocumentUrl(storagePath) {
  requireFirebase();
  const fn = httpsCallable(functions, 'getSignedDocumentUrl');
  const res = await fn({ storagePath });
  return res.data.signedUrl;
}

// --- Secure Private Customer Document Upload (NO public URLs!) ---

export async function uploadPrivateCustomerDoc(customerId, docType, file) {
  requireFirebase();
  if (!file) throw new Error('Please choose a file.');
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('File must be smaller than 5 MB.');
  }

  const allowedTypes =
    docType === 'profile-photo'
      ? ['image/jpeg', 'image/png', 'image/webp']
      : ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error(
      docType === 'profile-photo'
        ? 'Profile photo must be a JPG, PNG, or WebP image.'
        : 'Only JPG, PNG, WebP images or PDF files are allowed.'
    );
  }

  const mimeExtMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
  };
  const safeExt = mimeExtMap[file.type] || 'jpg';
  const safeDocType = ['profile-photo', 'id-proof', 'college-id'].includes(docType)
    ? docType
    : 'id-proof';
  const safePath = `customer-docs/${customerId}/${safeDocType}-${Date.now()}.${safeExt}`;
  const storageRef = ref(storage, safePath);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    customMetadata: {
      ownerId: customerId,
      docType: safeDocType,
      uploadedAt: new Date().toISOString(),
    },
  });
  return safePath; // Store path only — NEVER store a public download URL!
}

// --- Public Vehicle Photo Upload (Admin only, enforced by storage.rules) ---

export async function uploadBikePhoto(bikeId, file) {
  requireFirebase();
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `bikes/${bikeId}/${Date.now()}.${ext}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const url = await getDownloadURL(storageRef);
  return { url, path };
}

export async function deleteStorageFileByPath(path) {
  requireFirebase();
  if (!path) return;
  const storageRef = ref(storage, path);
  await deleteObject(storageRef);
}

// --- Firestore Admin Helpers ---

export async function addEnquiry({ customerName, phoneNumber, message }) {
  requireFirebase();
  return addDoc(collection(db, 'enquiries'), {
    customerName: customerName.trim(),
    phoneNumber: phoneNumber.trim(),
    message: message.trim(),
    status: 'New',
    createdAt: serverTimestamp(),
  });
}

export async function updateCustomerDocStatus(customerId, status, rejectionReason = '') {
  requireFirebase();
  return updateDoc(doc(db, 'customers', customerId), {
    documentStatus: status,
    rejectionReason: status === 'Rejected' ? rejectionReason : '',
    updatedAt: serverTimestamp(),
  });
}

export async function updateBikeRecord(bikeId, data) {
  requireFirebase();
  return updateDoc(doc(db, 'bikes', bikeId), {
    ...data,
    vehicleName: 'ACTIVA', // Enforce brand rule everywhere
    updatedAt: serverTimestamp(),
  });
}

export async function createBikeRecord(data) {
  requireFirebase();
  return addDoc(collection(db, 'bikes'), {
    ...data,
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteBikeRecord(bikeId) {
  requireFirebase();
  return deleteDoc(doc(db, 'bikes', bikeId));
}

export async function updatePackageRecord(packageId, data) {
  requireFirebase();
  return updateDoc(doc(db, 'rentalPackages', packageId), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}
