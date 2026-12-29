import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Ticket, Trash2 } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';
import { apiFetch, toQuery } from '../api.js';
import { ErrorAlert, Modal, PageHeader, Pagination, StatusPill } from '../components/AdminUI.jsx';

export function SessionsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [eventFilter, setEventFilter] = useState('');
  const [sessionModal, setSessionModal] = useState(false);
  const [ticketModal, setTicketModal] = useState(null);
  const [err, setErr] = useState('');

  const [sForm, setSForm] = useState({ eventId: '', label: '', startTime: '', endTime: '', capacity: 200, status: 'OPEN' });
  const [tForm, setTForm] = useState({ name: '', priceRupees: 499, totalQuantity: 100, maxPerBooking: 10, description: '' });

  const { data } = useQuery({
    queryKey: ['admin-sessions', page, eventFilter],
    queryFn: () => apiFetch(`/admin/sessions${toQuery({ page, limit: 10, eventId: eventFilter })}`),
  });
  const { data: events } = useQuery({ queryKey: ['admin-events-dropdown'], queryFn: () => apiFetch('/admin/events?limit=100') });

  const createSession = useMutation({
    mutationFn: () =>
      apiFetch(`/admin/events/${sForm.eventId}/sessions`, {
        method: 'POST',
        body: JSON.stringify({
          label: sForm.label,
          startTime: new Date(sForm.startTime).toISOString(),
          endTime: new Date(sForm.endTime).toISOString(),
          capacity: Number(sForm.capacity),
          status: sForm.status,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-sessions'] });
      setSessionModal(false);
      setErr('');
    },
    onError: (e) => setErr(e.details?.[0]?.message || e.message),
  });

  const createTicketType = useMutation({
    mutationFn: () =>
      apiFetch(`/admin/sessions/${ticketModal._id}/ticket-types`, {
        method: 'POST',
        body: JSON.stringify({
          name: tForm.name,
          description: tForm.description,
          priceMinor: Math.round(Number(tForm.priceRupees) * 100),
          currency: 'INR',
          totalQuantity: Number(tForm.totalQuantity),
          maxPerBooking: Number(tForm.maxPerBooking),
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-sessions'] });
      setTicketModal(null);
      setErr('');
    },
    onError: (e) => setErr(e.details?.[0]?.message || e.message),
  });

  const deleteSession = useMutation({
    mutationFn: (id) => apiFetch(`/admin/sessions/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-sessions'] }),
  });

  return (
    <div>
      <PageHeader
        title="Sessions & Ticket Inventory"
        subtitle="Manage event schedules, ticket categories, and live reserved/sold counts."
        action={
          <button
            onClick={() => {
              setErr('');
              setSForm({ eventId: events?.data?.[0]?._id || '', label: '', startTime: '', endTime: '', capacity: 200, status: 'OPEN' });
              setSessionModal(true);
            }}
            className="btn-primary"
          >
            <Plus className="h-4 w-4" /> Add Session
          </button>
        }
      />

      <div className="mb-4 max-w-xs">
        <select value={eventFilter} onChange={(e) => { setEventFilter(e.target.value); setPage(1); }} className="input-dark">
          <option value="">All Events</option>
          {(events?.data || []).map((ev) => <option key={ev._id} value={ev._id}>{ev.title}</option>)}
        </select>
      </div>

      <div className="space-y-4">
        {(data?.data || []).map((s) => (
          <div key={s._id} className="rounded-2xl border border-slate-700/60 bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-700/60 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">{s.eventId?.title || 'Event'} — {s.label}</h3>
                  <StatusPill status={s.status} />
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  {new Date(s.startTime).toLocaleString('en-IN')} → {new Date(s.endTime).toLocaleString('en-IN')} • Capacity {s.capacity}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setErr('');
                    setTForm({ name: '', priceRupees: 499, totalQuantity: 100, maxPerBooking: 10, description: '' });
                    setTicketModal(s);
                  }}
                  className="btn-secondary"
                >
                  <Ticket className="h-3.5 w-3.5" /> Add Ticket Tier
                </button>
                <button onClick={() => window.confirm('Delete this session?') && deleteSession.mutate(s._id)} className="rounded-xl border border-rose-500/40 p-2 text-rose-400 hover:bg-rose-500/20">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(s.ticketTypes || []).map((tt) => (
                <div key={tt._id} className="rounded-xl border border-slate-700 bg-obsidian/70 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-white">
                    <span>{tt.name}</span>
                    <span className="text-neon-teal">{formatMoney(tt.priceMinor, tt.currency)}</span>
                  </div>
                  <div className="mt-2 flex justify-between text-[11px] text-slate-400">
                    <span>Sold: <strong className="text-white">{tt.soldQuantity}</strong></span>
                    <span>Held: <strong className="text-amber-300">{tt.reservedQuantity}</strong></span>
                    <span>Avail: <strong className="text-emerald-400">{tt.availableQuantity}</strong> / {tt.totalQuantity}</span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-700">
                    <div
                      className="h-full bg-gradient-to-r from-neon-pink to-neon-blue"
                      style={{ width: `${Math.min(100, Math.round(((tt.soldQuantity + tt.reservedQuantity) / tt.totalQuantity) * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
              {!s.ticketTypes?.length && <p className="text-xs text-slate-500">No ticket tiers yet. Click “Add Ticket Tier”.</p>}
            </div>
          </div>
        ))}
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />

      <Modal open={sessionModal} onClose={() => setSessionModal(false)} title="Create Session">
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); createSession.mutate(); }} className="space-y-3">
          <select required value={sForm.eventId} onChange={(e) => setSForm({ ...sForm, eventId: e.target.value })} className="input-dark">
            <option value="">Select Event</option>
            {(events?.data || []).map((ev) => <option key={ev._id} value={ev._id}>{ev.title}</option>)}
          </select>
          <input required placeholder="Label (e.g., Saturday Main Stage)" value={sForm.label} onChange={(e) => setSForm({ ...sForm, label: e.target.value })} className="input-dark" />
          <div className="grid grid-cols-2 gap-3">
            <div><label className="mb-1 block text-[11px] text-slate-400">Start</label><input required type="datetime-local" value={sForm.startTime} onChange={(e) => setSForm({ ...sForm, startTime: e.target.value })} className="input-dark" /></div>
            <div><label className="mb-1 block text-[11px] text-slate-400">End</label><input required type="datetime-local" value={sForm.endTime} onChange={(e) => setSForm({ ...sForm, endTime: e.target.value })} className="input-dark" /></div>
          </div>
          <input required type="number" min={1} placeholder="Capacity" value={sForm.capacity} onChange={(e) => setSForm({ ...sForm, capacity: e.target.value })} className="input-dark" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSessionModal(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={createSession.isPending} className="btn-primary">Create Session</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(ticketModal)} onClose={() => setTicketModal(null)} title={`Add Ticket Tier — ${ticketModal?.label || ''}`}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); createTicketType.mutate(); }} className="space-y-3">
          <input required placeholder="Tier Name (e.g., VIP Front Pit)" value={tForm.name} onChange={(e) => setTForm({ ...tForm, name: e.target.value })} className="input-dark" />
          <div className="grid grid-cols-3 gap-3">
            <div><label className="mb-1 block text-[11px] text-slate-400">Price (₹)</label><input required type="number" min={0} value={tForm.priceRupees} onChange={(e) => setTForm({ ...tForm, priceRupees: e.target.value })} className="input-dark" /></div>
            <div><label className="mb-1 block text-[11px] text-slate-400">Total Qty</label><input required type="number" min={1} value={tForm.totalQuantity} onChange={(e) => setTForm({ ...tForm, totalQuantity: e.target.value })} className="input-dark" /></div>
            <div><label className="mb-1 block text-[11px] text-slate-400">Max / Order</label><input required type="number" min={1} max={20} value={tForm.maxPerBooking} onChange={(e) => setTForm({ ...tForm, maxPerBooking: e.target.value })} className="input-dark" /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setTicketModal(null)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={createTicketType.isPending} className="btn-primary">Add Tier</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
