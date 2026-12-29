import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, CreditCard, ShieldCheck, Ticket, XCircle } from 'lucide-react';
import { formatMoney } from '@eventpulse/shared';
import { apiFetch } from '../api.js';
import { ErrorBanner, StatusBadge } from '../components/UI.jsx';

function useCountdown(targetDate) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!targetDate) return null;
  const diff = Math.max(0, new Date(targetDate).getTime() - now);
  const mins = Math.floor(diff / 60000);
  const secs = Math.floor((diff % 60000) / 1000);
  return { diff, label: `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}` };
}

export function BookingDetailsPage() {
  const { id } = useParams();
  const qc = useQueryClient();
  const [feedback, setFeedback] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['booking', id],
    queryFn: () => apiFetch(`/bookings/${id}`),
  });

  const booking = data?.data;
  const countdown = useCountdown(booking?.status === 'PENDING_PAYMENT' ? booking?.expiresAt : null);

  const simulatePayment = useMutation({
    mutationFn: async (outcome) => {
      await apiFetch('/payments/initiate', { method: 'POST', body: JSON.stringify({ bookingId: id }) });
      return apiFetch('/payments/mock/simulate', {
        method: 'POST',
        body: JSON.stringify({ bookingId: id, outcome }),
      });
    },
    onSuccess: (res) => {
      setErrMsg('');
      if (res.data.outcome === 'SUCCESS') setFeedback('Payment verified & confirmed! Your QR tickets are ready below.');
      else if (res.data.outcome === 'FAILED') setErrMsg('Simulated payment failed. Your hold remains active until the timer expires so you can retry.');
      else setErrMsg('Simulated payment timeout. Booking expired and tickets were released back to inventory.');
      qc.invalidateQueries({ queryKey: ['booking', id] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => setErrMsg(err.message),
  });

  const cancelBooking = useMutation({
    mutationFn: () =>
      apiFetch(`/bookings/${id}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Cancelled by user from booking page' }),
      }),
    onSuccess: () => {
      setFeedback('Booking cancelled and tickets released.');
      qc.invalidateQueries({ queryKey: ['booking', id] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
    onError: (err) => setErrMsg(err.message),
  });

  if (isLoading) return <div className="py-20 text-center text-sm text-slate-500">Loading booking...</div>;
  if (error || !booking) return <div className="mx-auto max-w-3xl px-4 py-16"><ErrorBanner message={error?.message || 'Booking not found'} /></div>;

  const isPending = booking.status === 'PENDING_PAYMENT';
  const isConfirmed = booking.status === 'CONFIRMED';

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link to="/profile" className="text-xs font-semibold text-brand-600 hover:underline">
            ← Back to My Bookings
          </Link>
          <h1 className="mt-1 flex flex-wrap items-center gap-3 text-2xl font-extrabold text-slate-900 sm:text-3xl">
            Booking {booking.bookingCode}
            <StatusBadge status={booking.status} />
          </h1>
        </div>
        {isPending && countdown && (
          <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm font-bold text-amber-800">
            <Clock className="h-4 w-4" />
            Hold expires in {countdown.label}
          </div>
        )}
      </div>

      {feedback && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4" /> {feedback}
        </div>
      )}
      {errMsg && <div className="mb-6"><ErrorBanner message={errMsg} /></div>}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Event & Order Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-extrabold text-slate-900">{booking.eventId?.title}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {booking.sessionId?.label} •{' '}
              {booking.sessionId?.startTime ? new Date(booking.sessionId.startTime).toLocaleString('en-IN') : ''}
            </p>
            {booking.eventId?.locationId && (
              <p className="mt-1 text-xs text-slate-500">
                {booking.eventId.locationId.venueName}, {booking.eventId.locationId.city}
              </p>
            )}

            <div className="mt-5 divide-y divide-slate-100 border-t border-slate-100">
              {booking.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <div className="font-semibold text-slate-900">{item.name}</div>
                    <div className="text-xs text-slate-500">
                      {item.quantity} × {formatMoney(item.unitPriceMinor, booking.currency)}
                    </div>
                  </div>
                  <div className="font-bold text-slate-900">{formatMoney(item.lineTotalMinor, booking.currency)}</div>
                </div>
              ))}
            </div>

            <div className="mt-3 space-y-1.5 rounded-xl bg-slate-50 p-4 text-xs">
              <div className="flex justify-between text-slate-600"><span>Subtotal</span><span>{formatMoney(booking.subtotalMinor, booking.currency)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Convenience Fee</span><span>{formatMoney(booking.feeMinor, booking.currency)}</span></div>
              <div className="flex justify-between text-slate-600"><span>Tax (GST)</span><span>{formatMoney(booking.taxMinor, booking.currency)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-extrabold text-slate-900">
                <span>Total</span>
                <span>{formatMoney(booking.totalMinor, booking.currency)}</span>
              </div>
            </div>
          </div>

          {/* QR Tickets */}
          {isConfirmed && (booking.tickets || []).length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <Ticket className="h-5 w-5 text-brand-500" /> Your Digital QR Tickets ({booking.tickets.length})
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {booking.tickets.map((t) => (
                  <div key={t._id} className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
                    <img src={t.qrDataUrl} alt={t.ticketCode} className="h-36 w-36 rounded-xl bg-white p-1.5 shadow-sm" />
                    <div className="mt-3 text-sm font-bold text-slate-900">{t.ticketTypeName}</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500">{t.ticketCode}</div>
                    <div className="mt-2"><StatusBadge status={t.status} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Payment Box */}
        <aside className="space-y-4">
          {isPending ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md">
              <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
                <CreditCard className="h-5 w-5 text-brand-500" /> Mock Payment Checkout
              </h2>
              <p className="mt-2 text-xs text-slate-500">
                Exercises the exact backend order creation, HMAC-SHA256 verification, and atomic ticket confirmation flow without charging a real card.
              </p>

              <div className="mt-5 space-y-2.5">
                <button
                  disabled={simulatePayment.isPending}
                  onClick={() => simulatePayment.mutate('SUCCESS')}
                  className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {simulatePayment.isPending ? 'Processing...' : `Pay ${formatMoney(booking.totalMinor, booking.currency)} (Success)`}
                </button>
                <button
                  disabled={simulatePayment.isPending}
                  onClick={() => simulatePayment.mutate('FAILED')}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                >
                  Simulate Payment Failure
                </button>
                <button
                  disabled={simulatePayment.isPending}
                  onClick={() => simulatePayment.mutate('TIMEOUT')}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100"
                >
                  Simulate Timeout (Release Hold)
                </button>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Verified server-side with HMAC-SHA256
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-500">Payment Summary</h3>
              {booking.payment ? (
                <div className="mt-3 space-y-2 text-xs">
                  <div className="flex justify-between"><span className="text-slate-500">Status</span><StatusBadge status={booking.payment.status} /></div>
                  <div className="flex justify-between"><span className="text-slate-500">Provider</span><span className="font-semibold uppercase">{booking.payment.provider}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Order Ref</span><span className="font-mono">{booking.payment.providerOrderId}</span></div>
                  {booking.payment.providerPaymentId && (
                    <div className="flex justify-between"><span className="text-slate-500">Payment Ref</span><span className="font-mono">{booking.payment.providerPaymentId}</span></div>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-500">No payment completed for this booking.</p>
              )}
            </div>
          )}

          {(isPending || isConfirmed) && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to cancel this booking?')) cancelBooking.mutate();
              }}
              disabled={cancelBooking.isPending}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
            >
              <XCircle className="h-4 w-4" /> Cancel Booking
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
