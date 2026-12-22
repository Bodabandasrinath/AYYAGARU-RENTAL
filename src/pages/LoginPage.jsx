import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  RecaptchaVerifier,
  setPersistence,
  signInWithCustomToken,
  signInWithPhoneNumber,
  signOut,
} from 'firebase/auth';
import { Phone, KeyRound, Eye, EyeOff, Loader2, AlertCircle, X, Bike } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import {
  callLoginWithPhoneAndPassword,
  callResetPasswordWithPhoneOtp,
} from '../firebase/services';
import {
  INDIAN_PHONE_REGEX,
  STRONG_PASSWORD_REGEX,
  normalizeIndianPhone,
} from '../utils/constants';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/profile';

  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password modal state (Real Firebase Phone OTP)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetPhone, setResetPhone] = useState('');
  const [resetOtp, setResetOtp] = useState('');
  const [resetOtpSent, setResetOtpSent] = useState(false);
  const [resetOtpVerified, setResetOtpVerified] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const recaptchaRef = useRef(null);
  const confirmationRef = useRef(null);

  const clearResetRecaptcha = () => {
    if (recaptchaRef.current) {
      try {
        recaptchaRef.current.clear();
      } catch {
        // ignore cleanup error
      }
      recaptchaRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearResetRecaptcha();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const cleanPhone = normalizeIndianPhone(phone);
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase is not configured yet. Please add your real Firebase config to .env.');
      return;
    }

    setLoading(true);
    try {
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );
      const { customToken } = await callLoginWithPhoneAndPassword({
        phoneNumber: cleanPhone,
        password,
      });
      await signInWithCustomToken(auth, customToken);
      toast.success('Welcome back to AYYAGARU RENTAL!');
      navigate(from, { replace: true });
    } catch (err) {
      console.error(err);
      setError(getFriendlyFirebaseError(err, 'Invalid phone number or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendResetOtp = async () => {
    setResetError('');
    const clean = normalizeIndianPhone(resetPhone);
    if (!INDIAN_PHONE_REGEX.test(clean)) {
      setResetError('Enter a valid 10-digit Indian mobile number.');
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setResetError('Firebase is not configured yet.');
      return;
    }
    setResetBusy(true);
    try {
      if (!recaptchaRef.current) {
        recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container-reset', {
          size: 'invisible',
        });
      }
      const conf = await signInWithPhoneNumber(auth, `+91${clean}`, recaptchaRef.current);
      confirmationRef.current = conf;
      setResetOtpSent(true);
      toast.success('OTP sent for password reset.');
    } catch (err) {
      setResetError(getFriendlyFirebaseError(err, 'Could not send OTP.'));
      clearResetRecaptcha();
    } finally {
      setResetBusy(false);
    }
  };

  const handleVerifyResetOtp = async () => {
    setResetError('');
    if (!confirmationRef.current || !/^\d{6}$/.test(resetOtp)) {
      setResetError('Enter the 6-digit OTP.');
      return;
    }
    setResetBusy(true);
    try {
      await confirmationRef.current.confirm(resetOtp);
      setResetOtpVerified(true);
      toast.success('OTP verified. Set your new password.');
    } catch (err) {
      setResetError(getFriendlyFirebaseError(err, 'Invalid or expired OTP.'));
    } finally {
      setResetBusy(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
      setResetError('Password must be 8+ chars with uppercase, lowercase, number, and symbol.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setResetError('Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      await callResetPasswordWithPhoneOtp({
        phoneNumber: normalizeIndianPhone(resetPhone),
        newPassword,
        confirmPassword: confirmNewPassword,
      });
      if (auth?.currentUser) {
        await signOut(auth);
      }
      clearResetRecaptcha();
      confirmationRef.current = null;
      toast.success('Password reset successfully! Please log in with your new password.');
      setShowResetModal(false);
      setResetOtpSent(false);
      setResetOtpVerified(false);
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setResetError(getFriendlyFirebaseError(err, 'Could not reset password.'));
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center bg-navy-50/70 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-navy-100 bg-white p-7 shadow-card-hover sm:p-10">
        <div className="mb-6 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-brandYellow-400 shadow-lg">
            <Bike className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Customer Login
          </h1>
          <p className="mt-1 text-sm text-navy-500">
            Access your profile, bookings & AYYAGARU REWARDS.
          </p>
        </div>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
              Phone Number
            </label>
            <div className="relative">
              <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                placeholder="10-digit mobile number"
                className="input-field pl-10"
                maxLength={10}
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
              Password
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field pl-10 pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-900"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium text-navy-700">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded accent-navy-900"
              />
              Remember Me
            </label>
            <button
              type="button"
              onClick={() => setShowResetModal(true)}
              className="font-bold text-navy-900 hover:underline"
            >
              Forgot Password?
            </button>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5 text-base">
            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Signing In...
              </>
            ) : (
              'Login'
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-navy-100 pt-5 text-center text-sm text-navy-600">
          New to AYYAGARU RENTAL?{' '}
          <Link to="/register" className="font-bold text-navy-900 underline">
            Create New Account
          </Link>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-extrabold text-navy-900">
                Reset Password via OTP
              </h2>
              <button
                type="button"
                onClick={() => {
                  clearResetRecaptcha();
                  setShowResetModal(false);
                }}
                className="rounded-full p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-navy-500">
              Verify your registered mobile number with Firebase OTP to set a new password.
            </p>

            {resetError && (
              <div className="mt-3 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {resetError}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="tel"
                  disabled={resetOtpVerified}
                  value={resetPhone}
                  onChange={(e) => setResetPhone(normalizeIndianPhone(e.target.value))}
                  placeholder="10-digit mobile number"
                  className="input-field flex-1"
                  maxLength={10}
                />
                <button
                  type="button"
                  disabled={resetBusy || resetOtpVerified}
                  onClick={handleSendResetOtp}
                  className="btn-navy shrink-0 px-4 text-xs"
                >
                  {resetOtpVerified ? 'Verified' : 'Send OTP'}
                </button>
              </div>

              {resetOtpSent && !resetOtpVerified && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={resetOtp}
                    onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="6-digit OTP"
                    className="input-field flex-1 text-center font-mono font-bold tracking-widest"
                  />
                  <button
                    type="button"
                    disabled={resetBusy}
                    onClick={handleVerifyResetOtp}
                    className="btn-primary shrink-0 px-4 text-xs"
                  >
                    Verify
                  </button>
                </div>
              )}

              {resetOtpVerified && (
                <>
                  <input
                    type="password"
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New strong password"
                    className="input-field"
                  />
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="input-field"
                  />
                  <button type="submit" disabled={resetBusy} className="btn-primary w-full py-3">
                    {resetBusy ? 'Updating...' : 'Save New Password'}
                  </button>
                </>
              )}
              <div id="recaptcha-container-reset" />
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
