/**
 * One-time Admin Bootstrap & Initial Firestore Seeder for AYYAGARU RENTAL
 *
 * USAGE (run locally with your downloaded Firebase serviceAccountKey.json — NEVER commit it!):
 *   set GOOGLE_APPLICATION_CREDENTIALS=path/to/serviceAccountKey.json
 *   set ADMIN_EMAIL=admin@ayyagarurental.com
 *   set ADMIN_PASSWORD=StrongPassword@123
 *   node functions/seed-admin.js
 */

'use strict';

const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
  });
}

const db = admin.firestore();
const auth = admin.auth();

const INITIAL_PACKAGES = [
  {
    packageId: 'pkg-1h',
    name: 'Package 1',
    duration: '1 Hour',
    durationHours: 1,
    durationMinutes: 60,
    freeTime: '30 Minutes FREE',
    freeMinutes: 30,
    totalDuration: '1 Hour 30 Minutes',
    price: 99,
    description: 'Ideal for quick campus errands, hostel runs, and short trips around Wagodia Road.',
    isPopular: false,
    sortOrder: 1,
    isActive: true,
  },
  {
    packageId: 'pkg-3h',
    name: 'Package 2',
    duration: '3 Hours',
    durationHours: 3,
    durationMinutes: 180,
    freeTime: '1 Hour FREE',
    freeMinutes: 60,
    totalDuration: '4 Hours',
    price: 249,
    description: 'Great for shopping, movie outings, café hops, or visiting friends across Vadodara.',
    isPopular: false,
    sortOrder: 2,
    isActive: true,
  },
  {
    packageId: 'pkg-6h',
    name: 'Package 3',
    duration: '6 Hours',
    durationHours: 6,
    durationMinutes: 360,
    freeTime: '2 Hours FREE',
    freeMinutes: 120,
    totalDuration: '8 Hours',
    price: 549,
    description: 'Half-day freedom for city explorations, coaching classes, or office commutes.',
    isPopular: false,
    sortOrder: 3,
    isActive: true,
  },
  {
    packageId: 'pkg-12h',
    name: 'Package 4',
    duration: '12 Hours',
    durationHours: 12,
    durationMinutes: 720,
    freeTime: '4 Hours FREE',
    freeMinutes: 240,
    totalDuration: '16 Hours',
    price: 999,
    description: 'Full-day convenience from morning to late night with unbeatable extra hours.',
    isPopular: false,
    sortOrder: 4,
    isActive: true,
  },
  {
    packageId: 'pkg-24h',
    name: 'Package 5',
    duration: '24 Hours',
    durationHours: 24,
    durationMinutes: 1440,
    freeTime: '8 Hours FREE',
    freeMinutes: 480,
    totalDuration: '32 Hours',
    price: 1399,
    description: 'Best value! Enjoy 32 full hours of ride freedom for weekend plans & overnight trips.',
    isPopular: true,
    sortOrder: 5,
    isActive: true,
  },
];

const INITIAL_BIKES = [
  {
    bikeId: 'activa-01',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Unit #1 — Side View',
    images: ['/images/activa-side.jpg', '/images/activa-front.jpg', '/images/activa-rear.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-02',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Unit #2 — Front View',
    images: ['/images/activa-front.jpg', '/images/activa-rear.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-03',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Unit #3 — Classic Navy',
    images: ['/images/activa-side.jpg', '/images/activa-rear.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-04',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Unit #4 — Rear View',
    images: ['/images/activa-rear.jpg', '/images/activa-front.jpg'],
    availabilityStatus: 'Available',
  },
];

async function run() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;

  console.log('1) Seeding 5 Special Opening Offer rental packages...');
  for (const pkg of INITIAL_PACKAGES) {
    await db
      .collection('rentalPackages')
      .doc(pkg.packageId)
      .set(
        {
          ...pkg,
          updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  }
  console.log('   Done seeding rentalPackages.');

  console.log('2) Seeding initial ACTIVA fleet...');
  for (const bike of INITIAL_BIKES) {
    await db
      .collection('bikes')
      .doc(bike.bikeId)
      .set(
        {
          ...bike,
          createdAt: admin.firestore.FieldValue.serverTimestamp(),
        },
        { merge: true }
      );
  }
  console.log('   Done seeding bikes.');

  if (email && password) {
    console.log(`3) Creating/Updating Admin account for ${email}...`);
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(email);
      console.log('   Existing Firebase Auth user found:', userRecord.uid);
    } catch {
      userRecord = await auth.createUser({
        email,
        password,
        displayName: 'AYYAGARU RENTAL Admin',
        emailVerified: true,
      });
      console.log('   Created new Firebase Auth user:', userRecord.uid);
    }

    await auth.setCustomUserClaims(userRecord.uid, { role: 'admin' });
    await db.collection('admins').doc(userRecord.uid).set(
      {
        adminId: userRecord.uid,
        email,
        role: 'admin',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
      },
      { merge: true }
    );
    console.log('   Admin custom claim & Firestore document set successfully!');
  } else {
    console.log('3) Skipped admin user creation (set ADMIN_EMAIL and ADMIN_PASSWORD to create admin).');
  }

  console.log('All done!');
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});
