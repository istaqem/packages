/**
 * Which prayer alerts to schedule, kept apart from expo-notifications so it can be tested: how many days fit in
 * iOS's 64 pending notifications, the alerts of those days, and what gives way when they don't fit.
 */
import type { PrayerKey } from './methods';
import { type CalcSettings, computeDayOn, type Place, placeToday } from './prayer';
import { shiftYmd, type Ymd } from './timezone';

/**
 * The most days of prayer alerts scheduled ahead. iOS keeps at most 64 pending local notifications
 * (MAX_PENDING). The reminders take theirs first (Salawat, Al-Kahf, the two adhkar, khatma, Ramadan, Hijri dates,
 * and the "alerts end soon" notice), and prayer alerts fill whole days in what is left, up to this many. Every
 * foreground and background refresh rolls the window forward.
 */
export const DAYS_AHEAD = 10;
/** The most local notifications iOS keeps pending for one app. */
export const MAX_PENDING = 64;
/** Hijri date reminders give way when prayer alerts would cover fewer days than this. */
export const MIN_ALERT_DAYS = 5;

/**
 * How many whole days of prayer alerts fit beside the other pending notifications.
 *
 * @returns `days` (at least 1, at most {@link DAYS_AHEAD}) and `keepHijri`: whether the Hijri reminders can stay
 *   (they give way when alerts would cover fewer than {@link MIN_ALERT_DAYS} days with them).
 */
export function alertBudget({
  prayers,
  early,
  reserved,
  hijri,
}: {
  /** Prayers with an alert switched on. */
  prayers: number;
  /** The user's heads-up before each prayer is on (one more notification per prayer). */
  early: boolean;
  /** Repeating reminders and other notifications that take a slot each (Hijri ones not included). */
  reserved: number;
  /** Hijri date reminders, which take a slot each when they stay. */
  hijri: number;
}): { days: number; keepHijri: boolean } {
  const perDay = Math.max(1, prayers * (early ? 2 : 1));
  const daysFor = (taken: number) => Math.max(1, Math.min(DAYS_AHEAD, Math.floor((MAX_PENDING - taken) / perDay)));
  const keepHijri = daysFor(reserved + hijri) >= MIN_ALERT_DAYS;
  return { days: daysFor(reserved + (keepHijri ? hijri : 0)), keepHijri };
}

/** One prayer alert to schedule: the alert at the prayer's time, or the heads-up before it. */
export interface PlannedAlert {
  /** `prayer:<y>-<m>-<d>:<key>:at` or `…:early`: stable, so a rebuild replaces each alert in place. */
  id: string;
  /** The prayer it announces. */
  prayer: PrayerKey;
  /** The day of that prayer on the place's calendar. */
  ymd: Ymd;
  /** When it rings (ms). For a heads-up: the prayer time minus the lead. */
  at: number;
  /** The prayer's own time (ms). */
  prayerAt: number;
  /** 'at' rings at the prayer's time, 'early' is the heads-up before it. */
  kind: 'at' | 'early';
}

const dayId = (d: Ymd) => `${d.year}-${d.month}-${d.day}`;

/**
 * The alerts still to ring over `days` days from today at the place, in order of day, then prayer, the heads-up
 * before its prayer. Starts from yesterday: an Isha after midnight (high latitudes in summer) belongs to the day
 * before. Prayers the sun doesn't give that day (polar day or night) and times already past are left out.
 */
export function planPrayerAlerts({
  place,
  calc,
  prayers,
  leadMinutes,
  days,
  now,
}: {
  /** Where, with its `timeZone` when it has one. */
  place: Place;
  /** The calculation settings. */
  calc: CalcSettings;
  /** The prayers with an alert switched on. */
  prayers: PrayerKey[];
  /** Minutes of the heads-up before each prayer; 0 for none. */
  leadMinutes: number;
  /** Days to plan, today included. */
  days: number;
  /** The instant (ms): alerts at or before it are left out. */
  now: number;
}): PlannedAlert[] {
  const lead = leadMinutes * 60_000;
  const first = placeToday(place, new Date(now));
  const plan: PlannedAlert[] = [];
  for (let day = -1; day < days; day++) {
    const ymd = shiftYmd(first, day);
    const { times, missing } = computeDayOn(place, calc, ymd);
    for (const prayer of prayers) {
      if (missing.includes(prayer)) continue;
      const at = times[prayer].getTime();
      const id = `prayer:${dayId(ymd)}:${prayer}`;
      if (lead > 0 && at - lead > now) plan.push({ id: `${id}:early`, prayer, ymd, at: at - lead, prayerAt: at, kind: 'early' });
      if (at > now) plan.push({ id: `${id}:at`, prayer, ymd, at, prayerAt: at, kind: 'at' });
    }
  }
  return plan;
}

/**
 * Fits the scheduled requests into the limit beside the other notifications. Past it, Hijri reminders give way
 * first, then the farthest heads-ups, then the farthest alerts: the next rebuild brings them back.
 *
 * @param requests The prayer alerts in planned order (nearest first). A heads-up is one whose `identifier` ends
 *   in `:early`.
 * @param reserved Other pending notifications, which always stay.
 * @param hijri Hijri date reminders.
 * @param max The limit. Default: {@link MAX_PENDING}.
 * @returns The requests that stay, in the same order, and how many Hijri reminders stay.
 */
export function fitPending<T extends { identifier: string }>(
  requests: T[],
  reserved: number,
  hijri: number,
  max = MAX_PENDING,
): { requests: T[]; hijri: number } {
  let over = requests.length + reserved + hijri - max;
  const keptHijri = hijri - Math.max(0, Math.min(over, hijri));
  over -= hijri - keptHijri;
  const kept = [...requests];
  for (let i = kept.length - 1; i >= 0 && over > 0; i--) {
    if (!kept[i].identifier.endsWith(':early')) continue;
    kept.splice(i, 1);
    over--;
  }
  if (over > 0) kept.splice(-over);
  return { requests: kept, hijri: keptHijri };
}
