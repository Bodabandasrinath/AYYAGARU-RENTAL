import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, onSnapshot } from 'firebase/firestore';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  LayoutDashboard,
  Users,
  Bike,
  CalendarDays,
  Package,
  IndianRupee,
  Gift,
  MessageSquare,
  LogOut,
  Plus,
  Trash2,
  Eye,
  CheckCircle2,
  XCircle,
  Download,
  Upload,
  Loader2,
  Edit3,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import {
  callAdminCorrectLoyalty,
  callAdminUpdateBookingStatus,
  callGetSignedDocumentUrl,
  createBikeRecord,
  deleteBikeRecord,
  updateBikeRecord,
  updateCustomerDocStatus,
  updatePackageRecord,
  uploadBikePhoto,
} from '../firebase/services';
import { formatDateOnly, formatDateTime, formatINR } from '../utils/constants';
import StatusBadge from '../components/StatusBadge';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'bikes', label: 'ACTIVA Fleet', icon: Bike },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays },
  { id: 'packages', label: 'Packages', icon: Package },
  { id: 'revenue', label: 'Revenue', icon: IndianRupee },
  { id: 'loyalty', label: 'Loyalty', icon: Gift },
  { id: 'enquiries', label: 'Enquiries', icon: MessageSquare },
];

export default function AdminDashboardPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [customers, setCustomers] = useState([]);
  const [bikes, setBikes] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loyaltyRecords, setLoyaltyRecords] = useState([]);
  const [rewardHistory, setRewardHistory] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [busyId, setBusyId] = useState('');
  const [dataError, setDataError] = useState('');

  // Bike form state
  const [newBikeLabel, setNewBikeLabel] = useState('');
  const [newBikeStatus, setNewBikeStatus] = useState('Available');

  // Package edit state
  const [editingPkg, setEditingPkg] = useState(null);

  // Loyalty correction modal
  const [correctingLoyalty, setCorrectingLoyalty] = useState(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [correctEligible, setCorrectEligible] = useState(false);
  const [correctReason, setCorrectReason] = useState('');

  useEffect(() => {
    if (!isFirebaseConfigured || !db) return;

    const handleSnapErr = (label) => (err) => {
      console.error(`Admin ${label} listener error:`, err);
      setDataError(getFriendlyFirebaseError(err, `Failed to load ${label}.`));
    };

    const unsubs = [
      onSnapshot(
        collection(db, 'customers'),
        (s) => setCustomers(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        handleSnapErr('customers')
      ),
      onSnapshot(
        collection(db, 'bikes'),
        (s) => setBikes(s.docs.map((d) => ({ id: d.id, vehicleName: 'ACTIVA', ...d.data() }))),
        handleSnapErr('bikes')
      ),
      onSnapshot(
        collection(db, 'bookings'),
        (s) =>
          setBookings(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
          ),
        handleSnapErr('bookings')
      ),
      onSnapshot(
        collection(db, 'rentalPackages'),
        (s) =>
          setPackages(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
          ),
        handleSnapErr('packages')
      ),
      onSnapshot(
        collection(db, 'loyalty'),
        (s) => setLoyaltyRecords(s.docs.map((d) => ({ id: d.id, ...d.data() }))),
        handleSnapErr('loyalty')
      ),
      onSnapshot(
        collection(db, 'rewardHistory'),
        (s) =>
          setRewardHistory(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.earnedAt?.toMillis?.() || 0) - (a.earnedAt?.toMillis?.() || 0))
          ),
        handleSnapErr('reward history')
      ),
      onSnapshot(
        collection(db, 'enquiries'),
        (s) =>
          setEnquiries(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
          ),
        handleSnapErr('enquiries')
      ),
      onSnapshot(
        collection(db, 'loyaltyAuditLogs'),
        (s) =>
          setAuditLogs(
            s.docs
              .map((d) => ({ id: d.id, ...d.data() }))
              .sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0))
          ),
        handleSnapErr('audit logs')
      ),
    ];

    return () => unsubs.forEach((u) => u());
  }, []);

  const metrics = useMemo(() => {
    const completedBookings = bookings.filter((b) => b.bookingStatus === 'Completed');
    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;

    const getBookingTime = (b) => b.completedAt?.toMillis?.() || b.createdAt?.toMillis?.() || 0;

    const dailyRevenue = completedBookings
      .filter((b) => now - getBookingTime(b) <= dayMs)
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    const weeklyRevenue = completedBookings
      .filter((b) => now - getBookingTime(b) <= 7 * dayMs)
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    const monthlyRevenue = completedBookings
      .filter((b) => now - getBookingTime(b) <= 30 * dayMs)
      .reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);
    const totalRevenue = completedBookings.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

    const rewardsEarned = loyaltyRecords.reduce(
      (sum, l) => sum + Number(l.totalRewardsEarned || 0),
      0
    );
    const rewardsRedeemed = loyaltyRecords.reduce(
      (sum, l) => sum + Number(l.totalRewardsRedeemed || 0),
      0
    );

    return {
      totalCustomers: customers.length,
      totalBikes: bikes.length,
      availableBikes: bikes.filter((b) => b.availabilityStatus === 'Available').length,
      bookedBikes: bikes.filter((b) => b.availabilityStatus === 'Booked').length,
      pendingBookings: bookings.filter((b) => b.bookingStatus === 'Pending').length,
      confirmedBookings: bookings.filter((b) => b.bookingStatus === 'Confirmed').length,
      completedBookingsCount: completedBookings.length,
      dailyRevenue,
      weeklyRevenue,
      monthlyRevenue,
      totalRevenue,
      rewardsEarned,
      rewardsRedeemed,
    };
  }, [customers, bikes, bookings, loyaltyRecords]);

  const statusChartData = useMemo(
    () => [
      { status: 'Pending', count: bookings.filter((b) => b.bookingStatus === 'Pending').length },
      { status: 'Confirmed', count: bookings.filter((b) => b.bookingStatus === 'Confirmed').length },
      { status: 'Completed', count: bookings.filter((b) => b.bookingStatus === 'Completed').length },
      { status: 'Cancelled', count: bookings.filter((b) => b.bookingStatus === 'Cancelled').length },
      { status: 'Rejected', count: bookings.filter((b) => b.bookingStatus === 'Rejected').length },
    ],
    [bookings]
  );

  const revenueChartData = useMemo(() => {
    const map = {};
    bookings
      .filter((b) => b.bookingStatus === 'Completed')
      .forEach((b) => {
        const key = b.pickupDate || 'Unknown';
        map[key] = (map[key] || 0) + Number(b.totalAmount || 0);
      });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, revenue]) => ({ date, revenue }));
  }, [bookings]);

  const customerMap = useMemo(() => {
    const m = {};
    customers.forEach((c) => {
      m[c.id] = c;
    });
    return m;
  }, [customers]);

  const handleViewDoc = async (path) => {
    if (!path) return toast.error('No document uploaded.');
    try {
      const url = await callGetSignedDocumentUrl(path);
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(err.message || 'Unable to view document.');
    }
  };

  const handleCustomerDocDecision = async (customerId, status) => {
    let reason = '';
    if (status === 'Rejected') {
      reason = window.prompt('Enter rejection reason for customer:') || 'Document unclear. Please re-upload.';
    }
    setBusyId(customerId);
    try {
      await updateCustomerDocStatus(customerId, status, reason);
      toast.success(`Customer documents marked as ${status}.`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    } finally {
      setBusyId('');
    }
  };

  const handleBookingStatus = async (bookingId, newStatus) => {
    setBusyId(bookingId);
    try {
      const res = await callAdminUpdateBookingStatus({ bookingId, newStatus });
      if (res.rewardUnlocked) {
        toast.success('Booking completed! Customer just unlocked +2 FREE HOURS reward! 🎉');
      } else {
        toast.success(`Booking updated to ${newStatus}.`);
      }
    } catch (err) {
      toast.error(err.message || 'Unable to update booking.');
    } finally {
      setBusyId('');
    }
  };

  const handleAddBike = async (e) => {
    e.preventDefault();
    try {
      await createBikeRecord({
        label: newBikeLabel.trim() || `ACTIVA Unit`,
        availabilityStatus: newBikeStatus,
        images: ['/images/activa-side.jpg'],
      });
      setNewBikeLabel('');
      toast.success('New ACTIVA added to fleet.');
    } catch (err) {
      toast.error(err.message || 'Could not add ACTIVA.');
    }
  };

  const handleUploadBikeImage = async (bike, file) => {
    if (!file) return;
    setBusyId(bike.id);
    try {
      const { url } = await uploadBikePhoto(bike.id, file);
      const nextImages = [...(bike.images || []), url];
      await updateBikeRecord(bike.id, { images: nextImages });
      toast.success('Photo added to ACTIVA gallery.');
    } catch (err) {
      toast.error(err.message || 'Photo upload failed.');
    } finally {
      setBusyId('');
    }
  };

  const handleSavePackage = async (e) => {
    e.preventDefault();
    if (!editingPkg) return;
    try {
      await updatePackageRecord(editingPkg.id, {
        price: Number(editingPkg.price),
        description: editingPkg.description,
        isActive: Boolean(editingPkg.isActive),
      });
      toast.success('Package updated.');
      setEditingPkg(null);
    } catch (err) {
      toast.error(err.message || 'Failed to update package.');
    }
  };

  const handleSaveLoyaltyCorrection = async (e) => {
    e.preventDefault();
    if (!correctingLoyalty) return;
    try {
      await callAdminCorrectLoyalty({
        customerId: correctingLoyalty.id,
        completedBookings: Number(correctCount),
        rewardEligible: correctEligible,
        reason: correctReason,
      });
      toast.success('Loyalty updated & audit log recorded.');
      setCorrectingLoyalty(null);
      setCorrectReason('');
    } catch (err) {
      toast.error(err.message || 'Failed to update loyalty.');
    }
  };

  const exportRevenueCsv = () => {
    const header = ['Booking ID', 'Customer', 'Phone', 'Package', 'Pickup Date', 'Amount (INR)', 'Reward Free Hrs', 'Status'];
    const rows = bookings.map((b) => [
      b.bookingId,
      `"${(b.customerName || '').replace(/"/g, '""')}"`,
      b.phoneNumber || '',
      `"${(b.packageDurationText || '').replace(/"/g, '""')}"`,
      b.pickupDate || '',
      b.totalAmount || 0,
      b.rewardFreeHours || 0,
      b.bookingStatus,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ayyagaru-rental-report-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const overviewCards = [
    { label: 'Total Customers', value: metrics.totalCustomers, accent: 'bg-navy-900 text-brandYellow-400' },
    { label: 'Total ACTIVA Scooters', value: metrics.totalBikes, accent: 'bg-sky-50 text-sky-700' },
    { label: 'Available Scooters', value: metrics.availableBikes, accent: 'bg-emerald-50 text-emerald-700' },
    { label: 'Booked Scooters', value: metrics.bookedBikes, accent: 'bg-blue-50 text-blue-700' },
    { label: 'Pending Bookings', value: metrics.pendingBookings, accent: 'bg-amber-50 text-amber-700' },
    { label: 'Confirmed Bookings', value: metrics.confirmedBookings, accent: 'bg-indigo-50 text-indigo-700' },
    { label: 'Completed Bookings', value: metrics.completedBookingsCount, accent: 'bg-emerald-50 text-emerald-700' },
    { label: 'Total Revenue', value: formatINR(metrics.totalRevenue), accent: 'bg-brandYellow-100 text-navy-900' },
    { label: 'Rewards Earned', value: metrics.rewardsEarned, accent: 'bg-purple-50 text-purple-700' },
    { label: 'Rewards Redeemed', value: metrics.rewardsRedeemed, accent: 'bg-pink-50 text-pink-700' },
  ];

  return (
    <div className="flex min-h-screen bg-navy-50/70">
      {/* Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-navy-950 text-white lg:flex">
        <div className="border-b border-white/10 p-6">
          <Link to="/" className="font-display text-lg font-extrabold">
            AYYAGARU <span className="text-brandYellow-400">RENTAL</span>
          </Link>
          <div className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-navy-400">
            Admin Command Center
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-4">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                activeTab === id
                  ? 'bg-brandYellow-400 text-navy-900 shadow-lg'
                  : 'text-navy-200 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/15"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-x-hidden">
        {/* Mobile Tab Bar */}
        <div className="sticky top-0 z-30 border-b border-navy-200 bg-white px-4 py-3 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-display text-xl font-extrabold text-navy-900">
                {TABS.find((t) => t.id === activeTab)?.label} Management
              </h1>
              <p className="text-xs text-navy-500">AYYAGARU RENTAL · Live Firestore Admin</p>
            </div>
            <button type="button" onClick={handleLogout} className="btn-outline-navy py-2 text-xs lg:hidden">
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {TABS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold ${
                  activeTab === id ? 'bg-navy-900 text-brandYellow-400' : 'bg-navy-100 text-navy-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-6 lg:p-8">
          {dataError && (
            <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
              {dataError}
            </div>
          )}
          {/* ============ OVERVIEW ============ */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
                {overviewCards.map((c) => (
                  <div key={c.label} className="card-surface p-5">
                    <div className="text-xs font-bold text-navy-500">{c.label}</div>
                    <div className={`mt-2 inline-block rounded-xl px-3 py-1 font-display text-2xl font-extrabold ${c.accent}`}>
                      {c.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h3 className="font-display text-lg font-extrabold text-navy-900">
                    Booking Status Breakdown
                  </h3>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={statusChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0B192C" radius={[8, 8, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h3 className="font-display text-lg font-extrabold text-navy-900">
                    Completed Revenue Trend
                  </h3>
                  <div className="mt-4 h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={revenueChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 12 }} />
                        <Tooltip formatter={(val) => formatINR(val)} />
                        <Area
                          type="monotone"
                          dataKey="revenue"
                          stroke="#EAB308"
                          fill="#FEF08A"
                          strokeWidth={3}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============ CUSTOMERS ============ */}
          {activeTab === 'customers' && (
            <div className="card-surface overflow-x-auto p-6">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-xs uppercase tracking-wider text-navy-500">
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Phone</th>
                    <th className="py-3 pr-4">Private Documents</th>
                    <th className="py-3 pr-4">Status</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {customers.map((c) => (
                    <tr key={c.id}>
                      <td className="py-4 pr-4 font-bold text-navy-900">{c.fullName || 'Unnamed'}</td>
                      <td className="py-4 pr-4 text-navy-700">{c.phoneNumber}</td>
                      <td className="py-4 pr-4">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleViewDoc(c.profilePhotoPath)}
                            disabled={!c.profilePhotoPath}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy-100 px-2.5 py-1 text-xs font-semibold text-navy-800 disabled:opacity-40"
                          >
                            <Eye className="h-3 w-3" /> Photo
                          </button>
                          <button
                            type="button"
                            onClick={() => handleViewDoc(c.idProofPath)}
                            disabled={!c.idProofPath}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy-100 px-2.5 py-1 text-xs font-semibold text-navy-800 disabled:opacity-40"
                          >
                            <Eye className="h-3 w-3" /> ID Proof
                          </button>
                          <button
                            type="button"
                            onClick={() => handleViewDoc(c.collegeIdPath)}
                            disabled={!c.collegeIdPath}
                            className="inline-flex items-center gap-1 rounded-lg bg-navy-100 px-2.5 py-1 text-xs font-semibold text-navy-800 disabled:opacity-40"
                          >
                            <Eye className="h-3 w-3" /> College ID
                          </button>
                        </div>
                      </td>
                      <td className="py-4 pr-4">
                        <StatusBadge status={c.documentStatus || 'Not Uploaded'} />
                      </td>
                      <td className="py-4">
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleCustomerDocDecision(c.id, 'Approved')}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-500"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            disabled={busyId === c.id}
                            onClick={() => handleCustomerDocDecision(c.id, 'Rejected')}
                            className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {customers.length === 0 && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-navy-500">
                        No registered customers yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ============ BIKES ============ */}
          {activeTab === 'bikes' && (
            <div className="space-y-6">
              <form onSubmit={handleAddBike} className="card-surface flex flex-wrap items-end gap-4 p-6">
                <div className="flex-1 min-w-[200px]">
                  <label className="mb-1 block text-xs font-bold uppercase text-navy-600">
                    Internal Label (Vehicle name stays ACTIVA)
                  </label>
                  <input
                    type="text"
                    value={newBikeLabel}
                    onChange={(e) => setNewBikeLabel(e.target.value)}
                    placeholder="e.g., Unit #5 — Navy"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase text-navy-600">
                    Status
                  </label>
                  <select
                    value={newBikeStatus}
                    onChange={(e) => setNewBikeStatus(e.target.value)}
                    className="input-field"
                  >
                    <option value="Available">Available</option>
                    <option value="Booked">Booked</option>
                    <option value="Unavailable">Unavailable</option>
                    <option value="Under Maintenance">Under Maintenance</option>
                  </select>
                </div>
                <button type="submit" className="btn-primary py-3">
                  <Plus className="h-4 w-4" /> Add ACTIVA
                </button>
              </form>

              <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                {bikes.map((bike) => (
                  <div key={bike.id} className="card-surface overflow-hidden">
                    <img
                      src={bike.images?.[0] || '/images/activa-side.jpg'}
                      alt="ACTIVA"
                      className="h-44 w-full object-cover"
                    />
                    <div className="space-y-3 p-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-display text-lg font-extrabold text-navy-900">ACTIVA</div>
                          <div className="text-xs text-navy-500">{bike.label || bike.id}</div>
                        </div>
                        <StatusBadge status={bike.availabilityStatus || 'Available'} />
                      </div>

                      <select
                        value={bike.availabilityStatus || 'Available'}
                        onChange={async (e) => {
                          try {
                            await updateBikeRecord(bike.id, { availabilityStatus: e.target.value });
                            toast.success('Availability updated.');
                          } catch (err) {
                            toast.error(getFriendlyFirebaseError(err, 'Failed to update status.'));
                          }
                        }}
                        className="input-field py-2 text-xs"
                      >
                        <option value="Available">Available</option>
                        <option value="Booked">Booked</option>
                        <option value="Unavailable">Unavailable</option>
                        <option value="Under Maintenance">Under Maintenance</option>
                      </select>

                      <div className="flex items-center gap-2">
                        <label className="btn-navy flex-1 cursor-pointer py-2 text-xs">
                          {busyId === bike.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          Upload Photo
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleUploadBikeImage(bike, e.target.files?.[0])}
                          />
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm('Delete this ACTIVA record?')) return;
                            try {
                              await deleteBikeRecord(bike.id);
                              toast.success('ACTIVA record deleted.');
                            } catch (err) {
                              toast.error(getFriendlyFirebaseError(err, 'Failed to delete record.'));
                            }
                          }}
                          className="rounded-full border border-rose-200 bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============ BOOKINGS ============ */}
          {activeTab === 'bookings' && (
            <div className="card-surface overflow-x-auto p-6">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-navy-100 text-xs uppercase tracking-wider text-navy-500">
                    <th className="py-3 pr-3">Booking ID</th>
                    <th className="py-3 pr-3">Customer</th>
                    <th className="py-3 pr-3">Package</th>
                    <th className="py-3 pr-3">Pickup</th>
                    <th className="py-3 pr-3">Amount</th>
                    <th className="py-3 pr-3">Reward</th>
                    <th className="py-3 pr-3">Status</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-navy-100">
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-3 font-mono text-xs font-bold">{b.bookingId}</td>
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-navy-900">{b.customerName}</div>
                        <div className="text-xs text-navy-500">{b.phoneNumber}</div>
                      </td>
                      <td className="py-3 pr-3 text-xs">{b.packageDurationText}</td>
                      <td className="py-3 pr-3 text-xs">
                        {formatDateOnly(b.pickupDate)} · {b.pickupTime}
                      </td>
                      <td className="py-3 pr-3 font-bold">{formatINR(b.totalAmount)}</td>
                      <td className="py-3 pr-3 text-xs font-bold text-amber-700">
                        {b.rewardApplied ? `+${b.rewardFreeHours || 2}h FREE` : '—'}
                      </td>
                      <td className="py-3 pr-3">
                        <StatusBadge status={b.bookingStatus} />
                      </td>
                      <td className="py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {b.bookingStatus === 'Pending' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === b.bookingId}
                                onClick={() => handleBookingStatus(b.bookingId, 'Confirmed')}
                                className="rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === b.bookingId}
                                onClick={() => handleBookingStatus(b.bookingId, 'Rejected')}
                                className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {b.bookingStatus === 'Confirmed' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === b.bookingId}
                                onClick={() => handleBookingStatus(b.bookingId, 'Completed')}
                                className="rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Complete (+1 Loyalty)
                              </button>
                              <button
                                type="button"
                                disabled={busyId === b.bookingId}
                                onClick={() => handleBookingStatus(b.bookingId, 'Cancelled')}
                                className="rounded-full bg-slate-600 px-3 py-1 text-[11px] font-bold text-white"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-navy-500">
                        No bookings recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* ============ PACKAGES ============ */}
          {activeTab === 'packages' && (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {packages.map((pkg) => (
                <div key={pkg.id} className="card-surface flex flex-col p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-xs font-bold uppercase text-navy-400">{pkg.name}</div>
                      <div className="font-display text-2xl font-extrabold text-navy-900">
                        {pkg.duration}
                      </div>
                      <div className="text-xs font-bold text-emerald-700">+ {pkg.freeTime}</div>
                    </div>
                    <StatusBadge status={pkg.isActive ? 'Available' : 'Unavailable'} />
                  </div>
                  <div className="mt-4 font-display text-3xl font-extrabold text-navy-900">
                    {formatINR(pkg.price)}
                  </div>
                  <p className="mt-2 text-xs text-navy-600">{pkg.description}</p>
                  <button
                    type="button"
                    onClick={() => setEditingPkg({ ...pkg })}
                    className="btn-outline-navy mt-5 py-2 text-xs"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Edit Package
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* ============ REVENUE ============ */}
          {activeTab === 'revenue' && (
            <div className="space-y-6">
              <div className="flex justify-end">
                <button type="button" onClick={exportRevenueCsv} className="btn-primary py-2.5 text-xs">
                  <Download className="h-4 w-4" /> Export CSV Report
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="card-surface p-6">
                  <div className="text-xs font-bold text-navy-500">Daily Revenue (24h)</div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-navy-900">
                    {formatINR(metrics.dailyRevenue)}
                  </div>
                </div>
                <div className="card-surface p-6">
                  <div className="text-xs font-bold text-navy-500">Weekly Revenue (7d)</div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-navy-900">
                    {formatINR(metrics.weeklyRevenue)}
                  </div>
                </div>
                <div className="card-surface p-6">
                  <div className="text-xs font-bold text-navy-500">Monthly Revenue (30d)</div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-navy-900">
                    {formatINR(metrics.monthlyRevenue)}
                  </div>
                </div>
                <div className="card-surface border-2 border-brandYellow-400 bg-navy-900 p-6 text-white">
                  <div className="text-xs font-bold text-brandYellow-300">Total Revenue</div>
                  <div className="mt-2 font-display text-3xl font-extrabold text-brandYellow-400">
                    {formatINR(metrics.totalRevenue)}
                  </div>
                </div>
              </div>
              <div className="card-surface p-6">
                <h3 className="font-display text-lg font-extrabold text-navy-900">
                  Daily Completed Revenue Chart
                </h3>
                <div className="mt-4 h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                      <YAxis tick={{ fontSize: 12 }} />
                      <Tooltip formatter={(val) => formatINR(val)} />
                      <Bar dataKey="revenue" fill="#EAB308" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {/* ============ LOYALTY ============ */}
          {activeTab === 'loyalty' && (
            <div className="space-y-6">
              <div className="card-surface overflow-x-auto p-6">
                <h3 className="mb-4 font-display text-lg font-extrabold text-navy-900">
                  Customer Loyalty Records (6+1 Program)
                </h3>
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-navy-100 text-xs uppercase tracking-wider text-navy-500">
                      <th className="py-3 pr-4">Customer</th>
                      <th className="py-3 pr-4">Progress</th>
                      <th className="py-3 pr-4">Earned</th>
                      <th className="py-3 pr-4">Redeemed</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Audit Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-100">
                    {loyaltyRecords.map((l) => {
                      const cust = customerMap[l.id];
                      return (
                        <tr key={l.id}>
                          <td className="py-3 pr-4">
                            <div className="font-bold text-navy-900">
                              {cust?.fullName || l.id}
                            </div>
                            <div className="text-xs text-navy-500">{cust?.phoneNumber || '—'}</div>
                          </td>
                          <td className="py-3 pr-4 font-bold">{l.completedBookings || 0}/6</td>
                          <td className="py-3 pr-4">{l.totalRewardsEarned || 0}</td>
                          <td className="py-3 pr-4">{l.totalRewardsRedeemed || 0}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={l.rewardEligible ? 'eligible' : 'in_progress'} />
                          </td>
                          <td className="py-3">
                            <button
                              type="button"
                              onClick={() => {
                                setCorrectingLoyalty(l);
                                setCorrectCount(l.completedBookings || 0);
                                setCorrectEligible(Boolean(l.rewardEligible));
                              }}
                              className="btn-outline-navy px-3 py-1 text-xs"
                            >
                              Correct w/ Audit
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h3 className="font-display text-base font-extrabold text-navy-900">
                    Reward History
                  </h3>
                  <div className="mt-3 space-y-2 text-xs">
                    {rewardHistory.slice(0, 15).map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-xl bg-navy-50 p-3">
                        <div>
                          <div className="font-bold text-navy-900">
                            {customerMap[r.customerId]?.fullName || r.customerId} · +{r.rewardFreeHours}h
                          </div>
                          <div className="text-navy-500">{formatDateTime(r.earnedAt)}</div>
                        </div>
                        <StatusBadge status={r.status} />
                      </div>
                    ))}
                    {rewardHistory.length === 0 && <p className="text-navy-500">No reward events yet.</p>}
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h3 className="font-display text-base font-extrabold text-navy-900">
                    Admin Correction Audit Trail
                  </h3>
                  <div className="mt-3 space-y-2 text-xs">
                    {auditLogs.slice(0, 15).map((log) => (
                      <div key={log.id} className="rounded-xl bg-amber-50 p-3">
                        <div className="font-bold text-navy-900">
                          {log.adminEmail}: {log.previousCount}/6 → {log.newCount}/6
                        </div>
                        <div className="text-navy-700">{log.reason}</div>
                        <div className="mt-1 text-[11px] text-navy-500">
                          {formatDateTime(log.createdAt)}
                        </div>
                      </div>
                    ))}
                    {auditLogs.length === 0 && <p className="text-navy-500">No manual corrections logged.</p>}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============ ENQUIRIES ============ */}
          {activeTab === 'enquiries' && (
            <div className="grid gap-4 md:grid-cols-2">
              {enquiries.map((enq) => (
                <div key={enq.id} className="card-surface p-5">
                  <div className="flex items-center justify-between">
                    <div className="font-display font-bold text-navy-900">{enq.customerName}</div>
                    <span className="text-xs text-navy-500">{formatDateTime(enq.createdAt)}</span>
                  </div>
                  <div className="mt-1 text-xs font-semibold text-navy-600">{enq.phoneNumber}</div>
                  <p className="mt-3 rounded-xl bg-navy-50 p-3 text-sm text-navy-700">{enq.message}</p>
                </div>
              ))}
              {enquiries.length === 0 && (
                <div className="card-surface p-8 text-center text-sm text-navy-500 md:col-span-2">
                  No contact enquiries received yet.
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Edit Package Modal */}
      {editingPkg && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4">
          <form onSubmit={handleSavePackage} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-display text-xl font-extrabold text-navy-900">
              Edit {editingPkg.duration} Package
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-700">Price (₹)</label>
              <input
                type="number"
                min={1}
                value={editingPkg.price}
                onChange={(e) => setEditingPkg({ ...editingPkg, price: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-700">Description</label>
              <textarea
                rows={3}
                value={editingPkg.description}
                onChange={(e) => setEditingPkg({ ...editingPkg, description: e.target.value })}
                className="input-field"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <input
                type="checkbox"
                checked={editingPkg.isActive}
                onChange={(e) => setEditingPkg({ ...editingPkg, isActive: e.target.checked })}
              />
              Package Active / Visible to Customers
            </label>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 py-2.5 text-xs">
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditingPkg(null)}
                className="btn-outline-navy flex-1 py-2.5 text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Loyalty Correction Modal */}
      {correctingLoyalty && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/75 p-4">
          <form onSubmit={handleSaveLoyaltyCorrection} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-display text-xl font-extrabold text-navy-900">
              Correct Loyalty Record
            </h3>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-700">
                Completed Bookings (0–6)
              </label>
              <input
                type="number"
                min={0}
                max={6}
                value={correctCount}
                onChange={(e) => setCorrectCount(e.target.value)}
                className="input-field"
              />
            </div>
            <label className="flex items-center gap-2 text-sm font-bold text-navy-900">
              <input
                type="checkbox"
                checked={correctEligible}
                onChange={(e) => setCorrectEligible(e.target.checked)}
              />
              Reward Eligible (+2 Hours FREE)
            </label>
            <div>
              <label className="mb-1 block text-xs font-bold text-navy-700">
                Mandatory Audit Reason
              </label>
              <textarea
                required
                minLength={5}
                rows={3}
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder="Explain why this record is being corrected..."
                className="input-field"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1 py-2.5 text-xs">
                Save & Log Audit
              </button>
              <button
                type="button"
                onClick={() => setCorrectingLoyalty(null)}
                className="btn-outline-navy flex-1 py-2.5 text-xs"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
