import React from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search, X } from 'lucide-react';
import { apiFetch, toQuery } from '../api.js';
import { EventCard } from '../components/EventCard.jsx';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/UI.jsx';

export function EventsPage() {
  const [params, setParams] = useSearchParams();

  const filters = {
    search: params.get('search') || '',
    category: params.get('category') || '',
    location: params.get('location') || '',
    artist: params.get('artist') || '',
    mode: params.get('mode') || '',
    dateFrom: params.get('dateFrom') || '',
    dateTo: params.get('dateTo') || '',
    featured: params.get('featured') || '',
    popular: params.get('popular') || '',
    sortBy: params.get('sortBy') || 'createdAt',
    sortOrder: params.get('sortOrder') || 'desc',
    page: Number(params.get('page') || 1),
    limit: 9,
  };

  function updateFilter(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '1');
    setParams(next);
  }

  function clearFilters() {
    setParams({});
  }

  const { data, isLoading, error } = useQuery({
    queryKey: ['events-list', filters],
    queryFn: () => apiFetch(`/events${toQuery(filters)}`),
  });
  const { data: categories } = useQuery({ queryKey: ['categories'], queryFn: () => apiFetch('/categories') });
  const { data: locations } = useQuery({ queryKey: ['locations-filter'], queryFn: () => apiFetch('/locations?limit=50') });
  const { data: artists } = useQuery({ queryKey: ['artists-filter'], queryFn: () => apiFetch('/artists?limit=50') });

  const events = data?.data || [];
  const meta = data?.meta || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Explore Events</h1>
          <p className="mt-1 text-sm text-slate-500">
            {meta.total} upcoming experience{meta.total === 1 ? '' : 's'} available
          </p>
        </div>
        <button
          onClick={clearFilters}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <X className="h-3.5 w-3.5" /> Reset Filters
        </button>
      </div>

      {/* Filters Bar */}
      <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          <Filter className="h-3.5 w-3.5" /> Filter & Sort
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={filters.search}
              onChange={(e) => updateFilter('search', e.target.value)}
              placeholder="Search titles, tags..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm focus:border-brand-500 focus:outline-none"
            />
          </div>

          <select
            value={filters.category}
            onChange={(e) => updateFilter('category', e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Categories</option>
            {(categories?.data || []).map((c) => (
              <option key={c._id} value={c.slug}>{c.name}</option>
            ))}
          </select>

          <select
            value={filters.location}
            onChange={(e) => updateFilter('location', e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Locations</option>
            {(locations?.data || []).map((l) => (
              <option key={l._id} value={l.slug}>{l.venueName} ({l.city})</option>
            ))}
          </select>

          <select
            value={filters.artist}
            onChange={(e) => updateFilter('artist', e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="">All Artists</option>
            {(artists?.data || []).map((a) => (
              <option key={a._id} value={a.slug}>{a.name}</option>
            ))}
          </select>

          <select
            value={`${filters.sortBy}:${filters.sortOrder}`}
            onChange={(e) => {
              const [sb, so] = e.target.value.split(':');
              const next = new URLSearchParams(params);
              next.set('sortBy', sb);
              next.set('sortOrder', so);
              setParams(next);
            }}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          >
            <option value="createdAt:desc">Newest First</option>
            <option value="title:asc">Title A–Z</option>
            <option value="title:desc">Title Z–A</option>
          </select>
        </div>

        <div className="mt-3 flex flex-wrap gap-3">
          <select
            value={filters.mode}
            onChange={(e) => updateFilter('mode', e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium focus:border-brand-500 focus:outline-none"
          >
            <option value="">Any Mode</option>
            <option value="OFFLINE">In-Person</option>
            <option value="ONLINE">Online</option>
            <option value="HYBRID">Hybrid</option>
          </select>
          <input
            type="date"
            value={filters.dateFrom ? filters.dateFrom.slice(0, 10) : ''}
            onChange={(e) => updateFilter('dateFrom', e.target.value ? new Date(e.target.value).toISOString() : '')}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
            aria-label="Date from"
          />
          <input
            type="date"
            value={filters.dateTo ? filters.dateTo.slice(0, 10) : ''}
            onChange={(e) => updateFilter('dateTo', e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : '')}
            className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs focus:border-brand-500 focus:outline-none"
            aria-label="Date to"
          />
        </div>
      </div>

      {error && <div className="mb-6"><ErrorBanner message={error.message} /></div>}

      {isLoading ? (
        <LoadingGrid count={6} />
      ) : events.length === 0 ? (
        <EmptyState
          title="No matching events"
          description="Try clearing a filter or searching for another city or category."
          action={
            <button onClick={clearFilters} className="rounded-xl bg-brand-500 px-4 py-2 text-sm font-semibold text-white">
              Show All Events
            </button>
          }
        />
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard key={event._id} event={event} />
            ))}
          </div>

          {meta.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              <button
                disabled={meta.page <= 1}
                onClick={() => updateFilter('page', meta.page - 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Previous
              </button>
              <span className="px-3 text-sm font-medium text-slate-600">
                Page {meta.page} of {meta.totalPages}
              </span>
              <button
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateFilter('page', meta.page + 1)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
