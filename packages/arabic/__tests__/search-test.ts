/**
 * Folding and matching (src/search.ts): the three folds, their maps back to the source, the pattern for the
 * Quran's spelling, and the matches as ranges of the original text.
 *
 * The verses, the hadith and the translation are in fixtures.json as the Istaqem app ships them.
 */
import {
  collapseSpaces,
  findFirstOf,
  findMatch,
  findMatches,
  foldArabic,
  foldArabicMapped,
  type FoldedText,
  foldLatin,
  foldLatinMapped,
  foldUthmani,
  foldUthmaniMapped,
  markRanges,
  splitAtRange,
  stripTashkeel,
  type TextRange,
  uthmaniPattern,
} from '../src';
import fx from './fixtures.json';

const BISMILLAH = fx.fatihah[0];
const slice = (text: string, range: TextRange | null) => (range ? text.slice(range.start, range.end) : null);

/** The map has one entry per folded character, each inside the source, never going backwards. */
function expectAligned(source: string, folded: FoldedText) {
  expect(folded.map).toHaveLength(folded.text.length);
  folded.map.forEach((index, i) => {
    expect(index).toBeGreaterThanOrEqual(0);
    expect(index).toBeLessThan(source.length);
    if (i > 0) expect(index).toBeGreaterThanOrEqual(folded.map[i - 1]);
  });
}

// ---------- Latin ----------

describe('foldLatin', () => {
  test('lower case, no accents, curly apostrophe and backtick made straight', () => {
    expect(foldLatin('\u1E62al\u0101h')).toBe('salah');
    expect(foldLatin('Qur\u2019\u0101n')).toBe("qur'an");
    expect(foldLatin('Qur`an')).toBe("qur'an");
    expect(foldLatin('Pri\u00E8re \u00C0 Dieu')).toBe('priere a dieu');
    expect(foldLatin('')).toBe('');
  });

  test('spaces, digits and punctuation are kept as they are', () => {
    expect(foldLatin('  2:255,\n(Ayat  al-Kursi)! ')).toBe('  2:255,\n(ayat  al-kursi)! ');
  });

  test('Russian folds too: \u0439 reads as \u0438', () => {
    expect(foldLatin('\u041C\u0438\u043B\u043E\u0441\u0442\u0438\u0432\u044B\u0439')).toBe(
      '\u043C\u0438\u043B\u043E\u0441\u0442\u0438\u0432\u044B\u0438',
    );
  });

  test('folding twice changes nothing more', () => {
    for (const text of [fx.kursiEnglish, fx.niyyahEnglish, 'Le Tr\u00E8s-Mis\u00E9ricordieux, l\u2019Unique'])
      expect(foldLatin(foldLatin(text))).toBe(foldLatin(text));
  });
});

describe('foldLatinMapped', () => {
  test('the same text as foldLatin, each letter pointing at its source', () => {
    const source = '\u00C9t\u00E9 \u00C0B';
    const folded = foldLatinMapped(source);
    expect(folded).toEqual({ text: 'ete ab', map: [0, 1, 2, 3, 4, 5] });
    for (const text of [fx.kursiEnglish, fx.niyyahEnglish, 'a  b\n']) {
      expect(foldLatinMapped(text).text).toBe(foldLatin(text));
      expectAligned(text, foldLatinMapped(text));
    }
  });

  test('a separate accent gives nothing; the letter keeps its place', () => {
    expect(foldLatinMapped('e\u0301te\u0301')).toEqual({ text: 'ete', map: [0, 2, 3] });
    expect(foldLatinMapped('')).toEqual({ text: '', map: [] });
  });

  test('collapseSpaces: one space per run, none at the ends, as collapseSpaces(foldLatin(text))', () => {
    expect(foldLatinMapped('  \u1E62al\u0101h \n time ', { collapseSpaces: true })).toEqual({
      text: 'salah time',
      map: [2, 3, 4, 5, 6, 7, 10, 11, 12, 13],
    });
    expect(foldLatinMapped('  \u1E62al\u0101h', {})).toEqual({ text: '  salah', map: [0, 1, 2, 3, 4, 5, 6] });
    for (const text of [fx.kursiEnglish, fx.niyyahEnglish, ' a  b\n', '', '   ', 'abc']) {
      const folded = foldLatinMapped(text, { collapseSpaces: true });
      expect(folded.text).toBe(collapseSpaces(foldLatin(text)));
      expectAligned(text, folded);
    }
  });
});

// ---------- Arabic ----------

describe('foldArabic', () => {
  test('marks, tatweel and invisible characters go', () => {
    expect(foldArabic(BISMILLAH)).toBe(
      '\u0628\u0633\u0645 \u0627\u0644\u0644\u0647 \u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u0631\u062D\u064A\u0645',
    );
    expect(foldArabic('\u0631\u0645\u0636\u0640\u0640\u0640\u0627\u0646')).toBe('\u0631\u0645\u0636\u0627\u0646');
    expect(foldArabic('\u0627\u0644\u200C\u0644\u0647\u200F')).toBe('\u0627\u0644\u0644\u0647');
    expect(foldArabic('\u06DE \u0646\u0635 \u06E9')).toBe('\u0646\u0635');
  });

  test('letter forms are unified and the lone hamza dropped', () => {
    expect(foldArabic('\u0623\u062D\u0645\u062F \u0625\u0633\u0644\u0627\u0645 \u0622\u0645\u064A\u0646 \u0671\u0644\u0644\u0647')).toBe(
      '\u0627\u062D\u0645\u062F \u0627\u0633\u0644\u0627\u0645 \u0627\u0645\u064A\u0646 \u0627\u0644\u0644\u0647',
    );
    expect(foldArabic('\u0645\u0624\u0645\u0646 \u0628\u0626\u0631 \u0633\u0645\u0627\u0621 \u0634\u064A\u0621')).toBe(
      '\u0645\u0648\u0645\u0646 \u0628\u064A\u0631 \u0633\u0645\u0627 \u0634\u064A',
    );
    expect(foldArabic('\u0639\u0644\u0649 \u0645\u0648\u0633\u0649')).toBe('\u0639\u0644\u064A \u0645\u0648\u0633\u064A');
    expect(foldArabic('\u0631\u062D\u0645\u0629')).toBe('\u0631\u062D\u0645\u0647');
    expect(foldArabic('\u06CC')).toBe('\u064A');
  });

  test('one space between words, none at the ends', () => {
    expect(foldArabic('  \u0628\u0633\u0645 \n\t \u0627\u0644\u0644\u0647  ')).toBe('\u0628\u0633\u0645 \u0627\u0644\u0644\u0647');
    expect(foldArabic('')).toBe('');
    expect(foldArabic('\u064E\u0651')).toBe('');
  });

  test('Latin text and digits pass through', () => {
    expect(foldArabic('Sahih 12 \u0661\u0662')).toBe('Sahih 12 \u0661\u0662');
  });

  test('a hadith: only letters, spaces and punctuation are left, and folding twice changes nothing', () => {
    const folded = foldArabic(fx.niyyah);
    expect(
      folded.startsWith(
        '\u0639\u0646 \u0627\u0645\u064A\u0631 \u0627\u0644\u0645\u0648\u0645\u0646\u064A\u0646 \u0627\u0628\u064A \u062D\u0641\u0635 \u0639\u0645\u0631 \u0628\u0646 \u0627\u0644\u062E\u0637\u0627\u0628 \u0631\u0636\u064A \u0627\u0644\u0644\u0647 \u0639\u0646\u0647 \u0642\u0627\u0644',
      ),
    ).toBe(true);
    expect(folded).toBe(stripTashkeel(folded));
    expect(folded).not.toMatch(/[\u0623\u0625\u0622\u0671\u0624\u0626\u0629\u0649\u0621]/);
    expect(foldArabic(folded)).toBe(folded);
  });

  test('what people type finds the correct spelling', () => {
    const folded = foldArabic(fx.niyyah);
    for (const typed of [
      '\u0627\u0646\u0645\u0627 \u0627\u0644\u0627\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064A\u0627\u062A',
      '\u0625\u0646\u0645\u0627 \u0627\u0644\u0623\u0639\u0645\u0627\u0644',
      '\u0627\u0645\u0631\u0626',
      '\u0627\u0645\u0631\u064A',
      '\u0647\u062C\u0631\u062A\u0647 \u0627\u0644\u0649 \u0627\u0644\u0644\u0647',
    ]) {
      expect([typed, folded.includes(foldArabic(typed))]).toEqual([typed, true]);
    }
  });
});

describe('foldArabicMapped', () => {
  test('the same text as foldArabic, each letter pointing at its source', () => {
    for (const text of [fx.niyyah, fx.tawakkul, fx.rabbana, '  \u0628\u0633\u0645 \n \u0627\u0644\u0644\u0647  ', '', '   ', '\u064E']) {
      const folded = foldArabicMapped(text);
      expect(folded.text).toBe(foldArabic(text));
      expectAligned(text, folded);
    }
  });

  test('the map skips the marks and points a space at the first space of its run', () => {
    // ba kasra seen sukun meem kasra, two spaces, alef lam lam shadda fatha ha kasra
    const source = '\u0628\u0650\u0633\u0652\u0645\u0650  \u0627\u0644\u0644\u0651\u064E\u0647\u0650';
    expect(foldArabicMapped(source)).toEqual({ text: '\u0628\u0633\u0645 \u0627\u0644\u0644\u0647', map: [0, 2, 4, 6, 8, 9, 10, 13] });
  });

  test('every mapped source character folds to the character it stands for', () => {
    const folded = foldArabicMapped(fx.niyyah);
    folded.map.forEach((index, i) => {
      const source = fx.niyyah[index];
      expect(/\s/.test(source) ? ' ' : foldArabic(source)).toBe(folded.text[i]);
    });
  });
});

// ---------- the Quran's spelling ----------

describe('foldUthmani', () => {
  test('alef forms become \u0627, each at its own position', () => {
    expect(foldUthmaniMapped('\u0623\u0625\u0622\u0671')).toEqual({ text: '\u0627\u0627\u0627\u0627', map: [0, 1, 2, 3] });
  });

  test('ta marbuta reads as ha, alef maqsura and the Persian ya as ya', () => {
    expect(foldUthmani('\u0631\u062D\u0645\u0629')).toBe('\u0631\u062D\u0645\u0647');
    expect(foldUthmani('\u0647\u062F\u0649')).toBe('\u0647\u062F\u064A');
    expect(foldUthmani('\u06CC')).toBe('\u064A');
  });

  test('hamza seats: \u0624 gives \u0648, \u0626 gives \u064A, a lone \u0621 is dropped', () => {
    expect(foldUthmani('\u0645\u0624\u0645\u0646')).toBe('\u0645\u0648\u0645\u0646');
    expect(foldUthmani('\u0628\u0626\u0631')).toBe('\u0628\u064A\u0631');
    expect(foldUthmani('\u0633\u0645\u0627\u0621')).toBe('\u0633\u0645\u0627');
  });

  test('tatweel and diacritics are removed; the map skips them', () => {
    expect(foldUthmaniMapped('\u0627\u0644\u0644\u0640\u0647')).toEqual({ text: '\u0627\u0644\u0644\u0647', map: [0, 1, 2, 4] });
    expect(foldUthmaniMapped('\u0628\u0650\u0633\u0652\u0645\u0650')).toEqual({ text: '\u0628\u0633\u0645', map: [0, 2, 4] });
  });

  test('the superscript alef becomes a full alef (ar-Rahman), mapped to the sign', () => {
    const word = BISMILLAH.split(' ')[2];
    const folded = foldUthmaniMapped(word);
    expect(folded.text).toBe('\u0627\u0644\u0631\u062D\u0645\u0627\u0646');
    expect(word[folded.map[5]]).toBe('\u0670');
  });

  test('the marks of the extended Arabic block (U+08D3 to U+08FF) and the honorific signs are removed too', () => {
    expect(foldUthmani('\u0628\u08F0\u062A\u08D3\u0610\u061A\u08FF')).toBe('\u0628\u062A');
    expect(foldUthmani('\u0628\u08D2\u062A')).toBe('\u0628\u08D2\u062A');
  });

  test('the small ya signs read as ya', () => {
    expect(foldUthmani('\u0628\u06E6')).toBe('\u0628\u064A');
    expect(foldUthmani('\u0628\u06E7')).toBe('\u0628\u064A');
  });

  test('waw + superscript alef before ta marbuta reads as an alef (salah, zakah); a real waw stays', () => {
    const words = fx.baqarah43.split(' ');
    expect(foldUthmani(words[1])).toBe('\u0627\u0644\u0635\u0644\u0627\u0647');
    expect(foldUthmani(words[3])).toBe('\u0627\u0644\u0632\u0643\u0627\u0647');
    expect(foldUthmani(words[1])).toBe(foldUthmani('\u0627\u0644\u0635\u0644\u0627\u0629'));
    expect(foldUthmani(fx.baqarah83)).toContain('\u0648\u0628\u0627\u0644\u0648\u0627\u0644\u062F\u064A\u0646');
  });

  test('waw + superscript alef at the end of a word, before a space or before an alef reads as an alef too', () => {
    // ar-riba as the mushaf writes it: ra ba waw + superscript alef, then a silent alef
    expect(foldUthmani('\u0671\u0644\u0631\u0651\u0650\u0628\u064E\u0648\u0670\u0627\u06DF')).toBe('\u0627\u0644\u0631\u0628\u0627\u0627');
    expect(foldUthmani('\u0635\u064E\u0644\u064E\u0648\u0670')).toBe('\u0635\u0644\u0627');
    expect(foldUthmani('\u0635\u064E\u0644\u064E\u0648\u0670 \u0628')).toBe('\u0635\u0644\u0627 \u0628');
  });

  test('spaces collapse to one, none at either end; a no-break space and a tab are spaces', () => {
    const source = '  \u0628\u0650\u0633\u0652\u0645\u0650   \u0671\u0644\u0644\u0651\u064E\u0647\u0650';
    const folded = foldUthmaniMapped(source);
    expect(folded.text).toBe('\u0628\u0633\u0645 \u0627\u0644\u0644\u0647');
    expectAligned(source, folded);
    expect(source[folded.map[3]]).toBe(' ');
    expect(foldUthmani('\u0628\u0633\u0645\u00A0\t\u0627\u0644\u0644\u0647\n')).toBe('\u0628\u0633\u0645 \u0627\u0644\u0644\u0647');
    expect(foldUthmani('')).toBe('');
    expect(foldUthmani(' \n ')).toBe('');
  });

  // The space at the end was once cut from the text but left in the map.
  test('the map has one entry per character when the source ends in a space', () => {
    const folded = foldUthmaniMapped(`${BISMILLAH}\n`);
    expect(folded.map).toHaveLength(folded.text.length);
    expect(folded.text).toBe(foldUthmani(BISMILLAH));
  });

  test('whole verses: mapped and unmapped agree, folding twice changes nothing more', () => {
    for (const verse of [...fx.fatihah, fx.baqarah3, fx.baqarah21, fx.baqarah43, fx.baqarah83, fx.kursi, fx.rabbana]) {
      const folded = foldUthmaniMapped(verse);
      expect(folded.text).toBe(foldUthmani(verse));
      expectAligned(verse, folded);
      expect(foldUthmani(folded.text)).toBe(folded.text);
      expect(folded.text).toMatch(/^[\u0621-\u064A ]+$/);
    }
  });

  test('al-Fatihah, verse by verse', () => {
    expect(fx.fatihah.map(foldUthmani)).toEqual([
      '\u0628\u0633\u0645 \u0627\u0644\u0644\u0647 \u0627\u0644\u0631\u062D\u0645\u0627\u0646 \u0627\u0644\u0631\u062D\u064A\u0645',
      '\u0627\u0644\u062D\u0645\u062F \u0644\u0644\u0647 \u0631\u0628 \u0627\u0644\u0639\u0627\u0644\u0645\u064A\u0646',
      '\u0627\u0644\u0631\u062D\u0645\u0627\u0646 \u0627\u0644\u0631\u062D\u064A\u0645',
      '\u0645\u0627\u0644\u0643 \u064A\u0648\u0645 \u0627\u0644\u062F\u064A\u0646',
      '\u0627\u064A\u0627\u0643 \u0646\u0639\u0628\u062F \u0648\u0627\u064A\u0627\u0643 \u0646\u0633\u062A\u0639\u064A\u0646',
      '\u0627\u0647\u062F\u0646\u0627 \u0627\u0644\u0635\u0631\u0627\u0637 \u0627\u0644\u0645\u0633\u062A\u0642\u064A\u0645',
      '\u0635\u0631\u0627\u0637 \u0627\u0644\u0630\u064A\u0646 \u0627\u0646\u0639\u0645\u062A \u0639\u0644\u064A\u0647\u0645 \u063A\u064A\u0631 \u0627\u0644\u0645\u063A\u0636\u0648\u0628 \u0639\u0644\u064A\u0647\u0645 \u0648\u0644\u0627 \u0627\u0644\u0636\u0627\u0644\u064A\u0646',
    ]);
  });
});

describe('uthmaniPattern', () => {
  test('an alef may sit between any two letters of the query', () => {
    expect(uthmaniPattern('\u0627\u0644\u0631\u062D\u0645\u0646').test(foldUthmani(BISMILLAH))).toBe(true);
    expect(uthmaniPattern('\u0627\u0644\u0639\u0644\u0645\u064A\u0646').test(foldUthmani(fx.fatihah[1]))).toBe(true);
    expect(uthmaniPattern('\u0627\u0644\u0639\u0627\u0644\u0645\u064A\u0646').test(foldUthmani(fx.fatihah[1]))).toBe(true);
    expect(uthmaniPattern('\u0627\u0644\u0631\u062D\u064A\u0645').test(foldUthmani(fx.fatihah[3]))).toBe(false);
  });

  test('the space between two words is optional (ya ayyuha is one word in the mushaf)', () => {
    expect(uthmaniPattern('\u064A\u0627 \u0623\u064A\u0647\u0627 \u0627\u0644\u0646\u0627\u0633').test(foldUthmani(fx.baqarah21))).toBe(
      true,
    );
    expect(uthmaniPattern('\u064A\u0627\u0623\u064A\u0647\u0627').test(foldUthmani(fx.baqarah21))).toBe(true);
  });

  test('the query is folded first: diacritics and letter forms in it do not matter', () => {
    expect(uthmaniPattern('\u0627\u0644\u0635\u064E\u0651\u0644\u064E\u0627\u0629').source).toBe(
      uthmaniPattern('\u0627\u0644\u0635\u0644\u0627\u0647').source,
    );
    expect(uthmaniPattern('\u0627\u0644\u0635\u0644\u0627\u0629').test(foldUthmani(fx.baqarah3))).toBe(true);
    expect(uthmaniPattern('\u0627\u0644\u0632\u0643\u0627\u0629').test(foldUthmani(fx.baqarah43))).toBe(true);
  });

  test('no alef is offered next to an alef, and characters with a meaning in patterns are escaped', () => {
    expect(uthmaniPattern('\u0628\u0627').source).toBe('\u0628\u0627');
    expect(uthmaniPattern('\u0627\u0628').source).toBe('\u0627\u0628');
    expect(uthmaniPattern('\u0628\u062A \u062B').source).toBe('\u0628\u0627?\u062A ?\u062B');
    expect(uthmaniPattern('\u0628.\u062A').test('\u0628x\u062A')).toBe(false);
    expect(uthmaniPattern('(\u0628').test('(\u0628')).toBe(true);
  });

  test('a query without letters matches everything (documented)', () => {
    expect(uthmaniPattern(' ').source).toBe('(?:)');
    expect(uthmaniPattern('').test('anything')).toBe(true);
  });
});

// ---------- matches ----------

describe('findMatches', () => {
  test('ordinary Arabic: the range covers the letters of the match and the marks of its last letter', () => {
    const text = fx.niyyah;
    const [match] = findMatches(text, '\u0627\u0644\u0627\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064A\u0627\u062A');
    expect(foldArabic(slice(text, match)!)).toBe('\u0627\u0644\u0627\u0639\u0645\u0627\u0644 \u0628\u0627\u0644\u0646\u064A\u0627\u062A');
    // The first character is a letter, the last one a mark, and the next one is not a mark.
    expect(stripTashkeel(text[match.start])).not.toBe('');
    expect(stripTashkeel(text[match.end - 1])).toBe('');
    expect(stripTashkeel(text[match.end])).not.toBe('');
  });

  test('every match, in order, without overlaps', () => {
    const text = fx.niyyah;
    const ranges = findMatches(text, '\u0647\u062C\u0631\u062A\u0647');
    expect(ranges.length).toBe(foldArabic(text).split('\u0647\u062C\u0631\u062A\u0647').length - 1);
    expect(ranges.length).toBeGreaterThan(2);
    ranges.forEach((range, i) => {
      expect(foldArabic(slice(text, range)!)).toBe('\u0647\u062C\u0631\u062A\u0647');
      if (i > 0) expect(range.start).toBeGreaterThanOrEqual(ranges[i - 1].end);
    });
    expect(findMatches('\u0628\u0628\u0628', '\u0628\u0628')).toEqual([{ start: 0, end: 2 }]);
  });

  test('the kind is chosen from the query when left out', () => {
    expect(findMatches(fx.niyyah, '\u0627\u0644\u0646\u064A\u0627\u062A')).toEqual(
      findMatches(fx.niyyah, '\u0627\u0644\u0646\u064A\u0627\u062A', 'arabic'),
    );
    expect(findMatches(fx.niyyahEnglish, 'ALLAH')).toEqual(findMatches(fx.niyyahEnglish, 'ALLAH', 'latin'));
    expect(findMatches(fx.niyyahEnglish, 'allah').length).toBeGreaterThan(1);
  });

  test('Latin: case and accents ignored, runs of spaces count as one', () => {
    const text = 'The  Night\nPrayer; the night';
    expect(findMatches(text, 'the NIGHT').map((range) => slice(text, range))).toEqual(['The  Night', 'the night']);
    expect(findMatches('\u00C9t\u00E9, e\u0301te\u0301.', 'ete').map((range) => slice('\u00C9t\u00E9, e\u0301te\u0301.', range))).toEqual([
      '\u00C9t\u00E9',
      'e\u0301te\u0301',
    ]);
  });

  test('the Quran text: modern spelling finds the mushaf spelling, with all its marks', () => {
    const verse = fx.baqarah43;
    const words = verse.split(' ');
    expect(findMatches(verse, '\u0627\u0644\u0635\u0644\u0627\u0629', 'uthmani').map((range) => slice(verse, range))).toEqual([words[1]]);
    expect(findMatches(verse, '\u0627\u0644\u0632\u0643\u0627\u0629', 'uthmani').map((range) => slice(verse, range))).toEqual([words[3]]);
    expect(
      findMatches(BISMILLAH, '\u0627\u0644\u0631\u062D\u0645\u0646 \u0627\u0644\u0631\u062D\u064A\u0645', 'uthmani').map((range) =>
        slice(BISMILLAH, range),
      ),
    ).toEqual([BISMILLAH.split(' ').slice(2).join(' ')]);
    const all = findMatches(fx.fatihah.join(' '), '\u0627\u0644\u0631\u062D\u0645\u0646', 'uthmani');
    expect(all).toHaveLength(2);
    expect(findMatches(fx.kursi, '\u0627\u0644\u0633\u0645\u0648\u0627\u062A', 'uthmani').length).toBe(2);
  });

  test('the Quran text is not found with the ordinary Arabic fold when its spelling differs', () => {
    expect(findMatches(fx.baqarah43, '\u0627\u0644\u0635\u0644\u0627\u0629')).toEqual([]);
    expect(findMatches(fx.baqarah43, '\u0627\u0644\u0635\u0644\u0627\u0629', 'uthmani')).toHaveLength(1);
  });

  test('nothing found, an empty query or a query of marks and spaces only: an empty list', () => {
    expect(findMatches(fx.niyyah, '\u0642\u0631\u0637\u0627\u0633')).toEqual([]);
    expect(findMatches(fx.niyyahEnglish, 'zzz')).toEqual([]);
    expect(findMatches(BISMILLAH, '\u0642\u0631\u0637\u0627\u0633', 'uthmani')).toEqual([]);
    for (const kind of ['arabic', 'uthmani', 'latin'] as const) {
      expect(findMatches(fx.niyyah, '', kind)).toEqual([]);
      expect(findMatches(fx.niyyah, '  ', kind)).toEqual([]);
      expect(findMatches('', 'a', kind)).toEqual([]);
    }
    expect(findMatches(fx.niyyah, '\u064E\u0651')).toEqual([]);
  });

  test('joined back, the pieces are the text', () => {
    for (const [text, query, kind] of [
      [fx.niyyah, '\u0627\u0644\u0644\u0647', 'arabic'],
      [fx.kursi, '\u0627\u0644\u0644\u0647', 'uthmani'],
      [fx.kursiEnglish, 'the', 'latin'],
    ] as const) {
      const parts = markRanges(text, findMatches(text, query, kind));
      expect(parts.map((part) => part.text).join('')).toBe(text);
      expect(parts.filter((part) => part.match).length).toBeGreaterThan(0);
    }
  });
});

describe('findMatch', () => {
  test('the first of the matches findMatches gives', () => {
    for (const [text, query, kind] of [
      [fx.niyyah, '\u0647\u062C\u0631\u062A\u0647', 'arabic'],
      [fx.kursi, '\u0627\u0644\u0633\u0645\u0648\u0627\u062A', 'uthmani'],
      [fx.kursiEnglish, 'the', 'latin'],
    ] as const) {
      expect(findMatch(text, query, kind)).toEqual(findMatches(text, query, kind)[0]);
    }
    expect(findMatch(fx.niyyah, '\u0627\u0644\u0646\u064A\u0627\u062A')).toEqual(
      findMatches(fx.niyyah, '\u0627\u0644\u0646\u064A\u0627\u062A')[0],
    );
    expect(findMatch(fx.niyyahEnglish, 'Actions')).toEqual(findMatches(fx.niyyahEnglish, 'Actions')[0]);
  });

  test('null when there is none, or when the query folds to nothing', () => {
    expect(findMatch(fx.niyyah, '\u0642\u0631\u0637\u0627\u0633')).toBeNull();
    expect(findMatch(fx.kursi, '\u0642\u0631\u0637\u0627\u0633', 'uthmani')).toBeNull();
    expect(findMatch(fx.kursiEnglish, 'zzz')).toBeNull();
    expect(findMatch(fx.niyyah, '')).toBeNull();
    expect(findMatch(fx.kursi, ' ', 'uthmani')).toBeNull();
  });

  test('the Quran text: the marks after the last letter are part of the range, the next word is not', () => {
    const verse = fx.fatihah[1];
    const range = findMatch(verse, '\u0627\u0644\u0639\u0627\u0644\u0645\u064A\u0646', 'uthmani');
    expect(slice(verse, range)).toBe(verse.split(' ')[3]);
    expect(range!.end).toBe(verse.length);
    const first = findMatch(verse, '\u0627\u0644\u062D\u0645\u062F', 'uthmani');
    expect(slice(verse, first)).toBe(verse.split(' ')[0]);
  });

  test('a query with spaces around it is found all the same', () => {
    expect(findMatch(fx.kursi, '  \u0627\u0644\u062D\u064A \u0627\u0644\u0642\u064A\u0648\u0645\n', 'uthmani')).toEqual(
      findMatch(fx.kursi, '\u0627\u0644\u062D\u064A \u0627\u0644\u0642\u064A\u0648\u0645', 'uthmani'),
    );
    expect(findMatch(fx.niyyah, '  \u0628\u0627\u0644\u0646\u064A\u0627\u062A ')).toEqual(
      findMatch(fx.niyyah, '\u0628\u0627\u0644\u0646\u064A\u0627\u062A'),
    );
    expect(findMatch(fx.kursiEnglish, ' ever-living ')).toEqual(findMatch(fx.kursiEnglish, 'Ever-Living'));
  });
});

describe('findFirstOf', () => {
  test('the query that appears first in the text wins, whatever its place in the list', () => {
    const text = fx.niyyah;
    const amal = findMatch(text, '\u0627\u0644\u0627\u0639\u0645\u0627\u0644')!;
    const niyyat = findMatch(text, '\u0628\u0627\u0644\u0646\u064A\u0627\u062A')!;
    expect(amal.start).toBeLessThan(niyyat.start);
    expect(findFirstOf(text, ['\u0628\u0627\u0644\u0646\u064A\u0627\u062A', '\u0627\u0644\u0627\u0639\u0645\u0627\u0644'])).toEqual(amal);
    expect(findFirstOf(text, ['\u0627\u0644\u0627\u0639\u0645\u0627\u0644', '\u0628\u0627\u0644\u0646\u064A\u0627\u062A'])).toEqual(amal);
    expect(findFirstOf(text, ['\u0642\u0631\u0637\u0627\u0633', '\u0628\u0627\u0644\u0646\u064A\u0627\u062A'])).toEqual(niyyat);
  });

  test('two queries that start at the same place: the one listed first', () => {
    expect(findFirstOf('Actions are', ['act', 'actions'])).toEqual({ start: 0, end: 3 });
    expect(findFirstOf('Actions are', ['actions', 'act'])).toEqual({ start: 0, end: 7 });
  });

  test('empty queries are skipped; none found, or no query: null', () => {
    expect(findFirstOf('Actions are', ['', ' ', 'are'])).toEqual({ start: 8, end: 11 });
    expect(findFirstOf('Actions are', ['deeds'])).toBeNull();
    expect(findFirstOf('Actions are', [])).toBeNull();
    expect(findFirstOf(fx.niyyah, [''])).toBeNull();
  });

  test('the kind is Arabic as soon as one query has Arabic in it, and can be given', () => {
    expect(findFirstOf(fx.niyyah, ['zzz', '\u0627\u0644\u0646\u064A\u0627\u062A'])).toEqual(
      findMatch(fx.niyyah, '\u0628\u0627\u0644\u0646\u064A\u0627\u062A', 'arabic') &&
        findFirstOf(fx.niyyah, ['\u0627\u0644\u0646\u064A\u0627\u062A'], 'arabic'),
    );
    expect(
      findFirstOf(fx.kursi, ['\u0627\u0644\u0633\u0645\u0648\u0627\u062A', '\u0627\u0644\u0642\u064A\u0648\u0645'], 'uthmani'),
    ).toEqual(findMatch(fx.kursi, '\u0627\u0644\u0642\u064A\u0648\u0645', 'uthmani'));
    expect(findFirstOf(fx.kursiEnglish, ['EARTH', 'heavens'], 'latin')).toEqual(findMatch(fx.kursiEnglish, 'heavens'));
  });
});

describe('splitAtRange / markRanges', () => {
  test('splitAtRange: before, match, after', () => {
    expect(splitAtRange('In the name of Allah', { start: 15, end: 20 })).toEqual(['In the name of ', 'Allah', '']);
    expect(splitAtRange('abc', { start: 0, end: 1 })).toEqual(['', 'a', 'bc']);
    const range = findMatch(fx.niyyah, '\u0627\u0644\u0627\u0639\u0645\u0627\u0644')!;
    expect(splitAtRange(fx.niyyah, range).join('')).toBe(fx.niyyah);
  });

  test('markRanges: the pieces in order, empty ones left out', () => {
    expect(markRanges('The Night Prayer', [{ start: 4, end: 9 }])).toEqual([
      { text: 'The ', match: false },
      { text: 'Night', match: true },
      { text: ' Prayer', match: false },
    ]);
    expect(
      markRanges('abcd', [
        { start: 0, end: 2 },
        { start: 2, end: 4 },
      ]),
    ).toEqual([
      { text: 'ab', match: true },
      { text: 'cd', match: true },
    ]);
    expect(markRanges('abcd', [{ start: 1, end: 1 }])).toEqual([
      { text: 'a', match: false },
      { text: 'bcd', match: false },
    ]);
    expect(markRanges('abc', [])).toEqual([{ text: 'abc', match: false }]);
    expect(markRanges('', [])).toEqual([]);
  });

  test('the ranges are not changed', () => {
    const ranges = Object.freeze([Object.freeze({ start: 0, end: 1 })]);
    expect(markRanges('ab', ranges)).toHaveLength(2);
  });
});
