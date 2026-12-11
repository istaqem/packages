/**
 * Arabic text helpers (src/arabic.ts): stripping diacritics, folding text for search, telling the Uthmanic script
 * from ordinary Arabic, and splitting a text that mixes the two into runs.
 *
 * Arabic with diacritics is written as escapes, and the longer texts are in fixtures.json (escapes too): editors
 * reorder combining marks, and a reordered mark is a different string. The fixtures are copied by script from
 * Istaqem's adhkar and from the KFGQPC Uthmanic Hafs text.
 */
import { foldForSearch, isUthmani, stripTashkeel, uthmaniRuns, type UthmaniRun } from '../src';
import fx from './fixtures.json';

// ---------- diacritics and folding ----------

describe('stripTashkeel', () => {
  test('removes harakat, tanwin, shadda and sukun', () => {
    expect(stripTashkeel('\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u064E\u0651\u0647\u0650')).toBe('بسم الله');
    expect(stripTashkeel('\u0643\u0650\u062A\u064E\u0627\u0628\u064C')).toBe('كتاب');
    expect(stripTashkeel('\u0631\u064E\u062D\u0652\u0645\u064E\u0629\u064B')).toBe('رحمة');
  });

  test('removes the superscript (dagger) alef and Quranic annotation marks', () => {
    expect(stripTashkeel('\u0627\u0644\u0631\u064E\u0651\u062D\u0652\u0645\u064E\u0670\u0646\u0650')).toBe('الرحمن');
    expect(stripTashkeel('\u0631\u064E\u064A\u0652\u0628\u064E \u06DB \u0641\u0650\u064A\u0647\u0650 \u06DB')).toBe('ريب  فيه ');
    expect(stripTashkeel('\u0630\u064E\u0670\u0644\u0650\u0643\u064E')).toBe('ذلك');
  });

  test('keeps the letters, hamza carriers included, and Latin text', () => {
    expect(stripTashkeel('أإآٱءؤئةى')).toBe('أإآٱءؤئةى');
    expect(stripTashkeel('Allah 123')).toBe('Allah 123');
  });
});

describe('foldForSearch', () => {
  test('alef with hamza or madda matches bare alef (أ, إ, آ → ا)', () => {
    expect(foldForSearch('أذكار')).toBe('اذكار');
    expect(foldForSearch('إسلام')).toBe('اسلام');
    expect(foldForSearch('آمين')).toBe('امين');
  });

  test('alef wasla of the Quran script matches bare alef (ٱ → ا)', () => {
    // Searching a dhikr that quotes a verse: "الله" must find "ٱللَّهِ".
    expect(foldForSearch('وَلَذِكۡرُ ٱللَّهِ أَكۡبَرُۗ')).toBe('ولذكر الله اكبر');
    expect(foldForSearch('﴿وَلَذِكۡرُ ٱللَّهِ﴾').includes(foldForSearch('الله'))).toBe(true);
  });

  test('drops Arabic diacritics', () => {
    expect(
      foldForSearch(
        '\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F ' + '\u0627\u0644\u0635\u064E\u0651\u0628\u064E\u0627\u062D\u0650',
      ),
    ).toBe('اذكار الصباح');
  });

  test('lower-cases Latin text and removes accents', () => {
    expect(foldForSearch('ÉTÉ Prière')).toBe('ete priere');
    expect(foldForSearch('Ṣalāh')).toBe('salah');
  });

  test('a query folded the same way is found in a folded title', () => {
    expect(foldForSearch('أذكار المساء والصباح').includes(foldForSearch('اذكار'))).toBe(true);
    expect(foldForSearch('Prière du matin').includes(foldForSearch('PRIERE'))).toBe(true);
  });
});

describe('stripTashkeel: which characters go', () => {
  /** The ranges the function removes, as [first, last] code points. */
  const REMOVED: [number, number][] = [
    [0x0610, 0x061a], // honorific signs and small high letters
    [0x064b, 0x065f], // tanwin, harakat, shadda, sukun, maddah, hamza above and below, the open tanween forms
    [0x0670, 0x0670], // superscript (dagger) alif
    [0x06d6, 0x06dc], // pause signs
    [0x06df, 0x06e8], // small high and low Quranic marks, small waw and ya
    [0x06ea, 0x06ed], // more small marks
  ];
  const removed = (code: number) => REMOVED.some(([from, to]) => code >= from && code <= to);

  test('every character of the Arabic block is removed or kept as listed', () => {
    for (let code = 0x0600; code <= 0x06ff; code++) {
      const ch = String.fromCharCode(code);
      const hex = code.toString(16);
      expect([hex, stripTashkeel(`a${ch}b`)]).toEqual([hex, removed(code) ? 'ab' : `a${ch}b`]);
    }
  });

  test("the signs that stand between words stay: end of ayah, rub' al-hizb, sajdah", () => {
    expect(stripTashkeel('\u06DD\u06DE\u06E9')).toBe('\u06DD\u06DE\u06E9');
  });

  test('the tatweel, Arabic punctuation and both kinds of Arabic digits stay', () => {
    const text = '\u0640 \u060C\u061B\u061F \u0660\u0661\u0669 \u06F0\u06F9';
    expect(stripTashkeel(text)).toBe(text);
  });

  test('nothing outside the Arabic block is touched, Latin accents included', () => {
    const text = 'Ram\u0061\u0301dan caf\u00E9 \u0440\u0443\u0441\u0441\u043A\u0438\u0439 \n\t 123 \u2014';
    expect(stripTashkeel(text)).toBe(text);
  });

  test('a mark with no letter before it is removed all the same', () => {
    expect(stripTashkeel('\u064E')).toBe('');
    expect(stripTashkeel('\u064E\u0651\u0652')).toBe('');
    expect(stripTashkeel('')).toBe('');
  });

  test('stripping twice changes nothing more', () => {
    for (const text of [fx.rabbana, fx.tawakkul, fx.ikhlas]) {
      const once = stripTashkeel(text);
      expect(stripTashkeel(once)).toBe(once);
      expect(once.length).toBeLessThan(text.length);
    }
  });

  test('a verse in the Uthmanic script: only letters, spaces and the alif wasla are left', () => {
    // rabbana atina fi d-dunya hasanatan ... (al-Baqarah 201), 13 words.
    const bare = stripTashkeel(fx.rabbana);
    expect(bare).toMatch(/^[\u0621-\u064A\u0671 ]+$/);
    expect(bare.split(' ')).toHaveLength(fx.rabbana.split(' ').length);
    expect(bare.split(' ').slice(0, 4)).toEqual([
      '\u0631\u0628\u0646\u0627',
      '\u0621\u0627\u062A\u0646\u0627',
      '\u0641\u064A',
      '\u0671\u0644\u062F\u0646\u064A\u0627',
    ]);
  });
});

describe('foldForSearch: what folds and what does not', () => {
  test('a hamza on a waw or a ya reads as the waw or the ya', () => {
    expect(foldForSearch('\u0645\u0624\u0645\u0646')).toBe('\u0645\u0648\u0645\u0646'); // mu'min
    expect(foldForSearch('\u0628\u0626\u0631')).toBe('\u0628\u064A\u0631'); // bi'r
  });

  test('a lone hamza, the taa marbuta and the alif maqsura are kept', () => {
    for (const letter of ['\u0621', '\u0629', '\u0649']) expect(foldForSearch(letter)).toBe(letter);
  });

  test('a letter typed as letter + combining sign folds like the single character', () => {
    // alif + hamza above (U+0654), alif + maddah (U+0653), e + acute (U+0301)
    expect(foldForSearch('\u0627\u0654')).toBe('\u0627');
    expect(foldForSearch('\u0627\u0653')).toBe('\u0627');
    expect(foldForSearch('e\u0301te\u0301')).toBe(foldForSearch('\u00E9t\u00E9'));
  });

  test('Spanish, French and Russian words match without their signs', () => {
    expect(foldForSearch('Ramad\u00E1n')).toBe('ramadan');
    expect(foldForSearch('Sha\u2019b\u00E1n')).toBe('sha\u2019ban');
    expect(foldForSearch('No\u00EBl \u00C7a')).toBe('noel ca');
    // Russian short i and yo decompose too: they match i and ye.
    expect(foldForSearch('\u0420\u0430\u0431\u0438 \u0430\u0441-\u0441\u0430\u043D\u0438')).toBe(
      '\u0440\u0430\u0431\u0438 \u0430\u0441-\u0441\u0430\u043D\u0438',
    );
    expect(foldForSearch('\u0419\u0401')).toBe('\u0438\u0435');
  });

  test('letters that Unicode does not decompose stay: German sharp s, Danish o with stroke', () => {
    expect(foldForSearch('Stra\u00DFe')).toBe('stra\u00DFe');
    expect(foldForSearch('\u00D8re')).toBe('\u00F8re');
  });

  test('digits, punctuation and spaces are untouched', () => {
    expect(foldForSearch('  2:255, (Ayat al-Kursi)!  ')).toBe('  2:255, (ayat al-kursi)!  ');
    expect(foldForSearch('')).toBe('');
  });

  test('folding twice changes nothing more', () => {
    const texts = [fx.rabbana, fx.tawakkul, 'Pri\u00E8re du MATIN', '\u0623\u064E\u0630\u0652\u0643\u064E\u0627\u0631\u064F'];
    for (const text of texts) {
      const once = foldForSearch(text);
      expect(foldForSearch(once)).toBe(once);
    }
  });

  test('a query typed without diacritics finds a word of the Quran text', () => {
    // "atina" typed with a plain alif finds the word written hamza + alif in the Uthmanic script.
    expect(foldForSearch(fx.rabbana)).toContain(foldForSearch('\u0627\u062A\u0646\u0627'));
    // "akhira": the Uthmanic text writes alif + small high hamza + maddah; a keyboard gives alif-maddah.
    expect(foldForSearch(fx.rabbana)).toContain(foldForSearch('\u0622\u062E\u0631\u0629'));
  });

  test('the alif wasla folds to alif: al-akhira typed with a plain alif finds the Quran spelling', () => {
    expect(foldForSearch(fx.rabbana)).toContain(foldForSearch('\u0627\u0644\u0622\u062E\u0631\u0629'));
    expect(foldForSearch(fx.rabbana)).not.toContain('\u0671');
  });
});

// ---------- Uthmanic script ----------

/** Words taken from the fixtures, each checked below for the mark that makes it what it is. */
const PROSE_WORD = fx.tawakkul.split(' ')[1]; // anta, with the ordinary sukun (U+0652) on its noon
const PLAIN_WORD = fx.rabbana.split(' ')[2]; // fi: no sukun and no Uthmanic mark, at home in both scripts
const UTHMANI_WORD = fx.rabbana.split(' ')[3]; // ad-dunya, with alif wasla and the Uthmanic sukun (U+06E1)
/** A short verse with no punctuation in it: rabbi nsurni 'ala l-qawmi l-mufsidin (al-'Ankabut 30). */
const VERSE = fx.twoVerses.split('"')[0];

const join = (runs: UthmaniRun[]) => runs.map((r) => r.text).join('');
const mushaf = (runs: UthmaniRun[]) => runs.filter((r) => r.mushaf).map((r) => r.text);
const prose = (runs: UthmaniRun[]) => runs.filter((r) => !r.mushaf).map((r) => r.text);
const kinds = (runs: UthmaniRun[]) => runs.map((r) => (r.mushaf ? 'M' : 'p')).join('');

describe('the fixtures are what the tests take them for', () => {
  test('the three words', () => {
    expect(PROSE_WORD).toBe('\u0623\u064E\u0646\u0652\u062A\u064E');
    expect(PLAIN_WORD).toBe('\u0641\u0650\u064A');
    expect(UTHMANI_WORD).toBe('\u0671\u0644\u062F\u0651\u064F\u0646\u06E1\u064A\u064E\u0627');
  });

  test('the short verse is five words of the Uthmanic script', () => {
    expect(VERSE.split(' ')).toHaveLength(5);
    expect(VERSE).toContain('\u06E1');
    expect(VERSE).not.toMatch(/["\u060C\n]/);
  });

  test('the file is plain ASCII: every Arabic character is an escape', () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports -- read as text, to see the bytes
    const raw: string = require('node:fs').readFileSync(require('node:path').join(__dirname, 'fixtures.json'), 'utf8');
    expect(raw).toMatch(/^[\x00-\x7F]+$/);
  });
});

describe('isUthmani', () => {
  test('the Quran text is, ordinary vocalised Arabic is not', () => {
    expect(isUthmani(fx.rabbana)).toBe(true);
    expect(isUthmani(VERSE)).toBe(true);
    expect(isUthmani(UTHMANI_WORD)).toBe(true);
    // The same words as fx.rabbana begins with, in the ordinary script: rabbana atina fi d-dunya hasanatan.
    expect(
      isUthmani(
        '\u0631\u064E\u0628\u0651\u064E\u0646\u064E\u0627 ' +
          '\u0622\u062A\u0650\u0646\u064E\u0627 ' +
          '\u0641\u0650\u064A \u0627\u0644\u062F\u0651\u064F\u0646\u0652\u064A\u064E\u0627 ' +
          '\u062D\u064E\u0633\u064E\u0646\u064E\u0629\u064B',
      ),
    ).toBe(false);
    expect(isUthmani(PROSE_WORD)).toBe(false);
  });

  test('a text that quotes a verse is, as soon as one word of it has the Uthmanic sukun', () => {
    expect(isUthmani(fx.tawakkul)).toBe(true);
    expect(isUthmani(fx.tawakkul.split(' ').slice(0, 20).join(' '))).toBe(false);
  });

  test('text without Arabic, and the empty string, are not', () => {
    expect(isUthmani('')).toBe(false);
    expect(isUthmani('In the name of Allah')).toBe(false);
    expect(isUthmani('123 \u060C !')).toBe(false);
  });

  test('a verse with no sukun in it is not recognised on its own (Allahu s-samad)', () => {
    expect(fx.surah112[1]).toContain('\u0671');
    expect(isUthmani(fx.surah112[1])).toBe(false);
  });
});

describe('uthmaniRuns', () => {
  test('ordinary Arabic, Latin text and the empty string are one prose run', () => {
    const plain = fx.tawakkul.split(' ').slice(0, 20).join(' ');
    expect(uthmaniRuns(plain)).toEqual([{ text: plain, mushaf: false }]);
    expect(uthmaniRuns('Glory be to Allah.')).toEqual([{ text: 'Glory be to Allah.', mushaf: false }]);
    expect(uthmaniRuns('')).toEqual([{ text: '', mushaf: false }]);
  });

  test('a verse on its own is one mushaf run', () => {
    expect(uthmaniRuns(fx.rabbana)).toEqual([{ text: fx.rabbana, mushaf: true }]);
    expect(uthmaniRuns(VERSE)).toEqual([{ text: VERSE, mushaf: true }]);
    expect(uthmaniRuns(UTHMANI_WORD)).toEqual([{ text: UTHMANI_WORD, mushaf: true }]);
  });

  test.each(['ikhlas', 'falaq', 'tawakkul', 'rabbana', 'twoVerses'] as const)(
    '%s: the runs join back to the text, alternate, and no mushaf run has punctuation or a space at its edge',
    (name) => {
      const runs = uthmaniRuns(fx[name]);
      expect(join(runs)).toBe(fx[name]);
      expect(kinds(runs)).not.toMatch(/MM|pp/);
      for (const run of runs) expect(run.text).not.toBe('');
      for (const text of mushaf(runs)) {
        expect(text).not.toMatch(/[\u060C\u061B\u061F,.:;!?()"\u00AB\u00BB\uFD3E\uFD3F\n\d\u0660-\u0669]/);
        expect(text).toBe(text.trim());
      }
    },
  );

  describe("a supplication that quotes a verse (fx.tawakkul: Allahumma anta rabbi ... a'lamu, at-Talaq 12)", () => {
    const runs = uthmaniRuns(fx.tawakkul);

    test('three runs: prose, the verse, prose', () => {
      expect(kinds(runs)).toBe('pMp');
    });

    test("the verse run is the 13 words quoted from at-Talaq 12, anna llaha ... 'ilma", () => {
      const words = runs[1].text.split(' ');
      expect(words).toHaveLength(13);
      expect(words[0]).toBe('\u0623\u064E\u0646\u0651\u064E');
      expect(words[1]).toBe('\u0671\u0644\u0644\u0651\u064E\u0647\u064E');
      expect(stripTashkeel(words[12])).toBe('\u0639\u0644\u0645\u0627');
    });

    test('the prose before it ends with its last word and a space; the prose after begins with the comma', () => {
      expect(runs[0].text.endsWith('\u0623\u064E\u0639\u0652\u0644\u064E\u0645\u064F ')).toBe(true);
      expect(runs[2].text.startsWith('\u060C ')).toBe(true);
    });

    test('every comma of the supplication is in a prose run', () => {
      const commas = (text: string) => text.split('\u060C').length - 1;
      expect(commas(fx.tawakkul)).toBe(9);
      expect(prose(runs).reduce((n, text) => n + commas(text), 0)).toBe(9);
    });
  });

  describe('a card that is only verses with their numbers', () => {
    test('al-Ikhlas: each verse is a mushaf run, each number with its brackets a prose run', () => {
      const runs = uthmaniRuns(fx.ikhlas);
      expect(kinds(runs)).toBe('MpMpMpMp');
      expect(mushaf(runs)).toEqual(fx.surah112);
      // A no-break space keeps each number on the line of its verse.
      expect(prose(runs)).toEqual([
        '\u00A0\uFD3F\u0661\uFD3E ',
        '\u00A0\uFD3F\u0662\uFD3E ',
        '\u00A0\uFD3F\u0663\uFD3E ',
        '\u00A0\uFD3F\u0664\uFD3E',
      ]);
    });

    test('al-Falaq: a verse without any Uthmanic mark of its own (min sharri ma khalaq) is a verse too', () => {
      const runs = uthmaniRuns(fx.falaq);
      expect(fx.surah113[1]).not.toMatch(/[\u0671\u06D6-\u06ED]/);
      expect(mushaf(runs)).toEqual(fx.surah113);
      expect(prose(runs)).toHaveLength(5);
    });

    test('Western digits in the brackets are prose as well', () => {
      const runs = uthmaniRuns(`${VERSE} \uFD3F1\uFD3E ${fx.rabbana} \uFD3F2\uFD3E`);
      expect(runs).toEqual([
        { text: VERSE, mushaf: true },
        { text: ' \uFD3F1\uFD3E ', mushaf: false },
        { text: fx.rabbana, mushaf: true },
        { text: ' \uFD3F2\uFD3E', mushaf: false },
      ]);
    });

    test('with one comma or one prose word in the text, it is no longer read as verses only', () => {
      const unmarked = fx.surah113[1];
      // Verses only: the unmarked verse is taken for Quran.
      expect(mushaf(uthmaniRuns(`${VERSE} \uFD3F\u0661\uFD3E ${unmarked}`))).toEqual([VERSE, unmarked]);
      // A comma between them: each clause is judged on its own marks, and the unmarked one has none.
      expect(mushaf(uthmaniRuns(`${VERSE}\u060C ${unmarked}`))).toEqual([VERSE]);
      // A prose word anywhere does the same.
      const numbered = `${VERSE} \uFD3F\u0661\uFD3E ${unmarked} \uFD3F\u0662\uFD3E ${PROSE_WORD}`;
      expect(mushaf(uthmaniRuns(numbered))).toEqual([VERSE]);
    });
  });

  describe('two verses in quotation marks on two lines (fx.twoVerses)', () => {
    test('the quotation marks and the line break between them are one prose run', () => {
      const runs = uthmaniRuns(fx.twoVerses);
      expect(runs).toHaveLength(3);
      expect(runs[0]).toEqual({ text: VERSE, mushaf: true });
      expect(runs[1]).toEqual({ text: '"\n"', mushaf: false });
      expect(runs[2].mushaf).toBe(true);
    });
  });

  describe('words inside one clause', () => {
    test('prose words before and after a verse stay prose, and the spaces next to them too', () => {
      const text = `${PROSE_WORD} ${VERSE} ${PROSE_WORD}`;
      expect(uthmaniRuns(text)).toEqual([
        { text: `${PROSE_WORD} `, mushaf: false },
        { text: VERSE, mushaf: true },
        { text: ` ${PROSE_WORD}`, mushaf: false },
      ]);
    });

    test('an unmarked word next to an Uthmanic word goes with it (fi d-dunya)', () => {
      const text = `${PROSE_WORD} ${PLAIN_WORD} ${UTHMANI_WORD} ${PLAIN_WORD} ${PROSE_WORD}`;
      expect(uthmaniRuns(text)).toEqual([
        { text: `${PROSE_WORD} `, mushaf: false },
        { text: `${PLAIN_WORD} ${UTHMANI_WORD} ${PLAIN_WORD}`, mushaf: true },
        { text: ` ${PROSE_WORD}`, mushaf: false },
      ]);
    });

    test('an unmarked word between two prose words stays prose', () => {
      const text = `${UTHMANI_WORD} ${PROSE_WORD} ${PLAIN_WORD} ${PROSE_WORD}`;
      expect(uthmaniRuns(text)).toEqual([
        { text: UTHMANI_WORD, mushaf: true },
        { text: ` ${PROSE_WORD} ${PLAIN_WORD} ${PROSE_WORD}`, mushaf: false },
      ]);
    });

    test('a prose word in the middle splits the verse in two runs', () => {
      const text = `${UTHMANI_WORD} ${PROSE_WORD} ${UTHMANI_WORD}`;
      expect(uthmaniRuns(text)).toEqual([
        { text: UTHMANI_WORD, mushaf: true },
        { text: ` ${PROSE_WORD} `, mushaf: false },
        { text: UTHMANI_WORD, mushaf: true },
      ]);
    });

    test('Latin words are prose: a translation or a reference next to the verse', () => {
      expect(uthmaniRuns(`Quran ${VERSE} Amin`)).toEqual([
        { text: 'Quran ', mushaf: false },
        { text: VERSE, mushaf: true },
        { text: ' Amin', mushaf: false },
      ]);
    });

    test('several spaces and a tab between words are kept as they are', () => {
      const text = `${PROSE_WORD}  \t${UTHMANI_WORD}   ${PROSE_WORD}`;
      const runs = uthmaniRuns(text);
      expect(join(runs)).toBe(text);
      expect(mushaf(runs)).toEqual([UTHMANI_WORD]);
    });
  });

  describe('clauses', () => {
    test('a clause without an Uthmanic mark is prose, even with no prose word in it', () => {
      const text = `${PLAIN_WORD}\u060C ${VERSE}`;
      expect(uthmaniRuns(text)).toEqual([
        { text: `${PLAIN_WORD}\u060C `, mushaf: false },
        { text: VERSE, mushaf: true },
      ]);
    });

    test.each([
      ['an Arabic comma', '\u060C'],
      ['an Arabic semicolon', '\u061B'],
      ['an Arabic question mark', '\u061F'],
      ['a comma', ','],
      ['a full stop', '.'],
      ['a colon', ':'],
      ['a semicolon', ';'],
      ['an exclamation mark', '!'],
      ['a question mark', '?'],
      ['an asterisk', '*'],
      ['a line break', '\n'],
      ['a closing guillemet', '\u00BB'],
      ['a closing bracket', ')'],
    ])('%s after a verse is prose, with the space that follows it', (_name, sign) => {
      expect(uthmaniRuns(`${VERSE}${sign} ${PROSE_WORD}`)).toEqual([
        { text: VERSE, mushaf: true },
        { text: `${sign} ${PROSE_WORD}`, mushaf: false },
      ]);
    });

    test.each([
      ['guillemets', '\u00AB', '\u00BB'],
      ['ornate brackets', '\uFD3F', '\uFD3E'],
      ['round brackets', '(', ')'],
      ['straight quotes', '"', '"'],
      ['curly quotes', '\u201C', '\u201D'],
    ])('a verse in %s: the signs are prose, the verse is not', (_name, open, close) => {
      expect(uthmaniRuns(`${PROSE_WORD}: ${open}${VERSE}${close}.`)).toEqual([
        { text: `${PROSE_WORD}: ${open}`, mushaf: false },
        { text: VERSE, mushaf: true },
        { text: `${close}.`, mushaf: false },
      ]);
    });

    test('a pause sign inside a verse does not end the run', () => {
      // 30300 in the app: ... 'ilmun (small high sad-lam-ya) wa-illa taghfir li ...
      const withPause = `${UTHMANI_WORD}\u06D6 ${UTHMANI_WORD}`;
      expect(uthmaniRuns(`${PROSE_WORD}\u060C ${withPause}`)).toEqual([
        { text: `${PROSE_WORD}\u060C `, mushaf: false },
        { text: withPause, mushaf: true },
      ]);
    });
  });

  test('spaces around a card of verses only are part of the verse run', () => {
    // In the mixed case the spaces at the edges of a run go to prose; a text of verses only is taken clause by
    // clause.
    expect(uthmaniRuns(` ${VERSE} `)).toEqual([{ text: ` ${VERSE} `, mushaf: true }]);
  });
});
