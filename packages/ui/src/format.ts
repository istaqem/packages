import { type HijriDate, type HijriLang, hijriMonthName } from '@istaqem/hijri';
import { isValidZone } from '@istaqem/prayer';

/** Shown in place of a time or a date that does not exist (no sunrise near the poles, a day outside the Hijri table). */
export const NO_VALUE = '—';

/**
 * A clock time the way the phone's language writes it ("6:13 AM", "06:13"): the default `formatTime` of
 * {@link PrayerTimesList} and {@link NextPrayerCard}.
 *
 * @param time The instant.
 * @param timeZone The IANA zone of the place the time is for ("Africa/Algiers"). Left out, or not a zone the
 *   phone knows: the phone's own clock.
 * @returns The time, or "—" for an Invalid Date (a prayer the sun does not give that day).
 * @example
 * formatClock(day.times.fajr, 'Africa/Algiers'); // "6:13 AM" on a phone set to American English
 */
export function formatClock(time: Date, timeZone?: string): string {
  if (isNaN(time.getTime())) return NO_VALUE;
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: isValidZone(timeZone) ? timeZone : undefined,
  }).format(time);
}

/**
 * The time left as a running clock: "2:13:05", or "13:05" under an hour. The default `formatCountdown` of
 * {@link NextPrayerCard}.
 *
 * @param ms Milliseconds left. Zero or less reads "0:00".
 * @example
 * formatCountdown(next.time.getTime() - Date.now()); // "2:13:05"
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
 * @param hijri The date, as `hijriFor` of `@istaqem/hijri` gives it.
 * @param lang The language of the month's name and of the era's abbreviation. Default: English.
 * @param formatNumber Writes the day and the year, e.g. in Arabic-Indic digits. Default: Western digits.
 * @returns The date, or "—" for a date outside the Umm al-Qura table (its fields are NaN).
 * @example
 * formatHijriDate({ year: 1448, month: 9, day: 1 }); // "1 Ramadan 1448 AH"
 * formatHijriDate({ year: 1448, month: 9, day: 1 }, 'ar'); // "1 رمضان 1448 هـ"
 */
export function formatHijriDate(hijri: HijriDate, lang: HijriLang = 'en', formatNumber: (n: number) => string = String): string {
  if (isNaN(hijri.day)) return NO_VALUE;
  return `${formatNumber(hijri.day)} ${hijriMonthName(hijri.month, lang)} ${formatNumber(hijri.year)} ${ERA[lang]}`;
}
