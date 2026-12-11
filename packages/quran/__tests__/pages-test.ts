/**
 * The pages of the Madinah mushaf: pages readers know by heart, and the rules the lookups must keep.
 * parity-app-test.ts compares every verse and every page with the King Fahd Complex layout the app ships.
 */
import {
  hizbStart,
  hizbStartPage,
  isValidPage,
  JUZ_COUNT,
  juzOfPage,
  juzPages,
  juzStartPage,
  PAGE_COUNT,
  pageOf,
  pageRange,
  pagesCompletedAt,
  pageStart,
  quarterStart,
  quarterStartPage,
  SURAH_COUNT,
  surahPages,
  surahsOnPage,
  surahsStartingOnPage,
  surahVerses,
  VERSE_COUNT,
  verseCount,
  verseIndex,
  versePosition,
} from '../src';

const pages = Array.from({ length: PAGE_COUNT }, (_, i) => i + 1);
const surahNumbers = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);

describe('pages of the Madinah mushaf', () => {
  it('has 604 of them', () => {
    expect(PAGE_COUNT).toBe(604);
    expect(isValidPage(1)).toBe(true);
    expect(isValidPage(604)).toBe(true);
    expect(isValidPage(0)).toBe(false);
    expect(isValidPage(605)).toBe(false);
    expect(isValidPage(1.5)).toBe(false);
  });

  it('places well-known verses', () => {
    expect(pageOf(1, 1)).toBe(1);
    expect(pageOf(1, 7)).toBe(1);
    expect(pageOf(2, 1)).toBe(2);
    expect(pageOf(2, 255)).toBe(42); // Ayat al-Kursi
    expect(pageOf(18, 1)).toBe(293); // Al-Kahf
    expect(pageOf(36, 1)).toBe(440); // Ya-Sin
    expect(pageOf(67, 1)).toBe(562); // Al-Mulk
    expect(pageOf(78, 1)).toBe(582); // juz 30
    expect(pageOf(112, 1)).toBe(604);
    expect(pageOf(114, 6)).toBe(604);
    expect(() => pageOf(2, 287)).toThrow(RangeError);
  });

  it('gives each page its first verse and its range, end to end over the Quran', () => {
    let next = 1;
    for (const page of pages) {
      const { first, last } = pageRange(page);
      expect(pageStart(page)).toEqual(first);
      expect(verseIndex(first.surah, first.ayah)).toBe(next);
      expect(pageOf(first.surah, first.ayah)).toBe(page);
      expect(pageOf(last.surah, last.ayah)).toBe(page);
      next = verseIndex(last.surah, last.ayah) + 1;
    }
    expect(next).toBe(VERSE_COUNT + 1);
    expect(pageRange(1)).toEqual({ first: { surah: 1, ayah: 1 }, last: { surah: 1, ayah: 7 } });
    expect(pageRange(604)).toEqual({ first: { surah: 112, ayah: 1 }, last: { surah: 114, ayah: 6 } });
  });

  it('rejects a page that does not exist', () => {
    expect(() => pageStart(0)).toThrow('Page must be a whole number from 1 to 604, got 0');
    expect(() => pageRange(605)).toThrow('Page must be a whole number from 1 to 604, got 605');
    expect(() => surahsOnPage(605)).toThrow(RangeError);
    expect(() => juzOfPage(0)).toThrow(RangeError);
  });

  it('is part of a verse position: 604 verses start a page', () => {
    const verses = surahNumbers.flatMap(surahVerses);
    expect(verses.filter((verse) => verse.startsPage)).toHaveLength(PAGE_COUNT);
    expect(verses.every((verse) => verse.page === pageOf(verse.surah, verse.ayah))).toBe(true);
    expect(versePosition(2, 253)).toMatchObject({ page: 42, startsPage: true });
    expect(versePosition(2, 255)).toMatchObject({ page: 42, startsPage: false });
  });
});

describe('surahs and pages', () => {
  it('lists the surahs on a page', () => {
    expect(surahsOnPage(1)).toEqual([1]);
    expect(surahsOnPage(42)).toEqual([2]);
    expect(surahsOnPage(106)).toEqual([4, 5]);
    expect(surahsOnPage(604)).toEqual([112, 113, 114]);
  });

  it('lists the surahs that start on a page: each surah on exactly one', () => {
    expect(surahsStartingOnPage(1)).toEqual([1]);
    expect(surahsStartingOnPage(42)).toEqual([]);
    expect(surahsStartingOnPage(106)).toEqual([5]);
    expect(surahsStartingOnPage(604)).toEqual([112, 113, 114]);
    expect(pages.flatMap(surahsStartingOnPage)).toEqual(surahNumbers);
  });

  it('gives the pages of a surah', () => {
    expect(surahPages(1)).toEqual({ first: 1, last: 1 });
    expect(surahPages(2)).toEqual({ first: 2, last: 49 });
    expect(surahPages(114)).toEqual({ first: 604, last: 604 });
    for (const surah of surahNumbers) {
      const { first, last } = surahPages(surah);
      expect(surahsOnPage(first)).toContain(surah);
      expect(surahsOnPage(last)).toContain(surah);
      expect(surahsStartingOnPage(first)).toContain(surah);
    }
    expect(() => surahPages(115)).toThrow(RangeError);
  });
});

describe('juz, hizb, quarters and pages', () => {
  it('starts each juz on the page the mushaf does', () => {
    // Twenty pages a juz from page 2, except juz 7 and 11, which start at the foot of the page before.
    const expected = Array.from({ length: JUZ_COUNT }, (_, i) => (i === 0 ? 1 : i * 20 + 2));
    expected[6] = 121;
    expected[10] = 201;
    expect(expected.map((_, i) => juzStartPage(i + 1))).toEqual(expected);
    expect(() => juzStartPage(31)).toThrow(RangeError);
  });

  it('gives the pages of a juz', () => {
    expect(juzPages(1)).toEqual({ first: 1, last: 21 });
    expect(juzPages(30)).toEqual({ first: 582, last: 604 });
    for (let juz = 1; juz <= JUZ_COUNT; juz++) {
      const { first, last } = juzPages(juz);
      expect(first).toBe(juzStartPage(juz));
      expect(last).toBeGreaterThanOrEqual(first + 19);
    }
    expect(() => juzPages(0)).toThrow(RangeError);
  });

  it('gives the page a hizb or a quarter starts on', () => {
    expect(hizbStartPage(1)).toBe(1);
    expect(hizbStartPage(3)).toBe(juzStartPage(2));
    expect(quarterStartPage(9)).toBe(juzStartPage(2));
    for (let hizb = 1; hizb <= 60; hizb++) {
      const { surah, ayah } = hizbStart(hizb);
      expect(hizbStartPage(hizb)).toBe(pageOf(surah, ayah));
    }
    for (let quarter = 1; quarter <= 240; quarter++) {
      const { surah, ayah } = quarterStart(quarter);
      expect(quarterStartPage(quarter)).toBe(pageOf(surah, ayah));
    }
    expect(() => hizbStartPage(61)).toThrow(RangeError);
    expect(() => quarterStartPage(241)).toThrow(RangeError);
  });

  it('gives the juz of a page', () => {
    expect(juzOfPage(1)).toBe(1);
    expect(juzOfPage(21)).toBe(1);
    expect(juzOfPage(22)).toBe(2);
    expect(juzOfPage(121)).toBe(6); // juz 7 starts part-way down the page
    expect(juzOfPage(122)).toBe(7);
    expect(juzOfPage(604)).toBe(30);
  });
});

describe('pages read through', () => {
  it('counts a page only at its last verse', () => {
    expect(pagesCompletedAt(1, 1)).toBe(0);
    expect(pagesCompletedAt(1, 6)).toBe(0);
    expect(pagesCompletedAt(1, 7)).toBe(1);
    expect(pagesCompletedAt(2, 255)).toBe(41);
    expect(pagesCompletedAt(2, 256)).toBe(42);
    expect(pagesCompletedAt(114, 5)).toBe(603);
    expect(pagesCompletedAt(114, 6)).toBe(604);
    expect(() => pagesCompletedAt(1, 8)).toThrow(RangeError);
  });

  it('agrees with the page ranges for every verse', () => {
    for (const surah of surahNumbers) {
      for (let ayah = 1; ayah <= verseCount(surah); ayah++) {
        const page = pageOf(surah, ayah);
        const { last } = pageRange(page);
        const ends = last.surah === surah && last.ayah === ayah;
        expect(pagesCompletedAt(surah, ayah)).toBe(ends ? page : page - 1);
      }
    }
  });
});
