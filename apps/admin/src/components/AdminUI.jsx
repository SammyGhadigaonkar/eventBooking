import React from 'react';
import { AlertCircle, X } from 'lucide-react';

export function Modal({ open, onClose, title, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-slate-700 bg-card p-6 shadow-2xl ${wide ? 'max-w-2xl' : 'max-w-lg'}`}>
        <div className="mb-4 flex items-center justify-between border-b border-slate-700/70 pb-3">
          <h3 className="text-lg font-bold text-white">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1 text-slate-400 hover:bg-slate-700/50 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function StatusPill({ status }) {
  const map = {
    PUBLISHED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    CONFIRMED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    SUCCEEDED: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    ACTIVE: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    OPEN: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    DRAFT: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    PENDING_PAYMENT: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    PENDING: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    INITIATED: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    CANCELLED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    FAILED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    SUSPENDED: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    REFUNDED: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    PARTIALLY_REFUNDED: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    EXPIRED: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
    RECONCILIATION_REQUIRED: 'bg-orange-500/20 text-orange-300 border-orange-500/30',
  };
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${map[status] || 'border-slate-600 bg-slate-700/40 text-slate-300'}`}>
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export function ErrorAlert({ message }) {
  if (!message) return null;
  return (
    <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="text-2xl font-extrabold text-white">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
      <span>
        Page {meta.page} of {meta.totalPages} ({meta.total} total)
      </span>
      <div className="flex gap-2">
        <button disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} className="btn-secondary disabled:opacity-40">
          Previous
        </button>
        <button disabled={meta.page >= meta.totalPages} onClick={() => onPage(meta.page + 1)} className="btn-secondary disabled:opacity-40">
          Next
        </button>
      </div>
    </div>
  );
}
