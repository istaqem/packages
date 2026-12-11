import { daysInMonth, toGregorian, toHijri } from './ummalqura';

/** A day of the Hijri calendar. */
export interface HijriDate {
  /** Hijri year (AH). */
  year: number;
  /** 1 (Muharram) to 12 (Dhu al-Hijjah). */
  month: number;
  /** Day of the month, 1 to 29 or 30. */
  day: number;
}

/** The languages the month names come in: English, French, Spanish, Russian and Arabic. */
export type HijriLang = 'en' | 'fr' | 'es' | 'ru' | 'ar';

/** The twelve month names in each language, Muharram first (index 0) to Dhu al-Hijjah (index 11). */
export const HIJRI_MONTHS: Record<HijriLang, readonly string[]> = {
  en: [
    'Muharram',
    'Safar',
    'Rabi’ al-Awwal',
    'Rabi’ al-Thani',
    'Jumada al-Ula',
    'Jumada al-Akhirah',
    'Rajab',
    'Sha’ban',
    'Ramadan',
    'Shawwal',
    'Dhu al-Qa’dah',
    'Dhu al-Hijjah',
  ],
  fr: [
    'Mouharram',
    'Safar',
    'Rabi al-awwal',
    'Rabi ath-thani',
    'Joumada al-oula',
    'Joumada ath-thania',
    'Rajab',
    'Chaabane',
    'Ramadan',
    'Chawwal',
    'Dhou al-qi’da',
    'Dhou al-hijja',
  ],
  es: [
    'Muharram',
    'Safar',
    'Rabi al-Awwal',
    'Rabi al-Thani',
    'Yumada al-Ula',
    'Yumada al-Ajira',
    'Rayab',
    'Shaabán',
    'Ramadán',
    'Shawwal',
    'Dhu al-Qada',
    'Dhu al-Hiyya',
  ],
  ru: [
    'Мухаррам',
    'Сафар',
    'Раби аль-авваль',
    'Раби ас-сани',
    'Джумада аль-уля',
    'Джумада ас-сани',
    'Раджаб',
    'Шаабан',
    'Рамадан',
    'Шавваль',
    'Зуль-када',
    'Зуль-хиджа',
  ],
  ar: ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'],
};

/**
 * The name of a Hijri month in one of the five languages.
 *
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns The name, or an empty string for a number that is not a month (as the NaN month of a date outside
 *   the table).
 */
export function hijriMonthName(month: number, lang: HijriLang): string {
  return HIJRI_MONTHS[lang][month - 1] ?? '';
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * The Umm al-Qura date of a Gregorian day.
 *
 * @param date The day: its local year, month and day are read, the time of day does not matter.
 * @param offset Sighting adjustment in days. Where the moon was sighted a day after the Saudi calendar began
 *   the month, pass -1 (the Hijri date is then one day behind); a day before, +1.
 * @returns The Hijri date. Outside the table (1356 to 1500 AH, 14 March 1937 to 16 November 2077), and for an
 *   Invalid Date, every field is NaN.
 */
export function hijriFor(date: Date, offset = 0): HijriDate {
  const shifted = addDays(date, offset);
  const h = toHijri(shifted.getFullYear(), shifted.getMonth() + 1, shifted.getDate());
  return h ? { year: h.hy, month: h.hm, day: h.hd } : { year: NaN, month: NaN, day: NaN };
}

/**
 * The Gregorian day of a Hijri date: the opposite of {@link hijriFor}, so
 * `gregorianFor(hijriFor(date, offset), offset)` is the day of `date`.
 *
 * @param hijri The Hijri date. The day is not checked against the month's length: day 30 of a month of 29 days
 *   gives the first day of the next month.
 * @param offset The same sighting adjustment that was given to {@link hijriFor}.
 * @returns A Date at local noon of that day (noon keeps the day the same when the time zone or daylight saving
 *   shifts it by an hour or two). An Invalid Date when the year is outside the table or the month is not 1 to 12.
 */
export function gregorianFor(hijri: HijriDate, offset = 0): Date {
  const g = toGregorian(hijri.year, hijri.month, hijri.day);
  return g ? addDays(new Date(g.gy, g.gm - 1, g.gd, 12), -offset) : new Date(NaN);
}

/**
 * Days in a Hijri month per Umm al-Qura. The sighting adjustment does not change it: an adjusted calendar is the
 * Saudi one moved by whole days.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @returns 29 or 30, or NaN when the year is outside the table or the month is not 1 to 12. (The published
 *   table has one month of 28 days, Sha'ban 1364 AH in July 1945; it is given as published.)
 */
export function monthLength(year: number, month: number): number {
  return daysInMonth(year, month) ?? NaN;
}

/** The names of the dates of the Islamic year this package knows; translate them in your own app. */
export type IslamicEventId = 'newYear' | 'ashura' | 'mawlid' | 'midShaban' | 'ramadan' | 'lastTenNights' | 'eidFitr' | 'arafah' | 'eidAdha';

/** A date of the Islamic year, the same in every Hijri year. */
export interface IslamicEvent {
  /** Which event it is. */
  id: IslamicEventId;
  /** Hijri month, 1 to 12. */
  month: number;
  /** Day of the month: the event's only day, or its first. */
  day: number;
  /** Last day of a multi-day event (inclusive); a calendar grid marks every day in the span. */
  endDay?: number;
}

/**
 * The dates of the Islamic year, in calendar order: the new year (1 Muharram), Ashura (10 Muharram), the Mawlid
 * (12 Rabi' al-Awwal), mid-Sha'ban (15 Sha'ban), the first of Ramadan, the last ten nights (21 to 30 Ramadan),
 * Eid al-Fitr (1 Shawwal), the Day of Arafah (9 Dhu al-Hijjah) and Eid al-Adha (10 Dhu al-Hijjah).
 */
export const EVENTS: readonly IslamicEvent[] = [
  { id: 'newYear', month: 1, day: 1 },
  { id: 'ashura', month: 1, day: 10 },
  { id: 'mawlid', month: 3, day: 12 },
  { id: 'midShaban', month: 8, day: 15 },
  { id: 'ramadan', month: 9, day: 1 },
  { id: 'lastTenNights', month: 9, day: 21, endDay: 30 },
  { id: 'eidFitr', month: 10, day: 1 },
  { id: 'arafah', month: 12, day: 9 },
  { id: 'eidAdha', month: 12, day: 10 },
];

/** The event a Hijri day belongs to, if any: only the month and the day are read, the year is not. */
export function eventOn(h: HijriDate): IslamicEvent | undefined {
  return EVENTS.find((e) => e.month === h.month && h.day >= e.day && h.day <= (e.endDay ?? e.day));
}

/** An occurrence of an event in one Hijri year, as {@link upcomingEvents} returns it. */
export interface UpcomingEvent extends IslamicEvent {
  /** The Hijri year of this occurrence. */
  year: number;
  /** Its first day, Gregorian, at local noon. */
  date: Date;
  /** Days from `from` (0: today, or already begun). */
  days: number;
}

/**
 * The next occurrence of each event, soonest first. An event that is on today counts as today's (0 days); so
 * does a multi-day event that has begun and is not over. One whose last day has passed moves to the next Hijri
 * year.
 *
 * @param from Today: its local year, month and day are read, the time of day does not matter.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @param count How many events to return at most (there are nine).
 * @returns The occurrences, soonest first; events on the same day keep the order of {@link EVENTS}. Only
 *   meaningful while `from` and the following Hijri year are inside the table.
 */
export function upcomingEvents(from: Date, offset = 0, count = 6): UpcomingEvent[] {
  const today = hijriFor(from, offset);
  const startOfToday = new Date(from.getFullYear(), from.getMonth(), from.getDate(), 12);
  return EVENTS.map((event) => {
    const lastDay = event.endDay ?? event.day;
    const passed = event.month < today.month || (event.month === today.month && lastDay < today.day);
    const year = passed ? today.year + 1 : today.year;
    const date = gregorianFor({ year, month: event.month, day: event.day }, offset);
    // A multi-day event that has already begun counts as today.
    const days = Math.max(0, Math.round((date.getTime() - startOfToday.getTime()) / 86_400_000));
    return { ...event, year, date, days };
  })
    .sort((a, b) => a.days - b.days)
    .slice(0, count);
}
