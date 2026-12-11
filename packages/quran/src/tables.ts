/**
 * The tables of data.ts read once into numbers, and the small checks every module shares. Internal: nothing here
 * is exported from the package.
 */
import { MANZIL_STARTS, PAGE_STARTS, QUARTER_STARTS, RUKU_STARTS, SAJDAH_VERSES, VERSE_COUNTS } from './data';

/** Verses before each surah: OFFSETS[0] is 0, and the extra last entry is the whole Quran. */
export const OFFSETS: readonly number[] = VERSE_COUNTS.reduce<number[]>(
  (offsets, count) => [...offsets, offsets[offsets.length - 1] + count],
  [0],
);

/** Reads "surah:ayah" entries into whole-Quran verse numbers. */
const readIndexes = (list: string): number[] =>
  list
    .trim()
    .split(/\s+/)
    .map((entry) => {
      const [surah, ayah] = entry.split(':').map(Number);
      return OFFSETS[surah - 1] + ayah;
    });

/** The verse each quarter starts at, as whole-Quran numbers in rising order. */
export const QUARTER_INDEXES: readonly number[] = readIndexes(QUARTER_STARTS);
/** The sajdah verses, as whole-Quran numbers in rising order. */
export const SAJDAH_INDEXES: readonly number[] = readIndexes(SAJDAH_VERSES);
/** The first verse of each page, as whole-Quran numbers in rising order. */
export const PAGE_INDEXES: readonly number[] = readIndexes(PAGE_STARTS);
/** The first verse of each ruku, as whole-Quran numbers in rising order. */
export const RUKU_INDEXES: readonly number[] = readIndexes(RUKU_STARTS);
/** The first verse of each manzil, as whole-Quran numbers in rising order. */
export const MANZIL_INDEXES: readonly number[] = readIndexes(MANZIL_STARTS);

/** True when `value` is a whole number from 1 to `max`. */
export const isWholeFromOneTo = (max: number, value: number): boolean => Number.isInteger(value) && value >= 1 && value <= max;

/** Throws a RangeError naming `what` unless `value` is a whole number from 1 to `max`. */
export function check(what: string, value: number, max: number): void {
  if (isWholeFromOneTo(max, value)) return;
  throw new RangeError(`${what} must be a whole number from 1 to ${max}, got ${value}`);
}

/**
 * How many entries of a rising list are at or below `value`: the 1-based number of the part a verse is in, given
 * where the parts start. `starts[0]` must be at or below `value`.
 */
export function countUpTo(starts: readonly number[], value: number): number {
  let low = 0;
  let high = starts.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (starts[middle] <= value) low = middle;
    else high = middle;
  }
  return high;
}
