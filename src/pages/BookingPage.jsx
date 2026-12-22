import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Bike,
  Calendar,
  Clock,
  CheckCircle2,
  Gift,
  AlertTriangle,
  ArrowRight,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { getFriendlyFirebaseError } from '../firebase/config';
import { callCreateBooking } from '../firebase/services';
import { formatDurationMinutes, formatINR, formatDateOnly } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const { profile, loyalty } = useAuth();
  const { bikes, packages, dataLoading } = useData();

  const initialBikeId = searchParams.get('bikeId') || '';
  const initialPackageId = searchParams.get('packageId') || '';

  const activePackages = useMemo(() => packages.filter((p) => p.isActive !== false), [packages]);
  const availableBikes = useMemo(
    () =>
      bikes.filter(
        (b) =>
          b.availabilityStatus !== 'Under Maintenance' && b.availabilityStatus !== 'Unavailable'
      ),
    [bikes]
  );

  const todayStr = useMemo(() => {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  }, []);

  const [selectedBikeId, setSelectedBikeId] = useState(
    initialBikeId || availableBikes[0]?.bikeId || ''
  );
  const [selectedPackageId, setSelectedPackageId] = useState(
    initialPackageId || activePackages[0]?.packageId || ''
  );

  useEffect(() => {
    if (availableBikes.length && !availableBikes.some((b) => b.bikeId === selectedBikeId)) {
      setSelectedBikeId(availableBikes[0].bikeId);
    }
  }, [availableBikes, selectedBikeId]);

  useEffect(() => {
    if (
      activePackages.length &&
      !activePackages.some((p) => p.packageId === selectedPackageId)
    ) {
      setSelectedPackageId(activePackages[0].packageId);
    }
  }, [activePackages, selectedPackageId]);
  const [pickupDate, setPickupDate] = useState(todayStr);
  const [pickupTime, setPickupTime] = useState('10:00');
  const [claimReward, setClaimReward] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState(null);

  const selectedBike = bikes.find((b) => b.bikeId === selectedBikeId);
  const selectedPkg = activePackages.find((p) => p.packageId === selectedPackageId);

  const rewardEligible =
    Boolean(loyalty?.rewardEligible) && loyalty?.rewardStatus === 'eligible';
  const rewardApplied = rewardEligible && claimReward;
  const rewardFreeHours = rewardApplied ? 2 : 0;

  const docsApproved = profile?.documentStatus === 'Approved';

  const summary = useMemo(() => {
    if (!selectedPkg || !pickupDate || !pickupTime) return null;
    const baseMinutes = Number(selectedPkg.durationMinutes || selectedPkg.durationHours * 60 || 60);
    const pkgFreeMinutes = Number(selectedPkg.freeMinutes || 0);
    const totalMinutes = baseMinutes + pkgFreeMinutes + rewardFreeHours * 60;
    const start = new Date(`${pickupDate}T${pickupTime}:00+05:30`);
    const end = Number.isNaN(start.getTime())
      ? null
      : new Date(start.getTime() + totalMinutes * 60 * 1000);
    return { baseMinutes, pkgFreeMinutes, totalMinutes, start, end };
  }, [selectedPkg, pickupDate, pickupTime, rewardFreeHours]);

  const handleConfirm = async () => {
    if (!docsApproved) {
      toast.error('Please upload and get your documents approved before booking.');
      return;
    }
    if (!selectedBikeId || !selectedPackageId || !pickupDate || !pickupTime) {
      toast.error('Please complete all booking steps.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await callCreateBooking({
        bikeId: selectedBikeId,
        packageId: selectedPackageId,
        pickupDate,
        pickupTime,
        claimReward: rewardApplied,
      });
      setConfirmedBooking(res.booking);
      toast.success(`Booking confirmed! ID: ${res.booking.bookingId}`);
    } catch (err) {
      toast.error(getFriendlyFirebaseError(err, 'Unable to complete booking.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (dataLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-900" />
      </div>
    );
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="card-surface overflow-hidden border-2 border-emerald-300">
          <div className="bg-navy-900 px-6 py-8 text-center text-white">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="mt-4 font-display text-3xl font-extrabold">Booking Request Submitted!</h1>
            <p className="mt-2 text-sm text-navy-200">
              Your unique Booking ID has been generated. Our team will confirm shortly.
            </p>
            <div className="mt-4 inline-block rounded-2xl border border-brandYellow-400/40 bg-brandYellow-400/15 px-6 py-2.5 font-mono text-xl font-extrabold tracking-wider text-brandYellow-300">
              {confirmedBooking.bookingId}
            </div>
          </div>

          <div className="space-y-4 p-6 sm:p-8">
            {confirmedBooking.rewardApplied && (
              <div className="flex items-center gap-3 rounded-xl border border-brandYellow-300 bg-brandYellow-50 p-4 text-sm font-bold text-navy-900">
                <Gift className="h-5 w-5 shrink-0 text-amber-600" />
                🎉 Loyalty Reward Applied! +2 FREE HOURS added to this booking.
              </div>
            )}
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Vehicle</div>
                <div className="font-bold text-navy-900">ACTIVA</div>
              </div>
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Status</div>
                <div className="mt-0.5">
                  <StatusBadge status={confirmedBooking.bookingStatus} />
                </div>
              </div>
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Package</div>
                <div className="font-bold text-navy-900">
                  {confirmedBooking.packageDurationText} (+ {confirmedBooking.packageFreeTimeText})
                </div>
              </div>
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Pickup</div>
                <div className="font-bold text-navy-900">
                  {formatDateOnly(confirmedBooking.pickupDate)} at {confirmedBooking.pickupTime}
                </div>
              </div>
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Total Rental Duration</div>
                <div className="font-bold text-navy-900">
                  {formatDurationMinutes(confirmedBooking.totalDurationMinutes)}
                </div>
              </div>
              <div className="rounded-xl bg-navy-50 p-3.5">
                <div className="text-xs text-navy-500">Total Amount</div>
                <div className="font-display text-lg font-extrabold text-navy-900">
                  {formatINR(confirmedBooking.totalAmount)}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <Link to="/bookings" className="btn-primary flex-1">
                View My Bookings
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/" className="btn-outline-navy flex-1">
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-navy-50/50 py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="section-badge">
            <Bike className="h-3.5 w-3.5" />
            Online Reservation
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-navy-900 sm:text-4xl">
            Book Your ACTIVA
          </h1>
          <p className="mt-2 text-sm text-navy-600">
            Select your Activa, package, and pickup slot. Overlap protection & loyalty rewards are
            applied automatically on our secure backend.
          </p>
        </div>

        {/* Document Verification Gate */}
        {!docsApproved && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 text-amber-950">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
              <div>
                <h3 className="font-display text-base font-bold">
                  Document Approval Required Before Booking
                </h3>
                <p className="mt-0.5 text-sm text-amber-800">
                  Current status:{' '}
                  <strong>{profile?.documentStatus || 'Not Uploaded'}</strong>. Please upload your
                  ID Proof and College ID Card in My Profile so our admin can approve your account.
                </p>
              </div>
            </div>
            <Link to="/profile" className="btn-navy py-2.5 text-xs">
              Go to My Profile
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* Reward Eligibility Banner */}
        {rewardEligible && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-brandYellow-400 bg-navy-900 p-5 text-white shadow-glow">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brandYellow-400 text-navy-900">
                <Gift className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brandYellow-300">
                  <Sparkles className="h-3.5 w-3.5" />
                  Loyalty Reward Unlocked
                </div>
                <h3 className="font-display text-lg font-extrabold">
                  🎉 Claim 2 HOURS FREE on this booking!
                </h3>
                <p className="text-xs text-navy-200">
                  Your 6 completed bookings earned +2 extra riding hours. Your counter resets to 0
                  after redemption.
                </p>
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white/10 px-4 py-2 text-sm font-bold">
              <input
                type="checkbox"
                checked={claimReward}
                onChange={(e) => setClaimReward(e.target.checked)}
                className="h-4 w-4 rounded accent-brandYellow-400"
              />
              Apply +2 FREE Hours
            </label>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Steps */}
          <div className="space-y-6 lg:col-span-8">
            {/* Step 1: Select Activa */}
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-extrabold text-navy-900">
                1. Select an Available ACTIVA
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {availableBikes.map((bike) => {
                  const selected = bike.bikeId === selectedBikeId;
                  const img = bike.images?.[0] || '/images/activa-side.jpg';
                  return (
                    <button
                      key={bike.bikeId}
                      type="button"
                      onClick={() => setSelectedBikeId(bike.bikeId)}
                      className={`flex items-center gap-4 rounded-2xl border-2 p-3 text-left transition ${
                        selected
                          ? 'border-brandYellow-400 bg-brandYellow-50/50 shadow-md'
                          : 'border-navy-100 bg-white hover:border-navy-300'
                      }`}
                    >
                      <img
                        src={img}
                        alt="ACTIVA"
                        className="h-16 w-20 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-extrabold text-navy-900">ACTIVA</span>
                          <StatusBadge status={bike.availabilityStatus || 'Available'} />
                        </div>
                        <div className="mt-1 text-xs text-navy-500">
                          {bike.label || 'Scooter'} · ID: {bike.bikeId}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
              {availableBikes.length === 0 && (
                <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
                  <AlertTriangle className="h-4 w-4" />
                  All Activa scooters are currently unavailable. Please check back soon.
                </div>
              )}
            </div>

            {/* Step 2: Select Rental Package */}
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-extrabold text-navy-900">
                2. Select Rental Package
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {activePackages.map((pkg) => {
                  const selected = pkg.packageId === selectedPackageId;
                  return (
                    <button
                      key={pkg.packageId}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.packageId)}
                      className={`relative rounded-2xl border-2 p-4 text-left transition ${
                        selected
                          ? 'border-brandYellow-400 bg-navy-900 text-white shadow-lg'
                          : 'border-navy-100 bg-white text-navy-900 hover:border-navy-300'
                      }`}
                    >
                      <div className="font-display text-lg font-extrabold">{pkg.duration}</div>
                      <div
                        className={`text-xs font-bold ${
                          selected ? 'text-brandYellow-300' : 'text-emerald-700'
                        }`}
                      >
                        + {pkg.freeTime}
                      </div>
                      <div
                        className={`mt-2 font-display text-2xl font-extrabold ${
                          selected ? 'text-brandYellow-400' : 'text-navy-900'
                        }`}
                      >
                        {formatINR(pkg.price)}
                      </div>
                      <div
                        className={`mt-1 text-[11px] ${
                          selected ? 'text-navy-200' : 'text-navy-500'
                        }`}
                      >
                        Total: {pkg.totalDuration}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 3: Pickup Date & Time */}
            <div className="card-surface p-6">
              <h2 className="font-display text-lg font-extrabold text-navy-900">
                3. Select Pickup Date & Time
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-700">
                    <Calendar className="h-3.5 w-3.5" />
                    Pickup Date
                  </label>
                  <input
                    type="date"
                    min={todayStr}
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy-700">
                    <Clock className="h-3.5 w-3.5" />
                    Pickup Time (IST)
                  </label>
                  <input
                    type="time"
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4">
            <div className="card-surface sticky top-24 border-2 border-navy-900 p-6">
              <h3 className="font-display text-xl font-extrabold text-navy-900">Booking Summary</h3>

              <div className="mt-5 space-y-3 border-b border-navy-100 pb-5 text-sm">
                <div className="flex justify-between">
                  <span className="text-navy-500">Customer</span>
                  <span className="font-semibold text-navy-900">
                    {profile?.fullName || 'Complete profile'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Vehicle</span>
                  <span className="font-bold text-navy-900">
                    ACTIVA ({selectedBike?.bikeId || '—'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Package</span>
                  <span className="font-semibold text-navy-900">
                    {selectedPkg?.duration || '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-navy-500">Opening Offer Free Time</span>
                  <span className="font-bold text-emerald-700">
                    + {selectedPkg?.freeTime || '—'}
                  </span>
                </div>
                {rewardApplied && (
                  <div className="flex justify-between rounded-lg bg-brandYellow-50 px-2.5 py-1.5 text-navy-900">
                    <span className="font-bold">🎁 Loyalty Reward</span>
                    <span className="font-extrabold text-amber-700">+ 2 Hours FREE</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-navy-500">Pickup</span>
                  <span className="font-semibold text-navy-900">
                    {formatDateOnly(pickupDate)} · {pickupTime}
                  </span>
                </div>
                {summary?.end && (
                  <div className="flex justify-between">
                    <span className="text-navy-500">Return By</span>
                    <span className="text-right font-semibold text-navy-900">
                      {summary.end.toLocaleString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-1">
                  <span className="font-bold text-navy-700">Total Riding Time</span>
                  <span className="font-extrabold text-navy-900">
                    {summary ? formatDurationMinutes(summary.totalMinutes) : '—'}
                  </span>
                </div>
              </div>

              <div className="flex items-baseline justify-between py-5">
                <span className="text-sm font-bold text-navy-700">Total Amount</span>
                <span className="font-display text-3xl font-extrabold text-navy-900">
                  {selectedPkg ? formatINR(selectedPkg.price) : '₹0'}
                </span>
              </div>

              <button
                type="button"
                disabled={submitting || !docsApproved || !availableBikes.length}
                onClick={handleConfirm}
                className="btn-primary w-full py-3.5 text-base"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Checking Availability...
                  </>
                ) : (
                  <>
                    Confirm Booking Request
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[11px] text-navy-500">
                Payment collected at pickup. Overlap check & reward redemption are atomically
                verified on Firebase Cloud Functions.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
