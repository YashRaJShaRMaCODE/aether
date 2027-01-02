/** Rupees a month. */
export const PRO_PRICE = 499;

/** Days of Pro left, rounded up; 0 on the free plan. */
export const daysLeft = (until?: string | null, now = Date.now()) => (until ? Math.max(0, Math.ceil((Date.parse(until) - now) / 86_400_000)) : 0);

/** What she does, on Free, on Pro. */
export const PLANS = [
  ["Talking to her, opening apps, files, notes, browser", "Yes", "Yes"],
  ["Routines: one line, many jobs", "3", "No limit"],
  ["Repeating reminders: water, tea, breaks", "3", "No limit"],
  ["Routines that start on their own each day", "No", "Yes"],
];
