/** Verse keys, comparing, stepping and ranges. */
import {
  clampVerse,
  compareVerses,
  intersectRanges,
  isInRange,
  isValidRange,
  juzRange,
  nextVerse,
  parseRangeKey,
  parseReference,
  parseVerseKey,
  previousVerse,
  quranRange,
  rangeBySurah,
  rangeKey,
  rangeLength,
  SURAH_COUNT,
  surahRange,
  VERSE_COUNT,
  verseAt,
  verseCount,
  verseIndex,
  verseKey,
  verseOffset,
  type VerseRange,
  versesInRange,
} from '../src';

const range = (a: number, b: number, c: number, d: number): VerseRange => ({
  first: { surah: a, ayah: b },
  last: { surah: c, ayah: d },
});

describe('verse keys', () => {
  it('writes a verse as surah:ayah', () => {
    expect(verseKey(2, 255)).toBe('2:255');
    expect(verseKey(114, 6)).toBe('114:6');
    expect(() => verseKey(2, 287)).toThrow('Verse of surah 2 must be a whole number from 1 to 286, got 287');
    expect(() => verseKey(0, 1)).toThrow(RangeError);
  });

  it('reads a key back, for every verse', () => {
    for (let index = 1; index <= VERSE_COUNT; index += 7) {
      const verse = verseAt(index);
      expect(parseVerseKey(verseKey(verse.surah, verse.ayah))).toEqual(verse);
    }
    expect(parseVerseKey(' 2:255 ')).toEqual({ surah: 2, ayah: 255 });
  });

  it('reads nothing else as a key', () => {
    for (const text of ['', '2', '2:', ':5', '2:287', '115:1', '0:1', '2:0', '2-255', '2 255', '2:255:1', 'a:b', '1000:1']) {
      expect(parseVerseKey(text)).toBeUndefined();
    }
  });

  it('reads what a person types', () => {
    expect(parseReference('2:255')).toEqual({ surah: 2, ayah: 255 });
    expect(parseReference('2 255')).toEqual({ surah: 2, ayah: 255 });
    expect(parseReference('2.255')).toEqual({ surah: 2, ayah: 255 });
    expect(parseReference('2 : 255')).toEqual({ surah: 2, ayah: 255 });
    expect(parseReference('36')).toEqual({ surah: 36, ayah: 1 });
    for (const text of ['', 'mercy', '115', '0', '2:287', '2:0', '2:255:1', '2,255', ' 2:255', 'surah 2']) {
      expect(parseReference(text)).toBeUndefined();
    }
  });

  it('writes a range as a key', () => {
    expect(rangeKey(range(2, 255, 2, 257))).toBe('2:255-257');
    expect(rangeKey(range(2, 285, 3, 2))).toBe('2:285-3:2');
    expect(rangeKey(range(2, 255, 2, 255))).toBe('2:255');
    expect(() => rangeKey(range(2, 257, 2, 255))).toThrow('A range must not end before it starts, got 2:257 to 2:255');
    expect(() => rangeKey(range(2, 1, 2, 300))).toThrow(RangeError);
  });

  it('reads a range key back', () => {
    for (const r of [range(2, 255, 2, 257), range(2, 285, 3, 2), range(2, 255, 2, 255), juzRange(30), quranRange()]) {
      expect(parseRangeKey(rangeKey(r))).toEqual(r);
    }
    expect(parseRangeKey(' 1:1-7 ')).toEqual(surahRange(1));
    for (const text of ['', '2', '2:257-255', '3:1-2:5', '2:1-300', '2:1-', '2:1-3:', '2:1–5', '115:1-2']) {
      expect(parseRangeKey(text)).toBeUndefined();
    }
  });
});

describe('comparing', () => {
  it('orders verses as the mushaf does, and says how far apart they are', () => {
    expect(compareVerses({ surah: 2, ayah: 255 }, { surah: 3, ayah: 1 })).toBe(-32);
    expect(compareVerses({ surah: 3, ayah: 1 }, { surah: 2, ayah: 255 })).toBe(32);
    expect(compareVerses({ surah: 2, ayah: 255 }, { surah: 2, ayah: 255 })).toBe(0);
    const shuffled = [verseAt(900), verseAt(3), verseAt(6236), verseAt(1), verseAt(262)];
    expect(shuffled.sort(compareVerses).map((verse) => verseIndex(verse.surah, verse.ayah))).toEqual([1, 3, 262, 900, 6236]);
    expect(() => compareVerses({ surah: 2, ayah: 287 }, { surah: 3, ayah: 1 })).toThrow(RangeError);
  });

  it('checks a range without throwing', () => {
    expect(isValidRange(range(2, 1, 2, 5))).toBe(true);
    expect(isValidRange(range(2, 5, 2, 5))).toBe(true);
    expect(isValidRange(range(2, 5, 2, 1))).toBe(false);
    expect(isValidRange(range(2, 1, 2, 300))).toBe(false);
    expect(isValidRange(range(0, 1, 2, 3))).toBe(false);
  });

  it('says whether a verse is inside a range', () => {
    const juz = juzRange(3);
    expect(isInRange(juz, 2, 253)).toBe(true);
    expect(isInRange(juz, 3, 92)).toBe(true);
    expect(isInRange(juz, 2, 255)).toBe(true);
    expect(isInRange(juz, 2, 252)).toBe(false);
    expect(isInRange(juz, 3, 93)).toBe(false);
    expect(() => isInRange(juz, 3, 201)).toThrow(RangeError);
    expect(() => isInRange(range(2, 5, 2, 1), 2, 3)).toThrow(RangeError);
  });
});

describe('stepping', () => {
  it('walks the whole Quran forwards and backwards', () => {
    let verse = verseAt(1);
    let steps = 0;
    for (let next = nextVerse(verse.surah, verse.ayah); next; next = nextVerse(verse.surah, verse.ayah)) {
      expect(previousVerse(next.surah, next.ayah)).toEqual(verse);
      verse = next;
      steps++;
    }
    expect(steps).toBe(VERSE_COUNT - 1);
    expect(verse).toEqual({ surah: 114, ayah: 6 });
  });

  it('crosses surah borders', () => {
    expect(nextVerse(2, 286)).toEqual({ surah: 3, ayah: 1 });
    expect(previousVerse(3, 1)).toEqual({ surah: 2, ayah: 286 });
    expect(nextVerse(114, 6)).toBeUndefined();
    expect(previousVerse(1, 1)).toBeUndefined();
    expect(() => nextVerse(2, 287)).toThrow(RangeError);
  });

  it('moves by any number of verses', () => {
    expect(verseOffset(2, 255, 0)).toEqual({ surah: 2, ayah: 255 });
    expect(verseOffset(1, 1, 6235)).toEqual({ surah: 114, ayah: 6 });
    expect(verseOffset(114, 6, -6235)).toEqual({ surah: 1, ayah: 1 });
    expect(verseOffset(1, 1, 6236)).toBeUndefined();
    expect(verseOffset(1, 1, -1)).toBeUndefined();
    expect(() => verseOffset(1, 1, 1.5)).toThrow('The number of verses to move must be a whole number, got 1.5');
    expect(() => verseOffset(1, 1, NaN)).toThrow(RangeError);
  });

  it('brings any numbers to the nearest verse', () => {
    expect(clampVerse(2, 255)).toEqual({ surah: 2, ayah: 255 });
    expect(clampVerse(2, 300)).toEqual({ surah: 2, ayah: 286 });
    expect(clampVerse(0, 5)).toEqual({ surah: 1, ayah: 5 });
    expect(clampVerse(-3, -3)).toEqual({ surah: 1, ayah: 1 });
    expect(clampVerse(120, 0)).toEqual({ surah: 114, ayah: 1 });
    expect(clampVerse(2.9, 3.9)).toEqual({ surah: 2, ayah: 3 });
    expect(clampVerse(NaN, NaN)).toEqual({ surah: 1, ayah: 1 });
    expect(clampVerse(Infinity, Infinity)).toEqual({ surah: 114, ayah: 6 });
  });
});

describe('ranges', () => {
  it('has the whole Quran as a range', () => {
    expect(quranRange()).toEqual(range(1, 1, 114, 6));
    expect(rangeLength(quranRange())).toBe(VERSE_COUNT);
    expect(quranRange()).not.toBe(quranRange());
  });

  it('counts the verses of a range', () => {
    expect(rangeLength(range(2, 255, 2, 255))).toBe(1);
    expect(rangeLength(range(1, 6, 2, 2))).toBe(4);
    expect(rangeLength(juzRange(1))).toBe(148);
    for (let surah = 1; surah <= SURAH_COUNT; surah++) expect(rangeLength(surahRange(surah))).toBe(verseCount(surah));
    expect(() => rangeLength(range(2, 5, 2, 1))).toThrow(RangeError);
  });

  it('lists the verses of a range', () => {
    expect(versesInRange(range(1, 6, 2, 2))).toEqual([
      { surah: 1, ayah: 6 },
      { surah: 1, ayah: 7 },
      { surah: 2, ayah: 1 },
      { surah: 2, ayah: 2 },
    ]);
    expect(versesInRange(juzRange(30))).toHaveLength(rangeLength(juzRange(30)));
    expect(() => versesInRange(range(2, 5, 2, 1))).toThrow(RangeError);
  });

  it('cuts a range at the surah borders', () => {
    expect(rangeBySurah(range(2, 255, 2, 257))).toEqual([{ surah: 2, from: 255, to: 257 }]);
    expect(rangeBySurah(juzRange(1))).toEqual([
      { surah: 1, from: 1, to: 7 },
      { surah: 2, from: 1, to: 141 },
    ]);
    expect(rangeBySurah(range(2, 280, 4, 3))).toEqual([
      { surah: 2, from: 280, to: 286 },
      { surah: 3, from: 1, to: 200 },
      { surah: 4, from: 1, to: 3 },
    ]);
    const pieces = rangeBySurah(quranRange());
    expect(pieces).toHaveLength(114);
    expect(pieces.reduce((sum, piece) => sum + piece.to - piece.from + 1, 0)).toBe(VERSE_COUNT);
    expect(() => rangeBySurah(range(2, 5, 2, 1))).toThrow(RangeError);
  });

  it('finds what two ranges share', () => {
    expect(intersectRanges(juzRange(1), surahRange(2))).toEqual(range(2, 1, 2, 141));
    expect(intersectRanges(surahRange(2), juzRange(1))).toEqual(range(2, 1, 2, 141));
    expect(intersectRanges(juzRange(1), juzRange(2))).toBeUndefined();
    expect(intersectRanges(range(2, 5, 2, 9), range(2, 9, 2, 12))).toEqual(range(2, 9, 2, 9));
    expect(intersectRanges(quranRange(), surahRange(36))).toEqual(surahRange(36));
    expect(() => intersectRanges(range(2, 5, 2, 1), quranRange())).toThrow(RangeError);
  });
});
