import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, Search, Sparkles, Ticket, User, X } from 'lucide-react';
import { useAuth } from '../AuthContext.jsx';

export function Layout({ children }) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  function handleSearch(e) {
    e.preventDefault();
    navigate(q.trim() ? `/events?search=${encodeURIComponent(q.trim())}` : '/events');
    setMenuOpen(false);
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-ink/95 text-white backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2 text-xl font-extrabold tracking-tight">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-orange-500">
              <Sparkles className="h-4 w-4 text-white" />
            </span>
            <span>
              Event<span className="text-brand-500">Pulse</span>
            </span>
          </Link>

          <form onSubmit={handleSearch} className="hidden max-w-md flex-1 md:block">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search concerts, comedy, workshops..."
                className="w-full rounded-full border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-4 text-sm text-white placeholder-slate-400 focus:border-brand-500 focus:outline-none"
              />
            </div>
          </form>

          <nav className="hidden items-center gap-5 text-sm font-medium lg:flex">
            <NavLink to="/events" className={({ isActive }) => (isActive ? 'text-brand-500' : 'text-slate-200 hover:text-white')}>
              Events
            </NavLink>
            <NavLink to="/about" className={({ isActive }) => (isActive ? 'text-brand-500' : 'text-slate-200 hover:text-white')}>
              About
            </NavLink>
            <NavLink to="/contact" className={({ isActive }) => (isActive ? 'text-brand-500' : 'text-slate-200 hover:text-white')}>
              Contact
            </NavLink>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-3.5 py-1.5 text-sm font-medium text-slate-100 hover:border-slate-500"
                >
                  <User className="h-4 w-4 text-brand-500" />
                  {user.name.split(' ')[0]}
                </Link>
                <button
                  onClick={logout}
                  title="Log out"
                  className="rounded-full p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-slate-200 hover:text-white">
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-brand-500 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-600"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMenuOpen((o) => !o)}
            className="rounded-lg p-2 text-slate-200 hover:bg-slate-800 md:hidden"
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-800 bg-ink px-4 pb-4 pt-3 md:hidden">
            <form onSubmit={handleSearch} className="mb-3">
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search events..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white placeholder-slate-400"
              />
            </form>
            <div className="flex flex-col gap-2 text-sm">
              <Link to="/events" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-slate-100 hover:bg-slate-800">
                Browse Events
              </Link>
              <Link to="/about" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-slate-100 hover:bg-slate-800">
                About
              </Link>
              <Link to="/contact" onClick={() => setMenuOpen(false)} className="rounded-lg px-2 py-1.5 text-slate-100 hover:bg-slate-800">
                Contact
              </Link>
              {user ? (
                <>
                  <Link to="/profile" onClick={() => setMenuOpen(false)} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-brand-500">
                    <Ticket className="h-4 w-4" /> My Bookings & Profile
                  </Link>
                  <button
                    onClick={() => {
                      logout();
                      setMenuOpen(false);
                    }}
                    className="rounded-lg px-2 py-1.5 text-left text-slate-300 hover:bg-slate-800"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link to="/login" onClick={() => setMenuOpen(false)} className="flex-1 rounded-lg border border-slate-600 py-2 text-center font-semibold">
                    Log in
                  </Link>
                  <Link to="/register" onClick={() => setMenuOpen(false)} className="flex-1 rounded-lg bg-brand-500 py-2 text-center font-semibold text-white">
                    Sign up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-16 border-t border-slate-200 bg-ink text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2 text-lg font-extrabold text-white">
              <Sparkles className="h-5 w-5 text-brand-500" /> EventPulse
            </div>
            <p className="mt-3 text-sm text-slate-400">
              Discover concerts, comedy nights, theatre, tech labs, and festivals — booked securely with instant QR tickets.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Discover</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/events" className="hover:text-white">All Events</Link></li>
              <li><Link to="/events?featured=true" className="hover:text-white">Featured</Link></li>
              <li><Link to="/events?popular=true" className="hover:text-white">Popular Now</Link></li>
              <li><Link to="/events?mode=ONLINE" className="hover:text-white">Online Events</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Company</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white">Policies</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/terms" className="hover:text-white">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/refund-policy" className="hover:text-white">Cancellation & Refunds</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} EventPulse. Built for seamless live experiences.
        </div>
      </footer>
    </div>
  );
}
