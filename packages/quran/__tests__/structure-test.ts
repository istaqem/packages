/**
 * Surah-level facts, the Basmalah rule, manzil, ruku and the order of revelation: checks written out by hand from
 * what is commonly known of the mushaf. parity-test.ts compares the manzil and ruku tables with quran-meta.
 */
import {
  allSurahs,
  basmalah,
  JUZ_COUNT,
  juzOfSurah,
  juzRange,
  MANZIL_COUNT,
  manzilOf,
  manzilRange,
  manzilStart,
  meccanSurahs,
  medinanSurahs,
  RUKU_COUNT,
  rukuOf,
  rukuRange,
  rukuStart,
  SURAH_COUNT,
  surahAtRevelationOrder,
  surahInfo,
  surahRange,
  surahsByRevelation,
  surahsInJuz,
  surahsStartingInJuz,
  surahVerses,
  VERSE_COUNT,
  verseCount,
  verseIndex,
} from '../src';

const surahNumbers = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);

describe('surahs', () => {
  it('lists all 114 with their facts', () => {
    const all = allSurahs();
    expect(all).toHaveLength(114);
    expect(all.map((surah) => surah.surah)).toEqual(surahNumbers);
    expect(all[17]).toEqual(surahInfo(18));
    expect(all.reduce((sum, surah) => sum + surah.verseCount, 0)).toBe(VERSE_COUNT);
    expect(allSurahs()).not.toBe(all);
  });

  it('gives a surah as a range', () => {
    expect(surahRange(1)).toEqual({ first: { surah: 1, ayah: 1 }, last: { surah: 1, ayah: 7 } });
    expect(surahRange(114)).toEqual({ first: { surah: 114, ayah: 1 }, last: { surah: 114, ayah: 6 } });
    expect(() => surahRange(0)).toThrow(RangeError);
  });

  it('knows where the Basmalah stands', () => {
    expect(basmalah(1)).toBe('verse');
    expect(basmalah(9)).toBe('none');
    expect(surahNumbers.filter((surah) => basmalah(surah) === 'header')).toHaveLength(112);
    expect(() => basmalah(115)).toThrow('Surah must be a whole number from 1 to 114, got 115');
  });
});

describe('surahs and juz', () => {
  it('gives the juz a surah runs through', () => {
    expect(juzOfSurah(1)).toEqual({ first: 1, last: 1 });
    expect(juzOfSurah(2)).toEqual({ first: 1, last: 3 });
    expect(juzOfSurah(18)).toEqual({ first: 15, last: 16 });
    expect(juzOfSurah(114)).toEqual({ first: 30, last: 30 });
    expect(() => juzOfSurah(115)).toThrow(RangeError);
  });

  it('lists the surahs of a juz', () => {
    expect(surahsInJuz(1)).toEqual([1, 2]);
    expect(surahsInJuz(2)).toEqual([2]);
    expect(surahsInJuz(15)).toEqual([17, 18]);
    expect(surahsInJuz(30)).toEqual(surahNumbers.slice(77));
    expect(() => surahsInJuz(31)).toThrow(RangeError);
  });

  it('lists the surahs that start in a juz: each surah in exactly one', () => {
    expect(surahsStartingInJuz(1)).toEqual([1, 2]);
    expect(surahsStartingInJuz(2)).toEqual([]);
    expect(surahsStartingInJuz(3)).toEqual([3]);
    expect(surahsStartingInJuz(15)).toEqual([17, 18]);
    const all = Array.from({ length: JUZ_COUNT }, (_, i) => surahsStartingInJuz(i + 1)).flat();
    expect(all).toEqual(surahNumbers);
    for (let juz = 1; juz <= JUZ_COUNT; juz++) {
      const { first, last } = juzRange(juz);
      for (const surah of surahsStartingInJuz(juz)) {
        expect(verseIndex(surah, 1)).toBeGreaterThanOrEqual(verseIndex(first.surah, first.ayah));
        expect(verseIndex(surah, 1)).toBeLessThanOrEqual(verseIndex(last.surah, last.ayah));
      }
    }
  });
});

describe('manzil', () => {
  it('starts the seven manzil at the surahs tradition names', () => {
    // Al-Fatihah, Al-Ma'idah, Yunus, Al-Isra, Ash-Shu'ara, As-Saffat, Qaf.
    const starts = Array.from({ length: MANZIL_COUNT }, (_, i) => manzilStart(i + 1));
    expect(starts).toEqual([1, 5, 10, 17, 26, 37, 50].map((surah) => ({ surah, ayah: 1 })));
  });

  it('gives ranges that follow one another and cover the Quran', () => {
    let next = 1;
    for (let manzil = 1; manzil <= MANZIL_COUNT; manzil++) {
      const { first, last } = manzilRange(manzil);
      expect(verseIndex(first.surah, first.ayah)).toBe(next);
      expect(manzilOf(first.surah, first.ayah)).toBe(manzil);
      expect(manzilOf(last.surah, last.ayah)).toBe(manzil);
      next = verseIndex(last.surah, last.ayah) + 1;
    }
    expect(next).toBe(VERSE_COUNT + 1);
    expect(manzilRange(1).last).toEqual({ surah: 4, ayah: 176 });
  });

  it('rejects a manzil that does not exist', () => {
    expect(() => manzilStart(0)).toThrow('Manzil must be a whole number from 1 to 7, got 0');
    expect(() => manzilRange(8)).toThrow(RangeError);
    expect(() => manzilOf(1, 8)).toThrow(RangeError);
  });
});

describe('ruku', () => {
  it('has 556 of them, in order, none crossing a surah border', () => {
    let next = 1;
    for (let ruku = 1; ruku <= RUKU_COUNT; ruku++) {
      const { first, last } = rukuRange(ruku);
      expect(rukuStart(ruku)).toEqual(first);
      expect(verseIndex(first.surah, first.ayah)).toBe(next);
      expect(last.surah).toBe(first.surah);
      expect(rukuOf(last.surah, last.ayah)).toBe(ruku);
      next = verseIndex(last.surah, last.ayah) + 1;
    }
    expect(next).toBe(VERSE_COUNT + 1);
  });

  it('starts one at the head of every surah', () => {
    for (const surah of surahNumbers) expect(rukuStart(rukuOf(surah, 1))).toEqual({ surah, ayah: 1 });
    expect(rukuRange(1)).toEqual(surahRange(1));
    expect(rukuOf(114, verseCount(114))).toBe(556);
  });

  it('rejects a ruku that does not exist', () => {
    expect(() => rukuStart(557)).toThrow('Ruku must be a whole number from 1 to 556, got 557');
    expect(() => rukuRange(0)).toThrow(RangeError);
  });

  it('is part of a verse position', () => {
    const verses = surahNumbers.flatMap(surahVerses);
    expect(new Set(verses.map((verse) => verse.ruku)).size).toBe(RUKU_COUNT);
    expect(new Set(verses.map((verse) => verse.manzil)).size).toBe(MANZIL_COUNT);
    expect(verses.every((verse) => verse.ruku === rukuOf(verse.surah, verse.ayah))).toBe(true);
    expect(verses.every((verse) => verse.manzil === manzilOf(verse.surah, verse.ayah))).toBe(true);
  });
});

describe('revelation', () => {
  it('splits the surahs into 86 Meccan and 28 Medinan', () => {
    expect(meccanSurahs()).toHaveLength(86);
    expect(medinanSurahs()).toHaveLength(28);
    expect([...meccanSurahs(), ...medinanSurahs()].sort((a, b) => a - b)).toEqual(surahNumbers);
    expect(meccanSurahs().every((surah) => surahInfo(surah).revelation === 'meccan')).toBe(true);
    expect(medinanSurahs().every((surah) => surahInfo(surah).revelation === 'medinan')).toBe(true);
    expect(medinanSurahs().slice(0, 6)).toEqual([2, 3, 4, 5, 8, 9]);
  });

  it('lists the surahs in the order of revelation', () => {
    const order = surahsByRevelation();
    expect(order).toHaveLength(114);
    expect(order.slice(0, 5)).toEqual([96, 68, 73, 74, 1]);
    expect(order[113]).toBe(110);
    order.forEach((surah, i) => {
      expect(surahInfo(surah).revelationOrder).toBe(i + 1);
      expect(surahAtRevelationOrder(i + 1)).toBe(surah);
    });
    expect(surahsByRevelation()).not.toBe(order);
  });

  it('rejects a place that does not exist', () => {
    expect(() => surahAtRevelationOrder(0)).toThrow('Revelation order must be a whole number from 1 to 114, got 0');
    expect(() => surahAtRevelationOrder(115)).toThrow(RangeError);
  });
});
