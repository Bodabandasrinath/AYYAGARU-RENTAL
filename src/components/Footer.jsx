import React from 'react';
import { Link } from 'react-router-dom';
import { Bike, MapPin, Phone, MessageCircle, ShieldCheck } from 'lucide-react';
import { BUSINESS } from '../utils/constants';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-navy-200">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-4">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brandYellow-400 text-navy-900">
                <Bike className="h-6 w-6" strokeWidth={2.5} />
              </div>
              <div>
                <div className="font-display text-lg font-extrabold text-white">
                  AYYAGARU <span className="text-brandYellow-400">RENTAL</span>
                </div>
                <div className="text-[11px] font-medium text-navy-300">{BUSINESS.tagline}</div>
              </div>
            </Link>
            <p className="text-sm leading-relaxed text-navy-300">
              Affordable, comfortable and reliable ACTIVA scooter rentals near Parul University,
              Wagodia Road, Vadodara.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-brandYellow-400/30 bg-brandYellow-400/10 px-3.5 py-1.5 text-xs font-semibold text-brandYellow-300">
              🎁 Book 6 Times – Get 2 Hours FREE!
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/" className="transition hover:text-brandYellow-400">
                  Home
                </Link>
              </li>
              <li>
                <a href="/#about" className="transition hover:text-brandYellow-400">
                  About Us
                </a>
              </li>
              <li>
                <a href="/#bikes" className="transition hover:text-brandYellow-400">
                  Our Bikes
                </a>
              </li>
              <li>
                <a href="/#packages" className="transition hover:text-brandYellow-400">
                  Rental Packages
                </a>
              </li>
              <li>
                <a href="/#loyalty" className="transition hover:text-brandYellow-400">
                  Loyalty Rewards
                </a>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div>
            <h4 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Customer Area
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/book" className="transition hover:text-brandYellow-400">
                  Book Your Activa
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="transition hover:text-brandYellow-400">
                  My Bookings
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition hover:text-brandYellow-400">
                  My Profile
                </Link>
              </li>
              <li>
                <Link to="/login" className="transition hover:text-brandYellow-400">
                  Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="transition hover:text-brandYellow-400">
                  Register
                </Link>
              </li>
              <li>
                <Link to="/contact" className="transition hover:text-brandYellow-400">
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
              Contact & Location
            </h4>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brandYellow-400" />
                <span>{BUSINESS.shortAddress}</span>
              </div>
              {BUSINESS.phones.map((p) => (
                <div key={p.number} className="flex items-center gap-3">
                  <a
                    href={p.tel}
                    className="inline-flex items-center gap-2 font-semibold text-white transition hover:text-brandYellow-400"
                  >
                    <Phone className="h-4 w-4 text-brandYellow-400" />
                    {p.number}
                  </a>
                  <a
                    href={p.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-3 w-3" />
                    WhatsApp
                  </a>
                </div>
              ))}
              <div className="pt-2">
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1.5 text-xs text-navy-400 transition hover:text-brandYellow-400"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Admin Portal
                </Link>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-navy-400 sm:flex-row">
          <p>© {new Date().getFullYear()} AYYAGARU RENTAL. All rights reserved.</p>
          <p>Activa Rental Service · Wagodia Road, Near Parul University, Vadodara, Gujarat</p>
        </div>
      </div>
    </footer>
  );
}
