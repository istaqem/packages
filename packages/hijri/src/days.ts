/**
 * Day arithmetic on local Dates, shared by the other files. Not part of the package's exports.
 */

/** Milliseconds in a day. */
export const DAY_MS = 86_400_000;

/** A copy of `date` moved by whole days; the time of day is kept. */
export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** Local noon of the day `date` falls on (an Invalid Date stays invalid). */
export function noonOf(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
}

/** Whole days from `from` to `to`, both at the same time of day (NaN when either is an Invalid Date). */
export function daysFrom(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS);
}
