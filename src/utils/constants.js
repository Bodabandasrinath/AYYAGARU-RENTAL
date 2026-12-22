export const BUSINESS = {
  name: 'AYYAGARU RENTAL',
  tagline: 'Your Ride, Your Freedom!',
  vehicleName: 'ACTIVA',
  category: 'Scooter',
  address: 'A1 Hostel, Wagodia Road, Near Parul University, Vadodara, Gujarat, India.',
  shortAddress: 'A1 Hostel, Wagodia Road, Near Parul University, Vadodara',
  phones: [
    { number: '9966389859', display: '+91 99663 89859', tel: 'tel:+919966389859', whatsapp: 'https://wa.me/919966389859' },
    { number: '8897830175', display: '+91 88978 30175', tel: 'tel:+918897830175', whatsapp: 'https://wa.me/918897830175' },
  ],
  mapsDirectionsUrl:
    'https://www.google.com/maps/dir/?api=1&destination=Parul+University+Wagodia+Road+Vadodara+Gujarat+India',
  mapsEmbedQuery: 'Parul+University+Wagodia+Road+Vadodara+Gujarat+India',
};

// EXACT 5 Special Opening Offer Rental Packages (never alter initial prices!)
export const DEFAULT_PACKAGES = [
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
    description: 'Perfect for quick hostel errands, campus runs, and short trips around Wagodia Road.',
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
    description: 'Ideal for café hops, shopping, movie outings, or meeting friends across Vadodara.',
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
    description: 'Half-day comfort for college schedules, coaching classes, or office commutes.',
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
    description: 'Full-day freedom from morning classes to late-evening city rides with bonus hours.',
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
    description: 'Most popular! Enjoy 32 full hours of ride freedom for weekend plans & overnight trips.',
    isPopular: true,
    sortOrder: 5,
    isActive: true,
  },
];

// Default public gallery preview fleet (replaced live by Firestore `bikes` once Firebase is configured)
// IMPORTANT: Vehicle name is strictly "ACTIVA" everywhere — never show different Activa models.
export const DEFAULT_BIKES = [
  {
    bikeId: 'activa-01',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Side View',
    images: ['/images/activa-side.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-02',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Front View',
    images: ['/images/activa-front.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-03',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Rear View',
    images: ['/images/activa-rear.jpg'],
    availabilityStatus: 'Available',
  },
  {
    bikeId: 'activa-04',
    vehicleName: 'ACTIVA',
    category: 'Scooter',
    label: 'Campus Ready',
    images: ['/images/activa-side.jpg', '/images/activa-front.jpg', '/images/activa-rear.jpg'],
    availabilityStatus: 'Available',
  },
];

export const INDIAN_PHONE_REGEX = /^[6-9][0-9]{9}$/;
export const STRONG_PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^_\-])[A-Za-z\d@$!%*?&#^_\-]{8,}$/;

export function formatINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function formatDateTime(ts) {
  if (!ts) return '—';
  const date = typeof ts.toDate === 'function' ? ts.toDate() : new Date(ts);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatDateOnly(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDurationMinutes(minutes) {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs > 0 && mins > 0) return `${hrs} Hr${hrs > 1 ? 's' : ''} ${mins} Mins`;
  if (hrs > 0) return `${hrs} Hour${hrs > 1 ? 's' : ''}`;
  return `${mins} Minutes`;
}

export function getStatusBadgeClasses(status) {
  switch (status) {
    case 'Available':
    case 'Approved':
    case 'Confirmed':
    case 'Completed':
    case 'eligible':
    case 'redeemed':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Pending':
    case 'in_progress':
    case 'earned':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'Booked':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'Rejected':
    case 'Cancelled':
    case 'Under Maintenance':
    case 'Unavailable':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}

export function normalizeIndianPhone(input) {
  const digits = String(input || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits.slice(0, 10);
}
