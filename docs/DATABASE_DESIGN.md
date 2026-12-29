# Database Design (MongoDB + Mongoose)

## Collections & Relationships

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    USER ||--o{ REFRESH_TOKEN : owns
    USER ||--o{ PASSWORD_RESET_TOKEN : requests
    USER ||--o{ ADMIN_AUDIT_LOG : creates

    EVENT_CATEGORY ||--o{ EVENT : categorizes
    LOCATION ||--o{ EVENT : hosts
    ARTIST }o--o{ EVENT : performs_at

    EVENT ||--o{ EVENT_SESSION : schedules
    EVENT_SESSION ||--o{ TICKET_TYPE : offers

    BOOKING ||--o{ TICKET : issues
    EVENT_SESSION ||--o{ BOOKING : books
    BOOKING ||--o| PAYMENT : paid_by
    PAYMENT ||--o{ PAYMENT_TRANSACTION : logs
    PAYMENT ||--o{ REFUND : refunds
```

## Collections Summary
- **`users`** — `name`, `email` (unique), `phone`, `passwordHash` (`select: false`), `role` (`USER | ADMIN`), `status` (`ACTIVE | SUSPENDED`), `deletedAt`.
- **`refreshtokens`** — `userId`, `tokenHash` (unique), `expiresAt` (TTL index), `revokedAt`, `userAgent`.
- **`passwordresettokens`** — `userId`, `tokenHash` (unique), `expiresAt` (TTL index), `usedAt`.
- **`eventcategories`** — `name` (unique), `slug` (unique), `description`, `icon`, `isActive`.
- **`locations`** — `name`, `slug` (unique), `venueName`, `addressLine`, `city`, `state`, `country`, `postalCode`, `mapUrl`, `latitude`, `longitude`, `capacity`, `imageUrl`, `deletedAt`.
- **`artists`** — `name`, `slug` (unique), `genre`, `bio`, `imageUrl`, `socialLinks`, `deletedAt`.
- **`events`** — `title`, `slug` (unique), `summary`, `description`, `categoryId`, `locationId`, `artistIds[]`, `mode` (`OFFLINE | ONLINE | HYBRID`), `onlineUrl`, `images[]`, `status` (`DRAFT | PUBLISHED | CANCELLED | COMPLETED`), `isFeatured`, `isPopular`, `tags[]`, `language`, `ageLimit`, `durationMinutes`, `deletedAt`.
- **`eventsessions`** — `eventId`, `label`, `startTime`, `endTime`, `capacity`, `status` (`OPEN | SOLD_OUT | CANCELLED | COMPLETED`), `deletedAt`.
- **`tickettypes`** — `sessionId`, `eventId`, `name`, `description`, `priceMinor`, `currency`, `totalQuantity`, `reservedQuantity`, `soldQuantity`, `maxPerBooking`, `isActive`.
  - Availability invariant: `available = totalQuantity - reservedQuantity - soldQuantity >= 0`.
  - Atomic conditional `$inc` prevents overselling even under simultaneous requests.
- **`bookings`** — `bookingCode` (unique), `userId`, `eventId`, `sessionId`, `items[]` (snapshotted `ticketTypeId`, `name`, `quantity`, `unitPriceMinor`, `lineTotalMinor`), `subtotalMinor`, `feeMinor`, `taxMinor`, `totalMinor`, `currency`, `status` (`PENDING_PAYMENT | CONFIRMED | CANCELLED | EXPIRED | REFUNDED`), `idempotencyKey` (unique sparse), `expiresAt`, `confirmedAt`, `cancelledAt`, `cancelReason`.
- **`payments`** — `bookingId` (unique), `userId`, `provider`, `providerOrderId` (unique), `providerPaymentId` (unique sparse), `amountMinor`, `refundedMinor`, `currency`, `status` (`INITIATED | PENDING | SUCCEEDED | FAILED | REFUNDED | PARTIALLY_REFUNDED`), `verifiedAt`, `failureReason`.
- **`paymenttransactions`** — `paymentId`, `providerEventId` (unique), `eventType`, `status`, `payload`, `processedAt`.
- **`refunds`** — `paymentId`, `bookingId`, `providerRefundId` (unique), `amountMinor`, `reason`, `status` (`PENDING | SUCCEEDED | FAILED`), `initiatedBy`.
- **`tickets`** — `bookingId`, `ticketTypeId`, `eventId`, `sessionId`, `userId`, `ticketCode` (unique), `ticketTypeName`, `qrDataUrl`, `status` (`VALID | USED | CANCELLED`), `checkedInAt`.
- **`adminauditlogs`** — `adminUserId`, `action`, `entityType`, `entityId`, `metadata`, `createdAt`.

## Money Representation
All amounts are stored as **integers in minor units** (e.g., INR paise: `₹500.00 = 50000`). Floating-point currency math is prohibited.

## Soft Deletion
`users`, `locations`, `artists`, `events`, and `eventsessions` use `deletedAt` so historical bookings, payments, and tickets remain intact.
