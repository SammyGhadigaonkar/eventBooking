import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ExternalLink, MapPin, Music } from 'lucide-react';
import { apiFetch } from '../api.js';
import { EventCard } from '../components/EventCard.jsx';
import { EmptyState, ErrorBanner } from '../components/UI.jsx';

export function LocationPage() {
  const { slug } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['location', slug],
    queryFn: () => apiFetch(`/locations/${slug}`),
  });
  const loc = data?.data;

  if (isLoading) return <div className="py-20 text-center text-sm text-slate-500">Loading venue...</div>;
  if (error || !loc) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBanner message={error?.message || 'Venue not found'} /></div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="grid md:grid-cols-2">
          <div className="h-64 md:h-auto">
            <img
              src={loc.imageUrl || 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1000&q=80'}
              alt={loc.venueName}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex flex-col justify-center p-8">
            <div className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
              <MapPin className="h-3.5 w-3.5" /> {loc.city}{loc.state ? `, ${loc.state}` : ''}
            </div>
            <h1 className="mt-3 text-3xl font-extrabold text-slate-900">{loc.venueName}</h1>
            <p className="mt-2 text-sm text-slate-500">{loc.addressLine}, {loc.city} {loc.postalCode}</p>
            {loc.description && <p className="mt-4 text-sm leading-relaxed text-slate-600">{loc.description}</p>}
            {loc.capacity && <p className="mt-3 text-xs font-semibold text-slate-500">Venue Capacity: {loc.capacity.toLocaleString()}</p>}
            {loc.mapUrl && (
              <a
                href={loc.mapUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-500"
              >
                View on Google Maps <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>

      <h2 className="mt-10 mb-5 text-2xl font-extrabold text-slate-900">Events at {loc.name}</h2>
      {(loc.events || []).length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loc.events.map((e) => (
            <EventCard key={e._id} event={{ ...e, locationId: loc }} />
          ))}
        </div>
      ) : (
        <EmptyState title="No upcoming events at this venue" description="Check back soon for new shows." />
      )}
    </div>
  );
}

export function ArtistPage() {
  const { slug } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['artist', slug],
    queryFn: () => apiFetch(`/artists/${slug}`),
  });
  const artist = data?.data;

  if (isLoading) return <div className="py-20 text-center text-sm text-slate-500">Loading artist...</div>;
  if (error || !artist) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBanner message={error?.message || 'Artist not found'} /></div>;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col items-center gap-6 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm md:flex-row">
        <img
          src={artist.imageUrl || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=600&q=80'}
          alt={artist.name}
          className="h-40 w-40 rounded-full object-cover ring-4 ring-brand-50"
        />
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-600">
            <Music className="h-3.5 w-3.5" /> {artist.genre || 'Featured Artist'}
          </span>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">{artist.name}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">{artist.bio || 'Bio coming soon.'}</p>
        </div>
      </div>

      <h2 className="mt-10 mb-5 text-2xl font-extrabold text-slate-900">Upcoming Shows</h2>
      {(artist.events || []).length ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {artist.events.map((e) => (
            <EventCard key={e._id} event={e} />
          ))}
        </div>
      ) : (
        <EmptyState title="No scheduled shows right now" description="Explore other upcoming events on EventPulse." />
      )}
    </div>
  );
}
