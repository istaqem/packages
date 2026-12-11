/**
 * Marks (src/marks.ts): which characters each stripping function removes, checked against the engine's own
 * Unicode tables where they say the same thing.
 */
import {
  collapseSpaces,
  hasTashkeel,
  isArabicMark,
  stripAccents,
  stripInvisible,
  stripQuranMarks,
  stripTashkeel,
  stripTatweel,
} from '../src';
import fx from './fixtures.json';

const block = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => String.fromCharCode(from + i));
const ARABIC_BLOCK = block(0x0600, 0x06ff);

describe('isArabicMark / hasTashkeel', () => {
  test('a character is a mark exactly when stripTashkeel removes it', () => {
    for (const ch of ARABIC_BLOCK) {
      expect([ch.charCodeAt(0), isArabicMark(ch)]).toEqual([ch.charCodeAt(0), stripTashkeel(ch) === '']);
      expect(hasTashkeel(`a${ch}b`)).toBe(isArabicMark(ch));
    }
  });

  test('the marks are the non-spacing marks of the Arabic block, plus the small waw and small ya', () => {
    for (const ch of ARABIC_BLOCK) {
      const expected = /\p{Mn}/u.test(ch) || ch === '\u06E5' || ch === '\u06E6';
      expect([ch.charCodeAt(0), isArabicMark(ch)]).toEqual([ch.charCodeAt(0), expected]);
    }
  });

  test('only the first character is read; the empty string is not a mark', () => {
    expect(isArabicMark('\u064E\u0628')).toBe(true);
    expect(isArabicMark('\u0628\u064E')).toBe(false);
    expect(isArabicMark('')).toBe(false);
  });

  test('asking twice gives the same answer (no state between calls)', () => {
    expect([hasTashkeel(fx.rabbana), hasTashkeel(fx.rabbana), hasTashkeel('\u0628\u0633\u0645'), hasTashkeel(fx.rabbana)]).toEqual([
      true,
      true,
      false,
      true,
    ]);
    expect(hasTashkeel('')).toBe(false);
    expect(hasTashkeel('Ramad\u00E1n e\u0301')).toBe(false);
  });
});

describe('stripTatweel', () => {
  test('removes every tatweel and nothing else', () => {
    expect(stripTatweel('\u0627\u0644\u0644\u0640\u0640\u0640\u0647')).toBe('\u0627\u0644\u0644\u0647');
    expect(stripTatweel('\u0640')).toBe('');
    for (const ch of ARABIC_BLOCK) expect(stripTatweel(ch)).toBe(ch === '\u0640' ? '' : ch);
    expect(stripTatweel(fx.rabbana)).toBe(fx.rabbana);
  });
});

describe('stripQuranMarks', () => {
  test('removes U+06D6 to U+06ED, the three signs between words included, and nothing else', () => {
    for (const ch of ARABIC_BLOCK) {
      const code = ch.charCodeAt(0);
      expect([code, stripQuranMarks(ch)]).toEqual([code, code >= 0x06d6 && code <= 0x06ed ? '' : ch]);
    }
  });

  test('the harakat of a verse stay, its Uthmanic sukun and pause marks go', () => {
    const out = stripQuranMarks(fx.rabbana);
    expect(out).not.toMatch(/[\u06D6-\u06ED]/);
    expect(out).toMatch(/[\u064B-\u0652]/);
    expect(out.length).toBeLessThan(fx.rabbana.length);
  });

  test('with stripTashkeel, every mark and sign of the Arabic block is gone', () => {
    for (const ch of ARABIC_BLOCK) {
      expect(stripQuranMarks(stripTashkeel(ch))).toBe(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/.test(ch) ? '' : ch);
    }
  });
});

describe('stripInvisible', () => {
  test('removes the zero-width characters and the direction marks', () => {
    expect(stripInvisible('\u0627\u200B\u0644\u200C\u0644\u200D\u0647\u200E\u200F')).toBe('\u0627\u0644\u0644\u0647');
    expect(stripInvisible('a b')).toBe('a b');
    // The Arabic letter mark and the no-break space are not in the set.
    expect(stripInvisible('\u061C\u00A0')).toBe('\u061C\u00A0');
  });
});

describe('stripAccents', () => {
  test('accents go, case stays', () => {
    expect(stripAccents('Ramad\u00E1n')).toBe('Ramadan');
    expect(stripAccents('\u1E62al\u0101h')).toBe('Salah');
    expect(stripAccents('\u00C9T\u00C9')).toBe('ETE');
    expect(stripAccents('e\u0301')).toBe('e');
  });

  test('letters Unicode does not split stay', () => {
    expect(stripAccents('Stra\u00DFe \u00D8')).toBe('Stra\u00DFe \u00D8');
  });

  test('an alif with hamza comes back as an alif and the hamza mark', () => {
    expect(stripAccents('\u0623')).toBe('\u0627\u0654');
    expect(stripTashkeel(stripAccents('\u0623\u0625\u0622\u0624\u0626'))).toBe('\u0627\u0627\u0627\u0648\u064A');
  });
});

describe('collapseSpaces', () => {
  test('one space between words, none at the ends', () => {
    expect(collapseSpaces('  a \t b\n\nc  ')).toBe('a b c');
    expect(collapseSpaces('a\u00A0\u00A0b')).toBe('a b');
    expect(collapseSpaces('   ')).toBe('');
    expect(collapseSpaces('')).toBe('');
    expect(collapseSpaces('one')).toBe('one');
  });

  test('closes the gap a lone pause mark leaves', () => {
    expect(collapseSpaces(stripTashkeel('\u0631\u064A\u0628 \u06DB \u0641\u064A\u0647'))).toBe('\u0631\u064A\u0628 \u0641\u064A\u0647');
  });
});
