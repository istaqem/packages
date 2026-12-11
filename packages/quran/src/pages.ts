/**
 * The 604 pages of the King Fahd Complex's Madinah mushaf (Hafs, the 15-line print most readers know): the page
 * of a verse, the verses of a page, and the pages of a surah or a juz.
 *
 * Page numbers belong to a print. These are the pages of the Complex's current Hafs print; other prints, and
 * the mushafs of other readings, are paged differently. In this print every page ends at the end of a verse.
 */
import {
  hizbStart,
  juzOf,
  juzRange,
  juzStart,
  type NumberSpan,
  quarterStart,
  VERSE_COUNT,
  type VerseRange,
  type VerseRef,
  verseAt,
  verseCount,
  verseIndex,
} from './quran';
import { check, countUpTo, isWholeFromOneTo, PAGE_INDEXES } from './tables';

/** Pages in the Madinah mushaf. */
export const PAGE_COUNT = 604;

const pageAt = (index: number) => countUpTo(PAGE_INDEXES, index);
const numbersFrom = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, i) => first + i);

/**
 * Whether a number names a page of the Madinah mushaf.
 *
 * @param page The number to check.
 * @returns True when `page` is a whole number from 1 to 604.
 * @example
 * ```ts
 * isValidPage(604); // → true
 * isValidPage(605); // → false
 * ```
 */
export function isValidPage(page: number): boolean {
  return isWholeFromOneTo(PAGE_COUNT, page);
}

/**
 * The page of the Madinah mushaf a verse is on.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The page, 1 to 604.
 * @throws RangeError when the verse does not exist.
 * @remarks Use it for "page 42 of 604" and to open a page view at a verse. It is this print's numbering: do not
 *   mix it with page numbers from another source.
 * @example
 * ```ts
 * pageOf(1, 1); // → 1
 * pageOf(2, 255); // → 42
 * pageOf(114, 6); // → 604
 * ```
 */
export function pageOf(surah: number, ayah: number): number {
  return pageAt(verseIndex(surah, ayah));
}

/**
 * The first verse of a page.
 *
 * @param page The page, 1 to 604.
 * @returns The verse the page opens with.
 * @throws RangeError when the page does not exist.
 * @example
 * ```ts
 * pageStart(2); // → { surah: 2, ayah: 1 }
 * pageStart(604); // → { surah: 112, ayah: 1 }
 * ```
 */
export function pageStart(page: number): VerseRef {
  check('Page', page, PAGE_COUNT);
  return verseAt(PAGE_INDEXES[page - 1]);
}

/**
 * The verses of a page.
 *
 * @param page The page, 1 to 604.
 * @returns Its first and last verse.
 * @throws RangeError when the page does not exist.
 * @remarks A page often holds the end of one surah and the start of the next: `surahsOnPage` lists them, and
 *   `rangeBySurah(pageRange(page))` gives the verses of each.
 * @example
 * ```ts
 * pageRange(1); // → { first: { surah: 1, ayah: 1 }, last: { surah: 1, ayah: 7 } }
 * pageRange(42); // → { first: { surah: 2, ayah: 253 }, last: { surah: 2, ayah: 256 } }
 * ```
 */
export function pageRange(page: number): VerseRange {
  check('Page', page, PAGE_COUNT);
  // PAGE_INDEXES[page] is where the next page starts; the last page runs to the end of the Quran.
  const end = page < PAGE_COUNT ? PAGE_INDEXES[page] - 1 : VERSE_COUNT;
  return { first: verseAt(PAGE_INDEXES[page - 1]), last: verseAt(end) };
}

/**
 * The surahs that have at least one verse on a page.
 *
 * @param page The page, 1 to 604.
 * @returns Surah numbers in mushaf order. The first may have started on an earlier page.
 * @throws RangeError when the page does not exist.
 * @remarks Use it for a page's running head. For the surah titles printed on the page, use
 *   `surahsStartingOnPage`.
 * @example
 * ```ts
 * surahsOnPage(42); // → [2]
 * surahsOnPage(604); // → [112, 113, 114]
 * ```
 */
export function surahsOnPage(page: number): number[] {
  const { first, last } = pageRange(page);
  return numbersFrom(first.surah, last.surah);
}

/**
 * The surahs whose first verse is on a page.
 *
 * @param page The page, 1 to 604.
 * @returns Surah numbers in mushaf order; empty when no surah starts on the page.
 * @throws RangeError when the page does not exist.
 * @example
 * ```ts
 * surahsStartingOnPage(50); // → [3]
 * surahsStartingOnPage(42); // → []
 * ```
 */
export function surahsStartingOnPage(page: number): number[] {
  const { first } = pageRange(page);
  return surahsOnPage(page).filter((surah) => surah > first.surah || first.ayah === 1);
}

/**
 * The pages a surah is printed on.
 *
 * @param surah Surah number, 1 to 114.
 * @returns The page of its first verse and the page of its last verse.
 * @throws RangeError when the surah does not exist.
 * @example
 * ```ts
 * surahPages(2); // → { first: 2, last: 49 }
 * surahPages(112); // → { first: 604, last: 604 }
 * ```
 */
export function surahPages(surah: number): NumberSpan {
  return { first: pageOf(surah, 1), last: pageOf(surah, verseCount(surah)) };
}

/**
 * The pages a juz is printed on.
 *
 * @param juz The juz, 1 to 30.
 * @returns The page of its first verse and the page of its last verse.
 * @throws RangeError when the juz does not exist.
 * @remarks Most juz are 20 pages. A juz can start in the middle of a page, so the last page of one juz can be
 *   the first page of the next.
 * @example
 * ```ts
 * juzPages(1); // → { first: 1, last: 21 }
 * juzPages(30); // → { first: 582, last: 604 }
 * ```
 */
export function juzPages(juz: number): NumberSpan {
  const { first, last } = juzRange(juz);
  return { first: pageOf(first.surah, first.ayah), last: pageOf(last.surah, last.ayah) };
}

/**
 * The page a juz starts on.
 *
 * @param juz The juz, 1 to 30.
 * @returns The page of its first verse.
 * @throws RangeError when the juz does not exist.
 * @example
 * ```ts
 * juzStartPage(2); // → 22
 * juzStartPage(30); // → 582
 * ```
 */
export function juzStartPage(juz: number): number {
  const { surah, ayah } = juzStart(juz);
  return pageOf(surah, ayah);
}

/**
 * The page a hizb starts on.
 *
 * @param hizb The hizb, 1 to 60.
 * @returns The page of its first verse.
 * @throws RangeError when the hizb does not exist.
 * @example
 * ```ts
 * hizbStartPage(2); // → 11
 * ```
 */
export function hizbStartPage(hizb: number): number {
  const { surah, ayah } = hizbStart(hizb);
  return pageOf(surah, ayah);
}

/**
 * The page a quarter (rub al-hizb) starts on.
 *
 * @param quarter The quarter, 1 to 240.
 * @returns The page of its first verse.
 * @throws RangeError when the quarter does not exist.
 * @example
 * ```ts
 * quarterStartPage(2); // → 5
 * ```
 */
export function quarterStartPage(quarter: number): number {
  const { surah, ayah } = quarterStart(quarter);
  return pageOf(surah, ayah);
}

/**
 * The juz a page belongs to.
 *
 * @param page The page, 1 to 604.
 * @returns The juz of the page's first verse.
 * @throws RangeError when the page does not exist.
 * @remarks Where a juz starts part-way down a page, the page still counts with the juz it opens in.
 * @example
 * ```ts
 * juzOfPage(1); // → 1
 * juzOfPage(22); // → 2
 * juzOfPage(604); // → 30
 * ```
 */
export function juzOfPage(page: number): number {
  const { surah, ayah } = pageStart(page);
  return juzOf(surah, ayah);
}

/**
 * How many pages are read through once a verse has been read.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah The verse just read.
 * @returns The verse's page when it is the last verse on it, otherwise the page before (0 inside page 1).
 * @throws RangeError when the verse does not exist.
 * @remarks Use it to move a page-based reading plan forward from a verse-by-verse reader: the page counts only
 *   when its last verse has been read. `pageOf` alone would count a page as read at its first verse.
 * @example
 * ```ts
 * pagesCompletedAt(2, 256); // → 42
 * pagesCompletedAt(2, 255); // → 41
 * pagesCompletedAt(1, 3); // → 0
 * ```
 */
export function pagesCompletedAt(surah: number, ayah: number): number {
  const index = verseIndex(surah, ayah);
  const page = pageAt(index);
  // The page's last verse is the one just before the next page's first (after page 604: past the last verse).
  const endsPage = index === (PAGE_INDEXES[page] ?? VERSE_COUNT + 1) - 1;
  return endsPage ? page : page - 1;
}
