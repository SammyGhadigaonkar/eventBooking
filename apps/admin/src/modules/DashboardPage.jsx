import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Calendar, IndianRupee, Sparkles, Ticket, Users } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';
import { apiFetch } from '../api.js';
import { ErrorAlert, PageHeader, StatusPill } from '../components/AdminUI.jsx';

function StatCard({ label, value, sub, icon: Icon, accent }) {
  return (
    <div className="rounded-2xl border border-slate-700/60 bg-card p-5 shadow-lg">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">{label}</p>
          <p className="mt-2 text-2xl font-extrabold text-white">{value}</p>
          {sub && <p className="mt-1 text-xs text-slate-400">{sub}</p>}
        </div>
        <div className={`rounded-xl p-2.5 ${accent}`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiFetch('/admin/dashboard/summary'),
  });

  if (isLoading) return <div className="py-16 text-center text-sm text-slate-400">Loading analytics...</div>;
  if (error) return <ErrorAlert message={error.message} />;

  const { kpis, paymentStats, recentBookings, eventPerformance, revenueTrend } = data.data;
  const trendData = (revenueTrend || []).map((r) => ({
    date: r._id,
    revenue: Math.round(r.revenueMinor / 100),
    payments: r.payments,
  }));
  const statusData = (paymentStats || []).map((p) => ({
    status: p._id,
    count: p.count,
  }));

  return (
    <div>
      <PageHeader title="Dashboard Overview" subtitle="Live platform metrics, ticket sales, and payment analytics." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Net Revenue"
          value={formatMoney(kpis.netRevenueMinor)}
          sub={`Refunded: ${formatMoney(kpis.refundedMinor)}`}
          icon={IndianRupee}
          accent="bg-gradient-to-br from-neon-teal to-emerald-600"
        />
        <StatCard
          label="Total Bookings"
          value={kpis.totalBookings}
          sub={`${kpis.confirmedBookings} confirmed • ${kpis.pendingBookings} pending`}
          icon={Ticket}
          accent="bg-gradient-to-br from-neon-pink to-purple-600"
        />
        <StatCard
          label="Events"
          value={kpis.totalEvents}
          sub={`${kpis.publishedEvents} published • ${kpis.upcomingEvents} upcoming`}
          icon={Sparkles}
          accent="bg-gradient-to-br from-neon-blue to-indigo-600"
        />
        <StatCard
          label="Total Users"
          value={kpis.totalUsers}
          sub="Registered accounts"
          icon={Users}
          accent="bg-gradient-to-br from-neon-amber to-rose-600"
        />
      </div>

      {/* Charts */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-700/60 bg-card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-bold text-white">Net Revenue (Last 30 Days, ₹)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData.length ? trendData : [{ date: 'Today', revenue: 0 }]}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#1d8cf8" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#1d8cf8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#1e1e2f', borderColor: '#475569', borderRadius: 12 }} />
                <Area type="monotone" dataKey="revenue" stroke="#1d8cf8" strokeWidth={2.5} fill="url(#revGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-card p-5">
          <h2 className="mb-4 text-sm font-bold text-white">Payment Status Breakdown</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData.length ? statusData : [{ status: 'NONE', count: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="status" stroke="#94a3b8" fontSize={10} />
                <YAxis stroke="#94a3b8" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e1e2f', borderColor: '#475569', borderRadius: 12 }} />
                <Bar dataKey="count" fill="#e14eca" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Tables */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-700/60 bg-card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-white">
            <Ticket className="h-4 w-4 text-neon-pink" /> Recent Bookings
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="py-2 pr-3">Code</th>
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {(recentBookings || []).map((b) => (
                  <tr key={b._id}>
                    <td className="py-2.5 pr-3 font-mono text-slate-300">{b.bookingCode}</td>
                    <td className="py-2.5 pr-3 text-slate-200">{b.eventId?.title || '—'}</td>
                    <td className="py-2.5 pr-3 font-semibold text-white">{formatMoney(b.totalMinor, b.currency)}</td>
                    <td className="py-2.5"><StatusPill status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-700/60 bg-card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-white">
            <Calendar className="h-4 w-4 text-neon-teal" /> Top Performing Events
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400">
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Tickets</th>
                  <th className="py-2">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {(eventPerformance || []).map((e) => (
                  <tr key={e._id}>
                    <td className="py-2.5 pr-3 font-medium text-white">{e.title}</td>
                    <td className="py-2.5 pr-3 text-slate-300">{e.ticketsSold}</td>
                    <td className="py-2.5 font-bold text-neon-teal">{formatMoney(e.revenueMinor)}</td>
                  </tr>
                ))}
                {!eventPerformance?.length && (
                  <tr><td colSpan={3} className="py-6 text-center text-slate-500">No confirmed sales yet.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
