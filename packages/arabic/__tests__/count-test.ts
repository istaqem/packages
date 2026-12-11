/**
 * Counting and splitting (src/count.ts). graphemes is checked against Intl.Segmenter, which the package itself
 * does not use (Hermes has none).
 */
import { arabicWords, graphemes, isArabicLetter, letterCount, stripTashkeel, wordCount } from '../src';
import fx from './fixtures.json';

const segmenter = new Intl.Segmenter('ar', { granularity: 'grapheme' });
const segments = (text: string) => [...segmenter.segment(text)].map((s) => s.segment);
/** The Quran script's small waw and small ya: letters for Unicode, marks for this package. */
const SMALL_LETTERS = /[\u06E5\u06E6]/g;

describe('graphemes', () => {
  test('each letter with its marks', () => {
    // ba + kasra, seen + sukun, meem + kasra
    const bism = '\u0628\u0650\u0633\u0652\u0645\u0650';
    expect(graphemes(bism)).toEqual(['\u0628\u0650', '\u0633\u0652', '\u0645\u0650']);
    // lam + shadda + fatha is one unit
    expect(graphemes('\u0627\u0644\u0644\u0651\u064E\u0647\u064F')).toEqual(['\u0627', '\u0644', '\u0644\u0651\u064E', '\u0647\u064F']);
  });

  test.each(['ikhlas', 'falaq', 'tawakkul', 'rabbana', 'twoVerses'] as const)('%s: the same clusters as Intl.Segmenter', (name) => {
    const text = fx[name].replace(SMALL_LETTERS, '');
    expect(graphemes(text)).toEqual(segments(text));
  });

  test.each(['ikhlas', 'falaq', 'tawakkul', 'rabbana', 'twoVerses'] as const)(
    '%s: joined, the clusters are the text; one per letter',
    (name) => {
      const clusters = graphemes(fx[name]);
      expect(clusters.join('')).toBe(fx[name]);
      for (const cluster of clusters) expect(stripTashkeel(cluster).length).toBe(1);
      expect(clusters).toHaveLength(stripTashkeel(fx[name]).length);
    },
  );

  test('the small waw of the Quran script stays with its letter (Intl.Segmenter splits it off)', () => {
    // lahu with small waw, from al-Ikhlas 4
    const word = fx.surah112[3].split(' ')[2];
    expect(word).toContain('\u06E5');
    expect(graphemes(word)).toHaveLength(2);
    expect(segments(word)).toHaveLength(3);
  });

  test('Latin: a letter typed with a separate accent is one cluster', () => {
    expect(graphemes('e\u0301te\u0301')).toEqual(['e\u0301', 't', 'e\u0301']);
    expect(graphemes('Salah')).toEqual(['S', 'a', 'l', 'a', 'h']);
    const text = 'S\u0323ala\u0304h \u00E9t\u00E9';
    expect(graphemes(text)).toEqual(segments(text));
  });

  test('a character outside the BMP is not cut in two', () => {
    expect(graphemes('a\u{1F319}b')).toEqual(['a', '\u{1F319}', 'b']);
  });

  test('the zero-width joiner and non-joiner stay with the letter before them', () => {
    expect(graphemes('\u0645\u06CC\u200C\u062E')).toEqual(['\u0645', '\u06CC\u200C', '\u062E']);
    expect(graphemes('\u0645\u06CC\u200C\u062E')).toEqual(segments('\u0645\u06CC\u200C\u062E'));
  });

  test('a mark with nothing before it is a cluster of its own; the empty text has none', () => {
    expect(graphemes('\u064E\u0628')).toEqual(['\u064E', '\u0628']);
    expect(graphemes('')).toEqual([]);
  });

  test('the tatweel, digits and the signs between words are their own clusters', () => {
    expect(graphemes('\u0640\u0661\u06DE ')).toEqual(['\u0640', '\u0661', '\u06DE', ' ']);
  });
});

describe('arabicWords / wordCount', () => {
  test('a verse: the words between its spaces', () => {
    expect(arabicWords(fx.rabbana)).toEqual(fx.rabbana.split(' '));
    expect(wordCount(fx.rabbana)).toBe(11);
  });

  test('verse numbers, brackets and no-break spaces are not words', () => {
    const words = arabicWords(fx.ikhlas);
    expect(words).toEqual(fx.surah112.flatMap((verse: string) => verse.split(' ')));
    expect(wordCount(fx.ikhlas)).toBe(15);
  });

  test('punctuation separates words and is not returned', () => {
    expect(arabicWords('\u0642\u0627\u0644: \u00AB\u0646\u0639\u0645\u00BB\u060C \u062B\u0645 \u0630\u0647\u0628.')).toEqual([
      '\u0642\u0627\u0644',
      '\u0646\u0639\u0645',
      '\u062B\u0645',
      '\u0630\u0647\u0628',
    ]);
    expect(wordCount(fx.tawakkul)).toBe(fx.tawakkul.split(/[\s\u060C]+/).filter(Boolean).length);
  });

  test('words of other scripts and digits are skipped', () => {
    expect(arabicWords('Surah 2\u060C \u0622\u064A\u0629 \u0662\u0665\u0665')).toEqual(['\u0622\u064A\u0629']);
    expect(wordCount('Subhan Allah 33')).toBe(0);
    expect(arabicWords('')).toEqual([]);
    expect(wordCount('')).toBe(0);
  });

  test('a pause mark or a tatweel standing alone is not a word; inside a word they stay in it', () => {
    expect(arabicWords('\u0631\u064A\u0628 \u06DB \u0641\u064A\u0647 \u06DB')).toEqual(['\u0631\u064A\u0628', '\u0641\u064A\u0647']);
    expect(arabicWords('\u0640 \u064E')).toEqual([]);
    expect(arabicWords('\u0631\u0645\u0636\u0640\u0640\u0640\u0627\u0646 \u0643\u0631\u064A\u0645')).toEqual([
      '\u0631\u0645\u0636\u0640\u0640\u0640\u0627\u0646',
      '\u0643\u0631\u064A\u0645',
    ]);
    const withPause = `${fx.rabbana.split(' ')[3]}\u06D6`;
    expect(arabicWords(`${withPause} ${withPause}`)).toEqual([withPause, withPause]);
  });

  test('the zero-width non-joiner of Persian spelling does not split a word', () => {
    expect(arabicWords('\u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u0645')).toHaveLength(1);
  });

  test('counting twice gives the same number (no state between calls)', () => {
    expect([wordCount(fx.falaq), wordCount(fx.falaq), wordCount('a'), wordCount(fx.falaq)]).toEqual([23, 23, 0, 23]);
  });
});

describe('letterCount', () => {
  test('letters only: marks, tatweel, digits, punctuation and spaces are not counted', () => {
    expect(letterCount('\u0628\u0650\u0633\u0652\u0645\u0650')).toBe(3);
    expect(letterCount('\u0627\u0644\u0644\u0651\u064E\u0647\u064F')).toBe(4);
    expect(letterCount('\u0631\u0645\u0636\u0640\u0640\u0640\u0627\u0646 1447 \u0661\u0664\u0664\u0667!')).toBe(5);
    expect(letterCount('Allah')).toBe(0);
    expect(letterCount('')).toBe(0);
  });

  test('a text has as many letters as characters isArabicLetter accepts', () => {
    for (const text of [fx.rabbana, fx.tawakkul, fx.ikhlas, fx.falaq, fx.twoVerses]) {
      expect(letterCount(text)).toBe([...text].filter(isArabicLetter).length);
      expect(letterCount(text)).toBe([...text].filter((ch) => /\p{Lo}/u.test(ch)).length);
      expect(letterCount(stripTashkeel(text))).toBe(letterCount(text));
    }
  });

  test('the letters of a text are the letters of its words', () => {
    for (const text of [fx.rabbana, fx.tawakkul, fx.ikhlas]) {
      expect(arabicWords(text).reduce((sum, word) => sum + letterCount(word), 0)).toBe(letterCount(text));
    }
  });

  test('al-Ikhlas as written in the Uthmanic script: 47 letter characters', () => {
    expect(letterCount(fx.surah112.join(' '))).toBe(47);
  });
});
