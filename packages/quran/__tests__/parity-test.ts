/**
 * The package against quran-meta (Hafs), the library it replaces in the Istaqem app: every surah, all 6,236
 * verses, every juz, hizb and quarter, and the sajdah verses. quran-meta is a dev dependency for this file only.
 */
import {
  type AyahId,
  findAyahIdBySurah,
  findJuz,
  findRubAlHizb,
  findSurahAyahByAyahId,
  getAyahCountInSurah,
  getAyahMetasForSurah,
  getJuzMeta,
  getRubAlHizbMeta,
  getSurahMeta,
  type Juz,
  meta,
  type RubAlHizbId,
  SajdaList,
  type Surah,
} from 'quran-meta/hafs';

import {
  HIZB_COUNT,
  hizbOf,
  hizbRange,
  hizbStart,
  isSajdah,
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
  type VerseRef,
} from '../src';

const surahNumbers = Array.from({ length: SURAH_COUNT }, (_, i) => i + 1);
const pair = ({ surah, ayah }: VerseRef) => [surah, ayah];

describe('parity with quran-meta (Hafs)', () => {
  it('has the same totals', () => {
    expect(SURAH_COUNT).toBe(meta.numSurahs);
    expect(VERSE_COUNT).toBe(meta.numAyahs);
    expect(JUZ_COUNT).toBe(meta.numJuzs);
    expect(HIZB_COUNT).toBe(meta.numHizbs);
    expect(QUARTER_COUNT).toBe(meta.numRubAlHizbs);
  });

  it('describes all 114 surahs the same way', () => {
    for (const surah of surahNumbers) {
      const theirs = getSurahMeta(surah as Surah);
      expect(verseCount(surah)).toBe(getAyahCountInSurah(surah as Surah));
      expect(surahInfo(surah)).toEqual({
        surah,
        verseCount: theirs.ayahCount,
        revelation: theirs.isMeccan ? 'meccan' : 'medinan',
        revelationOrder: theirs.surahOrder,
      });
    }
  });

  it('places all 6,236 verses the same way', () => {
    const different: string[] = [];
    let checked = 0;
    for (const surah of surahNumbers) {
      const theirs = getAyahMetasForSurah(surah as Surah);
      const ours = surahVerses(surah);
      expect(ours).toHaveLength(theirs.length);
      ours.forEach((verse, i) => {
        const m = theirs[i];
        const same =
          verse.ayah === m.ayah &&
          verse.index === findAyahIdBySurah(surah as Surah, m.ayah) &&
          verse.juz === m.juz &&
          verse.hizb === m.hizbId &&
          verse.quarter === m.rubAlHizbId &&
          verse.quarterInHizb === ((m.rubAlHizbId - 1) % 4) + 1 &&
          verse.startsJuz === m.isStartOfJuz &&
          verse.startsQuarter === m.isStartOfQuarter &&
          verse.startsHizb === (m.isStartOfQuarter && (m.rubAlHizbId - 1) % 4 === 0) &&
          verse.sajdah === m.isSajdahAyah &&
          // The single-verse lookups, against quran-meta's own single-verse lookups.
          verseIndex(surah, verse.ayah) === verse.index &&
          juzOf(surah, verse.ayah) === findJuz(surah as Surah, m.ayah) &&
          quarterOf(surah, verse.ayah) === findRubAlHizb(surah as Surah, m.ayah) &&
          hizbOf(surah, verse.ayah) === m.hizbId &&
          isSajdah(surah, verse.ayah) === m.isSajdahAyah;
        if (!same) different.push(`${surah}:${verse.ayah}`);
        checked++;
      });
    }
    expect(checked).toBe(6236);
    expect(different).toEqual([]);
  });

  it('turns every whole-Quran number back into the same verse', () => {
    const different: number[] = [];
    for (let index = 1; index <= VERSE_COUNT; index++) {
      const [surah, ayah] = findSurahAyahByAyahId(index as AyahId);
      const ours = verseAt(index);
      if (ours.surah !== surah || ours.ayah !== ayah) different.push(index);
    }
    expect(different).toEqual([]);
  });

  it('starts and ends all 30 juz at the same verses', () => {
    for (let juz = 1; juz <= JUZ_COUNT; juz++) {
      const theirs = getJuzMeta(juz as Juz);
      expect(pair(juzStart(juz))).toEqual(theirs.first);
      expect(pair(juzRange(juz).first)).toEqual(theirs.first);
      expect(pair(juzRange(juz).last)).toEqual(theirs.last);
    }
  });

  it('starts and ends all 240 quarters at the same verses', () => {
    for (let quarter = 1; quarter <= QUARTER_COUNT; quarter++) {
      const theirs = getRubAlHizbMeta(quarter as RubAlHizbId);
      expect(pair(quarterStart(quarter))).toEqual(theirs.first);
      expect(pair(quarterRange(quarter).first)).toEqual(theirs.first);
      expect(pair(quarterRange(quarter).last)).toEqual(theirs.last);
    }
  });

  it('starts and ends all 60 hizb at the same verses', () => {
    // quran-meta has no hizb lookup of its own: a hizb is its four quarters.
    for (let hizb = 1; hizb <= HIZB_COUNT; hizb++) {
      const first = getRubAlHizbMeta((hizb * 4 - 3) as RubAlHizbId);
      const last = getRubAlHizbMeta((hizb * 4) as RubAlHizbId);
      expect(first.hizbId).toBe(hizb);
      expect(last.hizbId).toBe(hizb);
      expect(pair(hizbStart(hizb))).toEqual(first.first);
      expect(pair(hizbRange(hizb).first)).toEqual(first.first);
      expect(pair(hizbRange(hizb).last)).toEqual(last.last);
    }
  });

  it('marks the same 15 sajdah verses', () => {
    expect(sajdahVerses().map(pair)).toEqual(SajdaList.map((id) => findSurahAyahByAyahId(id)));
  });
});
