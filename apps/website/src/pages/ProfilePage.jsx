import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Calendar, Ticket, User } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';
import { apiFetch } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { EmptyState, ErrorBanner, StatusBadge } from '../components/UI.jsx';

export function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const { data: bookingsData, isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => apiFetch('/bookings/me?limit=50'),
  });

  async function saveProfile(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiFetch('/users/me', { method: 'PATCH', body: JSON.stringify(profile) });
      await refreshUser();
      setMsg('Profile updated successfully.');
    } catch (error) {
      setErr(error.message);
    }
  }

  async function savePassword(e) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await apiFetch('/users/me/password', { method: 'PATCH', body: JSON.stringify(pw) });
      setPw({ currentPassword: '', newPassword: '' });
      setMsg('Password changed successfully.');
    } catch (error) {
      setErr(error.details?.[0]?.message || error.message);
    }
  }

  const bookings = bookingsData?.data || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold text-slate-900">My Account</h1>
      <p className="mt-1 text-sm text-slate-500">Manage your details and access your booked tickets.</p>

      {msg && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{msg}</div>}
      {err && <div className="mt-4"><ErrorBanner message={err} /></div>}

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6">
          <form onSubmit={saveProfile} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <User className="h-5 w-5 text-brand-500" /> Profile Details
            </h2>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                <input disabled value={user?.email || ''} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                <input value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                <input value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              </div>
              <button className="w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white hover:bg-brand-500">
                Save Changes
              </button>
            </div>
          </form>

          <form onSubmit={savePassword} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-extrabold text-slate-900">Change Password</h2>
            <div className="mt-4 space-y-3">
              <input type="password" required placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <input type="password" required placeholder="New password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm" />
              <button className="w-full rounded-xl border border-slate-300 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50">
                Update Password
              </button>
            </div>
          </form>
        </div>

        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-5 flex items-center gap-2 text-xl font-extrabold text-slate-900">
              <Ticket className="h-5 w-5 text-brand-500" /> Booking History
            </h2>

            {isLoading ? (
              <div className="py-10 text-center text-sm text-slate-500">Loading bookings...</div>
            ) : bookings.length === 0 ? (
              <EmptyState
                title="No bookings yet"
                description="Explore live concerts, comedy nights, and workshops to book your first pass."
                action={<Link to="/events" className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white">Browse Events</Link>}
              />
            ) : (
              <div className="space-y-4">
                {bookings.map((b) => (
                  <Link
                    key={b._id}
                    to={`/bookings/${b._id}`}
                    className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-brand-300 hover:bg-brand-50/20 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">{b.bookingCode}</span>
                        <StatusBadge status={b.status} />
                      </div>
                      <h3 className="mt-1 font-bold text-slate-900">{b.eventId?.title || 'Event'}</h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {b.sessionId?.label} • {b.sessionId?.startTime ? new Date(b.sessionId.startTime).toLocaleDateString('en-IN') : ''}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <div className="text-base font-extrabold text-slate-900">{formatMoney(b.totalMinor, b.currency)}</div>
                      <span className="text-xs font-semibold text-brand-600">
                        {b.status === 'PENDING_PAYMENT' ? 'Complete Payment →' : 'View Details & QR →'}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
