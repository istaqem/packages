/**
 * A place's own clock (IANA time zone), offline through Intl. Prayer times are instants; which day they belong to
 * and how they read ("17:42") depend on the place's zone, not the phone's: a phone in Paris set to Makkah shows
 * Makkah's day and Makkah's clock.
 */

/** A calendar day, free of any time zone: the Gregorian year, month and day. */
export interface Ymd {
  /** The full year (2026). */
  year: number;
  /** 1–12 */
  month: number;
  /** 1–31 */
  day: number;
}

/** A wall clock reading: the calendar day with the hour, the minute and the day of the week. */
export interface ZoneParts extends Ymd {
  /** 0–23 */
  hour: number;
  /** 0–59 */
  minute: number;
  /** 0 = Sunday … 6 = Saturday */
  weekday: number;
}

const formatters = new Map<string, Intl.DateTimeFormat | null>();

function formatter(zone: string): Intl.DateTimeFormat | null {
  let f = formatters.get(zone);
  if (f === undefined) {
    try {
      f = new Intl.DateTimeFormat('en-US', {
        timeZone: zone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
        numberingSystem: 'latn',
      });
    } catch {
      // Unknown zone name (or no Intl time zone support): the phone's clock is used.
      f = null;
    }
    formatters.set(zone, f);
  }
  return f;
}

/**
 * The phone's zone name, read each time (it changes when the phone travels).
 *
 * @returns The IANA name ("Africa/Algiers"), or `undefined` where Intl cannot say.
 * @remarks For a place set from the phone's own position, where the phone's zone is the place's. For a city the
 *   user picked, store the city's zone in `Place.timeZone` instead: the phone may be somewhere else.
 * @example
 * ```ts
 * deviceTimeZone(); // → 'Africa/Algiers' on a phone set to Algiers time
 * ```
 */
export function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/**
 * Whether a zone name is one this phone knows ("Asia/Riyadh"). The answer is remembered for each name.
 *
 * @param zone An IANA zone name, or nothing.
 * @returns True for a name `Intl.DateTimeFormat` accepts. Never throws.
 * @remarks Check a zone that comes from saved data or a server before giving it to `Intl` or
 *   `toLocaleTimeString`, which throw on a name they do not know. Older devices lack recently renamed zones.
 * @example
 * ```ts
 * isValidZone('Asia/Riyadh'); // → true
 * isValidZone('Mars/Olympus'); // → false
 * isValidZone(undefined); // → false
 * ```
 */
export function isValidZone(zone: string | undefined | null): zone is string {
  return !!zone && formatter(zone) !== null;
}

/**
 * Minutes the zone is ahead of UTC at an instant (Paris in winter: 60, New York in winter: −300).
 *
 * @param date The instant: the offset changes with summer time.
 * @param zone IANA zone name.
 * @returns The offset, or null when the zone is unknown or the Date invalid.
 * @remarks The sign is the opposite of JavaScript's `getTimezoneOffset()`, which is positive west of Greenwich.
 * @example
 * ```ts
 * zoneOffset(new Date('2026-07-01T12:00:00Z'), 'Europe/Paris'); // → 120
 * zoneOffset(new Date('2026-01-01T12:00:00Z'), 'America/New_York'); // → -300
 * zoneOffset(new Date('2026-01-01T12:00:00Z'), 'Mars/Olympus'); // → null
 * ```
 */
export function zoneOffset(date: Date, zone: string): number | null {
  const f = formatter(zone);
  if (!f || isNaN(date.getTime())) return null;
  const n = f.format(date).match(/\d+/g)?.map(Number);
  if (!n || n.length < 6) return null;
  const [month, day, year, hour, minute, second] = n;
  const asUtc = Date.UTC(year, month - 1, day, hour % 24, minute, second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60_000);
}

/**
 * The wall clock at an instant in a zone.
 *
 * @param date The instant.
 * @param zone IANA zone name. Missing or unknown: the phone's own clock.
 * @returns The year, month, day, hour, minute and day of the week that clock shows.
 * @remarks For logic that depends on the place's clock ("is it Friday there", "is it past 20:00 there"). To show
 *   a time, format the Date with `Intl.DateTimeFormat` and the zone instead. The month is 1 to 12 and the weekday
 *   0 for Sunday.
 * @example
 * ```ts
 * zoneParts(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh');
 * // → { year: 2026, month: 12, day: 6, hour: 1, minute: 30, weekday: 0 }
 * ```
 */
export function zoneParts(date: Date, zone?: string): ZoneParts {
  const offset = zone ? zoneOffset(date, zone) : null;
  if (offset === null) {
    return {
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
      hour: date.getHours(),
      minute: date.getMinutes(),
      weekday: date.getDay(),
    };
  }
  const shifted = new Date(date.getTime() + offset * 60_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  };
}

/**
 * The calendar day an instant falls on in a zone.
 *
 * @param date The instant.
 * @param zone IANA zone name. Missing or unknown: the phone's own clock.
 * @returns The year, month and day there.
 * @remarks With a `Place` at hand, `placeToday(place, date)` does the same and checks the zone for you.
 * @example
 * ```ts
 * zoneDay(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh'); // → { year: 2026, month: 12, day: 6 }
 * zoneDay(new Date('2026-12-05T22:30:00Z'), 'America/New_York'); // → { year: 2026, month: 12, day: 5 }
 * ```
 */
export function zoneDay(date: Date, zone?: string): Ymd {
  const { year, month, day } = zoneParts(date, zone);
  return { year, month, day };
}

/**
 * The calendar day a number of days after another, across months, years and leap days.
 *
 * @param ymd The day to start from.
 * @param days Days to add: negative to go back.
 * @returns The new day. The one passed in is not changed.
 * @remarks The safe way to step through days: no clock is involved, so a summer-time change cannot make a day
 *   repeat or go missing, as it can when you add 24 hours to a Date.
 * @example
 * ```ts
 * shiftYmd({ year: 2026, month: 12, day: 31 }, 1); // → { year: 2027, month: 1, day: 1 }
 * shiftYmd({ year: 2028, month: 3, day: 1 }, -1); // → { year: 2028, month: 2, day: 29 }
 * ```
 */
export function shiftYmd(ymd: Ymd, days: number): Ymd {
  const d = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day + days));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * A calendar day as a Date at the phone's local noon with the same year, month and day: what date pickers,
 * `formatDate` (weekday, month name) and the Hijri converter expect.
 *
 * @param ymd The calendar day.
 * @returns A Date whose `getFullYear()`, `getMonth() + 1` and `getDate()` are that day's, at 12:00 on the phone.
 * @remarks It names a day; it is not an instant at the place. Format it without a `timeZone` option (the
 *   phone's own), or the day can shift. For the instant a day starts at the place, use {@link zoneMidnight}.
 * @example
 * ```ts
 * const date = ymdDate({ year: 2026, month: 12, day: 5 });
 * [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours()]; // → [2026, 12, 5, 12]
 * ```
 */
export function ymdDate(ymd: Ymd): Date {
  return new Date(ymd.year, ymd.month - 1, ymd.day, 12);
}

/**
 * Whether two calendar days are the same day.
 *
 * @param a One day.
 * @param b The other.
 * @returns True when the year, the month and the day are equal.
 * @remarks Two `Ymd` objects are never `===`: compare them with this, for example to highlight today in a
 *   timetable.
 * @example
 * ```ts
 * sameYmd({ year: 2026, month: 12, day: 5 }, { year: 2026, month: 12, day: 5 }); // → true
 * sameYmd({ year: 2026, month: 12, day: 5 }, { year: 2026, month: 12, day: 6 }); // → false
 * ```
 */
export function sameYmd(a: Ymd, b: Ymd) {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * The instant a calendar day starts in a zone. Where summer time begins at midnight (Santiago, Havana), 00:00
 * does not exist that day and the day starts at 01:00.
 *
 * @param ymd The calendar day.
 * @param zone IANA zone name. Missing or unknown: the phone's local midnight.
 * @returns The first instant of that day on the zone's clock.
 * @remarks For "starts today at the place" limits: the first notification of a day, the reset of a daily
 *   counter. Not to be confused with `DayTimes.midnight`, the middle of the night between Maghrib and Fajr.
 * @example
 * ```ts
 * zoneMidnight({ year: 2026, month: 12, day: 5 }, 'Asia/Riyadh').toISOString(); // → '2026-12-04T21:00:00.000Z'
 * // The night the clocks go forward in Paris:
 * zoneMidnight({ year: 2026, month: 3, day: 29 }, 'Europe/Paris').toISOString(); // → '2026-03-28T23:00:00.000Z'
 * ```
 */
export function zoneMidnight(ymd: Ymd, zone?: string): Date {
  if (!zone || !isValidZone(zone)) return new Date(ymd.year, ymd.month - 1, ymd.day);
  const utc = Date.UTC(ymd.year, ymd.month - 1, ymd.day);
  // Two passes settle the offset across a DST change.
  let at = utc - (zoneOffset(new Date(utc), zone) ?? 0) * 60_000;
  at = utc - (zoneOffset(new Date(at), zone) ?? 0) * 60_000;
  // Where summer time starts at midnight (Santiago, Havana, Asunción) 00:00 never happens: the result then lands
  // in the evening before, and the day really starts when the clock jumps (01:00). Step forward to that instant.
  if (!sameYmd(zoneDay(new Date(at), zone), ymd)) {
    const before = zoneOffset(new Date(at), zone) ?? 0;
    const after = zoneOffset(new Date(at + 3 * 3_600_000), zone) ?? before;
    at += Math.max(0, after - before) * 60_000;
  }
  return new Date(at);
}

/**
 * Whether a zone's clock reads differently from the phone's.
 *
 * @param zone IANA zone name. Missing or unknown: false.
 * @param now The instant. Default: now.
 * @returns True when the two clocks show different times at that instant.
 * @remarks For a note such as "Times shown in Makkah time" under a timetable. Two zones with different names
 *   and the same offset that day do not differ.
 * @example
 * ```ts
 * // On a phone set to Algiers time (UTC+1):
 * differsFromDevice('Asia/Riyadh', new Date('2026-12-05T12:00:00Z')); // → true
 * differsFromDevice('Africa/Lagos', new Date('2026-12-05T12:00:00Z')); // → false: also UTC+1
 * differsFromDevice(undefined); // → false
 * ```
 */
export function differsFromDevice(zone: string | undefined, now = new Date()): boolean {
  if (!zone || !isValidZone(zone)) return false;
  return zoneOffset(now, zone) !== -now.getTimezoneOffset();
}
