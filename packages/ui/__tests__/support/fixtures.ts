/**
 * The data the tests draw. Plain values, written out: this package imports no other, in its tests either. They are
 * what the sibling packages return for the inputs named beside them (the repository's compatibility test checks
 * that their return types still fit this package's props).
 */
import type { HijriDate, PrayerKey, TajweedSpan } from '../../src';

/** Algiers on 5 December 2026, Algeria's method: `computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 }).times`. */
export const TIMES: Record<PrayerKey, Date> = {
  fajr: new Date('2026-12-05T05:13:00.000Z'),
  sunrise: new Date('2026-12-05T06:45:00.000Z'),
  dhuhr: new Date('2026-12-05T11:40:00.000Z'),
  asr: new Date('2026-12-05T14:13:00.000Z'),
  maghrib: new Date('2026-12-05T16:34:00.000Z'),
  isha: new Date('2026-12-05T17:58:00.000Z'),
};

/** The zone those times are read in. */
export const ALGIERS_ZONE = 'Africa/Algiers';

/** The Qibla from Algiers (36.7538, 3.0588): `qiblaBearing(algiers)`. */
export const ALGIERS_BEARING = 105.41023332362857;

/** The Qibla from a point due south of the Kaaba (0, 39.8262): north, a hair under 360°. */
export const SOUTH_BEARING = 359.9999536127606;

/** Surah al-Ikhlas, verse 2, in the KFGQPC Uthmanic Hafs text. */
export const VERSE = 'ٱللَّهُ ٱلصَّمَدُ';

/** Its runs: `tajweedSpans(112, 2, VERSE)`. */
export const SPANS: TajweedSpan[] = [
  { text: 'ٱل', rule: 'silent' },
  { text: 'لَّهُ ', rule: null },
  { text: 'ٱل', rule: 'silent' },
  { text: 'صَّمَ', rule: null },
  { text: 'دُ', rule: 'qalqalah' },
];

/** 8 December 2026: `hijriFor(new Date(2026, 11, 8))`. */
export const JUMADA_28: HijriDate = { year: 1448, month: 6, day: 28 };

/** What `hijriFor` returns for a day outside the Umm al-Qura table. */
export const NO_DATE: HijriDate = { year: NaN, month: NaN, day: NaN };
