import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Calendar, Clock, Globe, MapPin, Minus, Plus, ShieldCheck, Ticket, Users } from 'lucide-react';
import { computeBookingTotals, formatMoney } from '@eventpulse/shared';
import { apiFetch } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import { ErrorBanner } from '../components/UI.jsx';

export function EventDetailsPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedSessionId, setSelectedSessionId] = useState(null);
  const [quantities, setQuantities] = useState({});
  const [bookingError, setBookingError] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['event-detail', slug],
    queryFn: () => apiFetch(`/events/${slug}`),
  });

  const event = data?.data;
  const sessions = event?.sessions || [];
  const activeSession = useMemo(() => {
    if (!sessions.length) return null;
    return sessions.find((s) => s._id === selectedSessionId) || sessions[0];
  }, [sessions, selectedSessionId]);

  const selectedItems = useMemo(() => {
    if (!activeSession) return [];
    return (activeSession.ticketTypes || [])
      .map((tt) => ({ ticketType: tt, quantity: quantities[tt._id] || 0 }))
      .filter((x) => x.quantity > 0);
  }, [activeSession, quantities]);

  const previewTotals = useMemo(() => {
    if (!selectedItems.length) return null;
    return computeBookingTotals({
      items: selectedItems.map((x) => ({
        ticketTypeId: x.ticketType._id,
        quantity: x.quantity,
        unitPriceMinor: x.ticketType.priceMinor,
      })),
      convenienceFeePercent: 5,
      taxPercent: 18,
      currency: selectedItems[0].ticketType.currency || 'INR',
    });
  }, [selectedItems]);

  const createBookingMutation = useMutation({
    mutationFn: () =>
      apiFetch('/bookings', {
        method: 'POST',
        headers: { 'Idempotency-Key': `web-${activeSession._id}-${crypto.randomUUID()}` },
        body: JSON.stringify({
          sessionId: activeSession._id,
          items: selectedItems.map((x) => ({
            ticketTypeId: x.ticketType._id,
            quantity: x.quantity,
          })),
        }),
      }),
    onSuccess: (res) => {
      navigate(`/bookings/${res.data._id}`);
    },
    onError: (err) => setBookingError(err.message),
  });

  function setQty(tt, delta) {
    setBookingError('');
    setQuantities((prev) => {
      const current = prev[tt._id] || 0;
      const cap = Math.min(tt.availableQuantity, tt.maxPerBooking);
      const next = Math.max(0, Math.min(cap, current + delta));
      return { ...prev, [tt._id]: next };
    });
  }

  function handleBook() {
    if (!user) {
      navigate('/login', { state: { from: `/events/${slug}` } });
      return;
    }
    if (!selectedItems.length) {
      setBookingError('Please select at least one ticket.');
      return;
    }
    createBookingMutation.mutate();
  }

  if (isLoading) return <div className="mx-auto max-w-6xl px-4 py-16 text-center text-slate-500">Loading event...</div>;
  if (error || !event) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBanner message={error?.message || 'Event not found'} /></div>;

  const heroImage =
    event.images?.[0] ||
    'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=1400&q=80';

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="relative h-64 sm:h-96">
          <img src={heroImage} alt={event.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/25 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="mb-2 flex flex-wrap gap-2">
              <span className="rounded-full bg-brand-500 px-3 py-1 text-xs font-bold">{event.categoryId?.name}</span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">{event.mode}</span>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">{event.ageLimit}</span>
            </div>
            <h1 className="text-2xl font-extrabold sm:text-4xl">{event.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-200 sm:text-base">{event.summary}</p>
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        {/* Left: Details */}
        <div className="space-y-8 lg:col-span-2">
          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:grid-cols-3">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 text-brand-500" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400">Duration</div>
                <div className="text-sm font-bold text-slate-900">{event.durationMinutes} mins</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Globe className="mt-0.5 h-5 w-5 text-brand-500" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400">Language</div>
                <div className="text-sm font-bold text-slate-900">{event.language}</div>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Users className="mt-0.5 h-5 w-5 text-brand-500" />
              <div>
                <div className="text-xs font-semibold uppercase text-slate-400">Age Guide</div>
                <div className="text-sm font-bold text-slate-900">{event.ageLimit}</div>
              </div>
            </div>
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-xl font-extrabold text-slate-900">About the Event</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-slate-600">{event.description}</p>
          </section>

          {event.locationId && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-extrabold text-slate-900">Venue & Location</h2>
              <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-1 h-5 w-5 text-brand-500" />
                  <div>
                    <Link to={`/locations/${event.locationId.slug}`} className="text-base font-bold text-slate-900 hover:text-brand-600">
                      {event.locationId.venueName}
                    </Link>
                    <p className="text-sm text-slate-500">
                      {event.locationId.addressLine}, {event.locationId.city} {event.locationId.postalCode}
                    </p>
                  </div>
                </div>
                {event.locationId.mapUrl && (
                  <a
                    href={event.locationId.mapUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Open in Maps ↗
                  </a>
                )}
              </div>
            </section>
          )}

          {(event.artistIds || []).length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-xl font-extrabold text-slate-900">Lineup & Artists</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {event.artistIds.map((artist) => (
                  <Link
                    key={artist._id}
                    to={`/artists/${artist.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40"
                  >
                    <img
                      src={artist.imageUrl || 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=200&q=80'}
                      alt={artist.name}
                      className="h-14 w-14 rounded-full object-cover"
                    />
                    <div>
                      <div className="font-bold text-slate-900">{artist.name}</div>
                      <div className="text-xs text-slate-500">{artist.genre}</div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Booking Card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
            <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
              <Ticket className="h-5 w-5 text-brand-500" /> Select Tickets
            </h2>

            {sessions.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No sessions scheduled yet for this event.</p>
            ) : (
              <>
                <div className="mt-4 space-y-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">1. Choose Session</div>
                  {sessions.map((s) => {
                    const selected = activeSession?._id === s._id;
                    return (
                      <button
                        key={s._id}
                        type="button"
                        onClick={() => {
                          setSelectedSessionId(s._id);
                          setQuantities({});
                          setBookingError('');
                        }}
                        className={`w-full rounded-xl border p-3 text-left transition ${
                          selected ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                          <span>{s.label}</span>
                          <span className="text-[11px] font-semibold uppercase text-brand-600">{s.status}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(s.startTime).toLocaleString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">2. Select Quantity</div>
                  {(activeSession?.ticketTypes || []).map((tt) => {
                    const qty = quantities[tt._id] || 0;
                    const soldOut = tt.availableQuantity <= 0;
                    return (
                      <div key={tt._id} className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-slate-900">{tt.name}</div>
                            <div className="text-xs font-semibold text-brand-600">{formatMoney(tt.priceMinor, tt.currency)}</div>
                            <div className="mt-0.5 text-[11px] text-slate-500">
                              {soldOut ? 'Sold Out' : `${tt.availableQuantity} left • max ${tt.maxPerBooking}/order`}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={qty === 0}
                              onClick={() => setQty(tt, -1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-30"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-bold">{qty}</span>
                            <button
                              type="button"
                              disabled={soldOut || qty >= Math.min(tt.availableQuantity, tt.maxPerBooking)}
                              onClick={() => setQty(tt, 1)}
                              className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 disabled:opacity-30"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {previewTotals && (
                  <div className="mt-5 space-y-1.5 rounded-xl bg-slate-50 p-4 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{formatMoney(previewTotals.subtotalMinor, previewTotals.currency)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Convenience Fee (5%)</span>
                      <span>{formatMoney(previewTotals.feeMinor, previewTotals.currency)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Tax on Fee (18% GST)</span>
                      <span>{formatMoney(previewTotals.taxMinor, previewTotals.currency)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-slate-900">
                      <span>Estimated Total</span>
                      <span>{formatMoney(previewTotals.totalMinor, previewTotals.currency)}</span>
                    </div>
                  </div>
                )}

                {bookingError && <div className="mt-4"><ErrorBanner message={bookingError} /></div>}

                <button
                  type="button"
                  disabled={createBookingMutation.isPending}
                  onClick={handleBook}
                  className="mt-5 w-full rounded-xl bg-brand-500 py-3 text-sm font-bold text-white shadow-lg shadow-brand-500/20 transition hover:bg-brand-600 disabled:opacity-60"
                >
                  {createBookingMutation.isPending
                    ? 'Reserving tickets...'
                    : user
                      ? 'Reserve & Continue to Payment'
                      : 'Log in to Book Tickets'}
                </button>

                <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  10-minute atomic seat hold • Final price verified by server
                </p>
              </>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
