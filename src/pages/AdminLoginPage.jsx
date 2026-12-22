import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { ShieldCheck, Mail, KeyRound, Loader2, AlertCircle, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isFirebaseConfigured || !auth || !db) {
      setError('Firebase is not configured yet. Please configure .env and seed an admin account.');
      return;
    }

    setLoading(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
      const tokenResult = await cred.user.getIdTokenResult(true);
      const adminDoc = await getDoc(doc(db, 'admins', cred.user.uid));

      if (tokenResult.claims.role !== 'admin' || !adminDoc.exists()) {
        await signOut(auth);
        setError('Access denied. This account does not have administrator privileges.');
        return;
      }

      toast.success('Welcome to AYYAGARU RENTAL Admin Portal');
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(getFriendlyFirebaseError(err, 'Invalid administrator credentials.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="hero-grid-pattern flex min-h-screen items-center justify-center bg-navy-950 px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/15 bg-navy-900/90 p-8 shadow-2xl backdrop-blur-md">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-navy-300 transition hover:text-brandYellow-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Website
        </Link>

        <div className="mt-6 text-center">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brandYellow-400 text-navy-900 shadow-glow">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold">Admin Portal Login</h1>
          <p className="mt-1 text-xs text-navy-300">
            Authorized AYYAGARU RENTAL administrators only.
          </p>
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 p-3.5 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-200">
              Admin Email
            </label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@ayyagarurental.com"
                className="w-full rounded-xl border border-white/15 bg-navy-950/70 py-3 pl-10 pr-4 text-sm text-white placeholder-navy-500 focus:border-brandYellow-400 focus:outline-none focus:ring-2 focus:ring-brandYellow-400/30"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-200">
              Password
            </label>
            <div className="relative">
              <KeyRound className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-white/15 bg-navy-950/70 py-3 pl-10 pr-4 text-sm text-white placeholder-navy-500 focus:border-brandYellow-400 focus:outline-none focus:ring-2 focus:ring-brandYellow-400/30"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary mt-2 w-full py-3.5">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying Access...
              </>
            ) : (
              'Sign In to Admin Dashboard'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
