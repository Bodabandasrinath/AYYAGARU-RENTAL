import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { Mail, KeyRound, Eye, EyeOff, Loader2, AlertCircle, X, Bike, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/profile';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Forgot Password modal state (Firebase Password Reset Email)
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    const cleanEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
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
      await signInWithEmailAndPassword(auth, cleanEmail, password);
      toast.success('Welcome back to AYYAGARU RENTAL!');
      navigate(from, { replace: true });
    } catch (err) {
      console.error(err);
      setError(getFriendlyFirebaseError(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    const cleanEmail = resetEmail.trim().toLowerCase();

    if (!EMAIL_REGEX.test(cleanEmail)) {
      setResetError('Please enter a valid email address.');
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setResetError('Firebase is not configured yet.');
      return;
    }

    setResetBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setResetSent(true);
      toast.success('Password reset link sent to your email.');
    } catch (err) {
      setResetError(getFriendlyFirebaseError(err, 'Could not send password reset email.'));
    } finally {
      setResetBusy(false);
    }
  };

  const openResetModal = () => {
    setResetEmail(email.trim());
    setResetError('');
    setResetSent(false);
    setShowResetModal(true);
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
            Sign in with your email to access bookings & AYYAGARU REWARDS.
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
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="input-field pl-10"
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
                autoComplete="current-password"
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
              onClick={openResetModal}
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
                Reset Password
              </h2>
              <button
                type="button"
                onClick={() => setShowResetModal(false)}
                className="rounded-full p-1.5 text-navy-400 hover:bg-navy-100 hover:text-navy-900"
                aria-label="Close modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-navy-500">
              Enter your registered email address and Firebase will send you a password reset link.
            </p>

            {resetError && (
              <div className="mt-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            {resetSent ? (
              <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center">
                <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
                <p className="mt-2 text-sm font-bold text-emerald-900">Reset Email Sent!</p>
                <p className="mt-1 text-xs text-emerald-700">
                  Check your inbox (and spam folder) at <strong>{resetEmail.trim()}</strong> to set
                  a new password.
                </p>
                <button
                  type="button"
                  onClick={() => setShowResetModal(false)}
                  className="btn-navy mt-4 w-full py-2.5 text-xs"
                >
                  Back to Login
                </button>
              </div>
            ) : (
              <form onSubmit={handleResetPassword} className="mt-4 space-y-3">
                <div className="relative">
                  <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field pl-10"
                  />
                </div>
                <button type="submit" disabled={resetBusy} className="btn-primary w-full py-3">
                  {resetBusy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending Link...
                    </>
                  ) : (
                    'Send Reset Link'
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
