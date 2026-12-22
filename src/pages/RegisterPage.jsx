import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Mail,
  Phone,
  ShieldCheck,
  KeyRound,
  Eye,
  EyeOff,
  Loader2,
  User,
  Bike,
  AlertCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import {
  INDIAN_PHONE_REGEX,
  STRONG_PASSWORD_REGEX,
  normalizeIndianPhone,
} from '../utils/constants';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = normalizeIndianPhone(phone);

    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!EMAIL_REGEX.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
      setError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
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
    if (!isFirebaseConfigured || !auth || !db) {
      setError('Firebase is not configured yet. Please add your real Firebase credentials in .env.');
      return;
    }

    setRegistering(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      const uid = cred.user.uid;
      const e164Phone = `+91${cleanPhone}`;

      await updateProfile(cred.user, { displayName: cleanName });

      await Promise.all([
        setDoc(doc(db, 'customers', uid), {
          customerId: uid,
          fullName: cleanName,
          email: cleanEmail,
          phoneNumber: e164Phone,
          rawPhone: cleanPhone,
          profilePhotoPath: '',
          idProofPath: '',
          collegeIdPath: '',
          documentStatus: 'Not Uploaded',
          rejectionReason: '',
          consentAccepted: false,
          consentTimestamp: null,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
        setDoc(doc(db, 'loyalty', uid), {
          customerId: uid,
          completedBookings: 0,
          totalCompletedAllTime: 0,
          totalRewardsEarned: 0,
          totalRewardsRedeemed: 0,
          rewardEligible: false,
          rewardStatus: 'in_progress',
          lastUpdated: serverTimestamp(),
        }),
      ]);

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
              Quick email signup for Parul University students, employees & Vadodara residents.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-5 text-xs">
            <div className="flex items-center gap-2 font-bold text-brandYellow-300">
              <ShieldCheck className="h-4 w-4" />
              Real Firebase Security
            </div>
            <ul className="space-y-2 text-navy-200">
              <li>• Secure Firebase Email Authentication (never plain-text passwords)</li>
              <li>• Private encrypted ID document storage (no public URLs)</li>
              <li>• Automatic 6+1 loyalty reward tracking</li>
              <li>• Role-based Firestore & Storage security rules</li>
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
            {/* Full Name */}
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
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="input-field pl-10"
                />
              </div>
            </div>

            {/* Email Address */}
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

            {/* Phone Number */}
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                Indian Mobile Number
              </label>
              <div className="relative">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => setPhone(normalizeIndianPhone(e.target.value))}
                  placeholder="9876543210"
                  className="input-field pl-10"
                  maxLength={10}
                />
              </div>
            </div>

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
                  autoComplete="new-password"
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
                  autoComplete="new-password"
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

            <button
              type="submit"
              disabled={registering}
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
