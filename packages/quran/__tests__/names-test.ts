/** Surah names. parity-app-test.ts compares all of them with the list the Istaqem app ships. */
import { SURAH_COUNT, surahName, surahNameIn, surahNames } from '../src';

describe('surah names', () => {
  it('names a surah in Arabic, in Latin letters and by its meaning', () => {
    expect(surahName(1)).toEqual({
      surah: 1,
      arabic: 'الفاتحة',
      transliteration: 'Al-Fatihah',
      en: 'The Opener',
      fr: "L'ouverture",
      es: 'La Apertura',
      ru: 'Открывающая Коран',
    });
    expect(surahName(114)).toMatchObject({ arabic: 'الناس', transliteration: 'An-Nas' });
    expect(surahName(36).transliteration).toBe('Ya-Sin');
  });

  it('has a name in every language for all 114, with no stray spaces', () => {
    const names = surahNames();
    expect(names).toHaveLength(SURAH_COUNT);
    names.forEach((name, i) => {
      expect(name.surah).toBe(i + 1);
      expect(name).toEqual(surahName(i + 1));
      for (const text of [name.arabic, name.transliteration, name.en, name.fr, name.es, name.ru]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text).toBe(text.trim());
      }
      expect(name.arabic).toMatch(/^[؀-ۿ ]+$/);
      expect(name.ru).toMatch(/[Ѐ-ӿ]/);
    });
    expect(new Set(names.map((name) => name.arabic)).size).toBe(114);
    expect(new Set(names.map((name) => name.transliteration)).size).toBe(114);
    expect(surahNames()).not.toBe(names);
  });

  it('gives the name for a reader of one language', () => {
    expect(surahNameIn(18, 'ar')).toBe('الكهف');
    expect(surahNameIn(18, 'en')).toBe('The Cave');
    expect(surahNameIn(18, 'fr')).toBe('La caverne');
    expect(surahNameIn(18, 'es')).toBe(surahName(18).es);
    expect(surahNameIn(18, 'ru')).toBe(surahName(18).ru);
  });

  it('rejects a surah that does not exist', () => {
    expect(() => surahName(0)).toThrow('Surah must be a whole number from 1 to 114, got 0');
    expect(() => surahNameIn(115, 'en')).toThrow(RangeError);
  });
});
