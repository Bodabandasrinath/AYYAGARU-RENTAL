import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { RecaptchaVerifier, signInWithPhoneNumber } from 'firebase/auth';
import {
  Phone,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  Loader2,
  User,
  Bike,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import { callRegisterWithPhoneAndPassword } from '../firebase/services';
import {
  INDIAN_PHONE_REGEX,
  STRONG_PASSWORD_REGEX,
  normalizeIndianPhone,
} from '../utils/constants';

export default function RegisterPage() {
  const navigate = useNavigate();
  const recaptchaRef = useRef(null);
  const confirmationRef = useRef(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    return () => {
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore cleanup error
        }
        recaptchaRef.current = null;
      }
    };
  }, []);

  const setupRecaptcha = () => {
    if (!recaptchaRef.current) {
      recaptchaRef.current = new RecaptchaVerifier(auth, 'recaptcha-container-register', {
        size: 'invisible',
      });
    }
    return recaptchaRef.current;
  };

  const handleGenerateOtp = async () => {
    setError('');
    const cleanPhone = normalizeIndianPhone(phone);
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (!isFirebaseConfigured || !auth) {
      setError(
        'Firebase Phone Authentication is not configured yet. Add your real Firebase credentials in .env to send live OTP SMS.'
      );
      return;
    }

    setSendingOtp(true);
    try {
      const appVerifier = setupRecaptcha();
      const confirmationResult = await signInWithPhoneNumber(auth, `+91${cleanPhone}`, appVerifier);
      confirmationRef.current = confirmationResult;
      setOtpSent(true);
      toast.success(`OTP sent to +91 ${cleanPhone}`);
    } catch (err) {
      console.error(err);
      setError(
        getFriendlyFirebaseError(
          err,
          'Failed to send OTP. Check Firebase Phone Auth settings and try again.'
        )
      );
      if (recaptchaRef.current) {
        try {
          recaptchaRef.current.clear();
        } catch {
          // ignore
        }
        recaptchaRef.current = null;
      }
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError('');
    if (!/^\d{6}$/.test(otp.trim())) {
      setError('Please enter the 6-digit OTP received via SMS.');
      return;
    }
    if (!confirmationRef.current) {
      setError('Please generate an OTP first.');
      return;
    }

    setVerifyingOtp(true);
    try {
      await confirmationRef.current.confirm(otp.trim());
      setOtpVerified(true);
      toast.success('Mobile number verified successfully!');
    } catch (err) {
      console.error(err);
      setError(
        getFriendlyFirebaseError(
          err,
          'Invalid or expired OTP. Please check the code and try again.'
        )
      );
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = normalizeIndianPhone(phone);
    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!otpVerified) {
      setError('Please verify your phone number with OTP before registering.');
      return;
    }
    if (!STRONG_PASSWORD_REGEX.test(password)) {
      setError(
        'Password must be 8+ characters and include uppercase, lowercase, number, and special character (@$!%*?&#^_-).'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and Confirm Password do not match.');
      return;
    }

    setRegistering(true);
    try {
      await callRegisterWithPhoneAndPassword({
        fullName: fullName.trim(),
        phoneNumber: cleanPhone,
        password,
        confirmPassword,
      });
      if (auth?.currentUser) {
        await auth.currentUser.getIdToken(true);
      }
      toast.success('Registration complete! Welcome to AYYAGARU RENTAL.');
      navigate('/profile');
    } catch (err) {
      console.error(err);
      setError(getFriendlyFirebaseError(err, 'Unable to complete registration.'));
    } finally {
      setRegistering(false);
    }
  };

  return (
    <div className="flex min-h-[82vh] items-center justify-center bg-navy-50/70 px-4 py-12">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl border border-navy-100 bg-white shadow-card-hover lg:grid-cols-12">
        {/* Left Brand Panel */}
        <div className="hero-grid-pattern hidden flex-col justify-between bg-navy-900 p-8 text-white lg:col-span-5 lg:flex">
          <div>
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-brandYellow-400 text-navy-900">
              <Bike className="h-7 w-7" />
            </div>
            <h2 className="mt-6 font-display text-2xl font-extrabold leading-tight">
              Join <span className="text-brandYellow-400">AYYAGARU RENTAL</span> Today
            </h2>
            <p className="mt-2 text-sm text-navy-200">
              Quick OTP-verified signup for Parul University students, employees & Vadodara
              residents.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5 text-xs">
            <div className="flex items-center gap-2 font-bold text-brandYellow-300">
              <ShieldCheck className="h-4 w-4" />
              Real Firebase Security
            </div>
            <ul className="space-y-2 text-navy-200">
              <li>• Live SMS OTP via Firebase Phone Authentication</li>
              <li>• Salted scrypt password hashing on trusted Cloud Functions</li>
              <li>• Private encrypted ID document storage (no public URLs)</li>
              <li>• Automatic 6+1 loyalty reward tracking</li>
            </ul>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-10 lg:col-span-7">
          <h1 className="font-display text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Create Customer Account
          </h1>
          <p className="mt-1 text-sm text-navy-500">
            Already registered?{' '}
            <Link to="/login" className="font-bold text-navy-900 underline">
              Log in here
            </Link>
          </p>

          {error && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleRegister} className="mt-6 space-y-4">
            {/* Full Name (optional at signup, editable in Profile) */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Phone Number + Generate OTP */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                Indian Mobile Number
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                  <input
                    type="tel"
                    required
                    disabled={otpVerified}
                    value={phone}
                    onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                    placeholder="9876543210"
                    className="input-field pl-10 disabled:bg-navy-50"
                    maxLength={10}
                  />
                </div>
                <button
                  type="button"
                  disabled={sendingOtp || otpVerified}
                  onClick={handleGenerateOtp}
                  className="btn-navy shrink-0 px-5 py-3 text-xs"
                >
                  {sendingOtp ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Sending...
                    </>
                  ) : otpVerified ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      Verified
                    </>
                  ) : otpSent ? (
                    'Resend OTP'
                  ) : (
                    'Generate OTP'
                  )}
                </button>
              </div>
            </div>

            {/* Enter OTP + Verify OTP */}
            {otpSent && !otpVerified && (
              <div className="rounded-2xl border border-brandYellow-300 bg-brandYellow-50/60 p-4">
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-800">
                  Enter 6-Digit OTP
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="• • • • • •"
                    className="input-field flex-1 text-center font-mono text-base font-bold tracking-widest"
                  />
                  <button
                    type="button"
                    disabled={verifyingOtp}
                    onClick={handleVerifyOtp}
                    className="btn-primary shrink-0 px-5 py-3 text-xs"
                  >
                    {verifyingOtp ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      'Verify OTP'
                    )}
                  </button>
                </div>
              </div>
            )}

            {/* Create Password */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                Create Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, A-Z, a-z, 0-9 & symbol"
                  className="input-field pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Toggle password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-900"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-navy-500">
                Must contain uppercase, lowercase, number, and special character.
              </p>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                Confirm Password
              </label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="input-field pl-10 pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label="Toggle confirm password visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-navy-400 hover:text-navy-900"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Invisible reCAPTCHA mount */}
            <div id="recaptcha-container-register" />

            <button
              type="submit"
              disabled={registering || !otpVerified}
              className="btn-primary mt-2 w-full py-3.5 text-base"
            >
              {registering ? (
                <>
                  <Loader2 className="h-5 w-5 animate-spin" />
                  Creating Account...
                </>
              ) : (
                'Register Account'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
