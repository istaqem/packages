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
 */
export function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** True when `zone` is a zone name this phone knows ("Asia/Riyadh"). The answer is remembered for each name. */
export function isValidZone(zone: string | undefined | null): zone is string {
  return !!zone && formatter(zone) !== null;
}

/**
 * Minutes the zone is ahead of UTC at an instant (Paris in winter: 60, New York in winter: −300).
 *
 * @returns The offset, or null when the zone is unknown or the Date invalid.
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

/** The calendar day an instant falls on in a zone (the phone's own when the zone is missing or unknown). */
export function zoneDay(date: Date, zone?: string): Ymd {
  const { year, month, day } = zoneParts(date, zone);
  return { year, month, day };
}

/** The calendar day `days` after another (before it when negative), across months, years and leap days. */
export function shiftYmd(ymd: Ymd, days: number): Ymd {
  const d = new Date(Date.UTC(ymd.year, ymd.month - 1, ymd.day + days));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}

/**
 * A calendar day as a Date at the phone's local noon with the same year, month and day: what date pickers,
 * `formatDate` (weekday, month name) and the Hijri converter expect.
 */
export function ymdDate(ymd: Ymd): Date {
  return new Date(ymd.year, ymd.month - 1, ymd.day, 12);
}

/** Whether two calendar days are the same day. */
export function sameYmd(a: Ymd, b: Ymd) {
  return a.year === b.year && a.month === b.month && a.day === b.day;
}

/**
 * The instant a calendar day starts in a zone. Where summer time begins at midnight (Santiago, Havana), 00:00
 * does not exist that day and the day starts at 01:00.
 *
 * @param ymd The calendar day.
 * @param zone IANA zone name. Missing or unknown: the phone's local midnight.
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
 */
export function differsFromDevice(zone: string | undefined, now = new Date()): boolean {
  if (!zone || !isValidZone(zone)) return false;
  return zoneOffset(now, zone) !== -now.getTimezoneOffset();
}
