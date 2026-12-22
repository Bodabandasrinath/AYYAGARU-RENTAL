import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  browserLocalPersistence,
  getRedirectResult,
  GoogleAuthProvider,
  setPersistence,
  signInWithRedirect,
} from 'firebase/auth';
import { AlertCircle, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { auth, db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import { ensureCustomerProfile } from '../firebase/services';
import { useAuth } from '../context/AuthContext';

function GoogleLogo() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function BrandMark() {
  return (
    <svg className="h-12 w-12 text-[#262626]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
      <circle cx="24" cy="24" r="5" stroke="currentColor" strokeWidth="2.4" />
      <circle cx="24" cy="11" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="33.2" cy="14.8" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="37" cy="24" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="33.2" cy="33.2" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="24" cy="37" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="14.8" cy="33.2" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="11" cy="24" r="3.4" stroke="currentColor" strokeWidth="2.2" />
      <circle cx="14.8" cy="14.8" r="3.4" stroke="currentColor" strokeWidth="2.2" />
    </svg>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();

  const [checkingRedirect, setCheckingRedirect] = useState(true);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState('');

  const missingFirebaseConfig = !isFirebaseConfigured || !auth || !db;

  // Handle Google sign-in redirect result after returning from Google's auth page
  useEffect(() => {
    let active = true;

    async function resolveRedirect() {
      if (missingFirebaseConfig) {
        if (active) setCheckingRedirect(false);
        return;
      }

      try {
        await setPersistence(auth, browserLocalPersistence);
        const result = await getRedirectResult(auth);

        if (result?.user) {
          const saved = await ensureCustomerProfile(result.user);
          if (!active) return;
          toast.success(`Welcome${saved?.displayName ? `, ${saved.displayName.split(' ')[0]}` : ''}!`);
          navigate('/', { replace: true });
          return;
        }
      } catch (err) {
        console.error('Google redirect sign-in error:', err);
        if (active) {
          setError(
            getFriendlyFirebaseError(
              err,
              'Google sign-in could not be completed. Please try again.'
            )
          );
        }
      } finally {
        if (active) setCheckingRedirect(false);
      }
    }

    resolveRedirect();
    return () => {
      active = false;
    };
  }, [missingFirebaseConfig, navigate]);

  // If already authenticated (after redirect check completes), ensure profile exists & redirect home
  useEffect(() => {
    if (checkingRedirect || authLoading || !user || missingFirebaseConfig) return;

    let active = true;
    ensureCustomerProfile(user)
      .catch((err) => {
        console.error('Customer profile sync error:', err);
      })
      .finally(() => {
        if (active) navigate('/', { replace: true });
      });

    return () => {
      active = false;
    };
  }, [checkingRedirect, authLoading, user, missingFirebaseConfig, navigate]);

  const handleGoogleSignIn = async () => {
    setError('');
    if (missingFirebaseConfig) {
      setError(
        'Firebase configuration is missing. Please add your actual VITE_FIREBASE_* keys to the .env file and restart the server.'
      );
      return;
    }

    setRedirecting(true);
    try {
      await setPersistence(auth, browserLocalPersistence);

      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });

      await signInWithRedirect(auth, provider);
    } catch (err) {
      console.error('Google sign-in redirect launch error:', err);
      setError(getFriendlyFirebaseError(err, 'Unable to start Google sign-in right now.'));
      setRedirecting(false);
    }
  };

  const isBusy = checkingRedirect || redirecting;

  return (
    <div className="flex min-h-[82vh] items-center justify-center bg-[#FAFAFA] px-4 py-12">
      <div className="flex w-full max-w-[540px] flex-col items-center rounded-[28px] border border-[#EAEAEA] bg-white px-6 py-14 shadow-[0_4px_24px_rgba(0,0,0,0.03)] sm:px-14 sm:py-16">
        <BrandMark />

        {(missingFirebaseConfig || error) && (
          <div className="mt-8 flex w-full items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              {missingFirebaseConfig
                ? 'Firebase configuration is missing. Please add your actual VITE_FIREBASE_* keys to the .env file and restart the dev server.'
                : error}
            </span>
          </div>
        )}

        <button
          type="button"
          disabled={isBusy || missingFirebaseConfig}
          onClick={handleGoogleSignIn}
          className="mt-14 flex w-full items-center justify-center gap-3.5 rounded-2xl border border-[#E5E5E5] bg-white px-6 py-4 text-base font-medium text-[#222222] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:border-[#D4D4D4] hover:bg-[#FAFAFA] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:text-[17px]"
        >
          {isBusy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-[#444444]" />
              <span>
                {redirecting ? 'Redirecting to Google...' : 'Completing sign-in...'}
              </span>
            </>
          ) : (
            <>
              <GoogleLogo />
              <span>Continue with Google</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
