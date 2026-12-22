import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase/config';
import { DEFAULT_BIKES, DEFAULT_PACKAGES } from '../utils/constants';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [bikes, setBikes] = useState(DEFAULT_BIKES);
  const [packages, setPackages] = useState(DEFAULT_PACKAGES);
  const [dataLoading, setDataLoading] = useState(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      setDataLoading(false);
      return;
    }

    const unsubBikes = onSnapshot(
      collection(db, 'bikes'),
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...d.data(),
            bikeId: d.id,
            vehicleName: 'ACTIVA', // Enforce brand rule everywhere
          }));
          setBikes(list);
        } else {
          setBikes(DEFAULT_BIKES);
        }
        setDataLoading(false);
      },
      () => {
        setBikes(DEFAULT_BIKES);
        setDataLoading(false);
      }
    );

    const pkgQuery = query(collection(db, 'rentalPackages'), orderBy('sortOrder', 'asc'));
    const unsubPkgs = onSnapshot(
      pkgQuery,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => ({
            ...d.data(),
            packageId: d.id,
          }));
          setPackages(list);
        } else {
          setPackages(DEFAULT_PACKAGES);
        }
      },
      () => {
        setPackages(DEFAULT_PACKAGES);
      }
    );

    return () => {
      unsubBikes();
      unsubPkgs();
    };
  }, []);

  return (
    <DataContext.Provider value={{ bikes, packages, dataLoading }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
