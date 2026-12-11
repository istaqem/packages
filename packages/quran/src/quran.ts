/**
 * The structure of the Quran in the Madani mushaf (Hafs): surahs and their verses, the 30 juz, the 60 hizb and
 * their 240 quarters, and the prostration verses.
 *
 * Every number is a plain `number` counted from 1. Functions that take a surah, a verse or a part throw a
 * RangeError when it does not exist; `isValidSurah` and `isValidVerse` check first without throwing.
 */
import { MEDINAN_SURAHS, QUARTER_STARTS, REVELATION_ORDER, SAJDAH_VERSES, VERSE_COUNTS } from './data';

/** Surahs in the Quran. */
export const SURAH_COUNT = 114;
/** Verses in the Quran, in the Kufan count that Hafs follows. */
export const VERSE_COUNT = 6236;
/** Juz (thirtieths) in the Quran. */
export const JUZ_COUNT = 30;
/** Hizb (halves of a juz) in the Quran. */
export const HIZB_COUNT = 60;
/** Quarters of a hizb (rub al-hizb) in the Quran. */
export const QUARTER_COUNT = 240;

const QUARTERS_PER_HIZB = 4;
const QUARTERS_PER_JUZ = 8;

/** A verse, named by its surah (1 to 114) and its number inside that surah (from 1). */
export interface VerseRef {
  /** Surah number, 1 to 114. */
  surah: number;
  /** Verse number inside the surah, from 1. */
  ayah: number;
}

/** A run of verses, both ends included. */
export interface VerseRange {
  /** The first verse of the run. */
  first: VerseRef;
  /** The last verse of the run. */
  last: VerseRef;
}

/** Where a surah is counted as revealed: before the Hijrah (Meccan) or after it (Medinan). */
export type Revelation = 'meccan' | 'medinan';

/** The facts about one surah. */
export interface SurahInfo {
  /** Surah number, 1 to 114. */
  surah: number;
  /** How many verses it has. */
  verseCount: number;
  /** Meccan or Medinan. */
  revelation: Revelation;
  /** Its place in the traditional order of revelation, 1 to 114. */
  revelationOrder: number;
}

/** Where one verse sits in the mushaf's divisions. */
export interface VersePosition extends VerseRef {
  /** The verse's number counted through the whole Quran, 1 to 6236. */
  index: number;
  /** Its juz, 1 to 30. */
  juz: number;
  /** Its hizb, 1 to 60. */
  hizb: number;
  /** Its quarter (rub al-hizb), 1 to 240. */
  quarter: number;
  /** Which quarter of its hizb that is, 1 to 4. */
  quarterInHizb: number;
  /** True when a juz starts at this verse. */
  startsJuz: boolean;
  /** True when a hizb starts at this verse. */
  startsHizb: boolean;
  /** True when a quarter starts at this verse (every hizb and juz start is one too). */
  startsQuarter: boolean;
  /** True when the mushaf marks this verse with the sajdah sign. */
  sajdah: boolean;
}

// ---------- Tables prepared once ----------

/** Verses before each surah: OFFSETS[0] is 0, and the extra last entry is the whole Quran. */
const OFFSETS: number[] = [0];
for (const count of VERSE_COUNTS) OFFSETS.push(OFFSETS[OFFSETS.length - 1] + count);

const MEDINAN = new Set(MEDINAN_SURAHS);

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
const QUARTER_INDEXES = readIndexes(QUARTER_STARTS);
const SAJDAH_INDEXES = readIndexes(SAJDAH_VERSES);
const SAJDAH = new Set(SAJDAH_INDEXES);

// ---------- Checks ----------

const isWholeFromOneTo = (max: number, value: number) => Number.isInteger(value) && value >= 1 && value <= max;

function check(what: string, value: number, max: number): void {
  if (isWholeFromOneTo(max, value)) return;
  throw new RangeError(`${what} must be a whole number from 1 to ${max}, got ${value}`);
}

/** How many of the sorted `starts` are at or before `value`; `value` is never before the first of them. */
function countUpTo(starts: readonly number[], value: number): number {
  let low = 0;
  let high = starts.length;
  while (high - low > 1) {
    const middle = (low + high) >> 1;
    if (starts[middle] <= value) low = middle;
    else high = middle;
  }
  return high;
}

/** True when `surah` is a whole number from 1 to 114. */
export function isValidSurah(surah: number): boolean {
  return isWholeFromOneTo(SURAH_COUNT, surah);
}

/** True when the surah exists and has a verse with that number. */
export function isValidVerse(surah: number, ayah: number): boolean {
  return isValidSurah(surah) && isWholeFromOneTo(VERSE_COUNTS[surah - 1], ayah);
}

// ---------- Surahs and verses ----------

/** How many verses a surah has: 7 for Al-Fatihah, 286 for Al-Baqarah. */
export function verseCount(surah: number): number {
  check('Surah', surah, SURAH_COUNT);
  return VERSE_COUNTS[surah - 1];
}

/** The facts about a surah: its verse count, whether it is Meccan or Medinan, and its order of revelation. */
export function surahInfo(surah: number): SurahInfo {
  return {
    surah,
    verseCount: verseCount(surah),
    revelation: MEDINAN.has(surah) ? 'medinan' : 'meccan',
    revelationOrder: REVELATION_ORDER[surah - 1],
  };
}

/** A verse's number counted through the whole Quran: 1 for 1:1, 8 for 2:1, 6236 for 114:6. */
export function verseIndex(surah: number, ayah: number): number {
  check(`Verse of surah ${surah}`, ayah, verseCount(surah));
  return OFFSETS[surah - 1] + ayah;
}

/** The verse with that whole-Quran number (1 to 6236): the opposite of `verseIndex`. */
export function verseAt(index: number): VerseRef {
  check('Verse index', index, VERSE_COUNT);
  // A surah's offset is the index of the verse before its first one, hence index - 1.
  const surah = countUpTo(OFFSETS, index - 1);
  return { surah, ayah: index - OFFSETS[surah - 1] };
}

// ---------- Juz, hizb and quarters ----------

const quarterAt = (index: number) => countUpTo(QUARTER_INDEXES, index);
const hizbOfQuarter = (quarter: number) => Math.ceil(quarter / QUARTERS_PER_HIZB);
const juzOfQuarter = (quarter: number) => Math.ceil(quarter / QUARTERS_PER_JUZ);

/** The verses from where quarter `first` starts to just before quarter `next` starts (or the end of the Quran). */
function rangeOfQuarters(first: number, next: number): VerseRange {
  const end = next > QUARTER_COUNT ? VERSE_COUNT : QUARTER_INDEXES[next - 1] - 1;
  return { first: verseAt(QUARTER_INDEXES[first - 1]), last: verseAt(end) };
}

/** The quarter (rub al-hizb) a verse is in, 1 to 240. */
export function quarterOf(surah: number, ayah: number): number {
  return quarterAt(verseIndex(surah, ayah));
}

/** The hizb a verse is in, 1 to 60. */
export function hizbOf(surah: number, ayah: number): number {
  return hizbOfQuarter(quarterOf(surah, ayah));
}

/** The juz a verse is in, 1 to 30: Ayat al-Kursi (2:255) is in juz 3. */
export function juzOf(surah: number, ayah: number): number {
  return juzOfQuarter(quarterOf(surah, ayah));
}

/** The verse a quarter (1 to 240) starts at. Quarters 1, 5, 9… are the hizb starts. */
export function quarterStart(quarter: number): VerseRef {
  check('Quarter', quarter, QUARTER_COUNT);
  return verseAt(QUARTER_INDEXES[quarter - 1]);
}

/** The verse a hizb (1 to 60) starts at. */
export function hizbStart(hizb: number): VerseRef {
  check('Hizb', hizb, HIZB_COUNT);
  return quarterStart((hizb - 1) * QUARTERS_PER_HIZB + 1);
}

/** The verse a juz (1 to 30) starts at: 2:142 for juz 2, 78:1 for juz 30. */
export function juzStart(juz: number): VerseRef {
  check('Juz', juz, JUZ_COUNT);
  return quarterStart((juz - 1) * QUARTERS_PER_JUZ + 1);
}

/** The first and last verse of a quarter (1 to 240). */
export function quarterRange(quarter: number): VerseRange {
  check('Quarter', quarter, QUARTER_COUNT);
  return rangeOfQuarters(quarter, quarter + 1);
}

/** The first and last verse of a hizb (1 to 60). */
export function hizbRange(hizb: number): VerseRange {
  check('Hizb', hizb, HIZB_COUNT);
  const first = (hizb - 1) * QUARTERS_PER_HIZB + 1;
  return rangeOfQuarters(first, first + QUARTERS_PER_HIZB);
}

/** The first and last verse of a juz (1 to 30): juz 1 runs from 1:1 to 2:141. */
export function juzRange(juz: number): VerseRange {
  check('Juz', juz, JUZ_COUNT);
  const first = (juz - 1) * QUARTERS_PER_JUZ + 1;
  return rangeOfQuarters(first, first + QUARTERS_PER_JUZ);
}

// ---------- Prostration verses ----------

/** True when the mushaf marks the verse with the sajdah sign. */
export function isSajdah(surah: number, ayah: number): boolean {
  return SAJDAH.has(verseIndex(surah, ayah));
}

/** The 15 verses the mushaf marks with the sajdah sign, in mushaf order (a new list on every call). */
export function sajdahVerses(): VerseRef[] {
  return SAJDAH_INDEXES.map(verseAt);
}

// ---------- A verse's place, and a whole surah at once ----------

function positionAt(surah: number, ayah: number, index: number, quarter: number): VersePosition {
  const startsQuarter = QUARTER_INDEXES[quarter - 1] === index;
  const quarterInHizb = ((quarter - 1) % QUARTERS_PER_HIZB) + 1;
  return {
    surah,
    ayah,
    index,
    juz: juzOfQuarter(quarter),
    hizb: hizbOfQuarter(quarter),
    quarter,
    quarterInHizb,
    startsJuz: startsQuarter && (quarter - 1) % QUARTERS_PER_JUZ === 0,
    startsHizb: startsQuarter && quarterInHizb === 1,
    startsQuarter,
    sajdah: SAJDAH.has(index),
  };
}

/** Everything about one verse's place: its whole-Quran number, juz, hizb, quarter, what starts at it, sajdah. */
export function versePosition(surah: number, ayah: number): VersePosition {
  const index = verseIndex(surah, ayah);
  return positionAt(surah, ayah, index, quarterAt(index));
}

/**
 * The place of every verse of a surah, in order (item 0 is verse 1). Made in one pass, so it is the cheap way to
 * draw a surah with its juz, hizb and sajdah marks.
 */
export function surahVerses(surah: number): VersePosition[] {
  const count = verseCount(surah);
  const before = OFFSETS[surah - 1];
  let quarter = quarterAt(before + 1);
  const positions: VersePosition[] = [];
  for (let ayah = 1; ayah <= count; ayah++) {
    const index = before + ayah;
    // QUARTER_INDEXES[quarter] is where the next quarter starts (undefined after the last one).
    if (QUARTER_INDEXES[quarter] === index) quarter++;
    positions.push(positionAt(surah, ayah, index, quarter));
  }
  return positions;
}
