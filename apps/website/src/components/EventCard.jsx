import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, Radio } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';

export function formatShortDate(dateInput) {
  if (!dateInput) return 'Upcoming';
  return new Date(dateInput).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function EventCard({ event }) {
  const image =
    event.images?.[0] ||
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1000&q=80';
  const categoryName = event.categoryId?.name || 'Event';
  const locationText =
    event.mode === 'ONLINE'
      ? 'Online Event'
      : event.locationId
        ? `${event.locationId.venueName}, ${event.locationId.city}`
        : 'Venue TBA';

  return (
    <Link
      to={`/events/${event.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
        <img
          src={image}
          alt={event.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            {categoryName}
          </span>
          {event.mode !== 'OFFLINE' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-1 text-xs font-semibold text-white">
              <Radio className="h-3 w-3" /> {event.mode}
            </span>
          )}
        </div>
        {event.isFeatured && (
          <span className="absolute right-3 top-3 rounded-full bg-brand-500 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
            Featured
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-brand-600">
          <Calendar className="h-3.5 w-3.5" />
          <span>{formatShortDate(event.nextSession?.startTime)}</span>
        </div>

        <h3 className="line-clamp-2 text-base font-bold text-slate-900 group-hover:text-brand-600">
          {event.title}
        </h3>

        <div className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="line-clamp-1">{locationText}</span>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 mt-4">
          <div className="text-sm font-bold text-slate-900">
            {event.startingPriceMinor !== null && event.startingPriceMinor !== undefined
              ? `From ${formatMoney(event.startingPriceMinor)}`
              : 'View Tickets'}
          </div>
          <span className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-brand-500">
            Book Now
          </span>
        </div>
      </div>
    </Link>
  );
}
