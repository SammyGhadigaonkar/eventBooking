import React from 'react';
import { AlertCircle, Inbox } from 'lucide-react';

export function LoadingGrid({ count = 6 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="aspect-[16/10] animate-pulse bg-slate-200" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
            <div className="h-5 w-3/4 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-slate-200" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ title = 'Nothing found', description = 'Try adjusting your filters.', action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
      <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400">
        <Inbox className="h-6 w-6" />
      </div>
      <h3 className="text-base font-bold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorBanner({ message }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message || 'Something went wrong. Please try again.'}</span>
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    CONFIRMED: 'bg-emerald-100 text-emerald-700',
    SUCCEEDED: 'bg-emerald-100 text-emerald-700',
    VALID: 'bg-emerald-100 text-emerald-700',
    PENDING_PAYMENT: 'bg-amber-100 text-amber-700',
    PENDING: 'bg-amber-100 text-amber-700',
    INITIATED: 'bg-sky-100 text-sky-700',
    CANCELLED: 'bg-rose-100 text-rose-700',
    FAILED: 'bg-rose-100 text-rose-700',
    EXPIRED: 'bg-slate-200 text-slate-700',
    REFUNDED: 'bg-purple-100 text-purple-700',
    PARTIALLY_REFUNDED: 'bg-purple-100 text-purple-700',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        styles[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {String(status || '').replace(/_/g, ' ')}
    </span>
  );
}

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-6 text-center">
          <h1 className="text-3xl font-extrabold text-slate-900">Something went wrong</h1>
          <p className="mt-2 text-sm text-slate-500">An unexpected error occurred in the interface.</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-600"
          >
            Reload Page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
