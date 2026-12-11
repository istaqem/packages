/**
 * What the parity tests share: the settings and days they sweep, a repeatable source of random numbers, and the
 * comparison of one day worked out by this package and by adhan-js.
 */
import { toGregorian } from '@istaqem/hijri';

import {
  type CalcSettings,
  computeDayOn,
  type HighLatId,
  type MadhabId,
  METHODS,
  type Place,
  PRAYERS,
  shiftYmd,
  type Ymd,
} from '../../src';
import { referenceDayOn } from './adhanReference';

export const MADHABS: MadhabId[] = ['shafi', 'hanafi'];
export const HIGH_LATITUDES: HighLatId[] = ['auto', 'middleofthenight', 'seventhofthenight', 'twilightangle'];

/** No offsets, and a set that is rounded (12.6, −0.4) and brought back to the ±30 limit (45, −90). */
export const OFFSETS: CalcSettings['prayerOffsets'][] = [
  undefined,
  { fajr: -7, sunrise: 2, dhuhr: 12.6, asr: -0.4, maghrib: 45, isha: -90 },
];

/** Every method with every school, every high-latitude option, without and with user offsets: 240 settings. */
export const ALL_SETTINGS: CalcSettings[] = METHODS.flatMap((method) =>
  MADHABS.flatMap((madhab) =>
    HIGH_LATITUDES.flatMap((highLatitude) => OFFSETS.map((prayerOffsets) => ({ method, madhab, highLatitude, prayerOffsets }))),
  ),
);

const ymd = (year: number, month: number, day: number): Ymd => ({ year, month, day });
/** The `nth` Sunday of a month (1 = first), or the last one with `nth` = −1. */
function sunday(year: number, month: number, nth: number): Ymd {
  const sundays: number[] = [];
  for (let day = 1; day <= new Date(Date.UTC(year, month, 0)).getUTCDate(); day++) {
    if (new Date(Date.UTC(year, month - 1, day)).getUTCDay() === 0) sundays.push(day);
  }
  return ymd(year, month, nth < 0 ? sundays[sundays.length - 1] : sundays[nth - 1]);
}

/**
 * The days that matter, 2024 to 2030: the turns of the year, both equinoxes and both solstices (and the day
 * beside each), the end of February with 29 February in leap years, the Sundays the clocks change in Europe, North
 * America and Australia, and around each Ramadan of the Umm al-Qura calendar (Isha 120 minutes after Maghrib):
 * the day before, the first, the middle, the last and the day after. A few far years close the list.
 */
export const KEY_DAYS: Ymd[] = (() => {
  const days: Ymd[] = [];
  for (let year = 2024; year <= 2030; year++) {
    days.push(ymd(year, 1, 1), ymd(year, 2, 28), ymd(year, 3, 1), ymd(year, 12, 31));
    if (year % 4 === 0) days.push(ymd(year, 2, 29));
    days.push(ymd(year, 3, 19), ymd(year, 3, 20), ymd(year, 6, 20), ymd(year, 6, 21));
    days.push(ymd(year, 9, 22), ymd(year, 9, 23), ymd(year, 12, 21), ymd(year, 12, 22));
    days.push(sunday(year, 3, -1), sunday(year, 10, -1), sunday(year, 3, 2), sunday(year, 11, 1), sunday(year, 4, 1), sunday(year, 10, 1));
  }
  for (let hijriYear = 1445; hijriYear <= 1452; hijriYear++) {
    const first = toGregorian(hijriYear, 9, 1);
    const eid = toGregorian(hijriYear, 10, 1);
    if (!first || !eid) throw new Error(`No Umm al-Qura date for Ramadan ${hijriYear}`);
    const ramadan = ymd(first.gy, first.gm, first.gd);
    const shawwal = ymd(eid.gy, eid.gm, eid.gd);
    days.push(shiftYmd(ramadan, -1), ramadan, shiftYmd(ramadan, 14), shiftYmd(shawwal, -1), shawwal);
  }
  days.push(ymd(1950, 6, 21), ymd(1999, 12, 31), ymd(2000, 2, 29), ymd(2050, 12, 21), ymd(2076, 7, 4));
  return days;
})();

/** Mulberry32: a small generator that gives the same numbers (0 to 1) on every run for the same seed. */
export function seeded(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Same instant to the millisecond; two Invalid Dates count as the same. */
const sameInstant = (a: Date, b: Date) => Object.is(a.getTime(), b.getTime());
const iso = (date: Date) => (isNaN(date.getTime()) ? 'invalid' : date.toISOString());

/** What the sweep met, so a test can check that the grid really reaches the cases it is there for. */
export interface Tally {
  days: number;
  /** Days with at least one time the sun does not give. */
  withMissing: number;
  /** Days with no sunrise or no sunset whose Fajr and Isha came from the nearest latitude. */
  rescued: number;
  /** Days with no middle of the night (no sunset, or no Fajr the next day). */
  withoutMidnight: number;
  /** Days on which Isha came 120 minutes after Maghrib. */
  ramadanIsha: number;
  differences: string[];
}

export const newTally = (): Tally => ({ days: 0, withMissing: 0, rescued: 0, withoutMidnight: 0, ramadanIsha: 0, differences: [] });

/** Works out one day both ways and notes it in the tally, with a line for a day that differs (the first 10). */
export function compareDay(tally: Tally, place: Place, settings: CalcSettings, day: Ymd): void {
  const ours = computeDayOn(place, settings, day);
  const theirs = referenceDayOn(place, settings, day);
  tally.days++;
  if (ours.missing.length) tally.withMissing++;
  if (ours.missing.includes('sunrise') && !ours.missing.includes('fajr') && !ours.missing.includes('isha')) tally.rescued++;
  if (isNaN(ours.midnight.getTime())) tally.withoutMidnight++;
  if (ours.times.isha.getTime() - ours.times.maghrib.getTime() === 120 * 60_000) tally.ramadanIsha++;
  const same =
    PRAYERS.every((key) => sameInstant(ours.times[key], theirs.times[key])) &&
    sameInstant(ours.midnight, theirs.midnight) &&
    sameInstant(ours.lastThird, theirs.lastThird) &&
    ours.missing.join() === theirs.missing.join();
  if (same || tally.differences.length >= 10) return;
  const line = (of: typeof theirs) =>
    [
      ...PRAYERS.map((key) => `${key} ${iso(of.times[key])}`),
      `midnight ${iso(of.midnight)}`,
      `lastThird ${iso(of.lastThird)}`,
      `missing [${of.missing.join()}]`,
    ].join(', ');
  tally.differences.push(
    `${place.name ?? ''} (${place.latitude}, ${place.longitude}) on ${day.year}-${day.month}-${day.day} with ${JSON.stringify(settings)}\n  ours:   ${line(ours)}\n  adhan:  ${line(theirs)}`,
  );
}
