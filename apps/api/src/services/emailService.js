import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { formatMoney } from '@eventpulse/shared';

let transporter = null;

function getTransporter() {
  if (env.EMAIL_PROVIDER === 'smtp' && env.SMTP_HOST) {
    if (!transporter) {
      transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_PORT === 465,
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
      });
    }
    return transporter;
  }
  return null;
}

function wrapHtml(title, bodyHtml) {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f4f4f7;font-family:Inter,Arial,sans-serif;color:#111827;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e5e7eb;">
      <div style="background:linear-gradient(135deg,#111827,#2d1236);padding:24px 28px;color:#ffffff;">
        <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;">Event<span style="color:#ff3366;">Pulse</span></div>
        <div style="font-size:14px;color:#d1d5db;margin-top:4px;">${title}</div>
      </div>
      <div style="padding:28px;font-size:14px;line-height:1.6;">${bodyHtml}</div>
      <div style="padding:16px 28px;background:#f9fafb;color:#6b7280;font-size:12px;border-top:1px solid #e5e7eb;">
        This is an automated notification from EventPulse.
      </div>
    </div>
  </body>
</html>`;
}

/**
 * Non-blocking email sender: errors are logged and never fail critical booking/payment calls.
 */
export function sendEmailAsync({ to, subject, title, bodyHtml }) {
  setImmediate(async () => {
    const html = wrapHtml(title || subject, bodyHtml);
    try {
      const tx = getTransporter();
      if (tx) {
        await tx.sendMail({ from: env.EMAIL_FROM, to, subject, html });
        logger.info('Email sent via SMTP', { to, subject });
      } else {
        logger.info('Email logged (console transport)', { to, subject });
      }
    } catch (err) {
      logger.warn('Email delivery failed (non-blocking)', { to, subject, error: err?.message });
    }
  });
}

export function sendWelcomeEmail(user) {
  sendEmailAsync({
    to: user.email,
    subject: 'Welcome to EventPulse!',
    title: 'Your account is ready',
    bodyHtml: `<p>Hi <strong>${user.name}</strong>,</p><p>Welcome to EventPulse! Discover concerts, comedy shows, workshops, and live experiences near you.</p>`,
  });
}

export function sendPasswordResetEmail(user, resetToken) {
  sendEmailAsync({
    to: user.email,
    subject: 'Reset your EventPulse password',
    title: 'Password reset request',
    bodyHtml: `<p>Hi <strong>${user.name}</strong>,</p><p>Use this one-time token within 30 minutes to reset your password:</p><p style="font-family:monospace;background:#f3f4f6;padding:12px;border-radius:8px;word-break:break-all;">${resetToken}</p><p>If you did not request this, you can safely ignore this email.</p>`,
  });
}

export function sendBookingConfirmedEmail({ user, booking, eventTitle, sessionLabel }) {
  sendEmailAsync({
    to: user.email,
    subject: `Booking Confirmed — ${booking.bookingCode}`,
    title: 'Your tickets are confirmed!',
    bodyHtml: `<p>Hi <strong>${user.name}</strong>,</p>
      <p>Your booking <strong>${booking.bookingCode}</strong> for <strong>${eventTitle}</strong> (${sessionLabel}) is confirmed.</p>
      <p><strong>Total Paid:</strong> ${formatMoney(booking.totalMinor, booking.currency)}</p>
      <p>View your QR tickets anytime inside your EventPulse profile under Booking History.</p>`,
  });
}

export function sendRefundEmail({ user, bookingCode, amountMinor, currency, reason }) {
  sendEmailAsync({
    to: user.email,
    subject: `Refund Processed — ${bookingCode}`,
    title: 'Refund update',
    bodyHtml: `<p>Hi <strong>${user.name}</strong>,</p>
      <p>A refund of <strong>${formatMoney(amountMinor, currency)}</strong> has been processed for booking <strong>${bookingCode}</strong>.</p>
      <p><strong>Reason:</strong> ${reason || 'Approved refund'}</p>`,
  });
}
