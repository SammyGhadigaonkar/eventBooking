# Project Overview

**EventPulse** is a full-stack MERN Event Booking Platform built as a monorepo so the public website, admin dashboard, and backend API evolve cleanly together while deploying independently.

## Goals
- Give attendees a fast, intuitive, mobile-responsive event discovery and ticket-booking experience (inspired by `insider.in/mumbai` without copying branding).
- Give administrators a sleek dark dashboard (inspired by *Black Dashboard React*) to manage users, categories, events, sessions, ticket tiers, locations, artists, bookings, payments, refunds, and analytics.
- Guarantee ticket inventory consistency (zero overselling) and backend-authoritative payment verification.

## Primary Actors
1. **Guest / Attendee (`USER`)** — Browse events, search/filter, view venues & artists, register/login, reserve tickets, pay online, manage profile, view/download QR tickets, cancel eligible bookings.
2. **Administrator (`ADMIN`)** — Access the independent admin dashboard, view KPIs & revenue charts, manage catalog & users, handle cancellations/refunds, reconcile payments, review audit logs.
