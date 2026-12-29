import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Search, Trash2, Eye, EyeOff } from 'lucide-react';
import { apiFetch, toQuery } from '../api.js';
import { ErrorAlert, Modal, PageHeader, Pagination, StatusPill } from '../components/AdminUI.jsx';

const emptyForm = {
  title: '', summary: '', description: '', categoryId: '', locationId: '', artistIds: [],
  mode: 'OFFLINE', onlineUrl: '', imageUrl: '', status: 'DRAFT', isFeatured: false, isPopular: false,
  language: 'English', ageLimit: 'All ages', durationMinutes: 120,
};

export function EventsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [err, setErr] = useState('');

  const { data } = useQuery({
    queryKey: ['admin-events', page, search, statusFilter],
    queryFn: () => apiFetch(`/admin/events${toQuery({ page, limit: 10, search, status: statusFilter })}`),
  });
  const { data: categories } = useQuery({ queryKey: ['admin-cats-all'], queryFn: () => apiFetch('/admin/categories?limit=50') });
  const { data: locations } = useQuery({ queryKey: ['admin-locs-all'], queryFn: () => apiFetch('/admin/locations?limit=50') });
  const { data: artists } = useQuery({ queryKey: ['admin-arts-all'], queryFn: () => apiFetch('/admin/artists?limit=50') });

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload = {
        ...form,
        locationId: form.locationId || null,
        images: form.imageUrl ? [form.imageUrl] : [],
        durationMinutes: Number(form.durationMinutes || 120),
      };
      delete payload.imageUrl;
      return editing
        ? apiFetch(`/admin/events/${editing._id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : apiFetch('/admin/events', { method: 'POST', body: JSON.stringify(payload) });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-events'] });
      setModalOpen(false);
      setErr('');
    },
    onError: (e) => setErr(e.details?.[0]?.message || e.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }) => apiFetch(`/admin/events/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-events'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiFetch(`/admin/events/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-events'] }),
  });

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, categoryId: categories?.data?.[0]?._id || '' });
    setErr('');
    setModalOpen(true);
  }

  function openEdit(ev) {
    setEditing(ev);
    setForm({
      title: ev.title,
      summary: ev.summary,
      description: ev.description,
      categoryId: ev.categoryId?._id || '',
      locationId: ev.locationId?._id || '',
      artistIds: (ev.artistIds || []).map((a) => a._id || a),
      mode: ev.mode,
      onlineUrl: ev.onlineUrl || '',
      imageUrl: ev.images?.[0] || '',
      status: ev.status,
      isFeatured: Boolean(ev.isFeatured),
      isPopular: Boolean(ev.isPopular),
      language: ev.language || 'English',
      ageLimit: ev.ageLimit || 'All ages',
      durationMinutes: ev.durationMinutes || 120,
    });
    setErr('');
    setModalOpen(true);
  }

  function toggleArtist(id) {
    setForm((prev) => ({
      ...prev,
      artistIds: prev.artistIds.includes(id) ? prev.artistIds.filter((x) => x !== id) : [...prev.artistIds, id],
    }));
  }

  return (
    <div>
      <PageHeader
        title="Event Management"
        subtitle="Create, edit, publish/unpublish, and curate featured events."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> New Event</button>}
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search events..." className="input-dark pl-9" />
        </div>
        <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="input-dark w-40">
          <option value="">All Status</option>
          <option value="DRAFT">Draft</option>
          <option value="PUBLISHED">Published</option>
          <option value="CANCELLED">Cancelled</option>
          <option value="COMPLETED">Completed</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2.5 pr-4">Title</th>
              <th className="py-2.5 pr-4">Category</th>
              <th className="py-2.5 pr-4">Mode</th>
              <th className="py-2.5 pr-4">Flags</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {(data?.data || []).map((ev) => (
              <tr key={ev._id}>
                <td className="py-3 pr-4 font-semibold text-white">{ev.title}</td>
                <td className="py-3 pr-4 text-slate-300">{ev.categoryId?.name || '—'}</td>
                <td className="py-3 pr-4 text-slate-300">{ev.mode}</td>
                <td className="py-3 pr-4">
                  {ev.isFeatured && <span className="mr-1 rounded bg-neon-pink/20 px-1.5 py-0.5 text-[10px] text-neon-pink">Featured</span>}
                  {ev.isPopular && <span className="rounded bg-neon-blue/20 px-1.5 py-0.5 text-[10px] text-neon-blue">Popular</span>}
                </td>
                <td className="py-3 pr-4"><StatusPill status={ev.status} /></td>
                <td className="py-3 text-right whitespace-nowrap">
                  <button
                    title={ev.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    onClick={() => statusMutation.mutate({ id: ev._id, status: ev.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED' })}
                    className="mr-1 rounded-lg p-1.5 text-neon-teal hover:bg-slate-700"
                  >
                    {ev.status === 'PUBLISHED' ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                  <button onClick={() => openEdit(ev)} className="mr-1 rounded-lg p-1.5 text-slate-300 hover:bg-slate-700"><Edit3 className="h-4 w-4" /></button>
                  <button onClick={() => window.confirm('Delete this event?') && deleteMutation.mutate(ev._id)} className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />

      <Modal wide open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Event' : 'Create Event'}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="space-y-3">
          <input required placeholder="Event Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
          <input required placeholder="Short Summary (min 10 chars)" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} className="input-dark" />
          <textarea required rows={3} placeholder="Full Description (min 20 chars)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
          <div className="grid gap-3 sm:grid-cols-2">
            <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input-dark">
              <option value="">Select Category</option>
              {(categories?.data || []).map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })} className="input-dark">
              <option value="">No physical venue (Online)</option>
              {(locations?.data || []).map((l) => <option key={l._id} value={l._id}>{l.venueName} ({l.city})</option>)}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <select value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })} className="input-dark">
              <option value="OFFLINE">OFFLINE</option>
              <option value="ONLINE">ONLINE</option>
              <option value="HYBRID">HYBRID</option>
            </select>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-dark">
              <option value="DRAFT">DRAFT</option>
              <option value="PUBLISHED">PUBLISHED</option>
              <option value="CANCELLED">CANCELLED</option>
              <option value="COMPLETED">COMPLETED</option>
            </select>
            <input type="number" min={10} placeholder="Duration (mins)" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} className="input-dark" />
          </div>
          <input placeholder="Cover Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-dark" />
          <div className="grid gap-3 sm:grid-cols-2">
            <input placeholder="Language" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} className="input-dark" />
            <input placeholder="Age Limit" value={form.ageLimit} onChange={(e) => setForm({ ...form, ageLimit: e.target.value })} className="input-dark" />
          </div>
          <div>
            <div className="mb-1 text-xs font-semibold text-slate-400">Assign Artists</div>
            <div className="flex flex-wrap gap-2">
              {(artists?.data || []).map((a) => (
                <button
                  key={a._id}
                  type="button"
                  onClick={() => toggleArtist(a._id)}
                  className={`rounded-full border px-3 py-1 text-xs ${form.artistIds.includes(a._id) ? 'border-neon-pink bg-neon-pink/20 text-white' : 'border-slate-600 text-slate-400'}`}
                >
                  {a.name}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-5 pt-1 text-xs text-slate-300">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isFeatured} onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.isPopular} onChange={(e) => setForm({ ...form, isPopular: e.target.checked })} /> Popular</label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary">Save Event</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
