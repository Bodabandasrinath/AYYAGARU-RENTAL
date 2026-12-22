import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, onSnapshot, query, serverTimestamp, updateDoc, where } from 'firebase/firestore';
import {
  User,
  Upload,
  ShieldCheck,
  FileText,
  CreditCard,
  Loader2,
  Eye,
  AlertTriangle,
  Gift,
  Camera,
  CalendarDays,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { db, getFriendlyFirebaseError, isFirebaseConfigured } from '../firebase/config';
import { callGetSignedDocumentUrl, uploadPrivateCustomerDoc } from '../firebase/services';
import StatusBadge from '../components/StatusBadge';
import LoyaltyCard from '../components/LoyaltyCard';
import { INDIAN_PHONE_REGEX, formatDateTime, normalizeIndianPhone } from '../utils/constants';

export default function ProfilePage() {
  const { user, profile, loyalty } = useAuth();
  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [phoneInput, setPhoneInput] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(Boolean(profile?.consentAccepted));
  const [savingName, setSavingName] = useState(false);
  const [uploadingField, setUploadingField] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [rewardHistory, setRewardHistory] = useState([]);

  const hasSavedPhone = Boolean(profile?.phoneNumber || user?.phoneNumber);

  useEffect(() => {
    if (profile?.fullName !== undefined) setFullName(profile.fullName || '');
    if (profile?.rawPhone) setPhoneInput(profile.rawPhone);
    if (profile?.consentAccepted) setConsentAccepted(true);
  }, [profile]);

  // Fetch short-lived signed URL for profile photo (never public!)
  useEffect(() => {
    let active = true;
    async function loadAvatar() {
      if (!profile?.profilePhotoPath) {
        setAvatarUrl('');
        return;
      }
      try {
        const url = await callGetSignedDocumentUrl(profile.profilePhotoPath);
        if (active) setAvatarUrl(url);
      } catch {
        if (active) setAvatarUrl('');
      }
    }
    loadAvatar();
    return () => {
      active = false;
    };
  }, [profile?.profilePhotoPath]);

  // Live loyalty reward history
  useEffect(() => {
    if (!isFirebaseConfigured || !db || !user) return;
    const q = query(collection(db, 'rewardHistory'), where('customerId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (b.earnedAt?.toMillis?.() || 0) - (a.earnedAt?.toMillis?.() || 0));
        setRewardHistory(list);
      },
      (err) => {
        console.error('Reward history listener error:', err);
        toast.error(getFriendlyFirebaseError(err, 'Unable to load loyalty history.'));
      }
    );
    return () => unsub();
  }, [user]);

  const handleSaveName = async (e) => {
    e.preventDefault();
    if (!isFirebaseConfigured || !db) {
      toast.error('Firebase is not configured yet.');
      return;
    }
    if (!user || fullName.trim().length < 2) {
      toast.error('Please enter your full name (at least 2 characters).');
      return;
    }
    setSavingName(true);
    try {
      const updates = {
        fullName: fullName.trim(),
        updatedAt: serverTimestamp(),
      };
      if (!hasSavedPhone && phoneInput.trim()) {
        const cleanPhone = normalizeIndianPhone(phoneInput);
        if (!INDIAN_PHONE_REGEX.test(cleanPhone)) {
          toast.error('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
          setSavingName(false);
          return;
        }
        updates.phoneNumber = `+91${cleanPhone}`;
        updates.rawPhone = cleanPhone;
      }
      await updateDoc(doc(db, 'customers', user.uid), updates);
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(getFriendlyFirebaseError(err, 'Could not update profile.'));
    } finally {
      setSavingName(false);
    }
  };

  const handleFileUpload = async (docType, dbField, file, inputEl = null) => {
    if (inputEl) inputEl.value = '';
    if (!user || !file) return;
    if (!isFirebaseConfigured || !db) {
      toast.error('Firebase is not configured yet.');
      return;
    }
    if ((docType === 'id-proof' || docType === 'college-id') && !consentAccepted) {
      toast.error('Please accept the personal document consent checkbox first.');
      return;
    }
    if (
      (docType === 'id-proof' || docType === 'college-id') &&
      profile?.documentStatus === 'Approved'
    ) {
      const ok = window.confirm(
        'Replacing an approved identity document will reset your status to Pending for admin re-verification. Continue?'
      );
      if (!ok) return;
    }

    setUploadingField(docType);
    try {
      const storagePath = await uploadPrivateCustomerDoc(user.uid, docType, file);

      const updates = {
        [dbField]: storagePath,
        updatedAt: serverTimestamp(),
      };
      if (docType !== 'profile-photo') {
        updates.consentAccepted = true;
        updates.consentTimestamp = serverTimestamp();
        updates.documentStatus = 'Pending';
        updates.rejectionReason = '';
      }

      await updateDoc(doc(db, 'customers', user.uid), updates);
      toast.success(
        docType === 'profile-photo'
          ? 'Profile photo uploaded securely!'
          : 'Document uploaded securely! Submitted for admin verification.'
      );
    } catch (err) {
      toast.error(getFriendlyFirebaseError(err, 'Upload failed.'));
    } finally {
      setUploadingField('');
    }
  };

  const handleViewPrivateDoc = async (path) => {
    if (!path) return;
    try {
      const signedUrl = await callGetSignedDocumentUrl(path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      toast.error(getFriendlyFirebaseError(err, 'Unable to generate secure preview link.'));
    }
  };

  const docStatus = profile?.documentStatus || 'Not Uploaded';

  return (
    <div className="bg-navy-50/50 py-10 sm:py-14">
      <div className="mx-auto max-w-6xl space-y-8 px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="section-badge">
              <User className="h-3.5 w-3.5" />
              Customer Dashboard
            </span>
            <h1 className="mt-2 font-display text-3xl font-extrabold text-navy-900">My Profile</h1>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/bookings" className="btn-outline-navy py-2.5 text-xs">
              <CalendarDays className="h-4 w-4" />
              My Bookings
            </Link>
            <Link to="/book" className="btn-primary py-2.5 text-xs">
              Book Your Activa
            </Link>
          </div>
        </div>

        {/* Profile Overview & Document Upload Grid */}
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Profile Card */}
          <div className="space-y-6 lg:col-span-5">
            <div className="card-surface overflow-hidden">
              <div className="bg-navy-900 px-6 pb-12 pt-8 text-center text-white">
                <div className="relative mx-auto h-28 w-28">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Profile"
                      className="h-28 w-28 rounded-full border-4 border-brandYellow-400 object-cover shadow-lg"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-brandYellow-400 bg-navy-800 text-brandYellow-400">
                      <User className="h-12 w-12" />
                    </div>
                  )}
                  <label
                    className="absolute bottom-0 right-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-brandYellow-400 text-navy-900 shadow-lg transition hover:bg-brandYellow-300"
                    title="Upload Profile Photo"
                  >
                    {uploadingField === 'profile-photo' ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Camera className="h-4 w-4" />
                    )}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) =>
                        handleFileUpload(
                          'profile-photo',
                          'profilePhotoPath',
                          e.target.files?.[0],
                          e.target
                        )
                      }
                    />
                  </label>
                </div>
                <h2 className="mt-4 font-display text-xl font-extrabold">
                  {profile?.fullName || user?.displayName || 'Update Your Name'}
                </h2>
                <p className="text-sm text-navy-200">{profile?.email || user?.email}</p>
                <p className="text-xs text-navy-300">{profile?.phoneNumber || user?.phoneNumber}</p>
                <div className="mt-3">
                  <StatusBadge status={docStatus} />
                </div>
              </div>

              <form onSubmit={handleSaveName} className="space-y-4 p-6">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-navy-700">
                    {hasSavedPhone ? 'Verified Phone Number' : 'Mobile Number'}
                  </label>
                  {hasSavedPhone ? (
                    <input
                      type="text"
                      disabled
                      value={profile?.phoneNumber || user?.phoneNumber || ''}
                      className="input-field bg-navy-50 text-navy-600"
                    />
                  ) : (
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(normalizeIndianPhone(e.target.value))}
                      placeholder="10-digit Indian mobile number"
                      maxLength={10}
                      className="input-field"
                    />
                  )}
                </div>
                <button type="submit" disabled={savingName} className="btn-navy w-full py-3">
                  {savingName ? 'Saving...' : 'Save Profile Changes'}
                </button>
              </form>
            </div>
          </div>

          {/* Right: Secure Document Verification */}
          <div className="space-y-6 lg:col-span-7">
            <div className="card-surface p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-navy-900">
                    Identity & College Verification
                  </h2>
                  <p className="mt-1 text-xs text-navy-500">
                    Stored privately in Firebase Storage — never exposed through public URLs.
                  </p>
                </div>
                <StatusBadge status={docStatus} />
              </div>

              {docStatus === 'Rejected' && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div>
                    <div className="font-bold">Documents Rejected — Please Re-Upload</div>
                    <p className="mt-0.5 text-xs">
                      {profile?.rejectionReason ||
                        'Please upload clearer copies of your ID Proof and College ID Card.'}
                    </p>
                  </div>
                </div>
              )}

              {docStatus === 'Approved' && (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  Your documents are approved! You can now book any available ACTIVA scooter.
                </div>
              )}

              {/* Explicit Consent Checkbox */}
              <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-2xl border border-navy-200 bg-navy-50 p-4 text-xs text-navy-700">
                <input
                  type="checkbox"
                  checked={consentAccepted}
                  onChange={(e) => setConsentAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded accent-navy-900"
                />
                <span>
                  <strong className="text-navy-900">Privacy Consent:</strong> I voluntarily consent
                  to AYYAGARU RENTAL collecting and storing my ID Proof and College ID Card solely
                  for identity verification prior to Activa rental bookings. I understand these
                  documents are stored privately and viewable only by authorized administrators.
                </span>
              </label>

              {/* Upload Cards */}
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                {/* ID Proof */}
                <div className="rounded-2xl border border-navy-200 bg-white p-5">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-900">
                    <FileText className="h-4 w-4 text-brandYellow-600" />
                    ID Proof (Aadhaar / DL)
                  </div>
                  <p className="mt-1 text-xs text-navy-500">JPG, PNG, WebP or PDF (Max 5 MB)</p>
                  <div className="mt-4 flex flex-col gap-2">
                    <label className="btn-navy cursor-pointer py-2.5 text-xs">
                      {uploadingField === 'id-proof' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          {profile?.idProofPath ? 'Replace ID Proof' : 'Upload ID Proof'}
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload('id-proof', 'idProofPath', e.target.files?.[0], e.target)
                        }
                      />
                    </label>
                    {profile?.idProofPath && (
                      <button
                        type="button"
                        onClick={() => handleViewPrivateDoc(profile.idProofPath)}
                        className="btn-outline-navy py-2 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Private Copy
                      </button>
                    )}
                  </div>
                </div>

                {/* College ID */}
                <div className="rounded-2xl border border-navy-200 bg-white p-5">
                  <div className="flex items-center gap-2 font-display text-sm font-extrabold text-navy-900">
                    <CreditCard className="h-4 w-4 text-brandYellow-600" />
                    College ID Card
                  </div>
                  <p className="mt-1 text-xs text-navy-500">JPG, PNG, WebP or PDF (Max 5 MB)</p>
                  <div className="mt-4 flex flex-col gap-2">
                    <label className="btn-navy cursor-pointer py-2.5 text-xs">
                      {uploadingField === 'college-id' ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5" />
                          {profile?.collegeIdPath ? 'Replace College ID' : 'Upload College ID'}
                        </>
                      )}
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="hidden"
                        onChange={(e) =>
                          handleFileUpload(
                            'college-id',
                            'collegeIdPath',
                            e.target.files?.[0],
                            e.target
                          )
                        }
                      />
                    </label>
                    {profile?.collegeIdPath && (
                      <button
                        type="button"
                        onClick={() => handleViewPrivateDoc(profile.collegeIdPath)}
                        className="btn-outline-navy py-2 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Private Copy
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2 text-xs text-navy-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Protected by Firebase Storage Security Rules & 15-minute signed URLs.
              </div>
            </div>
          </div>
        </div>

        {/* Loyalty Rewards Section */}
        <section id="rewards" className="scroll-mt-24 space-y-6">
          <LoyaltyCard loyalty={loyalty} />

          <div className="card-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="flex items-center gap-2 font-display text-lg font-extrabold text-navy-900">
                <Gift className="h-5 w-5 text-brandYellow-500" />
                Loyalty History
              </h3>
              <div className="flex flex-wrap gap-3 text-xs font-bold text-navy-600">
                <span>All-Time Completed: {loyalty?.totalCompletedAllTime || 0}</span>
                <span>•</span>
                <span>Earned: {loyalty?.totalRewardsEarned || 0}</span>
                <span>•</span>
                <span>Redeemed: {loyalty?.totalRewardsRedeemed || 0}</span>
              </div>
            </div>

            {rewardHistory.length === 0 ? (
              <p className="mt-4 text-sm text-navy-500">
                No rewards earned yet. Complete 6 paid bookings to unlock your first +2 FREE HOURS
                reward!
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-navy-100 text-xs uppercase tracking-wider text-navy-500">
                      <th className="py-3 pr-4">Reward</th>
                      <th className="py-3 pr-4">Bonus Hours</th>
                      <th className="py-3 pr-4">Earned On</th>
                      <th className="py-3 pr-4">Redeemed Booking</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-navy-100">
                    {rewardHistory.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4 font-semibold text-navy-900">
                          {item.rewardType || '6+1 Loyalty Bonus'}
                        </td>
                        <td className="py-3 pr-4 font-bold text-emerald-700">
                          +{item.rewardFreeHours || 2} Hours FREE
                        </td>
                        <td className="py-3 pr-4 text-xs text-navy-600">
                          {formatDateTime(item.earnedAt)}
                        </td>
                        <td className="py-3 pr-4 font-mono text-xs text-navy-700">
                          {item.bookingId || '—'}
                        </td>
                        <td className="py-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
