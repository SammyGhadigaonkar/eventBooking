import { DEFAULT_CURRENCY } from './constants.js';

/**
 * Format integer minor units (e.g., paise) into human-readable currency string.
 */
export function formatMoney(amountMinor = 0, currency = DEFAULT_CURRENCY, locale = 'en-IN') {
  const safeMinor = Number.isFinite(Number(amountMinor)) ? Number(amountMinor) : 0;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: safeMinor % 100 === 0 ? 0 : 2,
  }).format(safeMinor / 100);
}

/**
 * Compute authoritative booking totals entirely in integer minor units.
 */
export function computeBookingTotals({
  items,
  convenienceFeePercent = 5,
  taxPercent = 18,
  currency = DEFAULT_CURRENCY,
}) {
  const normalizedItems = items.map((item) => {
    const quantity = Math.max(0, Math.floor(Number(item.quantity) || 0));
    const unitPriceMinor = Math.max(0, Math.round(Number(item.unitPriceMinor) || 0));
    return {
      ...item,
      quantity,
      unitPriceMinor,
      lineTotalMinor: quantity * unitPriceMinor,
    };
  });

  const subtotalMinor = normalizedItems.reduce((sum, i) => sum + i.lineTotalMinor, 0);
  const feeMinor = Math.round((subtotalMinor * convenienceFeePercent) / 100);
  // Tax applied on convenience fee (standard Indian ticketing GST practice)
  const taxMinor = Math.round((feeMinor * taxPercent) / 100);
  const totalMinor = subtotalMinor + feeMinor + taxMinor;

  return {
    items: normalizedItems,
    subtotalMinor,
    feeMinor,
    taxMinor,
    totalMinor,
    currency,
  };
}
