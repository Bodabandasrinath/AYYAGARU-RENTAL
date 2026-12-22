import React, { createContext, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signOut as firebaseSignOut } from 'firebase/auth';
import { doc, onSnapshot, getDoc } from 'firebase/firestore';
import { auth, db, isFirebaseConfigured } from '../firebase/config';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loyalty, setLoyalty] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    let unsubProfile = null;
    let unsubLoyalty = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) unsubProfile();
      if (unsubLoyalty) unsubLoyalty();

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setLoyalty(null);
        setIsAdmin(false);
        setLoading(false);
        return;
      }

      setUser(firebaseUser);

      // Check Admin custom claim + Firestore admins document
      try {
        const tokenResult = await firebaseUser.getIdTokenResult();
        const hasAdminClaim = tokenResult.claims.role === 'admin';
        if (hasAdminClaim) {
          const adminDoc = await getDoc(doc(db, 'admins', firebaseUser.uid));
          setIsAdmin(adminDoc.exists());
        } else {
          setIsAdmin(false);
        }
      } catch {
        setIsAdmin(false);
      }

      // Live listener for customer profile
      unsubProfile = onSnapshot(
        doc(db, 'customers', firebaseUser.uid),
        (snap) => {
          setProfile(snap.exists() ? { id: snap.id, ...snap.data() } : null);
        },
        () => setProfile(null)
      );

      // Live listener for loyalty progress
      unsubLoyalty = onSnapshot(
        doc(db, 'loyalty', firebaseUser.uid),
        (snap) => {
          setLoyalty(
            snap.exists()
              ? { id: snap.id, ...snap.data() }
              : {
                  customerId: firebaseUser.uid,
                  completedBookings: 0,
                  totalCompletedAllTime: 0,
                  totalRewardsEarned: 0,
                  totalRewardsRedeemed: 0,
                  rewardEligible: false,
                  rewardStatus: 'in_progress',
                }
          );
          setLoading(false);
        },
        () => {
          setLoyalty(null);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubLoyalty) unsubLoyalty();
    };
  }, []);

  const logout = async () => {
    if (auth) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setProfile(null);
    setLoyalty(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loyalty,
        isAdmin,
        loading,
        isFirebaseConfigured,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
