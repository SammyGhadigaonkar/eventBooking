# Booking & Inventory Concurrency Workflow

## Happy Path
1. User selects an **Event → Session → Ticket Type(s) → Quantity**.
2. Website calls `POST /api/v1/bookings` with an `Idempotency-Key`.
3. Backend checks idempotency key; if already created by this user, returns the existing booking without re-reserving.
4. Backend verifies event is `PUBLISHED`, session is `OPEN` and in the future, and each ticket type is active & within `maxPerBooking`.
5. Backend atomically reserves each ticket type using conditional MongoDB update:
   ```js
   TicketType.findOneAndUpdate(
     { _id, isActive: true, $expr: { $gte: [{ $subtract: ['$totalQuantity', { $add: ['$reservedQuantity', '$soldQuantity'] }] }, qty] } },
     { $inc: { reservedQuantity: qty } },
     { new: true, session }
   );
   ```
   If any line item fails, previously reserved items in the batch are rolled back immediately so zero partial holds remain.
6. Backend computes `subtotalMinor`, `feeMinor`, `taxMinor`, and `totalMinor` from database prices (never from frontend).
7. Booking is saved with `status: PENDING_PAYMENT` and `expiresAt = now + BOOKING_HOLD_MINUTES`.
8. User completes payment within the hold window.
9. Upon verified payment, `reservedQuantity` decrements and `soldQuantity` increments atomically; booking becomes `CONFIRMED`; QR `Ticket` records are generated.

## Failure Scenarios Handled
- **Concurrent last-ticket booking:** Only one conditional `$inc` succeeds; others receive `409 INSUFFICIENT_TICKETS`.
- **Payment failure:** Booking stays `PENDING_PAYMENT` until `expiresAt` so the user can retry.
- **Abandoned checkout / timeout:** `bookingExpiryService` sweeps expired `PENDING_PAYMENT` bookings every 60s, marks them `EXPIRED`, and releases `reservedQuantity`.
- **Double-click booking button:** `Idempotency-Key` returns existing booking cleanly.
- **Cancellation:** Pending bookings immediately release `reservedQuantity`; confirmed bookings release `soldQuantity`, cancel issued tickets, and initiate refund flow when requested by admin/policy.
