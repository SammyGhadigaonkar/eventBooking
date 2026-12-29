import { z } from 'zod';
import {
  ROLES,
  USER_STATUS,
  EVENT_STATUS,
  EVENT_MODES,
  SESSION_STATUS,
  BOOKING_STATUS,
} from './constants.js';

const objectIdRegex = /^[a-f\d]{24}$/i;
export const objectIdSchema = z.string().regex(objectIdRegex, 'Invalid ID format');

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  search: z.string().trim().max(120).optional().default(''),
  sortBy: z.string().trim().max(40).optional(),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

// Auth schemas
export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  phone: z.string().trim().min(8).max(20).optional().or(z.literal('')),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72)
    .regex(/[A-Z]/, 'Password needs at least one uppercase letter')
    .regex(/[0-9]/, 'Password needs at least one number'),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Invalid reset token'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(72)
    .regex(/[A-Z]/, 'Password needs at least one uppercase letter')
    .regex(/[0-9]/, 'Password needs at least one number'),
});

// User schemas
export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().min(8).max(20).optional().or(z.literal('')),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .max(72)
    .regex(/[A-Z]/, 'Password needs at least one uppercase letter')
    .regex(/[0-9]/, 'Password needs at least one number'),
});

export const adminCreateUserSchema = registerSchema.extend({
  role: z.enum([ROLES.USER, ROLES.ADMIN]).default(ROLES.USER),
  status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED]).default(USER_STATUS.ACTIVE),
});

export const adminUpdateUserSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  role: z.enum([ROLES.USER, ROLES.ADMIN]).optional(),
  status: z.enum([USER_STATUS.ACTIVE, USER_STATUS.SUSPENDED]).optional(),
});

// Category schemas
export const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional().default(''),
  icon: z.string().trim().max(40).optional().default('sparkles'),
  isActive: z.boolean().optional().default(true),
});

// Location schemas
export const locationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  venueName: z.string().trim().min(2).max(140),
  addressLine: z.string().trim().min(3).max(240),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80).optional().default(''),
  country: z.string().trim().min(2).max(80).default('India'),
  postalCode: z.string().trim().max(20).optional().default(''),
  mapUrl: z.string().trim().url().optional().or(z.literal('')),
  latitude: z.coerce.number().min(-90).max(90).optional().nullable(),
  longitude: z.coerce.number().min(-180).max(180).optional().nullable(),
  capacity: z.coerce.number().int().min(1).max(1000000).optional().nullable(),
  imageUrl: z.string().trim().optional().or(z.literal('')),
  description: z.string().trim().max(1000).optional().default(''),
});

// Artist schemas
export const artistSchema = z.object({
  name: z.string().trim().min(2).max(100),
  genre: z.string().trim().max(80).optional().default(''),
  bio: z.string().trim().max(2000).optional().default(''),
  imageUrl: z.string().trim().optional().or(z.literal('')),
  socialLinks: z
    .object({
      instagram: z.string().trim().optional().or(z.literal('')),
      spotify: z.string().trim().optional().or(z.literal('')),
      youtube: z.string().trim().optional().or(z.literal('')),
      website: z.string().trim().optional().or(z.literal('')),
    })
    .optional()
    .default({}),
});

// Event schemas
export const eventSchema = z.object({
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(6000),
  categoryId: objectIdSchema,
  locationId: objectIdSchema.optional().nullable(),
  artistIds: z.array(objectIdSchema).optional().default([]),
  mode: z.enum([EVENT_MODES.OFFLINE, EVENT_MODES.ONLINE, EVENT_MODES.HYBRID]).default(EVENT_MODES.OFFLINE),
  onlineUrl: z.string().trim().url().optional().or(z.literal('')),
  images: z.array(z.string().trim().min(1)).optional().default([]),
  status: z
    .enum([EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED, EVENT_STATUS.CANCELLED, EVENT_STATUS.COMPLETED])
    .optional()
    .default(EVENT_STATUS.DRAFT),
  isFeatured: z.boolean().optional().default(false),
  isPopular: z.boolean().optional().default(false),
  tags: z.array(z.string().trim().max(40)).optional().default([]),
  language: z.string().trim().max(60).optional().default('English'),
  ageLimit: z.string().trim().max(40).optional().default('All ages'),
  durationMinutes: z.coerce.number().int().min(10).max(10080).optional().default(120),
});

export const eventStatusSchema = z.object({
  status: z.enum([EVENT_STATUS.DRAFT, EVENT_STATUS.PUBLISHED, EVENT_STATUS.CANCELLED, EVENT_STATUS.COMPLETED]),
});

// Session & TicketType schemas
export const sessionSchema = z.object({
  label: z.string().trim().min(2).max(120),
  startTime: z.coerce.date(),
  endTime: z.coerce.date(),
  capacity: z.coerce.number().int().min(1).max(1000000),
  status: z
    .enum([SESSION_STATUS.OPEN, SESSION_STATUS.SOLD_OUT, SESSION_STATUS.CANCELLED, SESSION_STATUS.COMPLETED])
    .optional()
    .default(SESSION_STATUS.OPEN),
}).refine((val) => val.endTime > val.startTime, {
  message: 'End time must be after start time',
  path: ['endTime'],
});

export const ticketTypeSchema = z.object({
  name: z.string().trim().min(2).max(80),
  description: z.string().trim().max(300).optional().default(''),
  priceMinor: z.coerce.number().int().min(0).max(100000000),
  currency: z.string().trim().length(3).default('INR'),
  totalQuantity: z.coerce.number().int().min(1).max(1000000),
  maxPerBooking: z.coerce.number().int().min(1).max(20).default(10),
  isActive: z.boolean().optional().default(true),
});

// Booking schemas
export const createBookingSchema = z.object({
  sessionId: objectIdSchema,
  items: z
    .array(
      z.object({
        ticketTypeId: objectIdSchema,
        quantity: z.coerce.number().int().min(1).max(20),
      }),
    )
    .min(1, 'Select at least one ticket'),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(300).optional().default('Cancelled by user'),
});

export const adminUpdateBookingStatusSchema = z.object({
  status: z.enum([
    BOOKING_STATUS.PENDING_PAYMENT,
    BOOKING_STATUS.CONFIRMED,
    BOOKING_STATUS.CANCELLED,
    BOOKING_STATUS.EXPIRED,
    BOOKING_STATUS.REFUNDED,
  ]),
  reason: z.string().trim().max(300).optional().default(''),
});

// Payment schemas
export const initiatePaymentSchema = z.object({
  bookingId: objectIdSchema,
});

export const verifyPaymentSchema = z.object({
  bookingId: objectIdSchema,
  providerOrderId: z.string().min(4),
  providerPaymentId: z.string().min(4),
  signature: z.string().min(16),
});

export const mockSimulatePaymentSchema = z.object({
  bookingId: objectIdSchema,
  outcome: z.enum(['SUCCESS', 'FAILED', 'TIMEOUT']),
});

export const refundPaymentSchema = z.object({
  amountMinor: z.coerce.number().int().min(1).optional(),
  reason: z.string().trim().min(3).max(300).default('Refund approved by admin'),
});
