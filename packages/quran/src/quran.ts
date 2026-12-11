/**
 * The structure of the Quran in the Madani mushaf (Hafs): surahs and their verses, the 30 juz, the 60 hizb and
 * their 240 quarters, the seven manzil, the 556 ruku, the prostration verses and the order of revelation.
 *
 * Every number is a plain `number` counted from 1. Functions that take a surah, a verse or a part throw a
 * RangeError when it does not exist; `isValidSurah` and `isValidVerse` check first without throwing.
 */
import { MEDINAN_SURAHS, REVELATION_ORDER, VERSE_COUNTS } from './data';
import {
  check,
  countUpTo,
  isWholeFromOneTo,
  MANZIL_INDEXES,
  OFFSETS,
  PAGE_INDEXES,
  QUARTER_INDEXES,
  RUKU_INDEXES,
  SAJDAH_INDEXES,
} from './tables';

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
/** Manzil (sevenths, for reading the Quran in a week) in the Quran. */
export const MANZIL_COUNT = 7;
/** Ruku (the sections marked in the margin of South Asian mushafs) in the Quran. */
export const RUKU_COUNT = 556;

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

/** A run of numbered things (surahs, juz, pages), both ends included. */
export interface NumberSpan {
  /** The first number of the run. */
  first: number;
  /** The last number of the run. */
  last: number;
}

/** Where a surah is counted as revealed: before the Hijrah (Meccan) or after it (Medinan). */
export type Revelation = 'meccan' | 'medinan';

/**
 * Where the Basmalah stands for a surah: `'verse'` when it is the surah's first verse (Al-Fatihah), `'none'`
 * when the surah has none (At-Tawbah), `'header'` when it is written above the first verse (the other 112).
 */
export type Basmalah = 'verse' | 'header' | 'none';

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
  /** Its manzil, 1 to 7. */
  manzil: number;
  /** Its ruku, 1 to 556. */
  ruku: number;
  /** The page of the Madinah mushaf it starts on, 1 to 604. */
  page: number;
  /** True when a juz starts at this verse. */
  startsJuz: boolean;
  /** True when a hizb starts at this verse. */
  startsHizb: boolean;
  /** True when a quarter starts at this verse (every hizb and juz start is one too). */
  startsQuarter: boolean;
  /** True when a page of the Madinah mushaf starts at this verse. */
  startsPage: boolean;
  /** True when the mushaf marks this verse with the sajdah sign. */
  sajdah: boolean;
}

// ---------- Tables prepared once ----------

const MEDINAN = new Set(MEDINAN_SURAHS);
const SAJDAH = new Set(SAJDAH_INDEXES);
const SURAH_NUMBERS: readonly number[] = VERSE_COUNTS.map((_, i) => i + 1);

// ---------- Checks ----------

/**
 * Whether a number names a surah.
 *
 * @param surah The number to check.
 * @returns True when `surah` is a whole number from 1 to 114.
 * @remarks Use it on numbers that come from a link, a search box or saved data, before calling a function that
 *   throws on a surah that does not exist.
 * @example
 * ```ts
 * isValidSurah(114); // → true
 * isValidSurah(115); // → false
 * isValidSurah(2.5); // → false
 * ```
 */
export function isValidSurah(surah: number): boolean {
  return isWholeFromOneTo(SURAH_COUNT, surah);
}

/**
 * Whether a surah and verse number name a verse.
 *
 * @param surah Surah number.
 * @param ayah Verse number inside the surah.
 * @returns True when the surah exists and has a verse with that number.
 * @remarks Never throws. To bring a number that is out of range to the nearest verse instead of rejecting it,
 *   use `clampVerse`.
 * @example
 * ```ts
 * isValidVerse(2, 286); // → true
 * isValidVerse(2, 287); // → false
 * isValidVerse(115, 1); // → false
 * ```
 */
export function isValidVerse(surah: number, ayah: number): boolean {
  return isValidSurah(surah) && isWholeFromOneTo(VERSE_COUNTS[surah - 1], ayah);
}

// ---------- Surahs and verses ----------

/**
 * How many verses a surah has.
 *
 * @param surah Surah number, 1 to 114.
 * @returns The number of verses, in the Kufan count that Hafs follows.
 * @throws RangeError when the surah does not exist.
 * @remarks The Basmalah is counted only in Al-Fatihah, where it is verse 1. Other readings (Warsh, Qalun)
 *   count some surahs differently; this package is Hafs only.
 * @example
 * ```ts
 * verseCount(1); // → 7
 * verseCount(2); // → 286
 * ```
 */
export function verseCount(surah: number): number {
  check('Surah', surah, SURAH_COUNT);
  return VERSE_COUNTS[surah - 1];
}

/**
 * The facts about a surah.
 *
 * @param surah Surah number, 1 to 114.
 * @returns Its verse count, whether it is Meccan or Medinan, and its place in the order of revelation.
 * @throws RangeError when the surah does not exist.
 * @remarks For its names use `surahName`; for all 114 at once use `allSurahs`.
 * @example
 * ```ts
 * surahInfo(18); // → { surah: 18, verseCount: 110, revelation: 'meccan', revelationOrder: 69 }
 * ```
 */
export function surahInfo(surah: number): SurahInfo {
  return {
    surah,
    verseCount: verseCount(surah),
    revelation: MEDINAN.has(surah) ? 'medinan' : 'meccan',
    revelationOrder: REVELATION_ORDER[surah - 1],
  };
}

/**
 * The facts about every surah, in the order of the mushaf.
 *
 * @returns 114 items, Al-Fatihah first (a new list on every call).
 * @example
 * ```ts
 * allSurahs().length; // → 114
 * allSurahs().filter((surah) => surah.verseCount > 200).map((surah) => surah.surah); // → [2, 7, 26]
 * ```
 */
export function allSurahs(): SurahInfo[] {
  return SURAH_NUMBERS.map(surahInfo);
}

/**
 * Where the Basmalah stands for a surah.
 *
 * @param surah Surah number, 1 to 114.
 * @returns `'verse'` for Al-Fatihah (the Basmalah is its verse 1), `'none'` for At-Tawbah (it has none), and
 *   `'header'` for every other surah (it is written above verse 1 and is not a numbered verse).
 * @throws RangeError when the surah does not exist.
 * @remarks Draw or recite a separate Basmalah only for `'header'`. The common mistake is to add one before
 *   Al-Fatihah as well, which repeats its first verse.
 * @example
 * ```ts
 * basmalah(1); // → 'verse'
 * basmalah(2); // → 'header'
 * basmalah(9); // → 'none'
 * ```
 */
export function basmalah(surah: number): Basmalah {
  check('Surah', surah, SURAH_COUNT);
  if (surah === 1) return 'verse';
  return surah === 9 ? 'none' : 'header';
}

/**
 * A verse's number counted through the whole Quran.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns A number from 1 (for 1:1) to 6236 (for 114:6).
 * @throws RangeError when the verse does not exist.
 * @remarks Use it to compare, sort or measure: the distance between two verses is the difference of their
 *   indexes. `verseAt` goes back.
 * @example
 * ```ts
 * verseIndex(1, 1); // → 1
 * verseIndex(2, 255); // → 262
 * verseIndex(114, 6); // → 6236
 * ```
 */
export function verseIndex(surah: number, ayah: number): number {
  check(`Verse of surah ${surah}`, ayah, verseCount(surah));
  return OFFSETS[surah - 1] + ayah;
}

/**
 * The verse with a given whole-Quran number: the opposite of `verseIndex`.
 *
 * @param index The verse's number through the whole Quran, 1 to 6236.
 * @returns The surah and verse number.
 * @throws RangeError when `index` is not a whole number from 1 to 6236.
 * @example
 * ```ts
 * verseAt(262); // → { surah: 2, ayah: 255 }
 * verseAt(6236); // → { surah: 114, ayah: 6 }
 * ```
 */
export function verseAt(index: number): VerseRef {
  check('Verse index', index, VERSE_COUNT);
  // A surah's offset is the index of the verse before its first one, hence index - 1.
  const surah = countUpTo(OFFSETS, index - 1);
  return { surah, ayah: index - OFFSETS[surah - 1] };
}

/**
 * A whole surah as a run of verses.
 *
 * @param surah Surah number, 1 to 114.
 * @returns Its first and last verse.
 * @throws RangeError when the surah does not exist.
 * @example
 * ```ts
 * surahRange(36); // → { first: { surah: 36, ayah: 1 }, last: { surah: 36, ayah: 83 } }
 * ```
 */
export function surahRange(surah: number): VerseRange {
  return { first: { surah, ayah: 1 }, last: { surah, ayah: verseCount(surah) } };
}

// ---------- Juz, hizb and quarters ----------

const quarterAt = (index: number) => countUpTo(QUARTER_INDEXES, index);
const hizbOfQuarter = (quarter: number) => Math.ceil(quarter / QUARTERS_PER_HIZB);
const juzOfQuarter = (quarter: number) => Math.ceil(quarter / QUARTERS_PER_JUZ);

/** The verses of part `part` of a division, given where its parts start (whole-Quran numbers). */
function partRange(starts: readonly number[], part: number): VerseRange {
  // starts[part] is where the next part starts (undefined after the last one).
  const end = part < starts.length ? starts[part] - 1 : VERSE_COUNT;
  return { first: verseAt(starts[part - 1]), last: verseAt(end) };
}

/** The verses from where quarter `first` starts to just before quarter `next` starts (or the end of the Quran). */
function rangeOfQuarters(first: number, next: number): VerseRange {
  const end = next > QUARTER_COUNT ? VERSE_COUNT : QUARTER_INDEXES[next - 1] - 1;
  return { first: verseAt(QUARTER_INDEXES[first - 1]), last: verseAt(end) };
}

/**
 * The quarter (rub al-hizb) a verse is in.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The quarter, 1 to 240, counted through the whole Quran.
 * @throws RangeError when the verse does not exist.
 * @remarks For "the third quarter of hizb 5" read `quarterInHizb` from `versePosition`.
 * @example
 * ```ts
 * quarterOf(2, 255); // → 17
 * ```
 */
export function quarterOf(surah: number, ayah: number): number {
  return quarterAt(verseIndex(surah, ayah));
}

/**
 * The hizb a verse is in.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The hizb, 1 to 60.
 * @throws RangeError when the verse does not exist.
 * @example
 * ```ts
 * hizbOf(2, 255); // → 5
 * ```
 */
export function hizbOf(surah: number, ayah: number): number {
  return hizbOfQuarter(quarterOf(surah, ayah));
}

/**
 * The juz a verse is in.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The juz, 1 to 30.
 * @throws RangeError when the verse does not exist.
 * @remarks When you also need the hizb, the page or what starts at the verse, call `versePosition` once
 *   instead of several lookups.
 * @example
 * ```ts
 * juzOf(2, 255); // → 3
 * juzOf(78, 1); // → 30
 * ```
 */
export function juzOf(surah: number, ayah: number): number {
  return juzOfQuarter(quarterOf(surah, ayah));
}

/**
 * The verse a quarter starts at.
 *
 * @param quarter The quarter, 1 to 240. Quarters 1, 5, 9… are the hizb starts.
 * @returns Its first verse.
 * @throws RangeError when the quarter does not exist.
 * @example
 * ```ts
 * quarterStart(2); // → { surah: 2, ayah: 26 }
 * ```
 */
export function quarterStart(quarter: number): VerseRef {
  check('Quarter', quarter, QUARTER_COUNT);
  return verseAt(QUARTER_INDEXES[quarter - 1]);
}

/**
 * The verse a hizb starts at.
 *
 * @param hizb The hizb, 1 to 60.
 * @returns Its first verse.
 * @throws RangeError when the hizb does not exist.
 * @example
 * ```ts
 * hizbStart(2); // → { surah: 2, ayah: 75 }
 * ```
 */
export function hizbStart(hizb: number): VerseRef {
  check('Hizb', hizb, HIZB_COUNT);
  return quarterStart((hizb - 1) * QUARTERS_PER_HIZB + 1);
}

/**
 * The verse a juz starts at.
 *
 * @param juz The juz, 1 to 30.
 * @returns Its first verse.
 * @throws RangeError when the juz does not exist.
 * @remarks This is where "Open juz 30" should take the reader. For the page to open, use `juzStartPage`.
 * @example
 * ```ts
 * juzStart(2); // → { surah: 2, ayah: 142 }
 * juzStart(30); // → { surah: 78, ayah: 1 }
 * ```
 */
export function juzStart(juz: number): VerseRef {
  check('Juz', juz, JUZ_COUNT);
  return quarterStart((juz - 1) * QUARTERS_PER_JUZ + 1);
}

/**
 * The verses of a quarter.
 *
 * @param quarter The quarter, 1 to 240.
 * @returns Its first and last verse.
 * @throws RangeError when the quarter does not exist.
 * @example
 * ```ts
 * quarterRange(1); // → { first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 25 } }
 * ```
 */
export function quarterRange(quarter: number): VerseRange {
  check('Quarter', quarter, QUARTER_COUNT);
  return rangeOfQuarters(quarter, quarter + 1);
}

/**
 * The verses of a hizb.
 *
 * @param hizb The hizb, 1 to 60.
 * @returns Its first and last verse.
 * @throws RangeError when the hizb does not exist.
 * @example
 * ```ts
 * hizbRange(60); // → { first: { surah: 87, ayah: 1 }, last: { surah: 114, ayah: 6 } }
 * ```
 */
export function hizbRange(hizb: number): VerseRange {
  check('Hizb', hizb, HIZB_COUNT);
  const first = (hizb - 1) * QUARTERS_PER_HIZB + 1;
  return rangeOfQuarters(first, first + QUARTERS_PER_HIZB);
}

/**
 * The verses of a juz.
 *
 * @param juz The juz, 1 to 30.
 * @returns Its first and last verse.
 * @throws RangeError when the juz does not exist.
 * @remarks A juz often ends in the middle of a surah. For the surahs it touches use `surahsInJuz`; for its
 *   pages, `juzPages`.
 * @example
 * ```ts
 * juzRange(1); // → { first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 141 } }
 * ```
 */
export function juzRange(juz: number): VerseRange {
  check('Juz', juz, JUZ_COUNT);
  const first = (juz - 1) * QUARTERS_PER_JUZ + 1;
  return rangeOfQuarters(first, first + QUARTERS_PER_JUZ);
}

/**
 * The juz a surah runs through.
 *
 * @param surah Surah number, 1 to 114.
 * @returns The juz of its first verse and the juz of its last verse (the same number for most short surahs).
 * @throws RangeError when the surah does not exist.
 * @example
 * ```ts
 * juzOfSurah(2); // → { first: 1, last: 3 }
 * juzOfSurah(112); // → { first: 30, last: 30 }
 * ```
 */
export function juzOfSurah(surah: number): NumberSpan {
  return { first: juzOf(surah, 1), last: juzOf(surah, verseCount(surah)) };
}

/**
 * The surahs that have at least one verse in a juz.
 *
 * @param juz The juz, 1 to 30.
 * @returns Surah numbers in mushaf order. The first may have started in the juz before, and the last may run on
 *   into the next.
 * @throws RangeError when the juz does not exist.
 * @remarks For the surahs whose first verse is in the juz (the titles a reader sees in it), use
 *   `surahsStartingInJuz`.
 * @example
 * ```ts
 * surahsInJuz(1); // → [1, 2]
 * surahsInJuz(3); // → [2, 3]
 * ```
 */
export function surahsInJuz(juz: number): number[] {
  const { first, last } = juzRange(juz);
  return SURAH_NUMBERS.slice(first.surah - 1, last.surah);
}

/**
 * The surahs whose first verse is in a juz.
 *
 * @param juz The juz, 1 to 30.
 * @returns Surah numbers in mushaf order; empty when no surah starts in the juz.
 * @throws RangeError when the juz does not exist.
 * @remarks Juz 2 lies wholly inside Al-Baqarah, so it gives an empty list. Use `surahsInJuz` when you want every
 *   surah the juz touches.
 * @example
 * ```ts
 * surahsStartingInJuz(1); // → [1, 2]
 * surahsStartingInJuz(2); // → []
 * surahsStartingInJuz(30).length; // → 37
 * ```
 */
export function surahsStartingInJuz(juz: number): number[] {
  const { first } = juzRange(juz);
  return surahsInJuz(juz).filter((surah) => surah > first.surah || first.ayah === 1);
}

// ---------- Manzil and ruku ----------

/**
 * The manzil a verse is in.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The manzil, 1 to 7.
 * @throws RangeError when the verse does not exist.
 * @remarks The seven manzil divide the Quran for reading it in a week. Each starts at the start of a surah.
 * @example
 * ```ts
 * manzilOf(2, 255); // → 1
 * manzilOf(36, 1); // → 5
 * ```
 */
export function manzilOf(surah: number, ayah: number): number {
  return countUpTo(MANZIL_INDEXES, verseIndex(surah, ayah));
}

/**
 * The verse a manzil starts at.
 *
 * @param manzil The manzil, 1 to 7.
 * @returns Its first verse, always verse 1 of a surah.
 * @throws RangeError when the manzil does not exist.
 * @example
 * ```ts
 * manzilStart(2); // → { surah: 5, ayah: 1 }
 * manzilStart(7); // → { surah: 50, ayah: 1 }
 * ```
 */
export function manzilStart(manzil: number): VerseRef {
  check('Manzil', manzil, MANZIL_COUNT);
  return verseAt(MANZIL_INDEXES[manzil - 1]);
}

/**
 * The verses of a manzil.
 *
 * @param manzil The manzil, 1 to 7.
 * @returns Its first and last verse.
 * @throws RangeError when the manzil does not exist.
 * @example
 * ```ts
 * manzilRange(1); // → { first: { surah: 1, ayah: 1 }, last: { surah: 4, ayah: 176 } }
 * ```
 */
export function manzilRange(manzil: number): VerseRange {
  check('Manzil', manzil, MANZIL_COUNT);
  return partRange(MANZIL_INDEXES, manzil);
}

/**
 * The ruku a verse is in.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The ruku, 1 to 556, counted through the whole Quran.
 * @throws RangeError when the verse does not exist.
 * @remarks Ruku are the sections marked with the letter ain in the margin of mushafs printed in South Asia. The
 *   Madinah mushaf does not print them; offer them to readers who learned with that division.
 * @example
 * ```ts
 * rukuOf(1, 7); // → 1
 * rukuOf(2, 255); // → 35
 * ```
 */
export function rukuOf(surah: number, ayah: number): number {
  return countUpTo(RUKU_INDEXES, verseIndex(surah, ayah));
}

/**
 * The verse a ruku starts at.
 *
 * @param ruku The ruku, 1 to 556.
 * @returns Its first verse.
 * @throws RangeError when the ruku does not exist.
 * @example
 * ```ts
 * rukuStart(3); // → { surah: 2, ayah: 8 }
 * ```
 */
export function rukuStart(ruku: number): VerseRef {
  check('Ruku', ruku, RUKU_COUNT);
  return verseAt(RUKU_INDEXES[ruku - 1]);
}

/**
 * The verses of a ruku.
 *
 * @param ruku The ruku, 1 to 556.
 * @returns Its first and last verse. A ruku never crosses from one surah into the next.
 * @throws RangeError when the ruku does not exist.
 * @example
 * ```ts
 * rukuRange(2); // → { first: { surah: 2, ayah: 1 }, last: { surah: 2, ayah: 7 } }
 * ```
 */
export function rukuRange(ruku: number): VerseRange {
  check('Ruku', ruku, RUKU_COUNT);
  return partRange(RUKU_INDEXES, ruku);
}

// ---------- Prostration verses ----------

/**
 * Whether the mushaf marks a verse with the sajdah sign.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns True for the 15 marked verses.
 * @throws RangeError when the verse does not exist.
 * @remarks The list is the mushaf's, including both verses of Al-Hajj and the verse of Sad. The schools of law
 *   differ on which of them call for a prostration; this function does not rank them.
 * @example
 * ```ts
 * isSajdah(32, 15); // → true
 * isSajdah(2, 255); // → false
 * ```
 */
export function isSajdah(surah: number, ayah: number): boolean {
  return SAJDAH.has(verseIndex(surah, ayah));
}

/**
 * The verses the mushaf marks with the sajdah sign.
 *
 * @returns The 15 verses in mushaf order (a new list on every call).
 * @example
 * ```ts
 * sajdahVerses().length; // → 15
 * sajdahVerses()[0]; // → { surah: 7, ayah: 206 }
 * ```
 */
export function sajdahVerses(): VerseRef[] {
  return SAJDAH_INDEXES.map(verseAt);
}

// ---------- Revelation ----------

/**
 * The surahs counted as Meccan (revealed before the Hijrah).
 *
 * @returns 86 surah numbers in mushaf order (a new list on every call).
 * @remarks The label is the one printed at the head of each surah. Some Meccan surahs hold verses revealed in
 *   Madinah and the other way round; the package keeps the surah's label only.
 * @example
 * ```ts
 * meccanSurahs().length; // → 86
 * meccanSurahs().slice(0, 4); // → [1, 6, 7, 10]
 * ```
 */
export function meccanSurahs(): number[] {
  return SURAH_NUMBERS.filter((surah) => !MEDINAN.has(surah));
}

/**
 * The surahs counted as Medinan (revealed after the Hijrah).
 *
 * @returns 28 surah numbers in mushaf order (a new list on every call).
 * @example
 * ```ts
 * medinanSurahs().length; // → 28
 * medinanSurahs().slice(0, 4); // → [2, 3, 4, 5]
 * ```
 */
export function medinanSurahs(): number[] {
  return SURAH_NUMBERS.filter((surah) => MEDINAN.has(surah));
}

/**
 * The surahs in the traditional order of revelation.
 *
 * @returns 114 surah numbers, the first revealed first (a new list on every call).
 * @remarks This is the order most printed lists give (Al-Alaq first, An-Nasr last). The scholars report
 *   differences on the place of some surahs; treat it as the traditional list, not a settled chronology.
 * @example
 * ```ts
 * surahsByRevelation().slice(0, 5); // → [96, 68, 73, 74, 1]
 * surahsByRevelation()[113]; // → 110
 * ```
 */
export function surahsByRevelation(): number[] {
  return [...SURAH_NUMBERS].sort((a, b) => REVELATION_ORDER[a - 1] - REVELATION_ORDER[b - 1]);
}

/**
 * The surah at a place in the traditional order of revelation: the opposite of `surahInfo(…).revelationOrder`.
 *
 * @param order The place, 1 to 114.
 * @returns The surah number.
 * @throws RangeError when `order` is not a whole number from 1 to 114.
 * @example
 * ```ts
 * surahAtRevelationOrder(1); // → 96
 * surahAtRevelationOrder(5); // → 1
 * ```
 */
export function surahAtRevelationOrder(order: number): number {
  check('Revelation order', order, SURAH_COUNT);
  return REVELATION_ORDER.indexOf(order) + 1;
}

// ---------- A verse's place, and a whole surah at once ----------

function positionAt(surah: number, ayah: number, index: number, quarter: number): VersePosition {
  const startsQuarter = QUARTER_INDEXES[quarter - 1] === index;
  const quarterInHizb = ((quarter - 1) % QUARTERS_PER_HIZB) + 1;
  const page = countUpTo(PAGE_INDEXES, index);
  return {
    surah,
    ayah,
    index,
    juz: juzOfQuarter(quarter),
    hizb: hizbOfQuarter(quarter),
    quarter,
    quarterInHizb,
    manzil: countUpTo(MANZIL_INDEXES, index),
    ruku: countUpTo(RUKU_INDEXES, index),
    page,
    startsJuz: startsQuarter && (quarter - 1) % QUARTERS_PER_JUZ === 0,
    startsHizb: startsQuarter && quarterInHizb === 1,
    startsQuarter,
    startsPage: PAGE_INDEXES[page - 1] === index,
    sajdah: SAJDAH.has(index),
  };
}

/**
 * Everything about one verse's place in the mushaf, in one call.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns Its whole-Quran number, juz, hizb, quarter, manzil, ruku and page, what starts at it, and whether it
 *   is a sajdah verse.
 * @throws RangeError when the verse does not exist.
 * @remarks Use it for a "where am I" line (juz 3 · hizb 5 · page 42). To draw a whole surah, `surahVerses` gives
 *   the same for every verse in one pass.
 * @example
 * ```ts
 * const place = versePosition(2, 142);
 * place.juz; // → 2
 * place.hizb; // → 3
 * place.page; // → 22
 * place.startsJuz; // → true
 * versePosition(2, 255); // → { surah: 2, ayah: 255, index: 262, juz: 3, hizb: 5, quarter: 17, quarterInHizb: 1, manzil: 1, ruku: 35, page: 42, startsJuz: false, startsHizb: false, startsQuarter: false, startsPage: false, sajdah: false }
 * ```
 */
export function versePosition(surah: number, ayah: number): VersePosition {
  const index = verseIndex(surah, ayah);
  return positionAt(surah, ayah, index, quarterAt(index));
}

/**
 * The place of every verse of a surah, in order.
 *
 * @param surah Surah number, 1 to 114.
 * @returns One item per verse (item 0 is verse 1), each as `versePosition` gives it.
 * @throws RangeError when the surah does not exist.
 * @remarks The cheap way to draw a surah with its juz, hizb, page and sajdah marks: one call instead of one per
 *   verse. Keep the result if you draw the same surah again.
 * @example
 * ```ts
 * surahVerses(36).length; // → 83
 * surahVerses(36).filter((verse) => verse.startsQuarter).map((verse) => verse.ayah); // → [28, 60]
 * surahVerses(36).filter((verse) => verse.startsPage).map((verse) => verse.ayah); // → [13, 28, 41, 55, 71]
 * ```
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
