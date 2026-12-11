/**
 * Reading plans and progress: how many days a goal takes, how much should be read by a given day, the daily
 * portions of a khatma (a complete reading) by page, by quarter or by verse, and how far a reader has come.
 *
 * Nothing here knows today's date or keeps the reader's place: you pass the day number and the position in, so
 * the same arguments always give the same plan.
 */
import { juzStartPage, PAGE_COUNT, pageRange, pageStart } from './pages';
import { JUZ_COUNT, QUARTER_COUNT, quarterRange, quarterStart, VERSE_COUNT, type VerseRange, verseAt, verseIndex } from './quran';
import { isInRange, rangeLength } from './refs';
import { check } from './tables';

/**
 * What the reader commits to: finishing in a number of days (`{ days: 30 }`), or reading a fixed amount every
 * day (`{ perDay: 20 }`). The amount is counted in the plan's unit: pages, quarters or verses.
 */
export type ReadingGoal = { days: number } | { perDay: number };

/** What a plan is counted in: pages of the Madinah mushaf, quarters (rub al-hizb), or verses. */
export type PlanUnit = 'page' | 'quarter' | 'verse';

/** The part of the Quran a plan covers. */
export interface PlanOptions {
  /** What the plan counts. Default: `'page'`. */
  unit?: PlanUnit;
  /**
   * The first page, quarter or verse to read (a verse as its whole-Quran number, see `verseIndex`). Default: 1.
   */
  from?: number;
  /** The last page, quarter or verse to read. Default: the last one of the Quran. */
  to?: number;
}

/** One day's reading in a plan. */
export interface PlanDay {
  /** The day of the plan, from 1. */
  day: number;
  /** The first page, quarter or verse (whole-Quran number) of the day. */
  from: number;
  /** The last page, quarter or verse of the day. */
  to: number;
  /** The verses of the day, from the first verse of `from` to the last verse of `to`. */
  range: VerseRange;
}

const UNIT_TOTAL: Record<PlanUnit, number> = { page: PAGE_COUNT, quarter: QUARTER_COUNT, verse: VERSE_COUNT };
const UNIT_NAME: Record<PlanUnit, string> = { page: 'Page', quarter: 'Quarter', verse: 'Verse index' };

/** The verses from the start of unit `from` to the end of unit `to`. */
const UNIT_RANGE: Record<PlanUnit, (from: number, to: number) => VerseRange> = {
  page: (from, to) => ({ first: pageStart(from), last: pageRange(to).last }),
  quarter: (from, to) => ({ first: quarterStart(from), last: quarterRange(to).last }),
  verse: (from, to) => ({ first: verseAt(from), last: verseAt(to) }),
};

/** At least one: a goal of zero days or zero pages a day cannot divide the reading. */
const atLeastOne = (value: number) => Math.max(1, value);

// ---------- Plan maths ----------

/**
 * How many days a goal takes.
 *
 * @param goal Finish in a number of days, or read a fixed amount a day.
 * @param total How much there is to read, in the plan's unit. Default: the 604 pages of the mushaf.
 * @returns `goal.days` as given, or the days needed at `goal.perDay` (the last day may be shorter).
 * @remarks Pass what is left, not 604, when the plan starts part-way through. An amount below 1 a day is read
 *   as 1.
 * @example
 * ```ts
 * planDays({ days: 30 }); // → 30
 * planDays({ perDay: 20 }); // → 31
 * planDays({ perDay: 4 }, 240); // → 60
 * ```
 */
export function planDays(goal: ReadingGoal, total: number = PAGE_COUNT): number {
  return 'days' in goal ? goal.days : Math.ceil(total / atLeastOne(goal.perDay));
}

/**
 * How much a goal asks for each day.
 *
 * @param goal Finish in a number of days, or read a fixed amount a day.
 * @param total How much there is to read, in the plan's unit. Default: the 604 pages of the mushaf.
 * @returns `goal.perDay` as given, or the total shared over `goal.days`, rounded up.
 * @remarks This is the figure to show the reader ("21 pages a day"). The real days of a plan in days differ by
 *   one from each other so that they add up exactly: take them from `planTarget` or `readingPlan`.
 * @example
 * ```ts
 * planDailyShare({ days: 30 }); // → 21
 * planDailyShare({ perDay: 20 }); // → 20
 * planDailyShare({ days: 30 }, 240); // → 8
 * ```
 */
export function planDailyShare(goal: ReadingGoal, total: number = PAGE_COUNT): number {
  return 'days' in goal ? Math.ceil(total / atLeastOne(goal.days)) : goal.perDay;
}

/**
 * How much should be read by the end of a day of the plan.
 *
 * @param goal Finish in a number of days, or read a fixed amount a day.
 * @param day The day of the plan, from 1. Day 0 is "before the plan starts" and gives 0.
 * @param total How much there is to read, in the plan's unit. Default: the 604 pages of the mushaf.
 * @returns The amount due by the end of that day, never more than `total`. A plan in days spreads the total
 *   evenly, rounding each day's end to the nearest whole.
 * @remarks Compare it with what the reader has read to say "3 pages behind" or "ahead of the plan". The day's
 *   own share is `planTarget(goal, day) - planTarget(goal, day - 1)`.
 * @example
 * ```ts
 * planTarget({ days: 30 }, 1); // → 20
 * planTarget({ days: 30 }, 2); // → 40
 * planTarget({ days: 30 }, 30); // → 604
 * planTarget({ perDay: 20 }, 31); // → 604
 * ```
 */
export function planTarget(goal: ReadingGoal, day: number, total: number = PAGE_COUNT): number {
  const share = 'days' in goal ? Math.round((total * day) / atLeastOne(goal.days)) : goal.perDay * day;
  return Math.min(total, share);
}

/**
 * The day-by-day portions of a reading plan.
 *
 * @param goal Finish in a number of days, or read a fixed amount a day. A whole number, 1 or more.
 * @param options What to count (pages by default, quarters or verses) and which part of the Quran to read
 *   (all of it by default).
 * @returns One item per day that has something to read, in order, each with its pages (or quarters, or verses)
 *   and the verses they cover. The portions follow `planTarget`, so they join end to end and cover the whole
 *   part exactly once.
 * @throws RangeError when the goal is not a whole number from 1, or `from` and `to` do not name a part of the
 *   Quran in that unit.
 * @remarks Plan by page for readers who follow a printed mushaf, by quarter for those who follow the hizb
 *   marks, and by verse for a single surah or a short passage. A plan with more days than there is to read
 *   leaves some days empty: they are left out, so read `day` from each item instead of counting items.
 * @example
 * ```ts
 * const khatma = readingPlan({ days: 30 });
 * khatma.length; // → 30
 * khatma[0]; // → { day: 1, from: 1, to: 20, range: { first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 134 } } }
 * khatma[29].to; // → 604
 *
 * // Al-Kahf in a week, by verse
 * const kahf = readingPlan({ days: 7 }, { unit: 'verse', from: verseIndex(18, 1), to: verseIndex(18, 110) });
 * kahf[0].range; // → { first: { surah: 18, ayah: 1 }, last: { surah: 18, ayah: 16 } }
 *
 * // Two quarters a day
 * readingPlan({ perDay: 2 }, { unit: 'quarter' }).length; // → 120
 * ```
 */
export function readingPlan(goal: ReadingGoal, options: PlanOptions = {}): PlanDay[] {
  const { unit = 'page', from = 1, to = UNIT_TOTAL[unit] } = options;
  check(`${UNIT_NAME[unit]} to start at`, from, UNIT_TOTAL[unit]);
  check(`${UNIT_NAME[unit]} to end at`, to, UNIT_TOTAL[unit]);
  if (to < from) throw new RangeError(`A plan must not end before it starts, got ${from} to ${to}`);
  const amount = 'days' in goal ? goal.days : goal.perDay;
  if (!Number.isInteger(amount) || amount < 1) {
    throw new RangeError(`A reading goal must be a whole number from 1, got ${amount}`);
  }
  const total = to - from + 1;
  const days: PlanDay[] = [];
  for (let day = 1; day <= planDays(goal, total); day++) {
    const first = from + planTarget(goal, day - 1, total);
    const last = from + planTarget(goal, day, total) - 1;
    if (last >= first) days.push({ day, from: first, to: last, range: UNIT_RANGE[unit](first, last) });
  }
  return days;
}

// ---------- Progress ----------

/**
 * How far through the Quran a verse is.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah The last verse read.
 * @returns The share of the 6,236 verses read once this verse has been read, from just above 0 to 1.
 * @throws RangeError when the verse does not exist.
 * @remarks Counted in verses, so long verses and short ones weigh the same. For a reader who thinks in pages,
 *   `pagesCompletedAt(surah, ayah) / PAGE_COUNT` is closer to what they see in the book.
 * @example
 * ```ts
 * quranProgress(114, 6); // → 1
 * Math.round(quranProgress(18, 110) * 100); // → 36
 * ```
 */
export function quranProgress(surah: number, ayah: number): number {
  return verseIndex(surah, ayah) / VERSE_COUNT;
}

/**
 * How far through a range a verse is.
 *
 * @param range The part being read (a surah, a juz, a day's portion), both ends included.
 * @param surah Surah number, 1 to 114.
 * @param ayah The last verse read.
 * @returns The share of the range read once this verse has been read: 0 for a verse before the range, 1 for
 *   its last verse or any verse after it.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @example
 * ```ts
 * rangeProgress(surahRange(18), 18, 55); // → 0.5
 * rangeProgress(juzRange(2), 1, 1); // → 0
 * rangeProgress(juzRange(2), 3, 1); // → 1
 * ```
 */
export function rangeProgress(range: VerseRange, surah: number, ayah: number): number {
  const length = rangeLength(range);
  const read = verseIndex(surah, ayah) - verseIndex(range.first.surah, range.first.ayah) + 1;
  return Math.min(1, Math.max(0, read / length));
}

/**
 * How many verses are left after a verse.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah The last verse read.
 * @param range The part being read. Default: the whole Quran.
 * @returns The verses of the range that come after this one: 0 at its last verse or beyond, the whole range for
 *   a verse before it.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @example
 * ```ts
 * versesRemaining(114, 1); // → 5
 * versesRemaining(18, 100, surahRange(18)); // → 10
 * versesRemaining(1, 1, surahRange(18)); // → 110
 * ```
 */
export function versesRemaining(surah: number, ayah: number, range?: VerseRange): number {
  const index = verseIndex(surah, ayah);
  if (!range) return VERSE_COUNT - index;
  const length = rangeLength(range);
  if (isInRange(range, surah, ayah)) return verseIndex(range.last.surah, range.last.ayah) - index;
  return index < verseIndex(range.first.surah, range.first.ayah) ? length : 0;
}

/**
 * How much of each juz is read after a number of pages.
 *
 * @param pagesRead Pages read from the start of the mushaf, 0 to 604.
 * @returns 30 numbers from 0 to 1, one per juz: 1 for a finished juz, a fraction for the one being read, 0 for
 *   those not started.
 * @remarks Made for a khatma shown as 30 beads or a 30-segment ring. A page counts with the juz that starts on
 *   it, so every juz is measured from its first page to the page before the next juz's first.
 * @example
 * ```ts
 * juzCompletion(0)[0]; // → 0
 * juzCompletion(31).slice(0, 3); // → [1, 0.5, 0]
 * juzCompletion(604).every((part) => part === 1); // → true
 * ```
 */
export function juzCompletion(pagesRead: number): number[] {
  return Array.from({ length: JUZ_COUNT }, (_, i) => {
    const start = juzStartPage(i + 1);
    const end = i + 1 < JUZ_COUNT ? juzStartPage(i + 2) - 1 : PAGE_COUNT;
    return Math.min(1, Math.max(0, (pagesRead - start + 1) / Math.max(1, end - start + 1)));
  });
}
