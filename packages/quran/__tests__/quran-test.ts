/**
 * Checks that do not lean on quran-meta: totals, well-known verses, and lists written out by hand from Tanzil's
 * quran-data and the printed Madani mushaf. parity-test.ts compares everything with quran-meta itself.
 */
import {
  HIZB_COUNT,
  hizbOf,
  hizbRange,
  hizbStart,
  isSajdah,
  isValidSurah,
  isValidVerse,
  JUZ_COUNT,
  juzOf,
  juzRange,
  juzStart,
  QUARTER_COUNT,
  quarterOf,
  quarterRange,
  quarterStart,
  sajdahVerses,
  SURAH_COUNT,
  surahInfo,
  surahVerses,
  VERSE_COUNT,
  verseAt,
  verseCount,
  verseIndex,
  versePosition,
  type VerseRef,
} from '../src';

const surahNumbers = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);
const ref = (text: string): VerseRef => {
  const [surah, ayah] = text.split(':').map(Number);
  return { surah, ayah };
};
const refs = (text: string) => text.split(' ').map(ref);

/** First verse of each juz, from Tanzil's quran-data (quran.com's API gives the same 30). */
const JUZ_STARTS = refs(
  '1:1 2:142 2:253 3:93 4:24 4:148 5:82 6:111 7:88 8:41 9:93 11:6 12:53 15:1 17:1 ' +
    '18:75 21:1 23:1 25:21 27:56 29:46 33:31 36:28 39:32 41:47 46:1 51:31 58:1 67:1 78:1',
);

/** The verses that carry the sajdah sign in the King Fahd Complex's Hafs text. */
const SAJDAH = refs('7:206 13:15 16:50 17:109 19:58 22:18 22:77 25:60 27:26 32:15 38:24 41:38 53:62 84:21 96:19');

describe('totals', () => {
  it('has the counts of the Madani mushaf', () => {
    expect([SURAH_COUNT, VERSE_COUNT, JUZ_COUNT, HIZB_COUNT, QUARTER_COUNT]).toEqual([114, 6236, 30, 60, 240]);
  });

  it('adds up to 6,236 verses over 114 surahs', () => {
    expect(surahNumbers.reduce((sum, surah) => sum + verseCount(surah), 0)).toBe(VERSE_COUNT);
  });
});

describe('surahs', () => {
  it('knows the verse counts people know by heart', () => {
    expect(verseCount(1)).toBe(7);
    expect(verseCount(2)).toBe(286);
    expect(verseCount(9)).toBe(129);
    expect(verseCount(18)).toBe(110);
    expect(verseCount(36)).toBe(83);
    expect(verseCount(114)).toBe(6);
  });

  it('has Al-Baqarah as the longest surah and three surahs of three verses as the shortest', () => {
    const counts = surahNumbers.map(verseCount);
    expect(Math.max(...counts)).toBe(286);
    expect(surahNumbers.filter((surah) => verseCount(surah) === Math.min(...counts))).toEqual([103, 108, 110]);
  });

  it('describes a surah', () => {
    expect(surahInfo(1)).toEqual({ surah: 1, verseCount: 7, revelation: 'meccan', revelationOrder: 5 });
    expect(surahInfo(2)).toEqual({ surah: 2, verseCount: 286, revelation: 'medinan', revelationOrder: 87 });
    expect(surahInfo(96)).toMatchObject({ revelation: 'meccan', revelationOrder: 1 });
    expect(surahInfo(110)).toMatchObject({ revelation: 'medinan', revelationOrder: 114 });
  });

  it('counts 86 Meccan and 28 Medinan surahs', () => {
    const medinan = surahNumbers.filter((surah) => surahInfo(surah).revelation === 'medinan');
    expect(medinan).toHaveLength(28);
    expect(medinan.slice(0, 6)).toEqual([2, 3, 4, 5, 8, 9]);
  });

  it('gives every place in the order of revelation to exactly one surah', () => {
    const orders = surahNumbers.map((surah) => surahInfo(surah).revelationOrder).sort((a, b) => a - b);
    expect(orders).toEqual(surahNumbers);
  });
});

describe('validation', () => {
  it('accepts surahs 1 to 114 only', () => {
    expect(isValidSurah(1)).toBe(true);
    expect(isValidSurah(114)).toBe(true);
    for (const bad of [0, 115, -1, 2.5, NaN, Infinity]) expect(isValidSurah(bad)).toBe(false);
  });

  it('accepts only verses the surah has', () => {
    expect(isValidVerse(2, 286)).toBe(true);
    expect(isValidVerse(108, 3)).toBe(true);
    expect(isValidVerse(2, 287)).toBe(false);
    expect(isValidVerse(2, 0)).toBe(false);
    expect(isValidVerse(2, 1.5)).toBe(false);
    expect(isValidVerse(0, 1)).toBe(false);
    expect(isValidVerse(115, 1)).toBe(false);
  });

  it('throws a RangeError that says what was wrong', () => {
    expect(() => verseCount(115)).toThrow(new RangeError('Surah must be a whole number from 1 to 114, got 115'));
    expect(() => surahInfo(0)).toThrow(RangeError);
    expect(() => verseIndex(2, 287)).toThrow(new RangeError('Verse of surah 2 must be a whole number from 1 to 286, got 287'));
    expect(() => verseIndex(0, 1)).toThrow(/^Surah must be/);
    expect(() => verseAt(0)).toThrow(/^Verse index must be a whole number from 1 to 6236/);
    expect(() => verseAt(6237)).toThrow(RangeError);
    expect(() => juzOf(1, 8)).toThrow(RangeError);
    expect(() => hizbOf(1.5, 1)).toThrow(RangeError);
    expect(() => quarterOf(115, 1)).toThrow(RangeError);
    expect(() => juzStart(0)).toThrow(/^Juz must be a whole number from 1 to 30/);
    expect(() => juzRange(31)).toThrow(/^Juz/);
    expect(() => hizbStart(61)).toThrow(/^Hizb must be a whole number from 1 to 60/);
    expect(() => hizbRange(0)).toThrow(/^Hizb/);
    expect(() => quarterStart(241)).toThrow(/^Quarter must be a whole number from 1 to 240/);
    expect(() => quarterRange(NaN)).toThrow(/^Quarter/);
    expect(() => isSajdah(7, 207)).toThrow(RangeError);
    expect(() => versePosition(2, 0)).toThrow(RangeError);
    expect(() => surahVerses(115)).toThrow(RangeError);
  });
});

describe('verse numbers through the whole Quran', () => {
  it('numbers the first and last verses', () => {
    expect(verseIndex(1, 1)).toBe(1);
    expect(verseIndex(1, 7)).toBe(7);
    expect(verseIndex(2, 1)).toBe(8);
    expect(verseIndex(2, 255)).toBe(262);
    expect(verseIndex(114, 6)).toBe(6236);
    expect(verseAt(1)).toEqual({ surah: 1, ayah: 1 });
    expect(verseAt(7)).toEqual({ surah: 1, ayah: 7 });
    expect(verseAt(8)).toEqual({ surah: 2, ayah: 1 });
    expect(verseAt(6236)).toEqual({ surah: 114, ayah: 6 });
  });

  it('goes there and back for every verse, in mushaf order', () => {
    let expected = 0;
    const wrong: string[] = [];
    for (const surah of surahNumbers) {
      for (let ayah = 1; ayah <= verseCount(surah); ayah++) {
        expected++;
        const back = verseAt(expected);
        const same = verseIndex(surah, ayah) === expected && back.surah === surah && back.ayah === ayah;
        if (!same) wrong.push(`${surah}:${ayah}`);
      }
    }
    expect(expected).toBe(VERSE_COUNT);
    expect(wrong).toEqual([]);
  });
});

describe('juz, hizb and quarters', () => {
  it('starts each juz where the mushaf does', () => {
    expect(Array.from({ length: JUZ_COUNT }, (_, i) => juzStart(i + 1))).toEqual(JUZ_STARTS);
  });

  it('places well-known verses', () => {
    // Ayat al-Kursi: juz 3 opens at 2:253, two verses earlier.
    expect(juzOf(2, 255)).toBe(3);
    expect(hizbOf(2, 255)).toBe(5);
    expect(quarterOf(2, 255)).toBe(17);
    expect(juzOf(1, 1)).toBe(1);
    expect(juzOf(2, 141)).toBe(1);
    expect(juzOf(2, 142)).toBe(2);
    expect(juzOf(18, 74)).toBe(15);
    expect(juzOf(18, 75)).toBe(16);
    expect(juzOf(36, 1)).toBe(22);
    expect(juzOf(67, 1)).toBe(29);
    expect(juzOf(78, 1)).toBe(30);
    expect([juzOf(114, 6), hizbOf(114, 6), quarterOf(114, 6)]).toEqual([30, 60, 240]);
  });

  it('starts a hizb at every juz start and half-way through every juz', () => {
    for (let juz = 1; juz <= JUZ_COUNT; juz++) {
      expect(hizbStart(juz * 2 - 1)).toEqual(juzStart(juz));
      expect(juzOf(hizbStart(juz * 2).surah, hizbStart(juz * 2).ayah)).toBe(juz);
    }
    expect(hizbStart(2)).toEqual({ surah: 2, ayah: 75 });
    expect(hizbStart(60)).toEqual({ surah: 87, ayah: 1 });
  });

  it('starts a quarter at every hizb start', () => {
    for (let hizb = 1; hizb <= HIZB_COUNT; hizb++) expect(quarterStart(hizb * 4 - 3)).toEqual(hizbStart(hizb));
    expect(quarterStart(2)).toEqual({ surah: 2, ayah: 26 });
    expect(quarterStart(240)).toEqual({ surah: 100, ayah: 9 });
  });

  it('follows quran-meta and Tanzil where they differ from the printed sign', () => {
    // The King Fahd Complex text prints the rub al-hizb sign at 15:49; both tables start the quarter at 15:50.
    // This pins the choice the README describes, so changing it is a decision and not an accident.
    expect(quarterStart(106)).toEqual({ surah: 15, ayah: 50 });
    expect(quarterOf(15, 49)).toBe(105);
  });

  it('keeps the quarters in mushaf order, each with at least one verse', () => {
    const starts = Array.from({ length: QUARTER_COUNT }, (_, i) => quarterStart(i + 1)).map((verse) => verseIndex(verse.surah, verse.ayah));
    expect(starts[0]).toBe(1);
    expect(starts.every((start, i) => i === 0 || start > starts[i - 1])).toBe(true);
  });

  it('gives ranges that follow one another and cover the Quran', () => {
    const parts: [number, (n: number) => { first: VerseRef; last: VerseRef }, (n: number) => VerseRef][] = [
      [JUZ_COUNT, juzRange, juzStart],
      [HIZB_COUNT, hizbRange, hizbStart],
      [QUARTER_COUNT, quarterRange, quarterStart],
    ];
    for (const [count, range, start] of parts) {
      let next = 1;
      for (let n = 1; n <= count; n++) {
        const { first, last } = range(n);
        expect(first).toEqual(start(n));
        expect(verseIndex(first.surah, first.ayah)).toBe(next);
        next = verseIndex(last.surah, last.ayah) + 1;
      }
      expect(next).toBe(VERSE_COUNT + 1);
    }
    expect(juzRange(1)).toEqual({ first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 141 } });
    expect(juzRange(30)).toEqual({ first: { surah: 78, ayah: 1 }, last: { surah: 114, ayah: 6 } });
    expect(hizbRange(60).last).toEqual({ surah: 114, ayah: 6 });
    expect(quarterRange(240)).toEqual({ first: { surah: 100, ayah: 9 }, last: { surah: 114, ayah: 6 } });
  });
});

describe('sajdah verses', () => {
  it('lists the 15 verses the mushaf marks', () => {
    expect(sajdahVerses()).toEqual(SAJDAH);
    for (const { surah, ayah } of SAJDAH) expect(isSajdah(surah, ayah)).toBe(true);
  });

  it('marks no other verse', () => {
    let marked = 0;
    for (const surah of surahNumbers) marked += surahVerses(surah).filter((verse) => verse.sajdah).length;
    expect(marked).toBe(15);
    expect(isSajdah(7, 205)).toBe(false);
    expect(isSajdah(32, 14)).toBe(false);
  });

  it('hands out a new list each time, so a caller cannot change the table', () => {
    sajdahVerses()[0].surah = 99;
    sajdahVerses().pop();
    expect(sajdahVerses()).toEqual(SAJDAH);
  });
});

describe('a verse and a whole surah', () => {
  it('describes one verse', () => {
    expect(versePosition(2, 255)).toEqual({
      surah: 2,
      ayah: 255,
      index: 262,
      juz: 3,
      hizb: 5,
      quarter: 17,
      quarterInHizb: 1,
      manzil: 1,
      ruku: 35,
      page: 42,
      startsJuz: false,
      startsHizb: false,
      startsQuarter: false,
      startsPage: false,
      sajdah: false,
    });
    expect(versePosition(2, 253)).toMatchObject({ juz: 3, startsJuz: true, startsHizb: true, startsQuarter: true });
    expect(versePosition(2, 75)).toMatchObject({ juz: 1, hizb: 2, startsJuz: false, startsHizb: true });
    expect(versePosition(2, 26)).toMatchObject({ quarter: 2, quarterInHizb: 2, startsHizb: false, startsQuarter: true });
    expect(versePosition(32, 15)).toMatchObject({ juz: 21, sajdah: true, startsQuarter: false });
    expect(versePosition(114, 6)).toMatchObject({ index: 6236, juz: 30, hizb: 60, quarter: 240, quarterInHizb: 4 });
  });

  it('describes every verse of a surah the same way, one by one or all at once', () => {
    for (const surah of surahNumbers) {
      const verses = surahVerses(surah);
      expect(verses).toHaveLength(verseCount(surah));
      expect(verses).toEqual(verses.map((_, i) => versePosition(surah, i + 1)));
    }
  });

  it('counts the starts: 30 juz, 60 hizb, 240 quarters', () => {
    const all = surahNumbers.flatMap(surahVerses);
    expect(all).toHaveLength(VERSE_COUNT);
    expect(all.filter((verse) => verse.startsJuz)).toHaveLength(JUZ_COUNT);
    expect(all.filter((verse) => verse.startsHizb)).toHaveLength(HIZB_COUNT);
    expect(all.filter((verse) => verse.startsQuarter)).toHaveLength(QUARTER_COUNT);
  });
});
