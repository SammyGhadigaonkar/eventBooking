import { BOOKING_STATUS, PAYMENT_STATUS, TICKET_STATUS } from '@eventpulse/shared';
import { Booking } from '../models/Booking.js';
import { Payment } from '../models/Payment.js';
import { Ticket } from '../models/Ticket.js';
import { Event } from '../models/Event.js';
import { EventSession } from '../models/EventSession.js';
import { User } from '../models/User.js';
import { withOptionalTransaction } from '../config/db.js';
import { logger } from '../config/logger.js';
import { generateCode, generateQrDataUrl } from '../utils/helpers.js';
import { commitReservedToSold, releaseReservedItems, reserveTicketItems } from './inventoryService.js';
import { sendBookingConfirmedEmail } from './emailService.js';

/**
 * Confirms a booking idempotently, moves inventory reserved -> sold, and generates QR tickets.
 */
export async function confirmBookingAfterPayment({ bookingId, payment, providerPaymentId }) {
  const existingTickets = await Ticket.countDocuments({ bookingId });
  const bookingCheck = await Booking.findById(bookingId);
  if (!bookingCheck) return null;

  if (bookingCheck.status === BOOKING_STATUS.CONFIRMED && existingTickets > 0) {
    return bookingCheck;
  }

  let confirmedBooking = null;

  await withOptionalTransaction(async (session) => {
    const opts = session ? { session } : undefined;
    const booking = await Booking.findById(bookingId, null, opts);
    if (!booking) return;

    if (booking.status === BOOKING_STATUS.CONFIRMED) {
      confirmedBooking = booking;
      return;
    }

    // If booking had expired and released its hold, attempt atomic re-acquire
    if (booking.status === BOOKING_STATUS.EXPIRED && booking.inventoryReleased) {
      try {
        await reserveTicketItems(
          booking.items.map((i) => ({ ticketTypeId: i.ticketTypeId, quantity: i.quantity })),
          session,
        );
        booking.inventoryReleased = false;
      } catch {
        // Inventory truly sold out after expiry -> flag for refund reconciliation
        payment.status = PAYMENT_STATUS.RECONCILIATION_REQUIRED;
        payment.providerPaymentId = providerPaymentId;
        payment.failureReason = 'Late payment received after hold expired and inventory sold out.';
        await payment.save(opts);
        logger.warn('Late payment flagged for reconciliation', { bookingId: String(booking._id) });
        return;
      }
    }

    // Move reserved -> sold
    await commitReservedToSold(booking.items, session);

    booking.status = BOOKING_STATUS.CONFIRMED;
    booking.confirmedAt = new Date();
    await booking.save(opts);

    payment.status = PAYMENT_STATUS.SUCCEEDED;
    payment.providerPaymentId = providerPaymentId;
    payment.verifiedAt = new Date();
    payment.failureReason = '';
    await payment.save(opts);

    confirmedBooking = booking;
  });

  if (!confirmedBooking || confirmedBooking.status !== BOOKING_STATUS.CONFIRMED) {
    return confirmedBooking;
  }

  // Generate QR tickets idempotently
  if ((await Ticket.countDocuments({ bookingId: confirmedBooking._id })) === 0) {
    const ticketsToCreate = [];
    for (const item of confirmedBooking.items) {
      for (let i = 0; i < item.quantity; i += 1) {
        const ticketCode = generateCode('TKT');
        const qrDataUrl = await generateQrDataUrl({
          t: ticketCode,
          b: confirmedBooking.bookingCode,
          e: String(confirmedBooking.eventId),
          s: String(confirmedBooking.sessionId),
        });
        ticketsToCreate.push({
          bookingId: confirmedBooking._id,
          ticketTypeId: item.ticketTypeId,
          eventId: confirmedBooking.eventId,
          sessionId: confirmedBooking.sessionId,
          userId: confirmedBooking.userId,
          ticketCode,
          ticketTypeName: item.name,
          qrDataUrl,
          status: TICKET_STATUS.VALID,
        });
      }
    }
    if (ticketsToCreate.length > 0) {
      await Ticket.insertMany(ticketsToCreate);
    }

    // Non-blocking confirmation email
    const [user, event, evtSession] = await Promise.all([
      User.findById(confirmedBooking.userId).lean(),
      Event.findById(confirmedBooking.eventId).lean(),
      EventSession.findById(confirmedBooking.sessionId).lean(),
    ]);
    if (user && event && evtSession) {
      sendBookingConfirmedEmail({
        user,
        booking: confirmedBooking,
        eventTitle: event.title,
        sessionLabel: evtSession.label,
      });
    }
  }

  return confirmedBooking;
}

/**
 * Releases expired PENDING_PAYMENT holds back into available inventory.
 */
export async function sweepExpiredBookings() {
  const now = new Date();
  const expiredBookings = await Booking.find({
    status: BOOKING_STATUS.PENDING_PAYMENT,
    expiresAt: { $lte: now },
    inventoryReleased: false,
  }).limit(50);

  let releasedCount = 0;
  for (const booking of expiredBookings) {
    const flipped = await Booking.findOneAndUpdate(
      { _id: booking._id, status: BOOKING_STATUS.PENDING_PAYMENT, inventoryReleased: false },
      { $set: { status: BOOKING_STATUS.EXPIRED, inventoryReleased: true } },
      { new: true },
    );
    if (flipped) {
      await releaseReservedItems(flipped.items);
      releasedCount += 1;
    }
  }

  if (releasedCount > 0) {
    logger.info('Expired booking holds released', { releasedCount });
  }
  return releasedCount;
}

let sweepTimer = null;

export function startBookingExpirySweep(intervalMs = 60_000) {
  if (sweepTimer) return;
  sweepTimer = setInterval(() => {
    sweepExpiredBookings().catch((err) => {
      logger.error('Booking expiry sweep failed', { message: err?.message });
    });
  }, intervalMs);
  sweepTimer.unref?.();
}

export function stopBookingExpirySweep() {
  if (sweepTimer) {
    clearInterval(sweepTimer);
    sweepTimer = null;
  }
}
