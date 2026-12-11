/**
 * Letter forms (src/letters.ts): each function changes its own letters and no others, and together with the
 * stripping functions they make foldArabic.
 */
import {
  collapseSpaces,
  foldArabic,
  normalizeAlef,
  normalizeHamza,
  normalizeTaMarbuta,
  normalizeYa,
  stripHamza,
  stripInvisible,
  stripQuranMarks,
  stripTashkeel,
  stripTatweel,
} from '../src';
import fx from './fixtures.json';

const ARABIC_BLOCK = Array.from({ length: 0x100 }, (_, i) => String.fromCharCode(0x0600 + i));

/** Checks that `fn` maps the listed letters as given and leaves every other character of the Arabic block alone. */
function expectOnly(fn: (text: string) => string, changes: Record<string, string>) {
  for (const ch of ARABIC_BLOCK)
    expect([ch.charCodeAt(0).toString(16), fn(ch)]).toEqual([ch.charCodeAt(0).toString(16), changes[ch] ?? ch]);
  expect(fn('Allah 123 !')).toBe('Allah 123 !');
  expect(fn('')).toBe('');
}

describe('normalizeAlef', () => {
  test('\u0623 \u0625 \u0622 \u0671 become \u0627; nothing else changes', () => {
    expectOnly(normalizeAlef, { '\u0623': '\u0627', '\u0625': '\u0627', '\u0622': '\u0627', '\u0671': '\u0627' });
    expect(normalizeAlef('\u0623\u062D\u0645\u062F \u0625\u0633\u0644\u0627\u0645 \u0622\u0645\u064A\u0646 \u0671\u0644\u0644\u0647')).toBe(
      '\u0627\u062D\u0645\u062F \u0627\u0633\u0644\u0627\u0645 \u0627\u0645\u064A\u0646 \u0627\u0644\u0644\u0647',
    );
  });
});

describe('normalizeHamza', () => {
  test('a hamza on a seat becomes the seat; the lone hamza, \u0622 and \u0671 stay', () => {
    expectOnly(normalizeHamza, { '\u0623': '\u0627', '\u0625': '\u0627', '\u0624': '\u0648', '\u0626': '\u064A' });
    expect(normalizeHamza('\u0645\u0624\u0645\u0646 \u0628\u0626\u0631 \u0623\u0633\u0645\u0627\u0621')).toBe(
      '\u0645\u0648\u0645\u0646 \u0628\u064A\u0631 \u0627\u0633\u0645\u0627\u0621',
    );
  });
});

describe('stripHamza', () => {
  test('only the lone hamza goes', () => {
    expectOnly(stripHamza, { '\u0621': '' });
    expect(stripHamza('\u0633\u0645\u0627\u0621 \u0634\u064A\u0621 \u0623\u0633\u0645\u0627\u0621')).toBe(
      '\u0633\u0645\u0627 \u0634\u064A \u0623\u0633\u0645\u0627',
    );
  });
});

describe('normalizeYa', () => {
  test('alif maqsura and the Persian ya become ya', () => {
    expectOnly(normalizeYa, { '\u0649': '\u064A', '\u06CC': '\u064A' });
    expect(normalizeYa('\u0639\u0644\u0649 \u0645\u0648\u0633\u0649')).toBe('\u0639\u0644\u064A \u0645\u0648\u0633\u064A');
  });
});

describe('normalizeTaMarbuta', () => {
  test('ta marbuta becomes ha', () => {
    expectOnly(normalizeTaMarbuta, { '\u0629': '\u0647' });
    expect(normalizeTaMarbuta('\u0631\u062D\u0645\u0629 \u0627\u0644\u0635\u0644\u0627\u0629')).toBe(
      '\u0631\u062D\u0645\u0647 \u0627\u0644\u0635\u0644\u0627\u0647',
    );
  });
});

describe('the small functions together are foldArabic', () => {
  const steps = [
    stripTashkeel,
    stripQuranMarks,
    stripTatweel,
    stripInvisible,
    stripHamza,
    normalizeAlef,
    normalizeHamza,
    normalizeYa,
    normalizeTaMarbuta,
    collapseSpaces,
  ];
  const composed = (text: string) => steps.reduce((folded, step) => step(folded), text);

  test('on every character of the Arabic block and the invisible characters', () => {
    const chars = [...ARABIC_BLOCK, ...Array.from({ length: 5 }, (_, i) => String.fromCharCode(0x200b + i))];
    for (const ch of chars)
      expect([ch.charCodeAt(0).toString(16), foldArabic(`\u0628${ch}\u0628`)]).toEqual([
        ch.charCodeAt(0).toString(16),
        composed(`\u0628${ch}\u0628`),
      ]);
  });

  test('on whole texts', () => {
    for (const text of [
      fx.rabbana,
      fx.tawakkul,
      fx.ikhlas,
      fx.falaq,
      fx.twoVerses,
      '  \u0631\u0645\u0636\u0640\u0640\u0640\u0627\u0646 \n \u0643\u0631\u064A\u0645 ',
      '',
    ]) {
      expect(foldArabic(text)).toBe(composed(text));
    }
  });
});
