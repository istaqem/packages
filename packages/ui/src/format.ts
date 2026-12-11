import { HIJRI_MONTH_NAMES } from './labels';
import type { HijriDate, HijriLang } from './types';

/** Shown in place of a time or a date that does not exist (no sunrise near the poles, a day outside the Hijri table). */
export const NO_VALUE = '—';

/** A formatter for the clock of `timeZone`, or of the phone when the zone is left out or is not one `Intl` knows. */
function clockFormat(timeZone?: string): Intl.DateTimeFormat {
  try {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', timeZone: timeZone || undefined });
  } catch {
    return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
  }
}

/**
 * A clock time the way the phone's language writes it ("6:13 AM", "06:13"): the default `formatTime` of
 * {@link PrayerTimesList}, {@link NextPrayerCard} and {@link PrayerProgress}.
 *
 * @param time The instant.
 * @param timeZone The IANA zone of the place the time is for ("Africa/Algiers"). Left out, or not a zone the
 *   phone knows: the phone's own clock.
 * @returns The time, or "—" for an Invalid Date (a prayer the sun does not give that day).
 * @remarks Use it wherever you write a prayer time yourself, so that it reads like the ones in the components.
 *   The mistake to avoid is leaving `timeZone` out for a place that is not where the phone is: the time is then
 *   written on the phone's clock, which is the wrong hour for that place. For a fixed 24-hour clock or other
 *   digits, write your own function and pass it as `formatTime`.
 * @example
 * ```ts
 * const fajr = new Date('2026-12-05T05:13:00Z');
 * formatClock(fajr, 'Africa/Algiers'); // → "6:13 AM" on a phone set to American English
 * formatClock(new Date(NaN)); // → "—"
 * ```
 */
export function formatClock(time: Date, timeZone?: string): string {
  if (isNaN(time.getTime())) return NO_VALUE;
  return clockFormat(timeZone).format(time);
}

/**
 * The time left as a running clock: "2:13:05", or "13:05" under an hour. The default `formatCountdown` of
 * {@link NextPrayerCard} and {@link PrayerProgress}.
 *
 * @param ms Milliseconds left. Zero or less reads "0:00".
 * @returns The time left, seconds rounded up, so the last second reads "0:01" and not "0:00".
 * @remarks Give it a difference of two instants, not an instant. For words ("in 2 hours") write your own
 *   function and pass it as `formatCountdown`.
 * @example
 * ```ts
 * formatCountdown(((2 * 60 + 13) * 60 + 5) * 1000); // → "2:13:05"
 * formatCountdown(59_000); // → "0:59"
 * formatCountdown(-5); // → "0:00"
 * ```
 */
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const two = (n: number) => String(n).padStart(2, '0');
  const [h, m, s] = [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60];
  return h ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

const ERA: Record<HijriLang, string> = { en: 'AH', fr: 'H', es: 'H', ru: 'г. х.', ar: 'هـ' };

/**
 * A Hijri date in words: "28 Jumada al-Akhirah 1448 AH". What {@link HijriDateText} shows.
 *
 * @param hijri The date: `{ year, month, day }`, as `hijriFor` of `@istaqem/hijri` gives it.
 * @param lang The language of the month's name and of the era's abbreviation. Default: English.
 * @param formatNumber Writes the day and the year, e.g. in Arabic-Indic digits. Default: Western digits.
 * @returns The date, or "—" for a date outside the calendar's table (its fields are NaN).
 * @remarks Use it for a date inside a sentence or a label of your own; for a line of text on the screen use
 *   {@link HijriDateText}, and for the heading of a month {@link formatHijriMonth}. It does not convert: it
 *   writes the Hijri date you give it.
 * @example
 * ```ts
 * formatHijriDate({ year: 1448, month: 9, day: 1 }); // → "1 Ramadan 1448 AH"
 * formatHijriDate({ year: 1448, month: 9, day: 1 }, 'ar'); // → "1 رمضان 1448 هـ"
 * formatHijriDate({ year: NaN, month: NaN, day: NaN }); // → "—"
 * ```
 */
export function formatHijriDate(hijri: HijriDate, lang: HijriLang = 'en', formatNumber: (n: number) => string = String): string {
  if (isNaN(hijri.day)) return NO_VALUE;
  return `${formatNumber(hijri.day)} ${HIJRI_MONTH_NAMES[lang][hijri.month - 1] ?? ''} ${formatNumber(hijri.year)} ${ERA[lang]}`;
}

/**
 * A Hijri month and its year in words: "Ramadan 1448". The heading for a {@link HijriMonthGrid}.
 *
 * @param year The Hijri year.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @param lang The language of the month's name. Default: English.
 * @param formatNumber Writes the year, e.g. in Arabic-Indic digits. Default: Western digits.
 * @returns The month's name and the year, or "—" when the month is not 1 to 12 or the year is not a number.
 * @remarks For a whole date use {@link formatHijriDate}. The era ("AH") is left out, as on a calendar's heading.
 * @example
 * ```ts
 * formatHijriMonth(1448, 9); // → "Ramadan 1448"
 * formatHijriMonth(1448, 12, 'fr'); // → "Dhou al-hijja 1448"
 * formatHijriMonth(1448, 13); // → "—"
 * ```
 */
export function formatHijriMonth(
  year: number,
  month: number,
  lang: HijriLang = 'en',
  formatNumber: (n: number) => string = String,
): string {
  const name = HIJRI_MONTH_NAMES[lang][month - 1];
  return name === undefined || isNaN(year) ? NO_VALUE : `${name} ${formatNumber(year)}`;
}

/**
 * How many beads of a tasbih ring are lit for a count: the rule of {@link TasbihCounter}, taken from the Istaqem
 * app.
 *
 * @param count What has been counted so far. Less than zero counts as zero.
 * @param target The count to reach (33, 99, 100…), or 0 for a free count.
 * @param beads How many beads the ring has. Default: 33.
 * @returns With a target, the share of it done, in beads (all of them once the target is reached). Without one,
 *   the place in the current round of `beads`: 34 lights one bead, and a full round lights them all.
 * @remarks Use it to draw a ring or a bar of your own that agrees with {@link TasbihCounter}. It only counts
 *   beads: what a tap does to the count is your app's rule.
 * @example
 * ```ts
 * beadsLit(11, 33); // → 11
 * beadsLit(50, 100); // → 17
 * beadsLit(34, 0); // → 1
 * beadsLit(66, 0); // → 33
 * ```
 */
export function beadsLit(count: number, target: number, beads = 33): number {
  const done = Math.max(0, count);
  if (target > 0) return Math.round((Math.min(done, target) / target) * beads);
  return done % beads || (done ? beads : 0);
}

/**
 * How far an instant is between two others, from 0 to 1: the fill of {@link PrayerProgress}.
 *
 * @param start The instant the span began (the current prayer's time).
 * @param end The instant it ends (the next prayer's time).
 * @param now The instant to place.
 * @returns 0 at or before `start`, 1 at or after `end`, the share of the span that has passed in between. 0 when
 *   a date is invalid or the span is empty.
 * @remarks Pass its result as `value` to a {@link ProgressBar} of your own. Give the three instants in order of
 *   time: with `start` after `end` the answer is 0.
 * @example
 * ```ts
 * const asr = new Date('2026-12-05T14:00:00Z');
 * const maghrib = new Date('2026-12-05T16:00:00Z');
 * elapsedFraction(asr, maghrib, new Date('2026-12-05T14:30:00Z')); // → 0.25
 * elapsedFraction(asr, maghrib, new Date('2026-12-05T17:00:00Z')); // → 1
 * ```
 */
export function elapsedFraction(start: Date, end: Date, now: Date): number {
  const span = end.getTime() - start.getTime();
  const done = now.getTime() - start.getTime();
  if (!(span > 0) || isNaN(done)) return 0;
  return Math.min(1, Math.max(0, done / span));
}
