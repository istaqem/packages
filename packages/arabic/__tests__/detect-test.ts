/**
 * Detection (src/detect.ts). The character lists are checked against the engine's Unicode tables (`\p{...}`),
 * which the package itself does not use.
 */
import { hasArabic, isArabic, isArabicLetter, scriptOf, textDirection } from '../src';
import fx from './fixtures.json';

/** Every character of the Basic Multilingual Plane except the surrogates. */
const BMP = Array.from({ length: 0x10000 }, (_, i) => i)
  .filter((code) => code < 0xd800 || code > 0xdfff)
  .map((code) => String.fromCharCode(code));
const hex = (ch: string) => ch.charCodeAt(0).toString(16);
/** The characters for which the two answers differ, as code points: empty when they agree everywhere. */
const differing = <T>(chars: string[], actual: (ch: string) => T, expected: (ch: string) => T) =>
  chars.filter((ch) => actual(ch) !== expected(ch)).map(hex);
const inRange = (ch: string, from: number, to: number) => ch.charCodeAt(0) >= from && ch.charCodeAt(0) <= to;
/** The blocks whose letters Unicode no longer adds to: Arabic, Arabic Supplement, the two Presentation Forms. */
const settled = (ch: string) =>
  inRange(ch, 0x0600, 0x06ff) || inRange(ch, 0x0750, 0x077f) || inRange(ch, 0xfb50, 0xfdff) || inRange(ch, 0xfe70, 0xfeff);

describe('isArabicLetter', () => {
  test('in the settled blocks: exactly the letters (category Lo) of the Arabic script', () => {
    expect(differing(BMP.filter(settled), isArabicLetter, (ch) => /\p{Lo}/u.test(ch) && /\p{Script=Arabic}/u.test(ch))).toEqual([]);
  });

  test('everywhere: every letter it accepts is in an Arabic block, and every Arabic letter the engine knows is accepted', () => {
    expect(BMP.filter((ch) => isArabicLetter(ch) && scriptOf(ch) !== 'arabic').map(hex)).toEqual([]);
    expect(BMP.filter((ch) => /\p{Lo}/u.test(ch) && /\p{Script=Arabic}/u.test(ch) && !isArabicLetter(ch)).map(hex)).toEqual([]);
  });

  test('marks, digits, punctuation, the tatweel and the small waw and ya are not letters', () => {
    for (const ch of [
      '\u064E',
      '\u0651',
      '\u0670',
      '\u0663',
      '\u06F3',
      '\u060C',
      '\u061F',
      '\u0640',
      '\u06E5',
      '\u06E6',
      '\u06DD',
      'b',
      '3',
      ' ',
      '',
    ]) {
      expect([ch, isArabicLetter(ch)]).toEqual([ch, false]);
    }
    for (const ch of [
      '\u0627',
      '\u0628',
      '\u064A',
      '\u0621',
      '\u0623',
      '\u0629',
      '\u0649',
      '\u0671',
      '\u067E',
      '\u06AF',
      '\u06CC',
      '\uFEFB',
      '\uFDF2',
    ])
      expect([ch, isArabicLetter(ch)]).toEqual([ch, true]);
  });

  test('only the first character is read', () => {
    expect(isArabicLetter('\u0628a')).toBe(true);
    expect(isArabicLetter('a\u0628')).toBe(false);
  });
});

describe('scriptOf', () => {
  test('every character of the Arabic script is "arabic"', () => {
    expect(BMP.filter((ch) => /\p{Script=Arabic}/u.test(ch) && scriptOf(ch) !== 'arabic').map(hex)).toEqual([]);
  });

  test('"arabic" is the Arabic blocks, no more', () => {
    const blocks: [number, number][] = [
      [0x0600, 0x06ff],
      [0x0750, 0x077f],
      [0x0870, 0x08ff],
      [0xfb50, 0xfdff],
      [0xfe70, 0xfefc],
    ];
    expect(
      differing(
        BMP,
        (ch) => scriptOf(ch) === 'arabic',
        (ch) => blocks.some(([from, to]) => inRange(ch, from, to)),
      ),
    ).toEqual([]);
  });

  test('every character it calls "latin" is a letter of the Latin script', () => {
    expect(BMP.filter((ch) => scriptOf(ch) === 'latin' && !(/\p{L}/u.test(ch) && /\p{Script=Latin}/u.test(ch))).map(hex)).toEqual([]);
    expect(BMP.filter((ch) => scriptOf(ch) === 'latin').length).toBeGreaterThan(600);
  });

  test('the letters of English, French, Spanish, Turkish, Vietnamese and the transliteration of Arabic are "latin"', () => {
    for (const ch of 'AZaz\u00E9\u00E8\u00EA\u00EB\u00E0\u00E2\u00E7\u00F1\u00FC\u00F6\u011F\u0131\u015F\u0130\u00DF\u00F8\u0152\u0153\u1EA1\u1EC7\u1EED\u0100\u0101\u1E25\u1E63\u1E0D\u1E6D\u1E93\u02BF'.replace(
      '\u02BF',
      '',
    ))
      expect([ch, scriptOf(ch)]).toEqual([ch, 'latin']);
  });

  test('digits, spaces, punctuation, other scripts and the empty string are "other"', () => {
    for (const ch of ['3', ' ', '.', ',', '\u00D7', '\u00F7', '\u044F', '\u03B1', '\u05D0', '\u4E2D', '\n', ''])
      expect([ch, scriptOf(ch)]).toEqual([ch, 'other']);
    for (const ch of ['\u0663', '\u06F3', '\u060C', '\u061F', '\u064E', '\u0640', '\uFD3E'])
      expect([ch, scriptOf(ch)]).toEqual([ch, 'arabic']);
    expect(scriptOf('\u0628a')).toBe('arabic');
  });
});

describe('hasArabic', () => {
  test('one Arabic character is enough', () => {
    expect(hasArabic('Surah \u0627\u0644\u0641\u0627\u062A\u062D\u0629')).toBe(true);
    expect(hasArabic('\u0661\u0662\u0663')).toBe(true);
    expect(hasArabic('a\u060Cb')).toBe(true);
    expect(hasArabic('\uFDFA')).toBe(true);
    expect(hasArabic(fx.rabbana)).toBe(true);
  });

  test('none: false', () => {
    expect(hasArabic('Al-Fatihah 1:1')).toBe(false);
    expect(hasArabic('\u041F\u0440\u0438\u0432\u0435\u0442 \u05E2\u05D1\u05E8\u05D9\u05EA')).toBe(false);
    expect(hasArabic('')).toBe(false);
  });

  test('it is scriptOf on each character', () => {
    expect(
      differing(
        BMP,
        (ch) => hasArabic(`a${ch}`),
        (ch) => scriptOf(ch) === 'arabic',
      ),
    ).toEqual([]);
  });
});

describe('isArabic', () => {
  test('Arabic with its marks, digits, punctuation and spaces', () => {
    expect(isArabic(fx.rabbana)).toBe(true);
    expect(isArabic(fx.tawakkul)).toBe(true);
    expect(isArabic(fx.ikhlas)).toBe(true);
    expect(isArabic('\u0633\u0648\u0631\u0629 2\u060C \u0622\u064A\u0629 255!')).toBe(true);
    expect(isArabic('\u0628')).toBe(true);
  });

  test('mixed with Latin, Cyrillic or Greek letters: false, wherever the foreign letter is', () => {
    expect(isArabic('Surah \u0627\u0644\u0641\u0627\u062A\u062D\u0629')).toBe(false);
    expect(isArabic('\u0627\u0644\u0641\u0627\u062A\u062D\u0629 (Al-Fatihah)')).toBe(false);
    expect(isArabic('\u0627\u0644\u0641\u0627\u062A\u062D\u0629 \u044F')).toBe(false);
    expect(isArabic('\u03B1 \u0627\u0644\u0641\u0627\u062A\u062D\u0629')).toBe(false);
  });

  test('no Arabic letter: false', () => {
    for (const text of ['', ' ', '123', '\u0661\u0662\u0663', '\u060C', '\u064E', 'Allah', '...'])
      expect([text, isArabic(text)]).toEqual([text, false]);
  });

  test('scripts without capitals are not noticed (documented limit)', () => {
    expect(isArabic('\u0639\u0631\u0628\u064A \u4E2D\u6587')).toBe(true);
  });
});

describe('textDirection', () => {
  test('the first letter decides', () => {
    expect(textDirection('\u0628\u0633\u0645 \u0627\u0644\u0644\u0647')).toBe('rtl');
    expect(textDirection('Surah \u0627\u0644\u0641\u0627\u062A\u062D\u0629')).toBe('ltr');
    expect(textDirection('\u0627\u0644\u0641\u0627\u062A\u062D\u0629 Surah')).toBe('rtl');
    expect(textDirection('\u05E9\u05DC\u05D5\u05DD')).toBe('rtl');
    expect(textDirection('\u041F\u0440\u0438\u0432\u0435\u0442')).toBe('ltr');
    expect(textDirection('\u4E2D\u6587 \u0639\u0631\u0628\u064A')).toBe('ltr');
    expect(textDirection('\u0939\u093F\u0928\u094D\u0926\u0940 \u0639\u0631\u0628\u064A')).toBe('ltr');
  });

  test('digits, marks, punctuation, spaces and emoji decide nothing', () => {
    expect(textDirection('2:255 \u0622\u064A\u0629 \u0627\u0644\u0643\u0631\u0633\u064A')).toBe('rtl');
    expect(textDirection('\u0661\u0662\u0663 abc')).toBe('ltr');
    expect(textDirection('  \u00AB\u064E\u00BB \u0640 \u0628\u0633\u0645')).toBe('rtl');
    expect(textDirection('\u{1F319} \u0631\u0645\u0636\u0627\u0646')).toBe('rtl');
    expect(textDirection('(1) ... Hello \u0645\u0631\u062D\u0628\u0627')).toBe('ltr');
  });

  test('no letter at all: the fallback, left to right unless told otherwise', () => {
    for (const text of ['', '123', '\u0661\u0662\u0663', '!?', ' ', '\u064E']) {
      expect([text, textDirection(text)]).toEqual([text, 'ltr']);
      expect([text, textDirection(text, 'rtl')]).toEqual([text, 'rtl']);
    }
    expect(textDirection('a', 'rtl')).toBe('ltr');
    expect(textDirection('\u0628', 'ltr')).toBe('rtl');
  });

  test('every Arabic and Hebrew letter the engine knows is right to left', () => {
    const rtlLetter = (ch: string) =>
      (/\p{Lo}/u.test(ch) && /\p{Script=Arabic}/u.test(ch)) || (/\p{L}/u.test(ch) && /\p{Script=Hebrew}/u.test(ch));
    // And nothing else is: a single character is 'rtl' only when it is one of those letters.
    expect(
      differing(
        BMP,
        (ch) => textDirection(ch),
        (ch) => (rtlLetter(ch) ? 'rtl' : 'ltr'),
      ),
    ).toEqual([]);
  });

  test('every Latin, Cyrillic and Greek letter with a capital form is left to right, whatever the fallback', () => {
    const cased = BMP.filter(
      (ch) =>
        /\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Greek}/u.test(ch) &&
        /\p{Lu}|\p{Ll}/u.test(ch) &&
        ch.toLowerCase() !== ch.toUpperCase(),
    );
    expect(cased.length).toBeGreaterThan(1500);
    expect(cased.filter((ch) => textDirection(ch, 'rtl') !== 'ltr').map(hex)).toEqual([]);
  });

  test('whole texts', () => {
    expect(textDirection(fx.rabbana)).toBe('rtl');
    expect(textDirection(fx.ikhlas)).toBe('rtl');
  });
});
