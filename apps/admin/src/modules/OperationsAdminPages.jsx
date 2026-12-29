import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, RotateCcw, Search } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';
import { apiFetch, toQuery } from '../api.js';
import { ErrorAlert, PageHeader, Pagination, StatusPill } from '../components/AdminUI.jsx';

export function BookingsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-bookings', page, search, status],
    queryFn: () => apiFetch(`/admin/bookings${toQuery({ page, limit: 12, search, status })}`),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, nextStatus }) =>
      apiFetch(`/admin/bookings/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus, reason: 'Updated by administrator' }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-bookings'] }),
    onError: (e) => setErr(e.message),
  });

  return (
    <div>
      <PageHeader title="Booking Management" subtitle="Track bookings, review status transitions, and manage cancellations." />
      <ErrorAlert message={err} />
      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search booking code..." className="input-dark pl-9" />
        </div>
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-dark w-44">
          <option value="">All Status</option>
          <option value="PENDING_PAYMENT">Pending Payment</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="EXPIRED">Expired</option>
          <option value="REFUNDED">Refunded</option>
        </select>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 pr-4">Code</th>
              <th className="py-2 pr-4">Customer</th>
              <th className="py-2 pr-4">Event</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(data?.data || []).map((b) => (
              <tr key={b._id}>
                <td className="py-3 pr-4 font-mono text-slate-200">{b.bookingCode}</td>
                <td className="py-3 pr-4 text-slate-300">{b.userId?.name || '—'}</td>
                <td className="py-3 pr-4 text-white">{b.eventId?.title || '—'}</td>
                <td className="py-3 pr-4 font-bold text-neon-teal">{formatMoney(b.totalMinor, b.currency)}</td>
                <td className="py-3 pr-4"><StatusPill status={b.status} /></td>
                <td className="py-3 text-right">
                  {b.status !== 'CANCELLED' && b.status !== 'REFUNDED' && (
                    <button
                      onClick={() => window.confirm('Cancel this booking and release inventory?') && updateStatus.mutate({ id: b._id, nextStatus: 'CANCELLED' })}
                      className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                    >
                      Cancel
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />
    </div>
  );
}

export function PaymentsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [err, setErr] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-payments', page, status],
    queryFn: () => apiFetch(`/admin/payments${toQuery({ page, limit: 12, status })}`),
  });
  const { data: report } = useQuery({
    queryKey: ['admin-payment-report'],
    queryFn: () => apiFetch('/admin/payments/reports'),
  });

  const refund = useMutation({
    mutationFn: (id) =>
      apiFetch(`/admin/payments/${id}/refund`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Approved full refund by admin' }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-payments'] });
      qc.invalidateQueries({ queryKey: ['admin-payment-report'] });
      setErr('');
    },
    onError: (e) => setErr(e.message),
  });

  function exportCsv() {
    const rows = data?.data || [];
    const header = 'OrderRef,PaymentRef,BookingCode,Customer,AmountMinor,RefundedMinor,Currency,Status\n';
    const body = rows
      .map((p) => [p.providerOrderId, p.providerPaymentId || '', p.bookingId?.bookingCode || '', p.userId?.email || '', p.amountMinor, p.refundedMinor, p.currency, p.status].join(','))
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `eventpulse-payments-page-${page}.csv`;
    a.click();
  }

  return (
    <div>
      <PageHeader
        title="Payment Management & Reconciliation"
        subtitle="Inspect transactions, issue refunds, and export reports."
        action={<button onClick={exportCsv} className="btn-secondary"><Download className="h-4 w-4" /> Export CSV</button>}
      />
      <ErrorAlert message={err} />

      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(report?.data?.byStatus || []).map((s) => (
          <div key={s._id} className="rounded-xl border border-slate-700/60 bg-card p-4">
            <div className="text-[11px] font-semibold uppercase text-slate-400">{String(s._id).replace(/_/g, ' ')}</div>
            <div className="mt-1 text-xl font-extrabold text-white">{formatMoney(s.totalMinor)}</div>
            <div className="text-[11px] text-slate-400">{s.count} tx • Refunded {formatMoney(s.refundedMinor)}</div>
          </div>
        ))}
      </div>

      <div className="mb-4 max-w-xs">
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="input-dark">
          <option value="">All Status</option>
          <option value="INITIATED">Initiated</option>
          <option value="SUCCEEDED">Succeeded</option>
          <option value="FAILED">Failed</option>
          <option value="REFUNDED">Refunded</option>
          <option value="RECONCILIATION_REQUIRED">Needs Reconciliation</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 pr-4">Order Ref</th>
              <th className="py-2 pr-4">Booking</th>
              <th className="py-2 pr-4">Amount</th>
              <th className="py-2 pr-4">Refunded</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(data?.data || []).map((p) => (
              <tr key={p._id}>
                <td className="py-3 pr-4 font-mono text-slate-200">{p.providerOrderId}</td>
                <td className="py-3 pr-4 text-slate-300">{p.bookingId?.bookingCode || '—'}</td>
                <td className="py-3 pr-4 font-bold text-white">{formatMoney(p.amountMinor, p.currency)}</td>
                <td className="py-3 pr-4 text-purple-300">{formatMoney(p.refundedMinor, p.currency)}</td>
                <td className="py-3 pr-4"><StatusPill status={p.status} /></td>
                <td className="py-3 text-right">
                  {['SUCCEEDED', 'PARTIALLY_REFUNDED', 'RECONCILIATION_REQUIRED'].includes(p.status) && (
                    <button
                      onClick={() => window.confirm('Process full remaining refund?') && refund.mutate(p._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-purple-500/40 px-2.5 py-1 text-[11px] font-semibold text-purple-300 hover:bg-purple-500/20"
                    >
                      <RotateCcw className="h-3 w-3" /> Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />
    </div>
  );
}

export function AuditLogsPage() {
  const [page, setPage] = useState(1);
  const { data } = useQuery({
    queryKey: ['admin-audit-logs', page],
    queryFn: () => apiFetch(`/admin/audit-logs${toQuery({ page, limit: 20 })}`),
  });

  return (
    <div>
      <PageHeader title="Admin Audit Logs" subtitle="Immutable trail of administrative actions across the platform." />
      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2 pr-4">Time</th>
              <th className="py-2 pr-4">Admin</th>
              <th className="py-2 pr-4">Action</th>
              <th className="py-2 pr-4">Entity</th>
              <th className="py-2">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(data?.data || []).map((log) => (
              <tr key={log._id}>
                <td className="py-2.5 pr-4 whitespace-nowrap text-slate-400">{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                <td className="py-2.5 pr-4 text-slate-200">{log.adminUserId?.email || '—'}</td>
                <td className="py-2.5 pr-4 font-mono font-bold text-neon-blue">{log.action}</td>
                <td className="py-2.5 pr-4 text-slate-300">{log.entityType}</td>
                <td className="py-2.5 font-mono text-[11px] text-slate-400">{JSON.stringify(log.metadata || {})}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />
    </div>
  );
}
