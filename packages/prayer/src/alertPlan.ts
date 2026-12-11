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
 * @param options What takes up the pending notifications: see the fields.
 * @returns `days` (at least 1, at most {@link DAYS_AHEAD}) and `keepHijri`: whether the Hijri reminders can stay
 *   (they give way when alerts would cover fewer than {@link MIN_ALERT_DAYS} days with them).
 * @remarks Call it first, then give `days` to {@link planPrayerAlerts}. iOS silently drops what goes past 64
 *   pending notifications, the nearest ones included, so plan inside the limit; do not schedule and hope.
 * @example
 * ```ts
 * alertBudget({ prayers: 5, early: false, reserved: 3, hijri: 2 }); // → { days: 10, keepHijri: true }
 * alertBudget({ prayers: 5, early: true, reserved: 6, hijri: 2 }); // → { days: 5, keepHijri: true }
 * alertBudget({ prayers: 5, early: true, reserved: 13, hijri: 2 }); // → { days: 5, keepHijri: false }
 * ```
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
 *
 * @param options The place, the settings, the prayers to announce, the heads-up and the days to cover.
 * @returns The alerts, each with a stable `id`, the instant it rings (`at`) and the prayer's own time.
 * @throws RangeError for a method or a high-latitude rule that does not exist.
 * @remarks It plans; it schedules nothing. Hand each entry to your notification library with `id` as the
 *   identifier, so that planning again replaces the alerts in place and never doubles them. Plan again whenever
 *   the app opens, the place or the settings change, and from a background task: the plan only reaches `days`
 *   ahead.
 * @example
 * ```ts
 * const plan = planPrayerAlerts({
 *   place: { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' },
 *   calc: { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' },
 *   prayers: ALERT_PRAYERS,
 *   leadMinutes: 10,
 *   days: 2,
 *   now: new Date('2026-12-05T13:00:00+01:00').getTime(),
 * });
 * plan.length; // → 16: Asr, Maghrib and Isha today, all five tomorrow, each with its heads-up
 * plan[0].id; // → 'prayer:2026-12-5:asr:early'
 * plan[1].id; // → 'prayer:2026-12-5:asr:at'
 * ```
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
 * @remarks A last safeguard after {@link alertBudget}, for when the other notifications turned out to be more
 *   than planned. The list passed in is not changed.
 * @example
 * ```ts
 * const requests = [
 *   { identifier: 'prayer:2026-12-5:asr:early' },
 *   { identifier: 'prayer:2026-12-5:asr:at' },
 *   { identifier: 'prayer:2026-12-5:maghrib:early' },
 *   { identifier: 'prayer:2026-12-5:maghrib:at' },
 * ];
 * // Room for 4 in all, with 1 other notification and 1 Hijri reminder: the reminder gives way first, then
 * // the farthest heads-up.
 * const fitted = fitPending(requests, 1, 1, 4);
 * fitted.hijri; // → 0
 * fitted.requests.map((request) => request.identifier);
 * // → ['prayer:2026-12-5:asr:early', 'prayer:2026-12-5:asr:at', 'prayer:2026-12-5:maghrib:at']
 * ```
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
