/**
 * The dates of the Islamic year: the list, the event of a day, the next occurrence of each, and the occurrences
 * in a Hijri year or between two Gregorian days.
 */
import { daysFrom, noonOf } from './days';
import { gregorianFor, hijriFor, type HijriDate, monthLength } from './hijri';
import { FIRST_HIJRI_YEAR, LAST_HIJRI_YEAR } from './ummalqura';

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
 *
 * @example
 * ```ts
 * import { EVENTS } from '@istaqem/hijri';
 *
 * EVENTS.map((event) => event.id);
 * // → ['newYear', 'ashura', 'mawlid', 'midShaban', 'ramadan', 'lastTenNights', 'eidFitr', 'arafah', 'eidAdha']
 * EVENTS[6]; // → { id: 'eidFitr', month: 10, day: 1 }
 * ```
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

/**
 * The event a Hijri day belongs to, if any.
 *
 * @param h The Hijri day: only the month and the day are read, the year is not.
 * @returns The event, or `undefined` on a day that is none of the dates of the year. Every day from 21 to 30
 *   Ramadan gives the last ten nights.
 * @remarks Use it to mark the cells of a calendar. It knows the nine dates of {@link EVENTS} only; for the wider
 *   marking a home screen does (the white days, the first days of Dhu al-Hijjah, the days after each Eid) use
 *   {@link occasionOn}.
 * @example
 * ```ts
 * import { eventOn } from '@istaqem/hijri';
 *
 * eventOn({ year: 1448, month: 10, day: 1 })?.id; // → 'eidFitr'
 * eventOn({ year: 1448, month: 9, day: 27 })?.id; // → 'lastTenNights'
 * eventOn({ year: 1448, month: 6, day: 28 }); // → undefined
 * ```
 */
export function eventOn(h: HijriDate): IslamicEvent | undefined {
  return EVENTS.find((e) => e.month === h.month && h.day >= e.day && h.day <= (e.endDay ?? e.day));
}

/**
 * One event of the list, by its name.
 *
 * @param id The event's name, one of {@link IslamicEventId}.
 * @returns Its entry in {@link EVENTS}: the month, the day and, for the last ten nights, the last day.
 * @throws RangeError when `id` is not one of the nine names (possible only from untyped code).
 * @example
 * ```ts
 * import { eventById } from '@istaqem/hijri';
 *
 * eventById('arafah'); // → { id: 'arafah', month: 12, day: 9 }
 * eventById('lastTenNights'); // → { id: 'lastTenNights', month: 9, day: 21, endDay: 30 }
 * ```
 */
export function eventById(id: IslamicEventId): IslamicEvent {
  const event = EVENTS.find((e) => e.id === id);
  if (!event) throw new RangeError(`Unknown event "${String(id)}": expected one of ${EVENTS.map((e) => e.id).join(', ')}`);
  return event;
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

/** An event in one Hijri year with its Gregorian days, as {@link eventsInYear} and {@link eventsBetween} return it. */
export interface EventOccurrence extends IslamicEvent {
  /** The Hijri year of this occurrence. */
  year: number;
  /** Its first day, Gregorian, at local noon. */
  date: Date;
  /** Its last day, Gregorian, at local noon: the same day as `date` for an event of one day. */
  endDate: Date;
  /** The last Hijri day it really has that year: 29 for the last ten nights in a Ramadan of 29 days. */
  lastDay: number;
}

/** The next occurrence of one event, counted from today's Hijri date. */
function occurrenceFrom(event: IslamicEvent, today: HijriDate, startOfToday: Date, offset: number): UpcomingEvent {
  const lastDay = event.endDay ?? event.day;
  const passed = event.month < today.month || (event.month === today.month && lastDay < today.day);
  const year = passed ? today.year + 1 : today.year;
  const date = gregorianFor({ year, month: event.month, day: event.day }, offset);
  // A multi-day event that has already begun counts as today.
  const days = Math.max(0, daysFrom(startOfToday, date));
  return { ...event, year, date, days };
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
 * @remarks This is the "coming up" list of a calendar screen. For one event use {@link nextEvent}; for every
 *   event of a Hijri year, past ones too, use {@link eventsInYear}. The default is six, not all nine: pass
 *   `EVENTS.length` for the whole list.
 * @example
 * ```ts
 * import { upcomingEvents } from '@istaqem/hijri';
 *
 * const next = upcomingEvents(new Date(2026, 11, 8), 0, 2);
 * next.map((event) => [event.id, event.year, event.days]); // → [['midShaban', 1448, 46], ['ramadan', 1448, 62]]
 * next[1].date.toDateString(); // → 'Mon Feb 08 2027'
 * ```
 */
export function upcomingEvents(from: Date, offset = 0, count = 6): UpcomingEvent[] {
  const today = hijriFor(from, offset);
  const startOfToday = noonOf(from);
  return EVENTS.map((event) => occurrenceFrom(event, today, startOfToday, offset))
    .sort((a, b) => a.days - b.days)
    .slice(0, count);
}

/**
 * The next occurrence of one event.
 *
 * @param id The event's name, one of {@link IslamicEventId}.
 * @param from Today: its local year, month and day are read.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The occurrence that is on today or comes next, with its Hijri year, its first Gregorian day at local
 *   noon and the days left (0 on the day, and during the last ten nights). Only meaningful inside the table.
 * @throws RangeError when `id` is not one of the nine names.
 * @remarks It gives the same occurrence as the matching entry of {@link upcomingEvents}. For the event of a
 *   given year, whether past or not, use {@link eventDate}.
 * @example
 * ```ts
 * import { nextEvent } from '@istaqem/hijri';
 *
 * const eid = nextEvent('eidFitr', new Date(2026, 11, 8));
 * eid.year; // → 1448
 * eid.date.toDateString(); // → 'Tue Mar 09 2027'
 * eid.days; // → 91
 * ```
 */
export function nextEvent(id: IslamicEventId, from: Date, offset = 0): UpcomingEvent {
  return occurrenceFrom(eventById(id), hijriFor(from, offset), noonOf(from), offset);
}

/**
 * How many days are left until an event.
 *
 * @param id The event's name, one of {@link IslamicEventId}.
 * @param from Today: its local year, month and day are read.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns Whole days to the event's first day: 0 on the day itself and while a multi-day event lasts. Once it
 *   is over, the days to next year's. NaN when the occurrence is outside the table.
 * @throws RangeError when `id` is not one of the nine names.
 * @remarks For "Ramadan in 62 days". The count is in calendar days, so it changes at local midnight, not at
 *   sunset.
 * @example
 * ```ts
 * import { daysUntilEvent } from '@istaqem/hijri';
 *
 * daysUntilEvent('ramadan', new Date(2026, 11, 8)); // → 62
 * daysUntilEvent('ramadan', new Date(2027, 1, 8)); // → 0
 * daysUntilEvent('ramadan', new Date(2027, 1, 9)); // → 353 (the first of Ramadan 1449)
 * ```
 */
export function daysUntilEvent(id: IslamicEventId, from: Date, offset = 0): number {
  return nextEvent(id, from, offset).days;
}

/**
 * The Gregorian day of an event in a given Hijri year.
 *
 * @param id The event's name, one of {@link IslamicEventId}.
 * @param year Hijri year, 1356 to 1500.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The event's first day at local noon, or an Invalid Date outside the table.
 * @throws RangeError when `id` is not one of the nine names.
 * @example
 * ```ts
 * import { eventDate } from '@istaqem/hijri';
 *
 * eventDate('eidAdha', 1448).toDateString(); // → 'Sun May 16 2027'
 * eventDate('eidAdha', 1448, -1).toDateString(); // → 'Mon May 17 2027'
 * ```
 */
export function eventDate(id: IslamicEventId, year: number, offset = 0): Date {
  const event = eventById(id);
  return gregorianFor({ year, month: event.month, day: event.day }, offset);
}

/**
 * Every event of one Hijri year with its Gregorian days.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The nine occurrences in calendar order, or an empty list outside the table. The last ten nights end
 *   on the month's real last day: 29 Ramadan in a Ramadan of 29 days.
 * @remarks This is a year overview, the table "occasion, Hijri date, Gregorian date". It includes the events
 *   already past; for what is still to come use {@link upcomingEvents}.
 * @example
 * ```ts
 * import { eventsInYear } from '@istaqem/hijri';
 *
 * const year = eventsInYear(1448);
 * year.length; // → 9
 * year[0].date.toDateString(); // → 'Tue Jun 16 2026' (the new year)
 * const nights = year[5]; // the last ten nights
 * [nights.day, nights.lastDay, nights.endDate.toDateString()]; // → [21, 29, 'Mon Mar 08 2027']
 * ```
 */
export function eventsInYear(year: number, offset = 0): EventOccurrence[] {
  if (isNaN(monthLength(year, 1))) return [];
  return EVENTS.map((event) => {
    const lastDay = Math.min(event.endDay ?? event.day, monthLength(year, event.month));
    return {
      ...event,
      year,
      date: gregorianFor({ year, month: event.month, day: event.day }, offset),
      endDate: gregorianFor({ year, month: event.month, day: lastDay }, offset),
      lastDay,
    };
  });
}

/**
 * The events that fall between two Gregorian days.
 *
 * @param from The first day of the range (its local day is read).
 * @param to The last day of the range, inclusive.
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The occurrences with at least one day inside the range, earliest first. An empty list when `to` is
 *   before `from`, or when the range lies outside the table.
 * @remarks Use it for "the Islamic dates of 2027" or of a school term: a Gregorian year holds parts of two Hijri
 *   years, and sometimes the same event twice.
 * @example
 * ```ts
 * import { eventsBetween } from '@istaqem/hijri';
 *
 * const spring = eventsBetween(new Date(2027, 2, 1), new Date(2027, 4, 31));
 * spring.map((event) => event.id); // → ['lastTenNights', 'eidFitr', 'arafah', 'eidAdha']
 * eventsBetween(new Date(2027, 0, 1), new Date(2027, 11, 31)).length; // → 9
 * ```
 */
export function eventsBetween(from: Date, to: Date, offset = 0): EventOccurrence[] {
  const start = noonOf(from).getTime();
  const end = noonOf(to).getTime();
  const firstYear = hijriFor(from, offset).year || FIRST_HIJRI_YEAR;
  const lastYear = hijriFor(to, offset).year || LAST_HIJRI_YEAR;
  return Array.from({ length: Math.max(0, lastYear - firstYear + 1) }, (_, i) => eventsInYear(firstYear + i, offset))
    .flat()
    .filter((event) => event.endDate.getTime() >= start && event.date.getTime() <= end);
}
