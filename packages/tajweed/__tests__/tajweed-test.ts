/**
 * Tajweed colouring, checked on verses copied from the King Fahd Complex Uthmanic Hafs text (v18).
 *
 * - verses.json holds the verses and muqattaat.json the opening letters of the 30 verses that have them, both
 *   written as escapes: an editor that reorders or normalises combining marks would change what is tested.
 * - support/expected.ts says, verse by verse, which letters must be coloured and why.
 * - No Arabic is typed in this file: letters are built from their code points.
 * - Made-up input is used only where the Quran never takes a branch of the code, and the test says so.
 */
import { clustersOf, TAJWEED_RULES, tajweedRules, tajweedSpans, type TajweedRule } from '../src';
import MUQATTAAT from './muqattaat.json';
import { entry, EXPECTED, LETTER_NAMES } from './support/expected';
import VERSES from './verses.json';

const verses: Record<string, string> = VERSES;
const openings: Record<string, string> = MUQATTAAT;
const REFS = Object.keys(verses);

const HAMZA_ALIF = 0x623;
const ALIF = 0x627;
const BA = 0x628;
const RAA = 0x631;
const SIN = 0x633;
const TATWEEL = 0x640;
const KAF = 0x643;
const LAM = 0x644;
const MIM = 0x645;
const HA = 0x647;
const WASL = 0x671;
const FATHA = 0x64e;
const KASRA = 0x650;
const SHADDA = 0x651;
const MADDAH = 0x653;
const HAMZA_ABOVE = 0x654;
const PAUSE_JIM = 0x6da;
const SUKUN = 0x6e1;
const RUB_AL_HIZB = 0x6de;
const SAJDAH = 0x6e9;

const u = (...codes: number[]) => String.fromCodePoint(...codes);
const codesOf = (text: string) => [...text].map((ch) => ch.codePointAt(0) ?? 0);
const NBSP = u(0xa0);

const isLetter = (base: string) => {
  const code = base.codePointAt(0) ?? 0;
  return (code >= 0x621 && code <= 0x64a) || code === WASL;
};

const refOf = (ref: string): [number, number] => {
  const [surah, ayah] = ref.split(':').map(Number);
  return [surah, ayah];
};

/** A verse of the fixture, whole, or only its first `words` words: the reading then stops there. */
function verse(ref: string, words = 0): string {
  const text = verses[ref];
  if (text === undefined) throw new Error(`${ref} is not in verses.json`);
  let seen = 0;
  for (let i = 0; words && i < text.length; i++) {
    if ((text[i] === ' ' || text[i] === NBSP) && ++seen === words) return text.slice(0, i);
  }
  return text;
}

/** Every coloured letter of a text, word by word, written the way support/expected.ts writes it. */
function colouredIn(surah: number, ayah: number, text: string): Record<number, string> {
  const { clusters, rules } = tajweedRules(surah, ayah, text);
  const out: Record<number, string> = {};
  clusters.forEach((c, i) => {
    const rule = rules[i];
    if (!rule) return;
    const one = entry(c.pos, c.base, rule);
    out[c.word] = out[c.word] ? `${out[c.word]} ${one}` : one;
  });
  return out;
}

const coloured = (ref: string, words = 0) => colouredIn(...refOf(ref), verse(ref, words));

/** The rules of a made-up text, one per letter. Surah 1 has no opening letters. */
const rulesOf = (text: string) => tajweedRules(1, 1, text).rules;

describe('the fixture', () => {
  test('is written as escapes only', () => {
    // Jest has already parsed the files, so read them again as text.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { readFileSync } = require('node:fs') as typeof import('node:fs');
    for (const file of ['verses.json', 'muqattaat.json']) {
      const raw = readFileSync(`${__dirname}/${file}`, 'utf8');
      expect([...raw].filter((ch) => ch > '~')).toEqual([]);
    }
  });

  test('every verse of the table is in it, and every word of it is Quran text in the KFGQPC encoding', () => {
    for (const row of EXPECTED) expect(verses[row.ref]).toBeDefined();
    for (const text of [...Object.values(verses), ...Object.values(openings)]) {
      // Arabic letters and marks, spaces, and nothing a keyboard would type.
      const arabic = (code: number) => code >= 0x610 && code <= 0x6ed;
      expect(codesOf(text).filter((code) => code !== 0x20 && code !== 0xa0 && !arabic(code))).toEqual([]);
    }
  });
});

describe('TAJWEED_RULES', () => {
  const ALL: TajweedRule[] = ['ghunnah', 'maddJaiz', 'maddLazim', 'maddWajib', 'qalqalah', 'silent', 'tafkhim'];

  test('lists the seven rules, each once', () => {
    expect([...TAJWEED_RULES].sort()).toEqual(ALL);
  });

  test('the fixture shows every one of them', () => {
    const shown = new Set<string>();
    for (const row of EXPECTED) {
      for (const letters of Object.values(row.coloured)) {
        for (const one of letters.split(' ')) shown.add(one.split('=')[1]);
      }
    }
    expect([...shown].sort()).toEqual(ALL);
  });
});

describe('clustersOf', () => {
  test('groups each letter with the marks written after it, and counts words and letters from 0', () => {
    // bismi, then the hamzat al-wasl that opens the second word.
    expect(clustersOf(verse('1:1')).slice(0, 4)).toEqual([
      { base: u(BA), marks: u(KASRA), start: 0, end: 2, word: 0, pos: 0 },
      { base: u(SIN), marks: u(SUKUN), start: 2, end: 4, word: 0, pos: 1 },
      { base: u(MIM), marks: u(KASRA), start: 4, end: 6, word: 0, pos: 2 },
      { base: u(WASL), marks: '', start: 7, end: 8, word: 1, pos: 0 },
    ]);
  });

  test.each(REFS)('%s: the clusters cover the verse in order, with one space between words', (ref) => {
    const text = verses[ref];
    const clusters = clustersOf(text);
    let rebuilt = '';
    clusters.forEach((c, i) => {
      const prev = clusters[i - 1];
      const gap = text.slice(prev ? prev.end : 0, c.start);
      expect(['', ' ', NBSP]).toContain(gap);
      expect(prev === undefined && gap !== '').toBe(false);
      expect(c.word).toBe(prev ? prev.word + (gap ? 1 : 0) : 0);
      expect(c.pos).toBe(prev && !gap ? prev.pos + 1 : 0);
      expect(text.slice(c.start, c.end)).toBe(c.base + c.marks);
      expect([...c.base]).toHaveLength(1);
      rebuilt += gap + c.base + c.marks;
    });
    expect(rebuilt).toBe(text);
  });

  test('a tatweel that only carries a vowel stays with the letter before it', () => {
    // kalla: kaf, tatweel with the fatha, lam.
    const [kaf, lam] = clustersOf(verse('75:11'));
    expect(kaf).toEqual({ base: u(KAF), marks: u(TATWEEL, FATHA), start: 0, end: 3, word: 0, pos: 0 });
    expect(lam).toMatchObject({ base: u(LAM), start: 3, pos: 1 });
  });

  test('a tatweel that seats a hamza is a letter of its own', () => {
    // ma-aba: mim, tatweel with hamza and fatha, alif.
    const word = clustersOf(verse('78:22')).filter((c) => c.word === 1);
    expect(word.slice(0, 3)).toEqual([
      { base: u(MIM), marks: u(FATHA), start: 14, end: 16, word: 1, pos: 0 },
      { base: u(TATWEEL), marks: u(HAMZA_ABOVE, FATHA), start: 16, end: 19, word: 1, pos: 1 },
      { base: u(ALIF), marks: '', start: 19, end: 20, word: 1, pos: 2 },
    ]);
  });

  test("the rub' al-hizb sign is a word of its own, set off by a no-break space", () => {
    const text = verse('70:19');
    expect(text[1]).toBe(NBSP);
    const [sign, first] = clustersOf(text);
    expect(sign).toEqual({ base: u(RUB_AL_HIZB), marks: '', start: 0, end: 1, word: 0, pos: 0 });
    expect(first).toMatchObject({ start: 2, word: 1, pos: 0 });
  });

  test('the sajdah sign is not a mark: it comes last in the last word', () => {
    for (const ref of ['53:62', '96:19']) {
      const clusters = clustersOf(verse(ref));
      const [letter, sign] = clusters.slice(-2);
      expect(sign).toMatchObject({ base: u(SAJDAH), marks: '', word: letter.word, pos: letter.pos + 1 });
    }
  });

  test('a mark with no letter right before it stands alone', () => {
    // Other Quran texts set the pause signs apart with a space; this one never does.
    const apart = u(BA, FATHA) + ' ' + u(PAUSE_JIM) + ' ' + u(BA, FATHA);
    expect(clustersOf(apart).map((c) => [c.base, c.word, c.pos])).toEqual([
      [u(BA), 0, 0],
      [u(PAUSE_JIM), 1, 0],
      [u(BA), 2, 0],
    ]);
    expect(clustersOf(u(FATHA, BA))).toEqual([
      { base: u(FATHA), marks: '', start: 0, end: 1, word: 0, pos: 0 },
      { base: u(BA), marks: '', start: 1, end: 2, word: 0, pos: 1 },
    ]);
    expect(clustersOf(u(TATWEEL, FATHA))).toEqual([{ base: u(TATWEEL), marks: u(FATHA), start: 0, end: 2, word: 0, pos: 0 }]);
  });

  test('an empty text has no clusters, and text in another script is one cluster per character', () => {
    expect(clustersOf('')).toEqual([]);
    expect(clustersOf('ab c').map((c) => [c.base, c.word, c.pos])).toEqual([
      ['a', 0, 0],
      ['b', 0, 1],
      ['c', 1, 0],
    ]);
  });
});

describe('tajweedRules, verse by verse', () => {
  test.each(EXPECTED)('$ref $reads: $shows', (row) => {
    expect(coloured(row.ref, row.words)).toEqual(row.coloured);
  });

  test('the letter names used by the table are all different', () => {
    const names = Object.values(LETTER_NAMES);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe('tajweedRules and tajweedSpans on every verse of the fixture', () => {
  test.each(REFS)('%s: one rule per cluster, only letters are coloured, and the spans say the same', (ref) => {
    const [surah, ayah] = refOf(ref);
    const text = verses[ref];
    const { clusters, rules } = tajweedRules(surah, ayah, text);
    expect(clusters).toEqual(clustersOf(text));
    expect(rules).toHaveLength(clusters.length);
    clusters.forEach((c, i) => {
      if (rules[i] !== null) expect(TAJWEED_RULES).toContain(rules[i]);
      if (!isLetter(c.base)) expect(rules[i]).toBeNull();
    });

    const spans = tajweedSpans(surah, ayah, text);
    expect(spans.map((span) => span.text).join('')).toBe(text);
    const ruleAt: (TajweedRule | null)[] = [];
    spans.forEach((span, i) => {
      expect(span.text).not.toBe('');
      if (i > 0) expect(span.rule).not.toBe(spans[i - 1].rule);
      for (let k = 0; k < span.text.length; k++) ruleAt.push(span.rule);
    });
    // A letter is never split from its marks, and it sits in a span of its own rule.
    clusters.forEach((c, i) => {
      expect(new Set(ruleAt.slice(c.start, c.end))).toEqual(new Set([rules[i]]));
    });
  });
});

describe("muqatta'at, the letters that open 29 surahs", () => {
  /** The letters read with six counts, which are the ones that carry a maddah. */
  const LONG: Record<string, string> = {
    '2:1': 'lam mim', // alif lam mim
    '3:1': 'lam mim',
    '7:1': 'lam mim sad', // alif lam mim sad
    '10:1': 'lam', // alif lam ra: the ra has two counts
    '11:1': 'lam',
    '12:1': 'lam',
    '13:1': 'lam mim', // alif lam mim ra
    '14:1': 'lam',
    '15:1': 'lam',
    '19:1': 'kaf ayn sad', // kaf ha ya 'ayn sad
    '20:1': '', // ta ha
    '26:1': 'sin mim', // ta sin mim
    '27:1': 'sin', // ta sin
    '28:1': 'sin mim',
    '29:1': 'lam mim',
    '30:1': 'lam mim',
    '31:1': 'lam mim',
    '32:1': 'lam mim',
    '36:1': 'sin', // ya sin
    '38:1': 'sad',
    '40:1': 'mim', // ha mim
    '41:1': 'mim',
    '42:1': 'mim',
    '42:2': 'ayn sin qaf',
    '43:1': 'mim',
    '44:1': 'mim',
    '45:1': 'mim',
    '46:1': 'mim',
    '50:1': 'qaf',
    '68:1': 'noon',
  };

  test('the fixture has the 30 verses', () => {
    expect(Object.keys(openings)).toEqual(Object.keys(LONG));
  });

  test.each(Object.keys(LONG))('%s: only the letters read with six counts are coloured, as madd lazim', (ref) => {
    const { clusters, rules } = tajweedRules(...refOf(ref), openings[ref]);
    const long = clusters.filter((_, i) => rules[i] === 'maddLazim');
    expect(long.map((c) => LETTER_NAMES[c.base.codePointAt(0) ?? 0]).join(' ')).toBe(LONG[ref]);
    expect(long).toEqual(clusters.filter((c) => c.marks.includes(u(MADDAH))));
    expect(rules.filter((rule) => rule !== null && rule !== 'maddLazim')).toEqual([]);
  });

  test('the surah and ayah decide: under another reference the same letters are taken for a word', () => {
    // ta ha: two letters with no mark. As ayah 2 they would be two letters that are not read.
    expect(tajweedRules(20, 1, openings['20:1']).rules).toEqual([null, null]);
    expect(tajweedRules(20, 2, openings['20:1']).rules).toEqual(['silent', 'silent']);
    // alif lam mim: the six counts are lost.
    expect(tajweedRules(2, 1, openings['2:1']).rules).toEqual([null, 'maddLazim', 'maddLazim']);
    expect(tajweedRules(2, 2, openings['2:1']).rules).not.toContain('maddLazim');
    // Surah 42 has two such verses and no third; surah 1 has none.
    expect(tajweedRules(42, 2, openings['42:2']).rules).toEqual(['maddLazim', 'maddLazim', 'maddLazim']);
    expect(tajweedRules(42, 3, openings['42:2']).rules).not.toContain('maddLazim');
    expect(tajweedRules(1, 1, openings['42:2']).rules).not.toContain('maddLazim');
  });
});

describe('where the reading stops', () => {
  test('a letter of qalqalah that carries a vowel is coloured only when the reading stops on it', () => {
    // la a'budu ma ta'budun: the dal of a'budu has a damma.
    expect(coloured('109:2')[1]).toBeUndefined();
    expect(coloured('109:2', 2)).toEqual({ 0: '1:alif=maddJaiz', 1: '3:dal=qalqalah' });
  });

  test('a noon or a mim with no mark, when the reading stops on it, has nothing to merge into', () => {
    // min (nutfatin) and fa-idha hum (bi-s-sahirah), cut before the word they lean on.
    expect(coloured('53:46')[0]).toBe('1:noon=silent');
    expect(coloured('53:46', 1)).toEqual({});
    expect(coloured('79:14')[1]).toBe('1:mim=ghunnah');
    expect(coloured('79:14', 2)).toEqual({});
  });

  test('the sajdah sign after the last word is no letter: the letter before it is still the last one', () => {
    // 38:24 ends on wa-anab and the sign: the ba, with its fatha, is a qalqalah only because the reading stops.
    const all = coloured('38:24');
    expect(all[31]).toBe('4:ba=qalqalah');
    expect(
      Object.keys(all)
        .map(Number)
        .every((word) => word <= 31),
    ).toBe(true);
  });

  test('a verse number added after the verse changes nothing', () => {
    // In ornate brackets after a no-break space, as apps often append it.
    const number = NBSP + u(0xfd3f, 0x663, 0x664, 0xfd3e);
    // 112:1 ahad: the dal is still at the stop. 78:34 dihaqa: the qaf's tanween still has nothing to merge into.
    for (const ref of ['112:1', '78:34']) {
      const text = verse(ref);
      const plain = tajweedRules(...refOf(ref), text).rules;
      const { clusters, rules } = tajweedRules(...refOf(ref), text + number);
      expect(rules).toEqual([...plain, null, null, null, null]);
      expect(clusters[clusters.length - 1]).toMatchObject({ base: u(0xfd3e), pos: 3 });
    }
  });

  test('a text with no letter at all is plain', () => {
    expect(rulesOf(u(RUB_AL_HIZB))).toEqual([null]);
    expect(tajweedRules(1, 1, '')).toEqual({ clusters: [], rules: [] });
  });
});

/**
 * Letters where the function and a reciter who stops at the end of the verse disagree. The colours are pinned as
 * they are today, so that a change shows up here and in the README, which lists the same limits.
 */
describe('known limits', () => {
  const lastLetterRule = (ref: string) => {
    const { clusters, rules } = tajweedRules(...refOf(ref), verse(ref));
    let last = clusters.length - 1;
    while (!isLetter(clusters[last].base)) last--;
    return `${LETTER_NAMES[clusters[last].base.codePointAt(0) ?? 0]}=${rules[last]}`;
  };

  test('a verse that ends on a small mim (iqlab into the next verse) keeps the ghunnah colour', () => {
    // 112:4 ahadun, 111:5 masadin: the dal would be a qalqalah at a stop. 101:11 hamiyatun: plain at a stop.
    expect(lastLetterRule('112:4')).toBe('dal=ghunnah');
    expect(lastLetterRule('111:5')).toBe('dal=ghunnah');
    expect(lastLetterRule('101:11')).toBe('ta-marbuta=ghunnah');
    // A dal with ordinary tanween at the end of a verse is a qalqalah.
    expect(lastLetterRule('112:1')).toBe('dal=qalqalah');
  });

  test('a verse that ends on a ba with no mark shows it as not read, though a stop gives it a qalqalah', () => {
    // 94:8 fa-rghab, 96:19 wa-qtarib: the text leaves the ba bare.
    expect(lastLetterRule('94:8')).toBe('ba=silent');
    expect(lastLetterRule('96:19')).toBe('ba=silent');
  });

  test('a raa whose open tanween is merged without ghunnah, or ends the verse, is left plain, not heavy', () => {
    // 2:192 ghafurun rahim and 97:3 khayrun min: damma on the raa, heavy when read on.
    expect(coloured('2:192')[4]).toBeUndefined();
    expect(coloured('2:192')[5]).toBe('0:raa=tafkhim');
    expect(coloured('97:3')[2]).toBeUndefined();
    // 37:2 zajran ends the verse on an open fathatan and its alif: its raa is as heavy as that of mahdhuran
    // (17:20, stacked fathatan), which is coloured.
    expect(coloured('37:2')[1]).toBe('1:jim=qalqalah');
    expect(coloured('17:20')[11]).toBe('4:raa=tafkhim');
  });

  test('a tanween under a pause sign is coloured as read on, even under the sign of the required stop', () => {
    // 29:26 lutun, then wa-qala: merged into the waw with ghunnah. Stopping there, the tta is a qalqalah.
    expect(coloured('29:26')[3]).toBe('2:tta=ghunnah');
  });
});

describe('made-up input, for the branches the Quran text never takes', () => {
  test('hamza-alif with a maddah before a sukun would be a madd lazim', () => {
    expect(rulesOf(u(HAMZA_ALIF, MADDAH, LAM, SUKUN, KAF, FATHA))).toEqual(['maddLazim', null, null]);
    // The text only has it before a vowel (azifati l-azifah): two counts, plain.
    expect(coloured('53:57')).toEqual({ 1: '0:wasl=silent' });
  });

  test('a raa alone in its word, at a stop, follows its own vowel, and is light when it has none', () => {
    expect(rulesOf(u(RAA, FATHA))).toEqual(['tafkhim']);
    expect(rulesOf(u(RAA, KASRA))).toEqual([null]);
    expect(rulesOf(u(RAA, SHADDA))).toEqual([null]);
  });

  test('a raa at a stop after a sukun that opens the word is left light', () => {
    expect(rulesOf(u(MIM, SUKUN, RAA, FATHA))).toEqual([null, null]);
  });

  test('a mim with no mark before a letter other than ba and mim is plain', () => {
    expect(rulesOf(u(HA, FATHA, MIM) + ' ' + u(KAF, FATHA))).toEqual([null, null, null]);
  });

  test('text that is not in the KFGQPC encoding does not throw, but its colours mean nothing', () => {
    // bism allah without any mark: every bare consonant is taken for a letter that is not read.
    const unmarked = u(BA, SIN, MIM) + ' ' + u(ALIF, LAM, LAM, HA);
    expect(rulesOf(unmarked)[0]).toBe('silent');
    expect(
      tajweedSpans(1, 1, unmarked)
        .map((span) => span.text)
        .join(''),
    ).toBe(unmarked);
    expect(tajweedSpans(1, 1, 'Latin text')).toEqual([{ text: 'Latin text', rule: null }]);
  });
});

describe('tajweedSpans', () => {
  /** Spans as [length, rule], which is easier to check by hand than the Arabic itself. */
  const shape = (ref: string) => tajweedSpans(...refOf(ref), verse(ref)).map((span) => [span.text.length, span.rule]);

  test('1:1 gives nine spans; a hamzat al-wasl and its lam share one, spaces go with the plain text', () => {
    expect(shape('1:1')).toEqual([
      [7, null], // bismi and the space
      [2, 'silent'], // hamzat al-wasl and lam
      [6, null], // (l)lahi and the space
      [2, 'silent'],
      [3, 'tafkhim'], // raa with shaddah and fatha
      [8, null], // (ra)hmani and the space
      [2, 'silent'],
      [3, 'tafkhim'],
      [5, null], // (ra)him
    ]);
  });

  test('a coloured letter keeps all its marks', () => {
    const text = verse('1:1');
    const spans = tajweedSpans(1, 1, text);
    expect(spans[1].text).toBe(u(WASL, LAM));
    expect(spans[4]).toEqual({ text: u(RAA, SHADDA, FATHA), rule: 'tafkhim' });
  });

  test('a verse can open and close on a coloured span', () => {
    // allahu s-samad
    expect(shape('112:2')).toEqual([
      [2, 'silent'],
      [6, null],
      [2, 'silent'],
      [5, null],
      [2, 'qalqalah'],
    ]);
  });

  test('a verse with no coloured letter is one plain span, and an empty text gives none', () => {
    expect(tajweedSpans(20, 1, verse('20:1'))).toEqual([{ text: verse('20:1'), rule: null }]);
    expect(tajweedSpans(1, 1, '')).toEqual([]);
  });
});

describe('the options', () => {
  test.each(REFS)('%s: `only` keeps the rules listed and makes every other letter plain', (ref) => {
    const [surah, ayah] = refOf(ref);
    const text = verses[ref];
    const all = tajweedRules(surah, ayah, text);
    for (const rule of TAJWEED_RULES) {
      const one = tajweedRules(surah, ayah, text, { only: [rule] });
      expect(one.clusters).toEqual(all.clusters);
      expect(one.rules).toEqual(all.rules.map((found) => (found === rule ? rule : null)));
      const spans = tajweedSpans(surah, ayah, text, { only: [rule] });
      expect(spans.map((span) => span.text).join('')).toBe(text);
      expect(spans.every((span) => span.rule === null || span.rule === rule)).toBe(true);
    }
    expect(tajweedRules(surah, ayah, text, { only: TAJWEED_RULES })).toEqual(all);
    expect(tajweedRules(surah, ayah, text, {})).toEqual(all);
    expect(tajweedSpans(surah, ayah, text, {})).toEqual(tajweedSpans(surah, ayah, text));
    expect(tajweedRules(surah, ayah, text, { only: [] }).rules.every((found) => found === null)).toBe(true);
    expect(tajweedSpans(surah, ayah, text, { only: [] })).toEqual([{ text, rule: null }]);
  });

  test.each(REFS)('%s: `merge: false` gives each coloured letter its own span and keeps plain text in one piece', (ref) => {
    const [surah, ayah] = refOf(ref);
    const text = verses[ref];
    const { clusters, rules } = tajweedRules(surah, ayah, text);
    const apart = tajweedSpans(surah, ayah, text, { merge: false });
    expect(apart.map((span) => span.text).join('')).toBe(text);
    const coloured = clusters.filter((_, i) => rules[i] !== null);
    expect(apart.filter((span) => span.rule !== null)).toEqual(
      coloured.map((c) => ({ text: c.base + c.marks, rule: rules[clusters.indexOf(c)] })),
    );
    apart.forEach((span, i) => {
      if (i > 0 && span.rule === null) expect(apart[i - 1].rule).not.toBeNull();
    });
    // Joined again, they are the usual spans.
    const merged: { text: string; rule: TajweedRule | null }[] = [];
    for (const span of apart) {
      const last = merged[merged.length - 1];
      if (last && last.rule === span.rule) last.text += span.text;
      else merged.push({ ...span });
    }
    expect(merged).toEqual(tajweedSpans(surah, ayah, text));
    expect(tajweedSpans(surah, ayah, text, { merge: true })).toEqual(tajweedSpans(surah, ayah, text));
  });

  test('112:2 letter by letter: the hamzat al-wasl and its lam come apart', () => {
    expect(tajweedSpans(112, 2, verse('112:2'), { merge: false }).map((span) => [span.text.length, span.rule])).toEqual([
      [1, 'silent'],
      [1, 'silent'],
      [6, null],
      [1, 'silent'],
      [1, 'silent'],
      [5, null],
      [2, 'qalqalah'],
    ]);
    expect(tajweedSpans(112, 2, verse('112:2'), { merge: false, only: ['qalqalah'] }).map((span) => span.rule)).toEqual([null, 'qalqalah']);
  });
});
