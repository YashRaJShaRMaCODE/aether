/** Rupees a month. */
export const PRO_PRICE = 499;

/** Days of Pro left, rounded up; 0 on the free plan. */
export const daysLeft = (until?: string | null, now = Date.now()) => (until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 86_400_000)) : 0);
