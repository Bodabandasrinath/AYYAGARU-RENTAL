import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { CalendarDays, Clock, Gift, XCircle, Loader2, Bike, Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import { callCancelBooking } from '../firebase/services';
import { formatDateOnly, formatDurationMinutes, formatINR } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';

export default function MyBookingsPage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) {
      setLoading(false);
      return;
    }

    const q = query(collection(db, 'bookings'), where('customerId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setBookings(list);
        setLoadError('');
        setLoading(false);
      },
      (err) => {
        console.error('Bookings listener error:', err);
        setLoadError(getFriendlyFirebaseError(err, 'Unable to load your bookings.'));
        setLoading(false);
      }
    );

    return () => unsub();
  }, [user]);

  const sections = useMemo(() => {
    const now = Date.now();
    const upcoming = [];
    const active = [];
    const completed = [];
    const cancelled = [];

    for (const b of bookings) {
      if (b.bookingStatus === 'Completed') {
        completed.push(b);
      } else if (['Cancelled', 'Rejected'].includes(b.bookingStatus)) {
        cancelled.push(b);
      } else if (b.bookingStatus === 'Confirmed') {
        const startMs = b.rentalStartTime?.toMillis?.() || 0;
        const endMs = b.rentalEndTime?.toMillis?.() || 0;
        if (startMs <= now && endMs >= now) {
          active.push(b);
        } else {
          upcoming.push(b);
        }
      } else {
        upcoming.push(b);
      }
    }

    return [
      { key: 'upcoming', title: 'Upcoming Bookings', items: upcoming },
      { key: 'active', title: 'Active Rentals', items: active },
      { key: 'completed', title: 'Completed Bookings', items: completed },
      { key: 'cancelled', title: 'Cancelled Bookings', items: cancelled },
    ];
  }, [bookings]);

  const handleCancel = async (bookingId) => {
    const ok = window.confirm(
      'Are you sure you want to cancel this booking? Any applied loyalty reward will be restored automatically.'
    );
    if (!ok) return;

    setCancellingId(bookingId);
    try {
      await callCancelBooking({ bookingId, reason: 'Cancelled by customer from My Bookings' });
      toast.success('Booking cancelled successfully.');
    } catch (err) {
      toast.error(getFriendlyFirebaseError(err, 'Unable to cancel booking.'));
    } finally {
      setCancellingId('');
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-navy-900" />
      </div>
    );
  }

  return (
    <div className="bg-navy-50/50 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="section-badge">
              <CalendarDays className="h-3.5 w-3.5" />
              Booking History
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-navy-900">
              My Bookings
            </h1>
          </div>
          <Link to="/book" className="btn-primary py-2.5 text-xs">
            <Plus className="h-4 w-4" />
            New Booking
          </Link>
        </div>

        {loadError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
            {loadError}
          </div>
        )}

        {bookings.length === 0 ? (
          <div className="card-surface p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-navy-100 text-navy-600">
              <Bike className="h-8 w-8" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-navy-900">
              No bookings yet
            </h2>
            <p className="mt-1 text-sm text-navy-500">
              Book your first ACTIVA scooter today and start earning loyalty rewards!
            </p>
            <Link to="/book" className="btn-primary mt-6">
              Book Your Activa
            </Link>
          </div>
        ) : (
          sections.map((section) => (
            <section key={section.key} className="space-y-4">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl font-extrabold text-navy-900">
                  {section.title}
                </h2>
                <span className="rounded-full bg-navy-200/70 px-2.5 py-0.5 text-xs font-bold text-navy-800">
                  {section.items.length}
                </span>
              </div>

              {section.items.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-navy-200 bg-white/70 p-6 text-sm text-navy-500">
                  No {section.title.toLowerCase()}.
                </div>
              ) : (
                <div className="grid gap-4 md:grid-cols-2">
                  {section.items.map((b) => (
                    <div key={b.id} className="card-surface p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs font-bold text-navy-500">
                            {b.bookingId}
                          </div>
                          <h3 className="mt-0.5 font-display text-lg font-extrabold text-navy-900">
                            ACTIVA
                          </h3>
                        </div>
                        <StatusBadge status={b.bookingStatus} />
                      </div>

                      {b.rewardApplied && (
                        <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-brandYellow-100 px-3 py-1 text-xs font-bold text-navy-900">
                          <Gift className="h-3.5 w-3.5 text-amber-600" />
                          +{b.rewardFreeHours || 2} Hours FREE Reward Applied
                        </div>
                      )}

                      <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                        <div className="rounded-xl bg-navy-50 p-3">
                          <div className="text-navy-500">Package</div>
                          <div className="mt-0.5 font-bold text-navy-900">
                            {b.packageDurationText || b.packageLabel}
                          </div>
                        </div>
                        <div className="rounded-xl bg-navy-50 p-3">
                          <div className="text-navy-500">Amount</div>
                          <div className="mt-0.5 font-display text-sm font-extrabold text-navy-900">
                            {formatINR(b.totalAmount)}
                          </div>
                        </div>
                        <div className="rounded-xl bg-navy-50 p-3">
                          <div className="text-navy-500">Pickup</div>
                          <div className="mt-0.5 font-bold text-navy-900">
                            {formatDateOnly(b.pickupDate)} · {b.pickupTime}
                          </div>
                        </div>
                        <div className="rounded-xl bg-navy-50 p-3">
                          <div className="flex items-center gap-1 text-navy-500">
                            <Clock className="h-3 w-3" />
                            Total Duration
                          </div>
                          <div className="mt-0.5 font-bold text-navy-900">
                            {formatDurationMinutes(b.totalDurationMinutes || 0)}
                          </div>
                        </div>
                      </div>

                      {(b.cancellationReason || b.adminNote) && (
                        <div className="mt-3 rounded-xl bg-rose-50/70 px-3 py-2 text-xs text-rose-800">
                          <strong>Note:</strong> {b.adminNote || b.cancellationReason}
                        </div>
                      )}

                      {['Pending', 'Confirmed'].includes(b.bookingStatus) && (
                        <div className="mt-4 flex justify-end border-t border-navy-100 pt-3">
                          <button
                            type="button"
                            disabled={cancellingId === b.bookingId}
                            onClick={() => handleCancel(b.bookingId)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-4 py-1.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                          >
                            {cancellingId === b.bookingId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )}
                            Request Cancellation
                          </button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))
        )}
      </div>
    </div>
  );
}
