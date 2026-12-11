/**
 * Calendar grids: a Hijri month laid out in weeks with the Gregorian day of each cell, and a Gregorian month
 * with the Hijri day of each cell.
 */
import { addDays } from './days';
import { type EventOccurrence, eventOn, type IslamicEvent } from './events';
import { gregorianFor, hijriFor, type HijriDate, monthLength } from './hijri';

/** The options of {@link hijriMonthGrid} and {@link gregorianMonthGrid}. */
export interface GridOptions {
  /** Sighting adjustment in days, as in {@link hijriFor}. Default: 0. */
  offset?: number;
  /** The weekday of the first column: 0 (Sunday, the default) to 6 (Saturday), as `Date.getDay()` counts. */
  weekStart?: number;
}

/** One day of a calendar grid. */
export interface GridDay {
  /** The day on the Hijri calendar (every field NaN for a Gregorian day outside the table). */
  hijri: HijriDate;
  /** The same day on the Gregorian calendar, at local noon. */
  date: Date;
  /** Its day of the week, 0 (Sunday) to 6 (Saturday). */
  weekday: number;
  /** The date of the Islamic year it is, if any (see {@link eventOn}). */
  event?: IslamicEvent;
}

/** A month laid out for a calendar view, as {@link hijriMonthGrid} and {@link gregorianMonthGrid} return it. */
export interface MonthGrid {
  /** The year of the month shown: Hijri for a Hijri grid, Gregorian for a Gregorian one. */
  year: number;
  /** The month shown, 1 to 12. */
  month: number;
  /** The days of the month in order. */
  days: GridDay[];
  /** Empty cells before day 1 in the first row. */
  leading: number;
  /** Empty cells after the last day in the last row. */
  trailing: number;
  /** The same days in rows of seven, `null` for an empty cell. */
  weeks: (GridDay | null)[][];
  /** The weekday of each column, 0 (Sunday) to 6: `weekStart` first. */
  weekdays: number[];
}

/** The Hijri days at the two ends of a Gregorian month, as {@link hijriSpanOfMonth} returns them. */
export interface HijriSpan {
  /** The Hijri date of the month's first day. */
  first: HijriDate;
  /** The Hijri date of its last day. */
  last: HijriDate;
}

/** The weekday of each column for a first column of `weekStart`. */
function columns(weekStart: number): number[] {
  return Array.from({ length: 7 }, (_, i) => (((weekStart + i) % 7) + 7) % 7);
}

function layOut(year: number, month: number, days: GridDay[], weekStart: number): MonthGrid {
  const weekdays = columns(weekStart);
  const leading = days.length ? weekdays.indexOf(days[0].weekday) : 0;
  const trailing = (7 - ((leading + days.length) % 7)) % 7;
  const cells: (GridDay | null)[] = [
    ...Array.from({ length: leading }, () => null),
    ...days,
    ...Array.from({ length: trailing }, () => null),
  ];
  const weeks = Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
  return { year, month, days, leading, trailing, weeks, weekdays };
}

function gridDay(hijri: HijriDate, date: Date): GridDay {
  const event = eventOn(hijri);
  return { hijri, date, weekday: date.getDay(), ...(event ? { event } : {}) };
}

/**
 * The order of the weekdays across a calendar whose week begins on a given day.
 *
 * @param weekStart The weekday of the first column: 0 (Sunday, the default) to 6 (Saturday).
 * @returns The seven weekdays, 0 (Sunday) to 6, starting with `weekStart`.
 * @remarks Use it for the header row, with {@link weekdayName} or `Intl.DateTimeFormat` for the letters. The week
 *   begins on Saturday, Sunday or Monday depending on the country: `new Intl.Locale(tag).getWeekInfo?.()` tells
 *   you where the platform supports it.
 * @example
 * ```ts
 * import { weekdayName, weekdayOrder } from '@istaqem/hijri';
 *
 * weekdayOrder(); // → [0, 1, 2, 3, 4, 5, 6]
 * weekdayOrder(6); // → [6, 0, 1, 2, 3, 4, 5]
 * weekdayOrder(1).map((weekday) => weekdayName(weekday, 'en').slice(0, 2)); // → ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
 * ```
 */
export function weekdayOrder(weekStart = 0): number[] {
  return columns(weekStart);
}

/**
 * A Hijri month laid out in weeks, each day with its Gregorian date and its event.
 *
 * @param year Hijri year, 1356 to 1500.
 * @param month 1 (Muharram) to 12 (Dhu al-Hijjah).
 * @param options The sighting adjustment and the first day of the week ({@link GridOptions}).
 * @returns The grid ({@link MonthGrid}): `days` in order, `weeks` in rows of seven with `null` for the empty
 *   cells, and how many empty cells come before and after. For a month outside the table: no days and no weeks.
 * @remarks Draw `weeks` row by row, or `leading` empty cells followed by `days` in a wrapping row. The sighting
 *   adjustment moves the month across the weekdays, so build the grid again when the user changes it. To mark
 *   today, compare each `day.hijri` with `hijriFor(today, offset)` using {@link isSameHijriDate}.
 * @example
 * ```ts
 * import { hijriMonthGrid } from '@istaqem/hijri';
 *
 * const grid = hijriMonthGrid(1448, 9); // Ramadan 1448 begins on Monday 8 February 2027
 * [grid.days.length, grid.leading, grid.trailing, grid.weeks.length]; // → [29, 1, 5, 5]
 * grid.weeks[0].map((cell) => cell?.hijri.day ?? null); // → [null, 1, 2, 3, 4, 5, 6]
 * grid.weeks[0][1]?.date.toDateString(); // → 'Mon Feb 08 2027'
 * grid.days[20].event?.id; // → 'lastTenNights'
 *
 * hijriMonthGrid(1448, 9, { weekStart: 1 }).leading; // → 0 (weeks that begin on Monday)
 * ```
 */
export function hijriMonthGrid(year: number, month: number, options: GridOptions = {}): MonthGrid {
  const { offset = 0, weekStart = 0 } = options;
  const length = monthLength(year, month) || 0;
  const days = Array.from({ length }, (_, i) => {
    const hijri = { year, month, day: i + 1 };
    return gridDay(hijri, gregorianFor(hijri, offset));
  });
  return layOut(year, month, days, weekStart);
}

/**
 * A Gregorian month laid out in weeks, each day with its Hijri date and its event.
 *
 * @param year Gregorian year.
 * @param month 1 (January) to 12 (December).
 * @param options The sighting adjustment and the first day of the week ({@link GridOptions}).
 * @returns The grid ({@link MonthGrid}), with `year` and `month` the Gregorian ones. A day outside the Umm
 *   al-Qura table keeps its cell, with a Hijri date whose fields are NaN.
 * @remarks The month is counted from 1, unlike `Date.getMonth()`. A Gregorian month holds parts of two Hijri
 *   months (sometimes three): write the Hijri month's name on its first day (`day.hijri.day === 1`) and on the
 *   first cell, and use {@link hijriSpanOfMonth} with {@link formatHijriRange} for the title.
 * @example
 * ```ts
 * import { gregorianMonthGrid } from '@istaqem/hijri';
 *
 * const grid = gregorianMonthGrid(2027, 2); // February 2027 begins on a Monday
 * [grid.days.length, grid.leading, grid.weeks.length]; // → [28, 1, 5]
 * grid.days[0].hijri; // → { year: 1448, month: 8, day: 24 }
 * grid.days[7].hijri; // → { year: 1448, month: 9, day: 1 }
 * grid.days[7].event?.id; // → 'ramadan'
 * ```
 */
export function gregorianMonthGrid(year: number, month: number, options: GridOptions = {}): MonthGrid {
  const { offset = 0, weekStart = 0 } = options;
  const first = new Date(year, month - 1, 1, 12);
  const length = new Date(year, month, 0, 12).getDate() || 0;
  const days = Array.from({ length }, (_, i) => {
    const date = addDays(first, i);
    return gridDay(hijriFor(date, offset), date);
  });
  return layOut(year, month, days, weekStart);
}

/**
 * The Hijri dates of the first and the last day of a Gregorian month.
 *
 * @param year Gregorian year.
 * @param month 1 (January) to 12 (December).
 * @param offset Sighting adjustment in days, as in {@link hijriFor}.
 * @returns The Hijri date of day 1 and of the month's last day. Every field of a date is NaN when that day is
 *   outside the table.
 * @remarks Give both to {@link formatHijriRange} for the title of a monthly timetable ("Jumada al-Akhirah –
 *   Rajab 1448").
 * @example
 * ```ts
 * import { hijriSpanOfMonth } from '@istaqem/hijri';
 *
 * hijriSpanOfMonth(2026, 12);
 * // → { first: { year: 1448, month: 6, day: 21 }, last: { year: 1448, month: 7, day: 22 } }
 * ```
 */
export function hijriSpanOfMonth(year: number, month: number, offset = 0): HijriSpan {
  return { first: hijriFor(new Date(year, month - 1, 1, 12), offset), last: hijriFor(new Date(year, month, 0, 12), offset) };
}

/**
 * The events that fall in a grid, each once, for the list under a calendar.
 *
 * @param grid A grid from {@link hijriMonthGrid} or {@link gregorianMonthGrid}.
 * @returns One entry per event in the grid, in date order: the event with its Hijri year, the Gregorian date of
 *   its first day shown and of its last day shown, and that last day's number. A multi-day event that began
 *   before the grid starts on the grid's first day.
 * @example
 * ```ts
 * import { eventsInGrid, hijriMonthGrid } from '@istaqem/hijri';
 *
 * const events = eventsInGrid(hijriMonthGrid(1448, 9));
 * events.map((event) => [event.id, event.date.toDateString(), event.lastDay]);
 * // → [['ramadan', 'Mon Feb 08 2027', 1], ['lastTenNights', 'Sun Feb 28 2027', 29]]
 * ```
 */
export function eventsInGrid(grid: MonthGrid): EventOccurrence[] {
  return grid.days.reduce<EventOccurrence[]>((found, day) => {
    if (!day.event) return found;
    const last = found[found.length - 1];
    if (last && last.id === day.event.id && last.year === day.hijri.year) {
      return [...found.slice(0, -1), { ...last, endDate: day.date, lastDay: day.hijri.day }];
    }
    return [...found, { ...day.event, year: day.hijri.year, date: day.date, endDate: day.date, lastDay: day.hijri.day }];
  }, []);
}
