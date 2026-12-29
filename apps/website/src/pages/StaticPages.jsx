import React from 'react';
import { Link } from 'react-router-dom';

const CONTENT = {
  about: {
    title: 'About EventPulse',
    body: 'EventPulse connects audiences with live concerts, stand-up comedy, theatre, workshops, and tech meetups. Built on a modern MERN architecture with atomic seat holds and verified digital tickets, we make stepping out effortless.',
  },
  contact: {
    title: 'Contact Us',
    body: 'Have questions about a booking, venue partnership, or refund? Reach our support desk at support@eventpulse.local (Monday–Saturday, 9:00 AM to 8:00 PM IST).',
  },
  terms: {
    title: 'Terms of Service',
    body: 'All tickets are issued for the specific event session displayed at checkout. Reservations are temporarily held during checkout and confirmed only upon verified payment completion.',
  },
  privacy: {
    title: 'Privacy Policy',
    body: 'We collect only the account information needed to issue tickets and send booking confirmations. Passwords are encrypted using bcrypt and card data is never stored on our servers.',
  },
  refund: {
    title: 'Cancellation & Refund Policy',
    body: 'Pending bookings expire automatically after the reservation hold window. Refunds for confirmed bookings are processed by administrators according to the event organizer policy.',
  },
};

export function StaticPage({ type }) {
  const c = CONTENT[type] || CONTENT.about;
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="text-3xl font-extrabold text-slate-900">{c.title}</h1>
      <p className="mt-4 text-base leading-relaxed text-slate-600">{c.body}</p>
      <Link to="/events" className="mt-8 inline-block rounded-xl bg-brand-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-600">
        Explore Upcoming Events
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <div className="text-7xl font-extrabold text-brand-500">404</div>
      <h1 className="mt-2 text-2xl font-extrabold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500">The page you are looking for doesn’t exist or may have moved.</p>
      <Link to="/" className="mt-6 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-brand-500">
        Back to Home
      </Link>
    </div>
  );
}
