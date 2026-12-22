import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bike,
  ArrowRight,
  Phone,
  MessageCircle,
  BadgePercent,
  Smartphone,
  Headphones,
  MapPin,
  Clock,
  Gift,
  CheckCircle2,
  X,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { BUSINESS, formatINR } from '../utils/constants';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LoyaltyCard from '../components/LoyaltyCard';

export default function HomePage() {
  const { bikes, packages } = useData();
  const { loyalty, user } = useAuth();
  const [lightbox, setLightbox] = useState(null); // { images: [], index: 0, title: '' }

  const activePackages = packages.filter((p) => p.isActive !== false);

  const openGallery = (images, index = 0) => {
    setLightbox({ images, index });
  };

  const nextImage = () => {
    if (!lightbox) return;
    setLightbox((prev) => ({
      ...prev,
      index: (prev.index + 1) % prev.images.length,
    }));
  };

  const prevImage = () => {
    if (!lightbox) return;
    setLightbox((prev) => ({
      ...prev,
      index: (prev.index - 1 + prev.images.length) % prev.images.length,
    }));
  };

  const aboutFeatures = [
    {
      icon: BadgePercent,
      title: 'Affordable Rental Prices',
      desc: 'Student-friendly packages starting at just ₹99 with generous bonus free hours on every booking.',
    },
    {
      icon: Smartphone,
      title: 'Easy Online Booking',
      desc: 'Pick your date, time, and Activa in seconds with live availability checking and instant Booking ID.',
    },
    {
      icon: Headphones,
      title: 'Customer Support',
      desc: 'Quick call and WhatsApp assistance on two dedicated numbers whenever you need help on the road.',
    },
    {
      icon: MapPin,
      title: 'Convenient Location',
      desc: 'Located right at A1 Hostel, Wagodia Road, Near Parul University — easy pickup & drop-off.',
    },
  ];

  const allGalleryPhotos = [
    { src: '/images/activa-front.jpg', label: 'Front View' },
    { src: '/images/activa-side.jpg', label: 'Side View' },
    { src: '/images/activa-rear.jpg', label: 'Rear View' },
  ];

  return (
    <div className="bg-white">
      {/* ================= HERO SECTION ================= */}
      <section className="hero-grid-pattern relative overflow-hidden bg-navy-900 text-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8 lg:py-24">
          {/* Left Content */}
          <div className="space-y-6 lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-brandYellow-400/40 bg-brandYellow-400/15 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-brandYellow-300 shadow-lg shadow-brandYellow-400/10">
              <Sparkles className="h-3.5 w-3.5 animate-pulse" />
              SPECIAL OPENING OFFERS AVAILABLE!
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              HONDA <span className="text-brandYellow-400">ACTIVA</span> AVAILABLE FOR RENT
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-navy-200 sm:text-lg">
              Explore Vadodara with comfort and freedom. Affordable Activa rentals near Parul
              University.
            </p>

            {/* Primary CTAs */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/book" className="btn-primary px-7 py-3.5 text-base">
                <Bike className="h-5 w-5" />
                Book Your Activa
              </Link>
              <a href="#packages" className="btn-outline-light px-6 py-3.5 text-sm sm:text-base">
                Explore Packages
              </a>
              <Link
                to="/contact"
                className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold text-brandYellow-300 transition hover:bg-white/10"
              >
                <Phone className="h-4 w-4" />
                Contact Us
              </Link>
            </div>

            {/* Trust Stats */}
            <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-6">
              <div>
                <div className="font-display text-2xl font-extrabold text-brandYellow-400">₹99</div>
                <div className="text-xs text-navy-300">Starting Package</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-white">6 + 1</div>
                <div className="text-xs text-navy-300">2 Hrs Free Reward</div>
              </div>
              <div>
                <div className="font-display text-2xl font-extrabold text-white">24/7</div>
                <div className="text-xs text-navy-300">Quick Support</div>
              </div>
            </div>
          </div>

          {/* Right Hero Image */}
          <div className="relative lg:col-span-6">
            <div className="pointer-events-none absolute -inset-4 rounded-3xl bg-gradient-to-tr from-brandYellow-400/20 via-transparent to-sky-400/20 blur-2xl" />
            <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-navy-800 shadow-2xl">
              <img
                src="/images/activa-side.jpg"
                alt="ACTIVA scooter parked near university road"
                className="h-[300px] w-full object-cover sm:h-[400px] lg:h-[430px]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/80 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/15 bg-navy-900/80 p-4 backdrop-blur-md">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-extrabold text-white">ACTIVA</span>
                    <span className="rounded-full bg-emerald-400/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                      Available Now
                    </span>
                  </div>
                  <p className="text-xs text-navy-200">
                    A1 Hostel, Wagodia Road · Near Parul University
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={BUSINESS.phones[0].whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg transition hover:bg-emerald-400"
                    title="WhatsApp AYYAGARU RENTAL"
                  >
                    <MessageCircle className="h-5 w-5" />
                  </a>
                  <a
                    href={BUSINESS.phones[0].tel}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brandYellow-400 text-navy-900 shadow-lg transition hover:bg-brandYellow-300"
                    title="Call AYYAGARU RENTAL"
                  >
                    <Phone className="h-5 w-5" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ABOUT US ================= */}
      <section id="about" className="scroll-mt-20 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="section-badge">
              <ShieldCheck className="h-3.5 w-3.5" />
              Trusted Local Rental Service
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              About AYYAGARU RENTAL
            </h2>
            <p className="mt-4 text-base leading-relaxed text-navy-600 sm:text-lg">
              AYYAGARU RENTAL provides convenient, affordable and reliable Activa rental services
              near Parul University, Vadodara. Whether you are a student, employee or visitor, we
              make your daily transportation simple, comfortable and affordable.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {aboutFeatures.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="card-surface group p-6 hover:-translate-y-1 hover:border-brandYellow-400 hover:shadow-card-hover"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-brandYellow-400 transition group-hover:bg-brandYellow-400 group-hover:text-navy-900">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-navy-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-600">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= ACTIVA PHOTO GALLERY ================= */}
      <section id="bikes" className="scroll-mt-20 bg-navy-50/70 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="section-badge">
                <Bike className="h-3.5 w-3.5" />
                Well-Maintained Fleet
              </span>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
                Our Available Bikes
              </h2>
              <p className="mt-2 text-sm text-navy-600 sm:text-base">
                Clean, inspected, campus-ready ACTIVA scooters. Click any photograph to inspect in
                full view.
              </p>
            </div>
            <Link to="/book" className="btn-navy">
              Reserve Your Activa
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Showcase Strip: Front, Side, Rear Angles */}
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {allGalleryPhotos.map((photo, idx) => (
              <button
                key={photo.src}
                type="button"
                onClick={() => openGallery(allGalleryPhotos, idx)}
                className="group relative overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card transition hover:-translate-y-1 hover:shadow-card-hover"
              >
                <img
                  src={photo.src}
                  alt={`ACTIVA - ${photo.label}`}
                  className="h-60 w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-navy-950/70 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                  <div className="text-left">
                    <div className="font-display text-base font-extrabold">ACTIVA</div>
                    <div className="text-xs text-brandYellow-300">{photo.label}</div>
                  </div>
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm transition group-hover:bg-brandYellow-400 group-hover:text-navy-900">
                    <ZoomIn className="h-4 w-4" />
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Fleet Cards with Live Availability */}
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bikes.map((bike) => {
              const images = bike.images?.length ? bike.images : ['/images/activa-side.jpg'];
              const isAvailable = bike.availabilityStatus === 'Available';
              return (
                <div
                  key={bike.bikeId}
                  className="card-surface flex flex-col overflow-hidden hover:-translate-y-1 hover:shadow-card-hover"
                >
                  <button
                    type="button"
                    onClick={() =>
                      openGallery(
                        images.map((src, i) => ({
                          src,
                          label: `View ${i + 1}`,
                        })),
                        0
                      )
                    }
                    className="group relative overflow-hidden bg-navy-100"
                  >
                    <img
                      src={images[0]}
                      alt="ACTIVA scooter"
                      className="h-48 w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <span className="absolute right-3 top-3 rounded-full bg-navy-900/75 p-2 text-white opacity-0 transition group-hover:opacity-100">
                      <ZoomIn className="h-4 w-4" />
                    </span>
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-extrabold text-navy-900">
                          ACTIVA
                        </h3>
                        <p className="text-xs font-medium text-navy-500">Category: Scooter</p>
                      </div>
                      <StatusBadge status={bike.availabilityStatus || 'Available'} />
                    </div>
                    <div className="mt-auto pt-4">
                      {isAvailable ? (
                        <Link
                          to={`/book?bikeId=${encodeURIComponent(bike.bikeId)}`}
                          className="btn-primary w-full py-2.5 text-xs"
                        >
                          Book Now
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full cursor-not-allowed rounded-full bg-navy-100 py-2.5 text-xs font-bold text-navy-400"
                        >
                          {bike.availabilityStatus}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= SPECIAL OPENING OFFERS ================= */}
      <section id="packages" className="scroll-mt-20 bg-white py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="section-badge">
              <Sparkles className="h-3.5 w-3.5" />
              Limited Time Launch Pricing
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              SPECIAL OPENING OFFERS 🎉
            </h2>
            <p className="mt-3 text-sm text-navy-600 sm:text-base">
              Pick the exact rental package that fits your schedule — every single package comes
              with bonus FREE hours!
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {activePackages.map((pkg) => {
              const isFeatured = pkg.isPopular || pkg.durationHours === 24;
              return (
                <div
                  key={pkg.packageId}
                  className={`relative flex flex-col rounded-3xl border p-6 transition-all duration-300 hover:-translate-y-1.5 ${
                    isFeatured
                      ? 'border-2 border-brandYellow-400 bg-navy-900 text-white shadow-glow xl:scale-[1.04]'
                      : 'border-navy-100 bg-white text-navy-900 shadow-card hover:border-navy-300 hover:shadow-card-hover'
                  }`}
                >
                  {isFeatured && (
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-brandYellow-400 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-navy-900 shadow-md">
                      <Star className="mr-1 inline h-3 w-3 fill-navy-900" />
                      Best Value
                    </div>
                  )}

                  <div className="text-xs font-bold uppercase tracking-wider text-navy-400">
                    <span className={isFeatured ? 'text-brandYellow-300' : 'text-navy-500'}>
                      {pkg.name || `Package`}
                    </span>
                  </div>

                  <div className="mt-2 font-display text-2xl font-extrabold">{pkg.duration}</div>

                  <div
                    className={`mt-2 inline-flex w-fit items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ${
                      isFeatured
                        ? 'bg-brandYellow-400/20 text-brandYellow-300'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    <Gift className="h-3.5 w-3.5" />+ {pkg.freeTime}
                  </div>

                  <div className="mt-5 flex items-baseline gap-1">
                    <span
                      className={`font-display text-4xl font-extrabold ${
                        isFeatured ? 'text-brandYellow-400' : 'text-navy-900'
                      }`}
                    >
                      {formatINR(pkg.price)}
                    </span>
                  </div>

                  <div
                    className={`mt-4 space-y-2 border-t pt-4 text-xs ${
                      isFeatured
                        ? 'border-white/15 text-navy-100'
                        : 'border-navy-100 text-navy-600'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Clock
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isFeatured ? 'text-brandYellow-400' : 'text-navy-700'
                        }`}
                      />
                      <span>
                        Total Ride Time:{' '}
                        <strong className={isFeatured ? 'text-white' : 'text-navy-900'}>
                          {pkg.totalDuration}
                        </strong>
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isFeatured ? 'text-brandYellow-400' : 'text-emerald-600'
                        }`}
                      />
                      <span>Activa Scooter Included</span>
                    </div>
                  </div>

                  <div className="mt-auto pt-6">
                    <Link
                      to={`/book?packageId=${encodeURIComponent(pkg.packageId)}`}
                      className={`w-full ${
                        isFeatured ? 'btn-primary' : 'btn-navy'
                      } py-3 text-xs font-bold`}
                    >
                      Book Now
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ================= LOYALTY REWARDS PROGRAM ================= */}
      <section id="loyalty" className="scroll-mt-20 bg-navy-50/70 py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <span className="section-badge">
              <Gift className="h-3.5 w-3.5" />
              Automatic Customer Rewards
            </span>
            <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
              🎁 BOOK 6 TIMES – GET 2 HOURS FREE!
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm text-navy-600 sm:text-base">
              Every completed paid booking brings you closer to an extra 2 free riding hours on
              your 7th booking — tracked automatically inside your personal dashboard.
            </p>
          </div>

          <LoyaltyCard
            loyalty={
              user
                ? loyalty
                : {
                    completedBookings: 4,
                    totalRewardsRedeemed: 0,
                    rewardEligible: false,
                  }
            }
          />
          {!user && (
            <p className="mt-4 text-center text-xs text-navy-500">
              Preview example shown (4/6).{' '}
              <Link to="/register" className="font-bold text-navy-900 underline">
                Register now
              </Link>{' '}
              to start earning your real reward progress!
            </p>
          )}
        </div>
      </section>

      {/* ================= QUICK CTA / LOCATION STRIP ================= */}
      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-8 px-4 text-center sm:px-6 lg:flex-row lg:px-8 lg:text-left">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
              Ready to ride around Vadodara?
            </h2>
            <p className="flex flex-wrap items-center justify-center gap-2 text-sm text-navy-200 lg:justify-start">
              <MapPin className="h-4 w-4 text-brandYellow-400" />
              {BUSINESS.address}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a href={BUSINESS.phones[0].tel} className="btn-primary">
              <Phone className="h-4 w-4" />
              Call {BUSINESS.phones[0].number}
            </a>
            <a
              href={BUSINESS.phones[0].whatsapp}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-400"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Now
            </a>
          </div>
        </div>
      </section>

      {/* ================= LIGHTBOX MODAL ================= */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-navy-950/95 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute right-5 top-5 rounded-full bg-white/10 p-2.5 text-white transition hover:bg-brandYellow-400 hover:text-navy-900"
            aria-label="Close gallery"
          >
            <X className="h-6 w-6" />
          </button>

          {lightbox.images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                className="absolute left-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-brandYellow-400 hover:text-navy-900"
                aria-label="Previous image"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-brandYellow-400 hover:text-navy-900"
                aria-label="Next image"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div
            className="max-h-[85vh] max-w-4xl overflow-hidden rounded-2xl bg-navy-900"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={lightbox.images[lightbox.index].src}
              alt="ACTIVA enlarged view"
              className="max-h-[76vh] w-full object-contain"
            />
            <div className="flex items-center justify-between px-5 py-3 text-sm text-white">
              <span className="font-display font-bold">
                ACTIVA — {lightbox.images[lightbox.index].label}
              </span>
              <span className="text-xs text-navy-300">
                {lightbox.index + 1} / {lightbox.images.length}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
