import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, Compass, Flame, MapPin, Search, Sparkles } from 'lucide-react';
import { apiFetch } from '../api.js';
import { EventCard } from '../components/EventCard.jsx';
import { EmptyState, ErrorBanner, LoadingGrid } from '../components/UI.jsx';

export function HomePage() {
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  const { data: featured, isLoading: featLoading, error: featErr } = useQuery({
    queryKey: ['events', 'featured'],
    queryFn: () => apiFetch('/events?featured=true&limit=6'),
  });
  const { data: popular } = useQuery({
    queryKey: ['events', 'popular'],
    queryFn: () => apiFetch('/events?popular=true&limit=6'),
  });
  const { data: upcoming, isLoading: upLoading } = useQuery({
    queryKey: ['events', 'upcoming'],
    queryFn: () => apiFetch('/events?limit=6&sortBy=createdAt&sortOrder=desc'),
  });
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => apiFetch('/categories'),
  });
  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: () => apiFetch('/locations?limit=6'),
  });
  const { data: artists } = useQuery({
    queryKey: ['artists'],
    queryFn: () => apiFetch('/artists?limit=6'),
  });

  function onHeroSearch(e) {
    e.preventDefault();
    navigate(searchTerm.trim() ? `/events?search=${encodeURIComponent(searchTerm.trim())}` : '/events');
  }

  function dateLink(days) {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + days);
    return `/events?dateFrom=${encodeURIComponent(start.toISOString())}&dateTo=${encodeURIComponent(end.toISOString())}`;
  }

  const featuredList = featured?.data || [];
  const popularList = popular?.data || [];
  const upcomingList = upcoming?.data || [];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,51,102,0.32),transparent_48%),radial-gradient(circle_at_bottom_left,rgba(255,107,53,0.22),transparent_42%)]" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-pink-200 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-brand-500" /> Live concerts, comedy, workshops & more
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-6xl">
              Step out for experiences{' '}
              <span className="bg-gradient-to-r from-brand-500 to-orange-400 bg-clip-text text-transparent">
                worth remembering
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-300 sm:text-lg">
              Browse curated events across your city and online. Real-time seat holds, instant QR tickets, and verified checkout.
            </p>

            <form onSubmit={onHeroSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by event, artist, or genre..."
                  className="w-full rounded-xl border border-white/15 bg-white/10 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 backdrop-blur focus:border-brand-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-500/25 transition hover:bg-brand-600"
              >
                Explore Events
              </button>
            </form>

            {/* Quick Date Discovery */}
            <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-slate-400">Quick discover:</span>
              <Link to={dateLink(1)} className="rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20">
                Today
              </Link>
              <Link to={dateLink(3)} className="rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20">
                Next 3 Days
              </Link>
              <Link to={dateLink(7)} className="rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20">
                This Week
              </Link>
              <Link to="/events?mode=ONLINE" className="rounded-full bg-white/10 px-3 py-1 font-medium hover:bg-white/20">
                Online Live
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <Compass className="h-5 w-5 text-brand-500" /> Browse by Category
          </h2>
          <Link to="/events" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:underline">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {(categories?.data || []).map((cat) => (
            <Link
              key={cat._id}
              to={`/events?category=${encodeURIComponent(cat.slug)}`}
              className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-brand-500 hover:bg-brand-50 hover:text-brand-700"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Featured Events */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Sparkles className="h-5 w-5 text-brand-500" /> Featured Events
          </h2>
          <Link to="/events?featured=true" className="text-sm font-semibold text-brand-600 hover:underline">
            See all →
          </Link>
        </div>
        {featErr && <ErrorBanner message={featErr.message} />}
        {featLoading ? (
          <LoadingGrid count={3} />
        ) : featuredList.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredList.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No featured events yet"
            description="Run the API seed script or publish featured events from the Admin Dashboard."
          />
        )}
      </section>

      {/* Popular Events */}
      {popularList.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <Flame className="h-5 w-5 text-orange-500" /> Trending & Popular
            </h2>
            <Link to="/events?popular=true" className="text-sm font-semibold text-brand-600 hover:underline">
              See all →
            </Link>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {popularList.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        </section>
      )}

      {/* Venues / Location Discovery */}
      {(locations?.data || []).length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
              <MapPin className="h-5 w-5 text-brand-500" /> Popular Venues
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {locations.data.map((loc) => (
              <Link
                key={loc._id}
                to={`/locations/${loc.slug}`}
                className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md"
              >
                <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                  <img
                    src={
                      loc.imageUrl ||
                      'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=800&q=80'
                    }
                    alt={loc.venueName}
                    className="h-full w-full object-cover transition group-hover:scale-105"
                  />
                </div>
                <div className="p-4">
                  <h3 className="font-bold text-slate-900 group-hover:text-brand-600">{loc.venueName}</h3>
                  <p className="mt-1 text-xs text-slate-500">{loc.city}{loc.state ? `, ${loc.state}` : ''}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Artists */}
      {(artists?.data || []).length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <h2 className="mb-6 text-2xl font-extrabold text-slate-900">Featured Artists</h2>
          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
            {artists.data.map((artist) => (
              <Link
                key={artist._id}
                to={`/artists/${artist.slug}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <img
                  src={
                    artist.imageUrl ||
                    'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={artist.name}
                  className="h-24 w-24 rounded-full object-cover ring-4 ring-slate-100 transition group-hover:ring-brand-100"
                />
                <h3 className="mt-3 text-sm font-bold text-slate-900 group-hover:text-brand-600">{artist.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">{artist.genre || 'Performer'}</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Upcoming Events */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <Calendar className="h-5 w-5 text-brand-500" /> Latest & Upcoming
          </h2>
          <Link to="/events" className="text-sm font-semibold text-brand-600 hover:underline">
            Explore all →
          </Link>
        </div>
        {upLoading ? (
          <LoadingGrid count={3} />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingList.map((e) => (
              <EventCard key={e._id} event={e} />
            ))}
          </div>
        )}
      </section>

      {/* Promo CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-gradient-to-r from-ink via-slate-900 to-rose-950 p-8 text-white sm:p-12">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="max-w-xl">
              <h2 className="text-2xl font-extrabold sm:text-3xl">Instant QR Tickets. Zero Overselling.</h2>
              <p className="mt-2 text-sm text-slate-300">
                Every booking holds your exact tickets securely while you check out, backed by verified payment confirmation and instant digital passes.
              </p>
            </div>
            <Link
              to="/events"
              className="shrink-0 rounded-xl bg-brand-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-brand-600"
            >
              Find Your Next Event
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
