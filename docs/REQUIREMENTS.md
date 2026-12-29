# Requirements Specification

> Note: `Event Booking Application.pdf` was not present in the workspace or GitHub repository. Per user confirmation, this specification captures all requirements specified in the project prompt and separates approved v1 recommendations from future enhancements.

## Core Functional Requirements (Original Prompt / PDF)

### Public Website (`apps/website`)
- **Homepage:** Featured, upcoming, popular events, search, categories, location/date discovery, featured artists, responsive navigation, footer, promo section.
- **Event Listing:** Search, filter (location, date, category, artist, mode), sort, pagination, loading & empty states.
- **Event Details:** Name, images, description, category, location, online/offline mode, artists, sessions & schedules, ticket categories, prices, live available quantity, booking trigger.
- **Location Page:** Venue details, address, map link, related events.
- **Artist Page:** Profile, image, bio, social links, associated events.
- **Auth Pages:** Register, Login, Forgot Password, Reset Password.
- **User Profile:** Profile details, update profile, account settings/password, booking history, booking details.
- **Booking & Payment:** Select session, ticket category, quantity, summary, fees & taxes breakdown, payment processing, confirmation, ticket details.
- **Other Pages:** About Us, Contact Us, Error page, 404 page, Terms, Privacy, Refund Policy.

### Admin Dashboard (`apps/admin`)
- **Dashboard:** KPIs (users, events, upcoming, total/confirmed/pending bookings, revenue, payment stats), recent bookings, event performance.
- **Users:** CRUD, deactivate/activate, search, filter, sort, pagination.
- **Events:** CRUD, publish/unpublish, images, descriptions, categories, locations, artists, featured/popular flags, status.
- **Sessions & Ticket Types:** CRUD, event assignment, dates/times, capacity, ticket categories, availability.
- **Locations:** CRUD, venue info.
- **Artists:** CRUD, profile, associate with events.
- **Bookings:** List/details, search/filter, status transitions, cancellations, refunds, tickets.
- **Payments:** List/details, status, references, refund status, reconciliation, reports.

### Core Data Models
`User`, `Event`, `Location`, `Artist`, `Booking`, `Payment`, plus `EventSession`.

## Approved v1 Additions
- Automated booking expiration & inventory release sweep.
- Duplicate booking prevention (`Idempotency-Key`).
- Rate limiting & abuse prevention.
- Booking cancellation & refund workflows.
- Event category management & featured event flags.
- QR-code ticket generation upon confirmation.
- Admin audit logs.
- Revenue analytics charts & CSV export in admin payments.
- Non-blocking email service with HTML templates.
- Indexed search/filter queries.

## Deferred (Future Enhancements)
- Real Razorpay / Stripe gateway plugin (mock HMAC adapter built behind interface first).
- Cloudinary / S3 image adapter.
- Coupon & promotional codes.
- Interactive event calendar view.
- QR gate check-in scanner app.
- Wishlist / saved events and post-event reviews/ratings.
