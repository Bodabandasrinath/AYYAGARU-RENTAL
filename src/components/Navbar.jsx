import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bike,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
  Gift,
  CalendarDays,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BUSINESS } from '../utils/constants';
import toast from 'react-hot-toast';

export default function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, profile, isAdmin, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  const handleNavClick = (hash) => {
    setMenuOpen(false);
    if (!isHome) {
      navigate(`/${hash}`);
      setTimeout(() => {
        const el = document.querySelector(hash);
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    } else {
      const el = document.querySelector(hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      toast.success('Logged out successfully.');
      setMenuOpen(false);
      navigate('/');
    } catch {
      toast.error('Unable to log out right now.');
    }
  };

  const sectionLinks = [
    { label: 'Home', to: '/' },
    { label: 'About Us', hash: '#about' },
    { label: 'Our Bikes', hash: '#bikes' },
    { label: 'Rental Packages', hash: '#packages' },
    { label: 'Loyalty Rewards', hash: '#loyalty' },
    { label: 'Contact', to: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-navy-900/95 text-white backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="group flex items-center gap-2.5" onClick={() => setMenuOpen(false)}>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brandYellow-400 text-navy-900 shadow-lg shadow-brandYellow-400/20 transition group-hover:scale-105">
            <Bike className="h-6 w-6" strokeWidth={2.5} />
          </div>
          <div className="leading-tight">
            <div className="font-display text-lg font-extrabold tracking-tight text-white">
              AYYAGARU <span className="text-brandYellow-400">RENTAL</span>
            </div>
            <div className="text-[10px] font-medium tracking-wider text-navy-200 uppercase">
              {BUSINESS.tagline}
            </div>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 lg:flex">
          {sectionLinks.map((item) =>
            item.hash ? (
              <button
                key={item.label}
                type="button"
                onClick={() => handleNavClick(item.hash)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-navy-100 transition hover:bg-white/10 hover:text-brandYellow-400"
              >
                {item.label}
              </button>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition hover:bg-white/10 hover:text-brandYellow-400 ${
                  location.pathname === item.to ? 'text-brandYellow-400' : 'text-navy-100'
                }`}
              >
                {item.label}
              </Link>
            )
          )}
        </nav>

        {/* Desktop Auth / Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Link
                to="/bookings"
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-navy-100 transition hover:bg-white/10 hover:text-white"
              >
                <CalendarDays className="h-4 w-4 text-brandYellow-400" />
                My Bookings
              </Link>
              <Link
                to="/profile"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <User className="h-4 w-4 text-brandYellow-400" />
                {profile?.fullName ? profile.fullName.split(' ')[0] : 'My Profile'}
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-full bg-brandYellow-400 px-3.5 py-2 text-xs font-bold text-navy-900 transition hover:bg-brandYellow-300"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              )}
              <button
                type="button"
                onClick={handleLogout}
                title="Log out"
                className="rounded-full p-2 text-navy-200 transition hover:bg-rose-500/20 hover:text-rose-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-brandYellow-400 px-5 py-2 text-sm font-bold text-navy-900 shadow-lg shadow-brandYellow-400/20 transition hover:bg-brandYellow-300"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          className="inline-flex items-center justify-center rounded-xl border border-white/15 p-2 text-white transition hover:bg-white/10 lg:hidden"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {menuOpen && (
        <div className="border-t border-white/10 bg-navy-950 px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-1">
            {sectionLinks.map((item) =>
              item.hash ? (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handleNavClick(item.hash)}
                  className="rounded-xl px-4 py-2.5 text-left text-sm font-medium text-navy-100 hover:bg-white/10 hover:text-brandYellow-400"
                >
                  {item.label}
                </button>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-navy-100 hover:bg-white/10 hover:text-brandYellow-400"
                >
                  {item.label}
                </Link>
              )
            )}
            <Link
              to="/book"
              onClick={() => setMenuOpen(false)}
              className="mt-2 flex items-center justify-center gap-2 rounded-full bg-brandYellow-400 px-4 py-2.5 text-sm font-bold text-navy-900"
            >
              <Bike className="h-4 w-4" />
              Book Your Activa
            </Link>
            <div className="my-2 border-t border-white/10" />
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <User className="h-4 w-4 text-brandYellow-400" />
                  My Profile
                </Link>
                <Link
                  to="/bookings"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <CalendarDays className="h-4 w-4 text-brandYellow-400" />
                  My Bookings
                </Link>
                <Link
                  to="/profile#rewards"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                >
                  <Gift className="h-4 w-4 text-brandYellow-400" />
                  AYYAGARU REWARDS
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-xl bg-brandYellow-400/15 px-4 py-2.5 text-sm font-bold text-brandYellow-400"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Admin Dashboard
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-2 rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-rose-300 hover:bg-rose-500/10"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full border border-white/20 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-white/10"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-full bg-white px-4 py-2.5 text-center text-sm font-bold text-navy-900 hover:bg-navy-100"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
