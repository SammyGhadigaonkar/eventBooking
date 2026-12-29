import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Plus, Trash2 } from 'lucide-react';
import { apiFetch, toQuery } from '../api.js';
import { ErrorAlert, Modal, PageHeader, Pagination } from '../components/AdminUI.jsx';

export function CategoriesAdminPage() {
  const qc = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', icon: 'sparkles', isActive: true });
  const [err, setErr] = useState('');

  const { data } = useQuery({ queryKey: ['admin-categories'], queryFn: () => apiFetch('/admin/categories?limit=50') });

  const save = useMutation({
    mutationFn: () =>
      editing
        ? apiFetch(`/admin/categories/${editing._id}`, { method: 'PATCH', body: JSON.stringify(form) })
        : apiFetch('/admin/categories', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-categories'] }); setModalOpen(false); setErr(''); },
    onError: (e) => setErr(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => apiFetch(`/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-categories'] }),
    onError: (e) => setErr(e.message),
  });

  return (
    <div>
      <PageHeader title="Categories" subtitle="Organize events into discoverable categories." action={<button onClick={() => { setEditing(null); setForm({ name: '', description: '', icon: 'sparkles', isActive: true }); setErr(''); setModalOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" /> Add Category</button>} />
      <ErrorAlert message={!modalOpen ? err : ''} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.data || []).map((c) => (
          <div key={c._id} className="rounded-2xl border border-slate-700/60 bg-card p-5">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-bold text-white">{c.name}</h3>
                <p className="mt-1 text-xs text-slate-400">{c.description || c.slug}</p>
              </div>
              <div className="flex gap-1">
                <button onClick={() => { setEditing(c); setForm({ name: c.name, description: c.description || '', icon: c.icon || 'sparkles', isActive: c.isActive }); setModalOpen(true); }} className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-700"><Edit3 className="h-4 w-4" /></button>
                <button onClick={() => window.confirm('Delete category?') && del.mutate(c._id)} className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Category' : 'Add Category'}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <input required placeholder="Category Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-dark" />
          <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

export function LocationsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', venueName: '', addressLine: '', city: '', state: '', country: 'India', postalCode: '', capacity: '', imageUrl: '', description: '' });

  const { data } = useQuery({ queryKey: ['admin-locations', page], queryFn: () => apiFetch(`/admin/locations${toQuery({ page, limit: 10 })}`) });

  const save = useMutation({
    mutationFn: () => {
      const payload = { ...form, capacity: form.capacity ? Number(form.capacity) : null };
      return editing
        ? apiFetch(`/admin/locations/${editing._id}`, { method: 'PATCH', body: JSON.stringify(payload) })
        : apiFetch('/admin/locations', { method: 'POST', body: JSON.stringify(payload) });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-locations'] }); setModalOpen(false); setErr(''); },
    onError: (e) => setErr(e.details?.[0]?.message || e.message),
  });
  const del = useMutation({
    mutationFn: (id) => apiFetch(`/admin/locations/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-locations'] }),
  });

  return (
    <div>
      <PageHeader title="Location Management" subtitle="Manage event venues, addresses, and capacities." action={<button onClick={() => { setEditing(null); setForm({ name: '', venueName: '', addressLine: '', city: '', state: '', country: 'India', postalCode: '', capacity: '', imageUrl: '', description: '' }); setErr(''); setModalOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" /> Add Location</button>} />
      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead><tr className="border-b border-slate-700 text-slate-400"><th className="py-2 pr-4">Venue</th><th className="py-2 pr-4">City</th><th className="py-2 pr-4">Capacity</th><th className="py-2 text-right">Actions</th></tr></thead>
          <tbody className="divide-y divide-slate-700/50">
            {(data?.data || []).map((l) => (
              <tr key={l._id}>
                <td className="py-3 pr-4 font-semibold text-white">{l.venueName}</td>
                <td className="py-3 pr-4 text-slate-300">{l.city}{l.state ? `, ${l.state}` : ''}</td>
                <td className="py-3 pr-4 text-slate-300">{l.capacity || '—'}</td>
                <td className="py-3 text-right">
                  <button onClick={() => { setEditing(l); setForm({ ...l, capacity: l.capacity || '' }); setModalOpen(true); }} className="mr-1 rounded-lg p-1.5 text-slate-300 hover:bg-slate-700"><Edit3 className="h-4 w-4" /></button>
                  <button onClick={() => window.confirm('Delete location?') && del.mutate(l._id)} className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Location' : 'Add Location'}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <input required placeholder="Short Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-dark" />
          <input required placeholder="Venue Name" value={form.venueName} onChange={(e) => setForm({ ...form, venueName: e.target.value })} className="input-dark" />
          <input required placeholder="Address Line" value={form.addressLine} onChange={(e) => setForm({ ...form, addressLine: e.target.value })} className="input-dark" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input-dark" />
            <input placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="input-dark" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Postal Code" value={form.postalCode} onChange={(e) => setForm({ ...form, postalCode: e.target.value })} className="input-dark" />
            <input type="number" placeholder="Capacity" value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value })} className="input-dark" />
          </div>
          <input placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-dark" />
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}

export function ArtistsAdminPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', genre: '', bio: '', imageUrl: '' });

  const { data } = useQuery({ queryKey: ['admin-artists', page], queryFn: () => apiFetch(`/admin/artists${toQuery({ page, limit: 12 })}`) });
  const save = useMutation({
    mutationFn: () =>
      editing
        ? apiFetch(`/admin/artists/${editing._id}`, { method: 'PATCH', body: JSON.stringify(form) })
        : apiFetch('/admin/artists', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-artists'] }); setModalOpen(false); setErr(''); },
    onError: (e) => setErr(e.message),
  });
  const del = useMutation({
    mutationFn: (id) => apiFetch(`/admin/artists/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-artists'] }),
  });

  return (
    <div>
      <PageHeader title="Artist Management" subtitle="Manage performers, speakers, and headliners." action={<button onClick={() => { setEditing(null); setForm({ name: '', genre: '', bio: '', imageUrl: '' }); setErr(''); setModalOpen(true); }} className="btn-primary"><Plus className="h-4 w-4" /> Add Artist</button>} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(data?.data || []).map((a) => (
          <div key={a._id} className="flex items-center gap-3 rounded-2xl border border-slate-700/60 bg-card p-4">
            <img src={a.imageUrl || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=160&q=80'} alt={a.name} className="h-14 w-14 rounded-full object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-bold text-white">{a.name}</div>
              <div className="truncate text-xs text-slate-400">{a.genre || 'Performer'}</div>
            </div>
            <div className="flex gap-1">
              <button onClick={() => { setEditing(a); setForm({ name: a.name, genre: a.genre || '', bio: a.bio || '', imageUrl: a.imageUrl || '' }); setModalOpen(true); }} className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-700"><Edit3 className="h-4 w-4" /></button>
              <button onClick={() => window.confirm('Delete artist?') && del.mutate(a._id)} className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
            </div>
          </div>
        ))}
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Artist' : 'Add Artist'}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="space-y-3">
          <input required placeholder="Artist Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-dark" />
          <input placeholder="Genre / Role" value={form.genre} onChange={(e) => setForm({ ...form, genre: e.target.value })} className="input-dark" />
          <textarea rows={3} placeholder="Bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} className="input-dark" />
          <input placeholder="Image URL" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className="input-dark" />
          <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button><button type="submit" className="btn-primary">Save</button></div>
        </form>
      </Modal>
    </div>
  );
}
