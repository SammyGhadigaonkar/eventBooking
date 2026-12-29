import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, Trash2, Edit3 } from 'lucide-react';
import { apiFetch, toQuery } from '../api.js';
import { ErrorAlert, Modal, PageHeader, Pagination, StatusPill } from '../components/AdminUI.jsx';

export function UsersPage() {
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'USER', status: 'ACTIVE' });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', page, search, roleFilter],
    queryFn: () => apiFetch(`/admin/users${toQuery({ page, limit: 10, search, role: roleFilter })}`),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      editing
        ? apiFetch(`/admin/users/${editing._id}`, {
            method: 'PATCH',
            body: JSON.stringify({ name: form.name, phone: form.phone, role: form.role, status: form.status }),
          })
        : apiFetch('/admin/users', { method: 'POST', body: JSON.stringify(form) }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['admin-users'] });
      setModalOpen(false);
      setEditing(null);
      setErr('');
    },
    onError: (e) => setErr(e.details?.[0]?.message || e.message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => apiFetch(`/admin/users/${id}`, { method: 'DELETE' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-users'] }),
    onError: (e) => setErr(e.message),
  });

  function openCreate() {
    setEditing(null);
    setForm({ name: '', email: '', phone: '', password: '', role: 'USER', status: 'ACTIVE' });
    setErr('');
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({ name: u.name, email: u.email, phone: u.phone || '', password: '', role: u.role, status: u.status });
    setErr('');
    setModalOpen(true);
  }

  const users = data?.data || [];

  return (
    <div>
      <PageHeader
        title="User Management"
        subtitle="Create, update, filter, and deactivate user accounts."
        action={<button onClick={openCreate} className="btn-primary"><Plus className="h-4 w-4" /> Add User</button>}
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search name or email..." className="input-dark pl-9" />
        </div>
        <select value={roleFilter} onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }} className="input-dark w-40">
          <option value="">All Roles</option>
          <option value="USER">User</option>
          <option value="ADMIN">Admin</option>
        </select>
      </div>

      <ErrorAlert message={!modalOpen ? err : ''} />

      <div className="overflow-x-auto rounded-2xl border border-slate-700/60 bg-card p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-700 text-slate-400">
              <th className="py-2.5 pr-4">Name</th>
              <th className="py-2.5 pr-4">Email</th>
              <th className="py-2.5 pr-4">Role</th>
              <th className="py-2.5 pr-4">Status</th>
              <th className="py-2.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-700/50">
            {isLoading && <tr><td colSpan={5} className="py-8 text-center text-slate-400">Loading...</td></tr>}
            {users.map((u) => (
              <tr key={u._id}>
                <td className="py-3 pr-4 font-semibold text-white">{u.name}</td>
                <td className="py-3 pr-4 text-slate-300">{u.email}</td>
                <td className="py-3 pr-4 text-neon-blue font-bold">{u.role}</td>
                <td className="py-3 pr-4"><StatusPill status={u.status} /></td>
                <td className="py-3 text-right">
                  <button onClick={() => openEdit(u)} className="mr-2 rounded-lg p-1.5 text-slate-300 hover:bg-slate-700"><Edit3 className="h-4 w-4" /></button>
                  <button onClick={() => window.confirm('Deactivate this user?') && deleteMutation.mutate(u._id)} className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"><Trash2 className="h-4 w-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={data?.meta} onPage={setPage} />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit User' : 'Create User'}>
        <ErrorAlert message={err} />
        <form onSubmit={(e) => { e.preventDefault(); saveMutation.mutate(); }} className="space-y-3">
          <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input-dark" />
          <input required disabled={Boolean(editing)} type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-dark disabled:opacity-50" />
          <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="input-dark" />
          {!editing && <input required type="password" placeholder="Password (min 8, 1 uppercase & 1 number)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="input-dark" />}
          <div className="grid grid-cols-2 gap-3">
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="input-dark">
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-dark">
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saveMutation.isPending} className="btn-primary">Save User</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
