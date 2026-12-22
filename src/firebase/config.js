import { initializeApp } from 'firebase/app';
import { getAnalytics, isSupported as isAnalyticsSupported } from 'firebase/analytics';
import { getAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage, connectStorageEmulator } from 'firebase/storage';
import { getFunctions, connectFunctionsEmulator } from 'firebase/functions';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

const placeholderValues = [
  undefined,
  '',
  'your_firebase_api_key',
  'your_project_id',
  'your_app_id',
];

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.projectId &&
    !placeholderValues.includes(firebaseConfig.apiKey) &&
    !placeholderValues.includes(firebaseConfig.projectId)
);

let app = null;
let analytics = null;
let auth = null;
let db = null;
let storage = null;
let functions = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  storage = getStorage(app);
  functions = getFunctions(app, import.meta.env.VITE_FIREBASE_FUNCTIONS_REGION || 'asia-south1');

  if (typeof window !== 'undefined' && firebaseConfig.measurementId) {
    isAnalyticsSupported()
      .then((supported) => {
        if (supported) {
          analytics = getAnalytics(app);
        }
      })
      .catch(() => {
        analytics = null;
      });
  }

  if (import.meta.env.VITE_USE_FIREBASE_EMULATORS === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    connectStorageEmulator(storage, '127.0.0.1', 9199);
    connectFunctionsEmulator(functions, '127.0.0.1', 5001);
  }
}

export function getFriendlyFirebaseError(err, fallback = 'Something went wrong. Please try again.') {
  const code = err?.code || '';
  const map = {
    'auth/invalid-phone-number': 'Please enter a valid 10-digit Indian mobile number.',
    'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
    'auth/invalid-verification-code': 'Invalid OTP entered. Please check the 6-digit SMS code.',
    'auth/code-expired': 'This OTP has expired. Please request a new OTP.',
    'auth/session-expired': 'OTP session expired. Please request a new OTP.',
    'auth/captcha-check-failed': 'reCAPTCHA verification failed. Please reload and try again.',
    'auth/quota-exceeded': 'SMS OTP quota exceeded temporarily. Please try again later.',
    'auth/billing-not-enabled': 'Firebase Phone Auth requires the Blaze plan enabled on your Firebase project.',
    'auth/operation-not-allowed': 'This sign-in method is not enabled in Firebase Authentication Console.',
    'auth/unauthorized-domain': 'This domain is not authorized in Firebase Authentication Settings.',
    'auth/invalid-credential': 'Invalid email or password.',
    'auth/invalid-email': 'Please enter a valid email address.',
    'auth/missing-email': 'Please enter your email address.',
    'auth/email-already-in-use': 'An account with this email already exists. Please log in instead.',
    'auth/weak-password': 'Password is too weak. Please use at least 8 characters with uppercase, lowercase, number, and symbol.',
    'auth/wrong-password': 'Invalid email or password.',
    'auth/popup-closed-by-user': 'Google sign-in popup was closed before finishing. Please try again.',
    'auth/popup-blocked': 'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.',
    'auth/cancelled-popup-request': 'Another sign-in popup is already open.',
    'auth/account-exists-with-different-credential': 'An account already exists with this email using a different sign-in method.',
    'auth/user-not-found': 'No account found with those credentials.',
    'auth/user-disabled': 'This account has been disabled. Please contact support.',
    'auth/network-request-failed': 'Network error. Please check your internet connection.',
    'storage/unauthorized': 'You do not have permission to access or upload this file.',
    'storage/canceled': 'Upload was cancelled.',
    'storage/retry-limit-exceeded': 'Upload timed out. Please try again on a stable connection.',
    'storage/invalid-format': 'Unsupported file format.',
    'permission-denied': 'You do not have permission to perform this action.',
    'functions/permission-denied': err?.message || 'Permission denied.',
    'functions/unauthenticated': err?.message || 'Please sign in first.',
    'functions/failed-precondition': err?.message || 'Action requirements are not met yet.',
    'functions/already-exists': err?.message || 'This record or slot already exists.',
    'functions/resource-exhausted': err?.message || 'Too many attempts. Please try again later.',
    'functions/not-found': err?.message || 'Requested resource or Cloud Function was not found.',
    'functions/invalid-argument': err?.message || 'Please check the entered details and try again.',
    'functions/deadline-exceeded': err?.message || 'Session expired. Please try again.',
  };
  if (map[code]) return map[code];
  if (typeof err?.message === 'string' && err.message.trim()) {
    return err.message.replace(/^Firebase:\s*/i, '').trim();
  }
  return fallback;
}

export { app, analytics, auth, db, storage, functions };
