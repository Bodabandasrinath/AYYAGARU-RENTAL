'use strict';

const crypto = require('crypto');
const admin = require('firebase-admin');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');

admin.initializeApp();
setGlobalOptions({ region: 'asia-south1', maxInstances: 10 });

const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();

// --- Security Helpers ---

const INDIAN_PHONE_REGEX = /^[6-9][0-9]{9}$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^_\-])[A-Za-z\d@$!%*?&#^_\-]{8,}$/;

function normalizePhone(rawPhone) {
  if (typeof rawPhone !== 'string') return '';
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

function toE164(phone10) {
  return `+91${phone10}`;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(32).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 }).toString('hex');
  return `${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derivedBuffer = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  const storedBuffer = Buffer.from(keyHex, 'hex');
  if (derivedBuffer.length !== storedBuffer.length) return false;
  return crypto.timingSafeEqual(derivedBuffer, storedBuffer);
}

function generateBookingId() {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AYR-${yy}${mm}${dd}-${rand}`;
}

async function assertAdmin(request) {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in as an administrator.');
  }
  const uid = request.auth.uid;
  const isClaimAdmin = request.auth.token.role === 'admin';
  const adminDoc = await db.collection('admins').doc(uid).get();
  if (!isClaimAdmin || !adminDoc.exists) {
    throw new HttpsError('permission-denied', 'Administrator access required.');
  }
  return { uid, adminData: adminDoc.data() };
}

function parsePickupDateTime(pickupDate, pickupTime) {
  // pickupDate: YYYY-MM-DD, pickupTime: HH:mm (IST +05:30)
  const isoString = `${pickupDate}T${pickupTime}:00+05:30`;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpsError('invalid-argument', 'Invalid pickup date or time.');
  }
  return parsed;
}

// ============================================================================
// 1. CUSTOMER REGISTRATION (Requires verified Firebase Phone Auth OTP session)
// ============================================================================
exports.registerWithPhoneAndPassword = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please verify your mobile number with OTP first.');
  }

  const { fullName, phoneNumber, password, confirmPassword } = request.data || {};
  const cleanPhone = normalizePhone(phoneNumber);

  if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
    throw new HttpsError('invalid-argument', 'Please enter a valid 10-digit Indian mobile number.');
  }

  // Verify the caller's Firebase Auth token actually belongs to this phone number via real OTP
  const userRecord = await auth.getUser(request.auth.uid);
  const tokenPhone = normalizePhone(userRecord.phoneNumber || '');
  if (!tokenPhone || tokenPhone !== cleanPhone) {
    throw new HttpsError(
      'permission-denied',
      'Verified OTP phone number does not match the submitted phone number.'
    );
  }

  // Ensure OTP verification is recent (within last 15 minutes)
  const authTime = request.auth.token.auth_time || 0;
  const nowSec = Math.floor(Date.now() / 1000);
  if (nowSec - authTime > 15 * 60) {
    throw new HttpsError('deadline-exceeded', 'OTP verification expired. Please request a new OTP.');
  }

  if (typeof password !== 'string' || !STRONG_PASSWORD_REGEX.test(password)) {
    throw new HttpsError(
      'invalid-argument',
      'Password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    );
  }

  if (password !== confirmPassword) {
    throw new HttpsError('invalid-argument', 'Password and confirm password do not match.');
  }

  const sanitizedName = typeof fullName === 'string' ? fullName.trim().slice(0, 80) : '';
  const uid = request.auth.uid;
  const e164Phone = toE164(cleanPhone);
  const passwordHash = hashPassword(password);

  await db.runTransaction(async (tx) => {
    const phoneIndexRef = db.collection('phoneIndex').doc(cleanPhone);
    const credRef = db.collection('authCredentials').doc(uid);
    const customerRef = db.collection('customers').doc(uid);
    const loyaltyRef = db.collection('loyalty').doc(uid);

    const [phoneSnap, credSnap] = await Promise.all([tx.get(phoneIndexRef), tx.get(credRef)]);
    if (phoneSnap.exists || credSnap.exists) {
      throw new HttpsError(
        'already-exists',
        'An account with this mobile number already exists. Please log in instead.'
      );
    }

    const now = admin.firestore.FieldValue.serverTimestamp();

    tx.set(phoneIndexRef, { uid, phoneNumber: e164Phone, createdAt: now });
    tx.set(credRef, {
      uid,
      phoneNumber: cleanPhone,
      e164Phone,
      passwordHash,
      failedAttempts: 0,
      lockedUntil: null,
      createdAt: now,
      updatedAt: now,
    });

    tx.set(customerRef, {
      customerId: uid,
      fullName: sanitizedName,
      phoneNumber: e164Phone,
      rawPhone: cleanPhone,
      profilePhotoPath: '',
      idProofPath: '',
      collegeIdPath: '',
      documentStatus: 'Not Uploaded',
      rejectionReason: '',
      consentAccepted: false,
      consentTimestamp: null,
      createdAt: now,
      updatedAt: now,
    });

    tx.set(loyaltyRef, {
      customerId: uid,
      completedBookings: 0,
      totalCompletedAllTime: 0,
      totalRewardsEarned: 0,
      totalRewardsRedeemed: 0,
      rewardEligible: false,
      rewardStatus: 'in_progress', // 'in_progress' | 'eligible' | 'reserved'
      lastUpdated: now,
    });
  });

  await auth.setCustomUserClaims(uid, { role: 'customer' });

  return {
    success: true,
    uid,
    phoneNumber: e164Phone,
    message: 'Account registered successfully! You can now sign in with your phone number and password.',
  };
});

// ============================================================================
// 2. CUSTOMER LOGIN (Phone Number + Password -> Real Firebase Custom Token)
// ============================================================================
exports.loginWithPhoneAndPassword = onCall(async (request) => {
  const { phoneNumber, password } = request.data || {};
  const cleanPhone = normalizePhone(phoneNumber);

  if (!INDIAN_PHONE_REGEX.test(cleanPhone) || typeof password !== 'string' || !password) {
    throw new HttpsError('invalid-argument', 'Please enter a valid phone number and password.');
  }

  const phoneSnap = await db.collection('phoneIndex').doc(cleanPhone).get();
  if (!phoneSnap.exists) {
    throw new HttpsError('unauthenticated', 'Invalid phone number or password.');
  }

  const { uid } = phoneSnap.data();
  const credRef = db.collection('authCredentials').doc(uid);
  const credSnap = await credRef.get();
  if (!credSnap.exists) {
    throw new HttpsError('unauthenticated', 'Invalid phone number or password.');
  }

  const cred = credSnap.data();
  const nowMs = Date.now();
  if (cred.lockedUntil && cred.lockedUntil.toMillis && cred.lockedUntil.toMillis() > nowMs) {
    const mins = Math.ceil((cred.lockedUntil.toMillis() - nowMs) / 60000);
    throw new HttpsError(
      'resource-exhausted',
      `Too many failed attempts. Please try again in ${mins} minute(s).`
    );
  }

  const isValid = verifyPassword(password, cred.passwordHash);
  if (!isValid) {
    const attempts = (cred.failedAttempts || 0) + 1;
    const updatePayload = { failedAttempts: attempts, updatedAt: admin.firestore.FieldValue.serverTimestamp() };
    if (attempts >= 5) {
      updatePayload.lockedUntil = admin.firestore.Timestamp.fromMillis(nowMs + 15 * 60 * 1000);
    }
    await credRef.update(updatePayload);
    throw new HttpsError('unauthenticated', 'Invalid phone number or password.');
  }

  // Reset failed attempts on success
  await credRef.update({
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  const customToken = await auth.createCustomToken(uid, { role: 'customer' });
  return { success: true, customToken, uid };
});

// ============================================================================
// 3. FORGOT / RESET PASSWORD (Requires fresh Firebase Phone OTP verification)
// ============================================================================
exports.resetPasswordWithPhoneOtp = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please verify your mobile number with OTP first.');
  }

  const { phoneNumber, newPassword, confirmPassword } = request.data || {};
  const cleanPhone = normalizePhone(phoneNumber);

  if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
    throw new HttpsError('invalid-argument', 'Please enter a valid 10-digit Indian mobile number.');
  }

  const userRecord = await auth.getUser(request.auth.uid);
  const tokenPhone = normalizePhone(userRecord.phoneNumber || '');
  if (!tokenPhone || tokenPhone !== cleanPhone) {
    throw new HttpsError('permission-denied', 'OTP verification does not match this phone number.');
  }

  const authTime = request.auth.token.auth_time || 0;
  if (Math.floor(Date.now() / 1000) - authTime > 15 * 60) {
    throw new HttpsError('deadline-exceeded', 'OTP verification expired. Please try again.');
  }

  if (typeof newPassword !== 'string' || !STRONG_PASSWORD_REGEX.test(newPassword)) {
    throw new HttpsError(
      'invalid-argument',
      'New password must be at least 8 characters and include uppercase, lowercase, number, and special character.'
    );
  }
  if (newPassword !== confirmPassword) {
    throw new HttpsError('invalid-argument', 'Passwords do not match.');
  }

  const phoneSnap = await db.collection('phoneIndex').doc(cleanPhone).get();
  if (!phoneSnap.exists) {
    throw new HttpsError('not-found', 'No registered account found for this mobile number.');
  }

  const { uid } = phoneSnap.data();
  await db.collection('authCredentials').doc(uid).update({
    passwordHash: hashPassword(newPassword),
    failedAttempts: 0,
    lockedUntil: null,
    updatedAt: admin.firestore.FieldValue.serverTimestamp(),
  });

  return { success: true, message: 'Password updated successfully! Please sign in with your new password.' };
});

// ============================================================================
// 4. CREATE BOOKING (Atomic overlap prevention + automatic 6+1 reward redemption)
// ============================================================================
exports.createBooking = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please log in to book an Activa.');
  }

  const uid = request.auth.uid;
  const { bikeId, packageId, pickupDate, pickupTime, claimReward } = request.data || {};

  if (!bikeId || !packageId || !pickupDate || !pickupTime) {
    throw new HttpsError('invalid-argument', 'Please select an Activa, rental package, pickup date, and time.');
  }

  const startTime = parsePickupDateTime(pickupDate, pickupTime);
  const now = new Date();
  if (startTime.getTime() < now.getTime() - 10 * 60 * 1000) {
    throw new HttpsError('invalid-argument', 'Pickup time must be in the future.');
  }

  const result = await db.runTransaction(async (tx) => {
    const customerRef = db.collection('customers').doc(uid);
    const bikeRef = db.collection('bikes').doc(bikeId);
    const packageRef = db.collection('rentalPackages').doc(packageId);
    const loyaltyRef = db.collection('loyalty').doc(uid);

    const [customerSnap, bikeSnap, packageSnap, loyaltySnap] = await Promise.all([
      tx.get(customerRef),
      tx.get(bikeRef),
      tx.get(packageRef),
      tx.get(loyaltyRef),
    ]);

    if (!customerSnap.exists) {
      throw new HttpsError('not-found', 'Customer profile not found.');
    }
    const customer = customerSnap.data();
    if (customer.documentStatus !== 'Approved') {
      throw new HttpsError(
        'failed-precondition',
        'Your documents must be approved by AYYAGARU RENTAL before booking an Activa.'
      );
    }

    if (!bikeSnap.exists) {
      throw new HttpsError('not-found', 'Selected Activa was not found.');
    }
    const bike = bikeSnap.data();
    if (bike.availabilityStatus === 'Under Maintenance' || bike.availabilityStatus === 'Unavailable') {
      throw new HttpsError('failed-precondition', 'This Activa is currently unavailable for booking.');
    }

    if (!packageSnap.exists || !packageSnap.data().isActive) {
      throw new HttpsError('failed-precondition', 'Selected rental package is not available.');
    }
    const pkg = packageSnap.data();

    // Calculate total duration including package free time
    const baseMinutes = Number(pkg.durationMinutes || pkg.durationHours * 60 || 60);
    const packageFreeMinutes = Number(pkg.freeMinutes || pkg.freeHours * 60 || 0);

    // Check loyalty reward eligibility inside transaction
    const loyalty = loyaltySnap.exists
      ? loyaltySnap.data()
      : {
          completedBookings: 0,
          totalCompletedAllTime: 0,
          totalRewardsEarned: 0,
          totalRewardsRedeemed: 0,
          rewardEligible: false,
          rewardStatus: 'in_progress',
        };

    const wantsReward = claimReward !== false; // Auto-apply if eligible unless explicitly disabled
    let rewardApplied = false;
    let rewardFreeHours = 0;

    if (wantsReward && loyalty.rewardEligible === true && loyalty.rewardStatus === 'eligible') {
      rewardApplied = true;
      rewardFreeHours = 2; // 7th booking gets an additional 2 HOURS FREE
    }

    const totalMinutes = baseMinutes + packageFreeMinutes + rewardFreeHours * 60;
    const endTime = new Date(startTime.getTime() + totalMinutes * 60 * 1000);

    // Query existing active bookings for this bike to prevent double booking inside transaction
    const existingBookingsQuery = db
      .collection('bookings')
      .where('bikeId', '==', bikeId)
      .where('bookingStatus', 'in', ['Pending', 'Confirmed']);

    const earnedRewardsQuery = db
      .collection('rewardHistory')
      .where('customerId', '==', uid)
      .where('status', '==', 'earned')
      .limit(1);

    // IMPORTANT: Firestore transactions require ALL reads before ANY writes.
    const [existingSnap, earnedSnap] = await Promise.all([
      tx.get(existingBookingsQuery),
      rewardApplied ? tx.get(earnedRewardsQuery) : Promise.resolve(null),
    ]);
    const startMs = startTime.getTime();
    const endMs = endTime.getTime();

    for (const docSnap of existingSnap.docs) {
      const b = docSnap.data();
      const bStart = b.rentalStartTime.toMillis();
      const bEnd = b.rentalEndTime.toMillis();
      // Overlap check: [start, end) intersects [bStart, bEnd)
      if (startMs < bEnd && endMs > bStart) {
        throw new HttpsError(
          'already-exists',
          'This Activa is already booked during the selected time window. Please choose another Activa or time slot.'
        );
      }
    }

    const bookingId = generateBookingId();
    const bookingRef = db.collection('bookings').doc(bookingId);
    const serverNow = admin.firestore.FieldValue.serverTimestamp();

    const bookingDoc = {
      bookingId,
      customerId: uid,
      customerName: customer.fullName || 'Customer',
      phoneNumber: customer.phoneNumber,
      bikeId,
      vehicleName: 'ACTIVA',
      packageId,
      packageLabel: pkg.label || `${pkg.durationHours} Hours`,
      packageDurationText: pkg.duration,
      packageFreeTimeText: pkg.freeTime,
      baseMinutes,
      packageFreeMinutes,
      pickupDate,
      pickupTime,
      rentalStartTime: admin.firestore.Timestamp.fromDate(startTime),
      rentalEndTime: admin.firestore.Timestamp.fromDate(endTime),
      totalDurationMinutes: totalMinutes,
      totalAmount: Number(pkg.price),
      bookingStatus: 'Pending',
      rewardApplied,
      rewardFreeHours,
      loyaltyCounted: false,
      createdAt: serverNow,
      updatedAt: serverNow,
    };

    tx.set(bookingRef, bookingDoc);

    // If reward applied, atomically redeem & reset loyalty counter to 0 (prevents duplicate claim)
    if (rewardApplied) {
      tx.set(
        loyaltyRef,
        {
          customerId: uid,
          completedBookings: 0,
          totalRewardsRedeemed: (loyalty.totalRewardsRedeemed || 0) + 1,
          rewardEligible: false,
          rewardStatus: 'in_progress',
          lastUpdated: serverNow,
        },
        { merge: true }
      );

      if (earnedSnap && !earnedSnap.empty) {
        tx.update(earnedSnap.docs[0].ref, {
          status: 'redeemed',
          bookingId,
          redeemedAt: serverNow,
        });
      } else {
        const rewardRef = db.collection('rewardHistory').doc();
        tx.set(rewardRef, {
          rewardId: rewardRef.id,
          customerId: uid,
          rewardType: '6+1 Loyalty Bonus',
          rewardFreeHours: 2,
          earnedAt: serverNow,
          redeemedAt: serverNow,
          bookingId,
          status: 'redeemed',
        });
      }
    }

    return {
      bookingId,
      vehicleName: 'ACTIVA',
      packageDurationText: pkg.duration,
      packageFreeTimeText: pkg.freeTime,
      pickupDate,
      pickupTime,
      rentalStartTime: startTime.toISOString(),
      rentalEndTime: endTime.toISOString(),
      totalDurationMinutes: totalMinutes,
      totalAmount: Number(pkg.price),
      bookingStatus: 'Pending',
      rewardApplied,
      rewardFreeHours,
    };
  });

  return { success: true, booking: result };
});

// ============================================================================
// 5. CUSTOMER REQUEST CANCELLATION (Restores unused loyalty reward if applied)
// ============================================================================
exports.cancelBooking = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Please sign in first.');
  }
  const uid = request.auth.uid;
  const { bookingId, reason } = request.data || {};
  if (!bookingId) {
    throw new HttpsError('invalid-argument', 'Booking ID is required.');
  }

  await db.runTransaction(async (tx) => {
    const bookingRef = db.collection('bookings').doc(bookingId);
    const adminRef = db.collection('admins').doc(uid);
    const [bookingSnap, adminSnap] = await Promise.all([
      tx.get(bookingRef),
      request.auth.token.role === 'admin' ? tx.get(adminRef) : Promise.resolve(null),
    ]);
    if (!bookingSnap.exists) {
      throw new HttpsError('not-found', 'Booking not found.');
    }
    const booking = bookingSnap.data();
    const isAdminUser = request.auth.token.role === 'admin' && Boolean(adminSnap?.exists);
    if (booking.customerId !== uid && !isAdminUser) {
      throw new HttpsError('permission-denied', 'You can only cancel your own bookings.');
    }
    if (!['Pending', 'Confirmed'].includes(booking.bookingStatus)) {
      throw new HttpsError('failed-precondition', 'Only Pending or Confirmed bookings can be cancelled.');
    }

    // Read all loyalty/bike docs BEFORE any writes
    const bikeRef = db.collection('bikes').doc(booking.bikeId);
    const loyaltyRef = db.collection('loyalty').doc(booking.customerId);
    const [bikeSnap, loyaltySnap, historySnap] = await Promise.all([
      tx.get(bikeRef),
      booking.rewardApplied ? tx.get(loyaltyRef) : Promise.resolve(null),
      booking.rewardApplied
        ? tx.get(
            db
              .collection('rewardHistory')
              .where('bookingId', '==', bookingId)
              .where('status', '==', 'redeemed')
              .limit(1)
          )
        : Promise.resolve(null),
    ]);

    const serverNow = admin.firestore.FieldValue.serverTimestamp();
    tx.update(bookingRef, {
      bookingStatus: 'Cancelled',
      cancellationReason: typeof reason === 'string' ? reason.trim().slice(0, 300) : 'Cancelled by customer',
      cancelledBy: isAdminUser ? 'admin' : 'customer',
      updatedAt: serverNow,
    });

    if (bikeSnap.exists && bikeSnap.data().availabilityStatus === 'Booked') {
      tx.update(bikeRef, { availabilityStatus: 'Available', updatedAt: serverNow });
    }

    // If a loyalty reward had been applied to this cancelled booking, restore it!
    if (booking.rewardApplied) {
      const loyalty = loyaltySnap?.exists ? loyaltySnap.data() : {};
      tx.set(
        loyaltyRef,
        {
          customerId: booking.customerId,
          completedBookings: 6,
          totalRewardsRedeemed: Math.max(0, (loyalty.totalRewardsRedeemed || 1) - 1),
          rewardEligible: true,
          rewardStatus: 'eligible',
          lastUpdated: serverNow,
        },
        { merge: true }
      );

      if (historySnap && !historySnap.empty) {
        tx.update(historySnap.docs[0].ref, {
          status: 'earned',
          bookingId: null,
          redeemedAt: null,
        });
      }
    }
  });

  return { success: true, message: 'Booking cancelled successfully.' };
});

// ============================================================================
// 6. ADMIN UPDATE BOOKING STATUS (Atomic 6+1 loyalty credit on completion)
// ============================================================================
exports.adminUpdateBookingStatus = onCall(async (request) => {
  const { uid: adminUid } = await assertAdmin(request);
  const { bookingId, newStatus, note } = request.data || {};
  const allowed = ['Pending', 'Confirmed', 'Rejected', 'Cancelled', 'Completed'];

  if (!bookingId || !allowed.includes(newStatus)) {
    throw new HttpsError('invalid-argument', 'Valid bookingId and newStatus are required.');
  }

  let rewardUnlocked = false;

  await db.runTransaction(async (tx) => {
    const bookingRef = db.collection('bookings').doc(bookingId);
    const bookingSnap = await tx.get(bookingRef);
    if (!bookingSnap.exists) {
      throw new HttpsError('not-found', 'Booking not found.');
    }

    const booking = bookingSnap.data();
    const serverNow = admin.firestore.FieldValue.serverTimestamp();
    const updates = {
      bookingStatus: newStatus,
      adminNote: typeof note === 'string' ? note.trim().slice(0, 300) : '',
      updatedBy: adminUid,
      updatedAt: serverNow,
    };

    // IMPORTANT: Perform ALL reads BEFORE ANY writes in Firestore transactions.
    const loyaltyRef = db.collection('loyalty').doc(booking.customerId);
    const bikeRef = db.collection('bikes').doc(booking.bikeId);
    const shouldRestoreReward =
      ['Rejected', 'Cancelled'].includes(newStatus) &&
      ['Pending', 'Confirmed'].includes(booking.bookingStatus) &&
      Boolean(booking.rewardApplied);

    const [loyaltySnap, bikeSnap, hSnap] = await Promise.all([
      tx.get(loyaltyRef),
      tx.get(bikeRef),
      shouldRestoreReward
        ? tx.get(
            db
              .collection('rewardHistory')
              .where('bookingId', '==', bookingId)
              .where('status', '==', 'redeemed')
              .limit(1)
          )
        : Promise.resolve(null),
    ]);

    const loyalty = loyaltySnap.exists
      ? loyaltySnap.data()
      : {
          completedBookings: 0,
          totalCompletedAllTime: 0,
          totalRewardsEarned: 0,
          totalRewardsRedeemed: 0,
          rewardEligible: false,
          rewardStatus: 'in_progress',
        };

    // Update bike availability hint if Confirmed or Completed/Cancelled/Rejected
    if (newStatus === 'Confirmed' && bikeSnap.exists) {
      tx.update(bikeRef, { availabilityStatus: 'Booked', updatedAt: serverNow });
    } else if (
      ['Completed', 'Cancelled', 'Rejected'].includes(newStatus) &&
      bikeSnap.exists &&
      bikeSnap.data().availabilityStatus === 'Booked'
    ) {
      tx.update(bikeRef, { availabilityStatus: 'Available', updatedAt: serverNow });
    }

    // Rule: Restore reward ONLY when transitioning from Pending/Confirmed -> Rejected/Cancelled
    // (Prevents double-restore or restoring after a Completed ride.)
    if (shouldRestoreReward) {
      tx.set(
        loyaltyRef,
        {
          customerId: booking.customerId,
          completedBookings: 6,
          totalRewardsRedeemed: Math.max(0, (loyalty.totalRewardsRedeemed || 1) - 1),
          rewardEligible: true,
          rewardStatus: 'eligible',
          lastUpdated: serverNow,
        },
        { merge: true }
      );
      if (hSnap && !hSnap.empty) {
        tx.update(hSnap.docs[0].ref, { status: 'earned', bookingId: null, redeemedAt: null });
      }
    }

    // Rule: Only COMPLETED paid bookings count toward 6+1 loyalty rewards (once!)
    // Bookings where the customer JUST redeemed a reward still count toward totalCompletedAllTime,
    // and start their fresh cycle at 0 (or wait — the rule says "After successful reward redemption,
    // the loyalty counter resets to zero", so the redeemed booking resets to 0 and does NOT add +1).
    if (newStatus === 'Completed' && !booking.loyaltyCounted) {
      updates.loyaltyCounted = true;
      updates.completedAt = serverNow;

      const totalCompletedAllTime = (loyalty.totalCompletedAllTime || 0) + 1;

      if (booking.rewardApplied) {
        // Redeemed booking stays at fresh 0 cycle
        tx.set(
          loyaltyRef,
          {
            customerId: booking.customerId,
            totalCompletedAllTime,
            lastUpdated: serverNow,
          },
          { merge: true }
        );
      } else {
        const currentCount = Number(loyalty.completedBookings || 0);
        const alreadyEligible = Boolean(loyalty.rewardEligible);
        const nextCount = alreadyEligible ? currentCount : Math.min(6, currentCount + 1);
        const unlocksNow = !alreadyEligible && nextCount >= 6;

        const loyaltyUpdate = {
          customerId: booking.customerId,
          completedBookings: nextCount,
          totalCompletedAllTime,
          lastUpdated: serverNow,
        };

        if (unlocksNow) {
          rewardUnlocked = true;
          loyaltyUpdate.rewardEligible = true;
          loyaltyUpdate.rewardStatus = 'eligible';
          loyaltyUpdate.totalRewardsEarned = (loyalty.totalRewardsEarned || 0) + 1;

          const rewardRef = db.collection('rewardHistory').doc();
          tx.set(rewardRef, {
            rewardId: rewardRef.id,
            customerId: booking.customerId,
            rewardType: '6+1 Loyalty Bonus',
            rewardFreeHours: 2,
            earnedAt: serverNow,
            redeemedAt: null,
            bookingId: null,
            triggeredByBookingId: bookingId,
            status: 'earned',
          });
        }

        tx.set(loyaltyRef, loyaltyUpdate, { merge: true });
      }
    }

    tx.update(bookingRef, updates);
  });

  return { success: true, newStatus, rewardUnlocked };
});

// ============================================================================
// 7. ADMIN CORRECT LOYALTY WITH AUDIT TRAIL
// ============================================================================
exports.adminCorrectLoyalty = onCall(async (request) => {
  const { uid: adminUid, adminData } = await assertAdmin(request);
  const { customerId, completedBookings, rewardEligible, reason } = request.data || {};

  if (!customerId || typeof reason !== 'string' || reason.trim().length < 5) {
    throw new HttpsError(
      'invalid-argument',
      'Customer ID and a clear audit reason (min 5 characters) are required.'
    );
  }

  const parsedCount = Number(completedBookings);
  if (!Number.isFinite(parsedCount)) {
    throw new HttpsError('invalid-argument', 'Completed bookings count must be a valid number.');
  }
  const count = Math.max(0, Math.min(6, Math.round(parsedCount)));
  const eligible = Boolean(rewardEligible) || count >= 6;

  await db.runTransaction(async (tx) => {
    const customerRef = db.collection('customers').doc(customerId);
    const loyaltyRef = db.collection('loyalty').doc(customerId);
    const [customerSnap, snap] = await Promise.all([tx.get(customerRef), tx.get(loyaltyRef)]);
    if (!customerSnap.exists) {
      throw new HttpsError('not-found', 'Customer profile not found.');
    }
    const prev = snap.exists ? snap.data() : {};
    const serverNow = admin.firestore.FieldValue.serverTimestamp();

    tx.set(
      loyaltyRef,
      {
        customerId,
        completedBookings: count,
        rewardEligible: eligible,
        rewardStatus: eligible ? 'eligible' : 'in_progress',
        lastUpdated: serverNow,
      },
      { merge: true }
    );

    const logRef = db.collection('loyaltyAuditLogs').doc();
    tx.set(logRef, {
      logId: logRef.id,
      customerId,
      adminUid,
      adminEmail: adminData.email || '',
      previousCount: prev.completedBookings ?? 0,
      newCount: count,
      previousEligible: Boolean(prev.rewardEligible),
      newEligible: eligible,
      reason: reason.trim().slice(0, 500),
      createdAt: serverNow,
    });
  });

  return { success: true, message: 'Loyalty record updated and logged in audit trail.' };
});

// ============================================================================
// 8. SHORT-LIVED SIGNED URL FOR PRIVATE CUSTOMER DOCUMENTS (Zero public URLs)
// ============================================================================
exports.getSignedDocumentUrl = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Authentication required.');
  }

  const { storagePath } = request.data || {};
  const SAFE_DOC_PATH = /^customer-docs\/[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/;
  if (
    !storagePath ||
    typeof storagePath !== 'string' ||
    storagePath.includes('..') ||
    !SAFE_DOC_PATH.test(storagePath)
  ) {
    throw new HttpsError('invalid-argument', 'Invalid document path.');
  }

  const pathParts = storagePath.split('/');
  const ownerId = pathParts[1];
  let isAdminUser = false;
  if (request.auth.token.role === 'admin') {
    const adminDoc = await db.collection('admins').doc(request.auth.uid).get();
    isAdminUser = adminDoc.exists;
  }

  if (request.auth.uid !== ownerId && !isAdminUser) {
    throw new HttpsError('permission-denied', 'You are not authorized to view this document.');
  }

  const file = storage.bucket().file(storagePath);
  const [exists] = await file.exists();
  if (!exists) {
    throw new HttpsError('not-found', 'Document file not found.');
  }

  const [signedUrl] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 15 * 60 * 1000, // 15 minutes only
  });

  return { signedUrl, expiresInMinutes: 15 };
});
