import bcrypt from 'bcryptjs';
import {
  BOOKING_STATUS,
  EVENT_MODES,
  EVENT_STATUS,
  PAYMENT_STATUS,
  ROLES,
  SESSION_STATUS,
  USER_STATUS,
} from '@eventpulse/shared';
import { connectDB, disconnectDB } from './config/db.js';
import { logger } from './config/logger.js';
import { User } from './models/User.js';
import { EventCategory } from './models/EventCategory.js';
import { Location } from './models/Location.js';
import { Artist } from './models/Artist.js';
import { Event } from './models/Event.js';
import { EventSession } from './models/EventSession.js';
import { TicketType } from './models/TicketType.js';
import { Booking } from './models/Booking.js';
import { Payment } from './models/Payment.js';
import { generateCode, slugify } from './utils/helpers.js';

function daysFromNow(days, hour = 19) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function seed() {
  await connectDB();

  // Users
  const adminHash = await bcrypt.hash('Admin@12345', 12);
  const userHash = await bcrypt.hash('User@12345', 12);

  const admin = await User.findOneAndUpdate(
    { email: 'admin@eventpulse.local' },
    {
      $setOnInsert: {
        name: 'EventPulse Admin',
        email: 'admin@eventpulse.local',
        phone: '+919820000001',
        passwordHash: adminHash,
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      },
    },
    { upsert: true, new: true },
  );

  const demoUser = await User.findOneAndUpdate(
    { email: 'demo@eventpulse.local' },
    {
      $setOnInsert: {
        name: 'Aarav Mehta',
        email: 'demo@eventpulse.local',
        phone: '+919820000002',
        passwordHash: userHash,
        role: ROLES.USER,
        status: USER_STATUS.ACTIVE,
      },
    },
    { upsert: true, new: true },
  );

  // Categories
  const categoryDefs = [
    { name: 'Concerts & Music', icon: 'music', description: 'Live gigs, indie nights, and stadium tours' },
    { name: 'Comedy Shows', icon: 'laugh', description: 'Stand-up specials and improv clubs' },
    { name: 'Workshops', icon: 'wrench', description: 'Hands-on creative and tech sessions' },
    { name: 'Theatre & Arts', icon: 'drama', description: 'Plays, poetry evenings, and art galleries' },
    { name: 'Festivals', icon: 'sparkles', description: 'Food, culture, and multi-day celebrations' },
    { name: 'Tech & Meetups', icon: 'cpu', description: 'Developer talks, founders, and networking' },
  ];
  const categories = {};
  for (const c of categoryDefs) {
    const doc = await EventCategory.findOneAndUpdate(
      { slug: slugify(c.name) },
      { $setOnInsert: { ...c, slug: slugify(c.name), isActive: true } },
      { upsert: true, new: true },
    );
    categories[c.name] = doc;
  }

  // Locations
  const locationDefs = [
    {
      name: 'Mahalaxmi Grounds',
      venueName: 'Royal Arena Turf, Mahalaxmi',
      addressLine: 'Dr. E Moses Road, Mahalaxmi',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400011',
      capacity: 12000,
      mapUrl: 'https://maps.google.com/?q=Mahalaxmi+Mumbai',
      imageUrl: 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=1200&q=80',
      description: 'Open-air concert arena in South Mumbai with sweeping skyline views.',
    },
    {
      name: 'Bandra Amphitheatre',
      venueName: 'Bayview Courtyard, Bandra West',
      addressLine: 'Pali Hill Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400050',
      capacity: 600,
      mapUrl: 'https://maps.google.com/?q=Bandra+West+Mumbai',
      imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1200&q=80',
      description: 'Intimate sea-breeze amphitheatre famous for indie concerts and acoustic evenings.',
    },
    {
      name: 'Lower Parel Studio',
      venueName: 'The Laugh Loft, Kamala Mills',
      addressLine: 'Senapati Bapat Marg, Lower Parel',
      city: 'Mumbai',
      state: 'Maharashtra',
      postalCode: '400013',
      capacity: 220,
      mapUrl: 'https://maps.google.com/?q=Kamala+Mills+Mumbai',
      imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1200&q=80',
      description: 'Acoustic black-box comedy club and recording space inside Kamala Mills.',
    },
    {
      name: 'Indiranagar Social Loft',
      venueName: 'Canvas & Code Space, Indiranagar',
      addressLine: '100 Feet Road, Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      postalCode: '560038',
      capacity: 300,
      mapUrl: 'https://maps.google.com/?q=Indiranagar+Bengaluru',
      imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=1200&q=80',
      description: 'Bright design & tech loft hosting weekend workshops and creator summits.',
    },
  ];
  const locations = {};
  for (const l of locationDefs) {
    const slug = slugify(l.venueName);
    const doc = await Location.findOneAndUpdate(
      { slug },
      { $setOnInsert: { ...l, slug } },
      { upsert: true, new: true },
    );
    locations[l.name] = doc;
  }

  // Artists
  const artistDefs = [
    {
      name: 'Riya Deshmukh',
      genre: 'Indie Pop / Electronic',
      bio: 'Mumbai-based singer-songwriter blending warm synth textures with Marathi and English lyrics.',
      imageUrl: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Karanveer Singh',
      genre: 'Stand-up Comedy',
      bio: 'Observational comic known for sharp crowd work and sold-out auditorium tours across India.',
      imageUrl: 'https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Midnight Monsoon',
      genre: 'Alternative Rock',
      bio: 'Four-piece alt-rock band famous for high-energy outdoor sunset performances.',
      imageUrl: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Ananya Rao',
      genre: 'Theatre & Spoken Word',
      bio: 'Playwright and performer curating intimate storytelling and contemporary theatre nights.',
      imageUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Devika Nair',
      genre: 'Design & AI Educator',
      bio: 'Product architect leading hands-on weekend masterclasses for builders and designers.',
      imageUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
    },
  ];
  const artists = {};
  for (const a of artistDefs) {
    const slug = slugify(a.name);
    const doc = await Artist.findOneAndUpdate(
      { slug },
      { $setOnInsert: { ...a, slug } },
      { upsert: true, new: true },
    );
    artists[a.name] = doc;
  }

  // Events
  const eventDefs = [
    {
      title: 'Sunset Frequencies: Live in Mumbai',
      summary: 'Open-air indie pop & alt-rock evening featuring Riya Deshmukh and Midnight Monsoon.',
      description:
        'Experience an unforgettable evening under the Mumbai sky. Sunset Frequencies brings together two powerhouse indie acts, curated street-food popups, vinyl stalls, and immersive stage lighting at Royal Arena Turf.',
      categoryId: categories['Concerts & Music']._id,
      locationId: locations['Mahalaxmi Grounds']._id,
      artistIds: [artists['Riya Deshmukh']._id, artists['Midnight Monsoon']._id],
      mode: EVENT_MODES.OFFLINE,
      images: ['https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isPopular: true,
      tags: ['music', 'live', 'outdoor', 'mumbai'],
      language: 'English / Hindi',
      ageLimit: '16+',
      durationMinutes: 210,
      sessions: [
        { label: 'Saturday Main Stage', start: daysFromNow(3, 17), end: daysFromNow(3, 21), capacity: 800, tiers: [
          { name: 'Early Bird GA', priceMinor: 79900, totalQuantity: 200 },
          { name: 'General Access', priceMinor: 119900, totalQuantity: 450 },
          { name: 'VIP Front Pit', priceMinor: 249900, totalQuantity: 150 },
        ] },
        { label: 'Sunday Encore Show', start: daysFromNow(4, 17), end: daysFromNow(4, 21), capacity: 600, tiers: [
          { name: 'General Access', priceMinor: 119900, totalQuantity: 450 },
          { name: 'VIP Front Pit', priceMinor: 249900, totalQuantity: 150 },
        ] },
      ],
    },
    {
      title: 'Karanveer Singh: Mostly Harmless',
      summary: 'Brand-new hour of sharp observational stand-up comedy live at The Laugh Loft.',
      description:
        'After selling out 40+ shows nationwide, Karanveer Singh brings his brand-new trial special to Lower Parel. Expect unfiltered stories about city traffic, startup culture, and family WhatsApp groups.',
      categoryId: categories['Comedy Shows']._id,
      locationId: locations['Lower Parel Studio']._id,
      artistIds: [artists['Karanveer Singh']._id],
      mode: EVENT_MODES.OFFLINE,
      images: ['https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isPopular: true,
      tags: ['comedy', 'standup', 'weekend'],
      language: 'Hindi / English',
      ageLimit: '18+',
      durationMinutes: 90,
      sessions: [
        { label: 'Friday Late Night', start: daysFromNow(2, 20), end: daysFromNow(2, 22), capacity: 180, tiers: [
          { name: 'Standard Seating', priceMinor: 49900, totalQuantity: 130 },
          { name: 'Front Row Reserve', priceMinor: 89900, totalQuantity: 50 },
        ] },
      ],
    },
    {
      title: 'Acoustic Tales by the Sea',
      summary: 'Intimate storytelling, poetry, and stripped-down indie sets under fairy lights.',
      description:
        'Wind down your weekend at Bandra Amphitheatre with soulful acoustic ballads and moving spoken-word pieces curated by Ananya Rao and Riya Deshmukh.',
      categoryId: categories['Theatre & Arts']._id,
      locationId: locations['Bandra Amphitheatre']._id,
      artistIds: [artists['Ananya Rao']._id, artists['Riya Deshmukh']._id],
      mode: EVENT_MODES.OFFLINE,
      images: ['https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isPopular: true,
      tags: ['theatre', 'poetry', 'acoustic'],
      language: 'English',
      ageLimit: 'All ages',
      durationMinutes: 120,
      sessions: [
        { label: 'Evening Showcase', start: daysFromNow(6, 18), end: daysFromNow(6, 20), capacity: 250, tiers: [
          { name: 'Amphitheatre Seat', priceMinor: 59900, totalQuantity: 200 },
          { name: 'Balcony Lounge', priceMinor: 99900, totalQuantity: 50 },
        ] },
      ],
    },
    {
      title: 'Build Full-Stack Apps Weekend Lab',
      summary: 'Hands-on MERN architecture, security & deployment workshop (Hybrid + Online).',
      description:
        'Join Devika Nair for a practical engineering bootcamp covering REST API design, MongoDB indexing, atomic concurrency patterns, and production CI/CD. Attend in person in Bengaluru or join the live stream.',
      categoryId: categories['Tech & Meetups']._id,
      locationId: locations['Indiranagar Social Loft']._id,
      artistIds: [artists['Devika Nair']._id],
      mode: EVENT_MODES.HYBRID,
      onlineUrl: 'https://eventpulse.local/live/fullstack-lab',
      images: ['https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isPopular: false,
      tags: ['tech', 'workshop', 'mern', 'online'],
      language: 'English',
      ageLimit: 'All ages',
      durationMinutes: 240,
      sessions: [
        { label: 'Saturday Intensive', start: daysFromNow(8, 10), end: daysFromNow(8, 14), capacity: 200, tiers: [
          { name: 'Online Stream Pass', priceMinor: 29900, totalQuantity: 120 },
          { name: 'In-Person Builder Pass', priceMinor: 149900, totalQuantity: 80 },
        ] },
      ],
    },
    {
      title: 'Artisan Coffee & Ceramic Studio',
      summary: 'Slow Sunday workshop combining pour-over brewing with beginner wheel pottery.',
      description:
        'Craft your own ceramic mug from scratch while learning specialty brewing techniques from local roasters. All clay, glazing, and coffee tastings included.',
      categoryId: categories['Workshops']._id,
      locationId: locations['Bandra Amphitheatre']._id,
      artistIds: [artists['Ananya Rao']._id],
      mode: EVENT_MODES.OFFLINE,
      images: ['https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: false,
      isPopular: true,
      tags: ['workshop', 'coffee', 'art'],
      language: 'English',
      ageLimit: '12+',
      durationMinutes: 150,
      sessions: [
        { label: 'Morning Batch', start: daysFromNow(10, 11), end: daysFromNow(10, 14), capacity: 40, tiers: [
          { name: 'Workshop Seat', priceMinor: 129900, totalQuantity: 40 },
        ] },
      ],
    },
    {
      title: 'Harbour Lights Culture & Food Fest',
      summary: 'Three-day celebration of coastal street food, indie DJs, and pop-up art.',
      description:
        'Bring your friends to Mumbai’s favorite outdoor weekend carnival with 35+ food curators, craft beverages, live sunset stages, and interactive light installations.',
      categoryId: categories['Festivals']._id,
      locationId: locations['Mahalaxmi Grounds']._id,
      artistIds: [artists['Midnight Monsoon']._id, artists['Riya Deshmukh']._id],
      mode: EVENT_MODES.OFFLINE,
      images: ['https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=1400&q=80'],
      status: EVENT_STATUS.PUBLISHED,
      isFeatured: true,
      isPopular: true,
      tags: ['festival', 'food', 'music', 'weekend'],
      language: 'English / Hindi',
      ageLimit: 'All ages',
      durationMinutes: 360,
      sessions: [
        { label: 'Day 1 Pass', start: daysFromNow(14, 15), end: daysFromNow(14, 22), capacity: 1000, tiers: [
          { name: 'Festival Entry', priceMinor: 49900, totalQuantity: 800 },
          { name: 'VIP Lounge Pass', priceMinor: 199900, totalQuantity: 200 },
        ] },
      ],
    },
  ];

  const createdEvents = [];
  for (const def of eventDefs) {
    const { sessions: sessionDefs, ...evData } = def;
    const slug = slugify(evData.title);
    let ev = await Event.findOne({ slug });
    if (!ev) {
      ev = await Event.create({ ...evData, slug });
      for (const sd of sessionDefs) {
        const s = await EventSession.create({
          eventId: ev._id,
          label: sd.label,
          startTime: sd.start,
          endTime: sd.end,
          capacity: sd.capacity,
          status: SESSION_STATUS.OPEN,
        });
        for (const t of sd.tiers) {
          await TicketType.create({
            eventId: ev._id,
            sessionId: s._id,
            name: t.name,
            priceMinor: t.priceMinor,
            currency: 'INR',
            totalQuantity: t.totalQuantity,
            maxPerBooking: 10,
            isActive: true,
          });
        }
      }
    }
    createdEvents.push(ev);
  }

  // Seed one sample confirmed booking so Admin Dashboard charts render real data immediately
  const existingBookings = await Booking.countDocuments();
  if (existingBookings === 0 && createdEvents[0]) {
    const sampleSession = await EventSession.findOne({ eventId: createdEvents[0]._id });
    const sampleTicket = await TicketType.findOne({ sessionId: sampleSession._id });
    if (sampleSession && sampleTicket) {
      const subtotal = sampleTicket.priceMinor * 2;
      const fee = Math.round(subtotal * 0.05);
      const tax = Math.round(fee * 0.18);
      const total = subtotal + fee + tax;
      const b = await Booking.create({
        bookingCode: generateCode('BKG'),
        userId: demoUser._id,
        eventId: createdEvents[0]._id,
        sessionId: sampleSession._id,
        items: [{
          ticketTypeId: sampleTicket._id,
          name: sampleTicket.name,
          quantity: 2,
          unitPriceMinor: sampleTicket.priceMinor,
          lineTotalMinor: subtotal,
        }],
        subtotalMinor: subtotal,
        feeMinor: fee,
        taxMinor: tax,
        totalMinor: total,
        currency: 'INR',
        status: BOOKING_STATUS.CONFIRMED,
        expiresAt: new Date(Date.now() + 3600_000),
        confirmedAt: new Date(),
      });
      await Payment.create({
        bookingId: b._id,
        userId: demoUser._id,
        provider: 'mock',
        providerOrderId: generateCode('MOCKORD'),
        providerPaymentId: generateCode('MOCKPAY'),
        amountMinor: total,
        currency: 'INR',
        status: PAYMENT_STATUS.SUCCEEDED,
        verifiedAt: new Date(),
      });
      await TicketType.updateOne({ _id: sampleTicket._id }, { $inc: { soldQuantity: 2 } });
    }
  }

  logger.info('Seed completed successfully', {
    adminEmail: admin.email,
    demoUserEmail: demoUser.email,
    events: createdEvents.length,
  });
  await disconnectDB();
}

seed().catch(async (err) => {
  logger.error('Seed failed', { message: err?.message, stack: err?.stack });
  await disconnectDB();
  process.exit(1);
});
