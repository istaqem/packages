/**
 * The letter groups, the marks and the questions asked of one letter. The groups are written here as code points
 * and compared with what the package exports; the two classic tables (noon and meem with a sukun) are also checked
 * against what the detector reads from the marks of every verse of the fixture.
 */
import {
  clustersOf,
  HAMZA_LETTERS,
  IDGHAM_GHUNNAH_LETTERS,
  IDGHAM_LETTERS,
  IDGHAM_NO_GHUNNAH_LETTERS,
  IKHFA_LETTERS,
  IQLAB_LETTER,
  isHamzaLetter,
  isIstilaLetter,
  isMaddLetter,
  isMuqattaat,
  isQalqalahLetter,
  isQuranLetter,
  isQuranMark,
  ISTILA_LETTERS,
  IZHAR_LETTERS,
  MADD_LETTERS,
  meemSakinahRule,
  MUQATTAAT_VERSES,
  noonSakinahRule,
  QALQALAH_LETTERS,
  QURAN_MARKS,
  tajweedRules,
  vowelOfCluster,
} from '../src';
import { codesOf, openings, REFS, refOf, u, verse, verses } from './support/fixture';

const codes = (letters: readonly string[]) => letters.map((letter) => letter.codePointAt(0) ?? 0);

const HAMZA = 0x621;
const ALIF = 0x627;
const BA = 0x628;
const TA_MARBUTA = 0x629;
const RAA = 0x631;
const SIN = 0x633;
const SAD = 0x635;
const AYN = 0x639;
const TATWEEL = 0x640;
const FA = 0x641;
const LAM = 0x644;
const MIM = 0x645;
const NOON = 0x646;
const WAW = 0x648;
const ALIF_MAQSURA = 0x649;
const YAA = 0x64a;
const WASL = 0x671;

describe('the letter groups', () => {
  test('qalqalah: qaf, tta, ba, jim, dal', () => {
    expect(codes(QALQALAH_LETTERS)).toEqual([0x642, 0x637, 0x628, 0x62c, 0x62f]);
  });

  test('madd: alif, waw, yaa, and the alif maqsura', () => {
    expect(codes(MADD_LETTERS)).toEqual([ALIF, WAW, YAA, ALIF_MAQSURA]);
  });

  test("isti'la: kha, sad, dad, ghayn, tta, qaf, dha", () => {
    expect(codes(ISTILA_LETTERS)).toEqual([0x62e, 0x635, 0x636, 0x63a, 0x637, 0x642, 0x638]);
  });

  test('hamza: alone, on and under an alif, on a waw, on a yaa', () => {
    expect(codes(HAMZA_LETTERS)).toEqual([0x621, 0x623, 0x625, 0x624, 0x626]);
  });

  test('izhar: the hamza in its five forms, then ha, ayn, hha, ghayn, kha', () => {
    expect(codes(IZHAR_LETTERS)).toEqual([0x621, 0x623, 0x625, 0x624, 0x626, 0x647, 0x639, 0x62d, 0x63a, 0x62e]);
  });

  test('idgham: yaa, noon, mim, waw with a ghunnah, lam and raa without', () => {
    expect(codes(IDGHAM_GHUNNAH_LETTERS)).toEqual([YAA, NOON, MIM, WAW]);
    expect(codes(IDGHAM_NO_GHUNNAH_LETTERS)).toEqual([LAM, RAA]);
    expect(IDGHAM_LETTERS).toEqual([...IDGHAM_GHUNNAH_LETTERS, ...IDGHAM_NO_GHUNNAH_LETTERS]);
  });

  test('iqlab: ba; ikhfa: fifteen letters in the order of the alphabet', () => {
    expect(IQLAB_LETTER).toBe(u(BA));
    expect(codes(IKHFA_LETTERS)).toEqual([
      0x62a, 0x62b, 0x62c, 0x62f, 0x630, 0x632, 0x633, 0x634, 0x635, 0x636, 0x637, 0x638, 0x641, 0x642, 0x643,
    ]);
  });

  test('izhar, idgham, iqlab and ikhfa share no letter and together are the alphabet without the alif', () => {
    const all = [...IZHAR_LETTERS, ...IDGHAM_LETTERS, IQLAB_LETTER, ...IKHFA_LETTERS];
    expect(new Set(all).size).toBe(all.length);
    // ba to ghayn and fa to yaa, without the ta marbuta and the alif maqsura (written forms, not letters of their own).
    const alphabet: number[] = [];
    for (let code = BA; code <= YAA; code++) {
      if (code === TA_MARBUTA || code === ALIF_MAQSURA || (code > 0x63a && code < FA)) continue;
      alphabet.push(code);
    }
    expect(alphabet).toHaveLength(27);
    expect(codes(all.filter((letter) => !HAMZA_LETTERS.includes(letter))).sort((a, b) => a - b)).toEqual(alphabet);
  });

  test('the groups are lists of single letters', () => {
    for (const group of [QALQALAH_LETTERS, MADD_LETTERS, ISTILA_LETTERS, HAMZA_LETTERS, IZHAR_LETTERS, IDGHAM_LETTERS, IKHFA_LETTERS]) {
      for (const letter of group) expect([...letter]).toHaveLength(1);
    }
  });
});

describe('QURAN_MARKS', () => {
  test('names the marks the rules are read from', () => {
    expect(codesOf(QURAN_MARKS.fatha + QURAN_MARKS.damma + QURAN_MARKS.kasra + QURAN_MARKS.shadda)).toEqual([0x64e, 0x64f, 0x650, 0x651]);
    expect(codesOf(QURAN_MARKS.sukun + QURAN_MARKS.silent + QURAN_MARKS.zero)).toEqual([0x6e1, 0x652, 0x6e0]);
    expect(codesOf(QURAN_MARKS.maddah + QURAN_MARKS.imala)).toEqual([0x653, 0x6ea]);
    expect(codes(QURAN_MARKS.tanween)).toEqual([0x64b, 0x64c, 0x64d]);
    expect(codes(QURAN_MARKS.openTanween)).toEqual([0x657, 0x65e, 0x656]);
    expect(codes(QURAN_MARKS.iqlab)).toEqual([0x6e2, 0x6ed]);
    expect(codes(QURAN_MARKS.pause)).toEqual([0x6d6, 0x6d7, 0x6d8, 0x6da, 0x6db]);
  });

  test('every one of them is a mark, and the fixture uses each single one', () => {
    const single = [
      QURAN_MARKS.fatha,
      QURAN_MARKS.damma,
      QURAN_MARKS.kasra,
      QURAN_MARKS.shadda,
      QURAN_MARKS.sukun,
      QURAN_MARKS.silent,
      QURAN_MARKS.maddah,
      QURAN_MARKS.imala,
    ];
    const lists = [...QURAN_MARKS.tanween, ...QURAN_MARKS.openTanween, ...QURAN_MARKS.iqlab, ...QURAN_MARKS.pause];
    for (const mark of [...single, QURAN_MARKS.zero, ...lists]) expect(isQuranMark(mark)).toBe(true);
    const text = Object.values(verses).join(' ');
    for (const mark of single) expect(text).toContain(mark);
  });
});

describe('MUQATTAAT_VERSES and isMuqattaat', () => {
  test('the 30 verses of the fixture, in the order of the Quran', () => {
    expect(MUQATTAAT_VERSES.map(({ surah, ayah }) => `${surah}:${ayah}`)).toEqual(Object.keys(openings));
    expect(new Set(MUQATTAAT_VERSES.map(({ surah }) => surah)).size).toBe(29);
  });

  test('isMuqattaat says yes for them and no for anything else', () => {
    for (const { surah, ayah } of MUQATTAAT_VERSES) expect(isMuqattaat(surah, ayah)).toBe(true);
    expect(isMuqattaat(2, 2)).toBe(false);
    expect(isMuqattaat(42, 2)).toBe(true);
    expect(isMuqattaat(42, 3)).toBe(false);
    expect(isMuqattaat(1, 1)).toBe(false);
    expect(isMuqattaat(0, 1)).toBe(false);
    expect(isMuqattaat(115, 1)).toBe(false);
  });
});

describe('isQuranLetter and isQuranMark', () => {
  test('a letter is a letter, a mark is a mark, and nothing is both', () => {
    for (const code of [HAMZA, ALIF, BA, YAA, WASL, TATWEEL]) {
      expect(isQuranLetter(u(code))).toBe(true);
      expect(isQuranMark(u(code))).toBe(false);
    }
    for (const code of [0x64e, 0x651, 0x653, 0x670, 0x6d6, 0x6e1, 0x6ed, 0x610]) {
      expect(isQuranMark(u(code))).toBe(true);
      expect(isQuranLetter(u(code))).toBe(false);
    }
  });

  test('signs, spaces, digits, Latin letters and the empty string are neither', () => {
    for (const other of [u(0x6de), u(0x6e9), ' ', u(0xa0), u(0x661), 'a', '']) {
      expect(isQuranLetter(other)).toBe(false);
      expect(isQuranMark(other)).toBe(false);
    }
  });

  test('every character of the fixture is a letter, a mark, a space or one of the two signs', () => {
    const signs = [u(0x6de), u(0x6e9), ' ', u(0xa0)];
    for (const text of Object.values(verses)) {
      for (const ch of text) expect(isQuranLetter(ch) || isQuranMark(ch) || signs.includes(ch)).toBe(true);
    }
  });

  test('the base of a cluster is never a mark in the fixture, and its marks are all marks', () => {
    for (const ref of REFS) {
      for (const cluster of clustersOf(verse(ref))) {
        expect(isQuranMark(cluster.base)).toBe(false);
        for (const mark of cluster.marks) expect(isQuranMark(mark) || mark === u(TATWEEL)).toBe(true);
      }
    }
  });
});

describe('the questions asked of one letter', () => {
  test('each says yes for its group and no outside it', () => {
    for (const letter of QALQALAH_LETTERS) expect(isQalqalahLetter(letter)).toBe(true);
    for (const letter of MADD_LETTERS) expect(isMaddLetter(letter)).toBe(true);
    for (const letter of ISTILA_LETTERS) expect(isIstilaLetter(letter)).toBe(true);
    for (const letter of HAMZA_LETTERS) expect(isHamzaLetter(letter)).toBe(true);
    expect(isQalqalahLetter(u(RAA))).toBe(false);
    expect(isMaddLetter(u(WASL))).toBe(false);
    expect(isIstilaLetter(u(SIN))).toBe(false);
    expect(isHamzaLetter(u(ALIF))).toBe(false);
    for (const ask of [isQalqalahLetter, isMaddLetter, isIstilaLetter, isHamzaLetter]) {
      expect(ask('')).toBe(false);
      expect(ask('a')).toBe(false);
    }
  });
});

describe('vowelOfCluster', () => {
  test('bismi: kasra, sukun, kasra; a bare letter and a shaddah alone have no vowel', () => {
    const [ba, sin, mim, wasl] = clustersOf(verse('1:1'));
    expect([ba, sin, mim, wasl].map(vowelOfCluster)).toEqual(['i', 'sukun', 'i', null]);
    expect(vowelOfCluster(clustersOf(u(RAA, 0x651))[0])).toBeNull();
  });

  test('a tanween counts as its vowel, stacked or open', () => {
    const vowel = (mark: number) => vowelOfCluster(clustersOf(u(BA, mark))[0]);
    expect([0x64e, 0x64b, 0x657].map(vowel)).toEqual(['a', 'a', 'a']);
    expect([0x64f, 0x64c, 0x65e].map(vowel)).toEqual(['u', 'u', 'u']);
    expect([0x650, 0x64d, 0x656].map(vowel)).toEqual(['i', 'i', 'i']);
  });
});

describe('noonSakinahRule', () => {
  test('each group gives its rule', () => {
    for (const letter of IZHAR_LETTERS) expect(noonSakinahRule(letter)).toBe('izhar');
    for (const letter of IDGHAM_GHUNNAH_LETTERS) expect(noonSakinahRule(letter)).toBe('idghamWithGhunnah');
    for (const letter of IDGHAM_NO_GHUNNAH_LETTERS) expect(noonSakinahRule(letter)).toBe('idghamWithoutGhunnah');
    for (const letter of IKHFA_LETTERS) expect(noonSakinahRule(letter)).toBe('ikhfa');
    expect(noonSakinahRule(IQLAB_LETTER)).toBe('iqlab');
  });

  test('inside one word there is no idgham: the noon is read clearly; the other rules do not change', () => {
    for (const letter of IDGHAM_LETTERS) expect(noonSakinahRule(letter, true)).toBe('izhar');
    expect(noonSakinahRule(u(AYN), true)).toBe('izhar');
    expect(noonSakinahRule(u(BA), true)).toBe('iqlab');
    expect(noonSakinahRule(u(SAD), true)).toBe('ikhfa');
  });

  test('what cannot follow a noon with a sukun has no rule', () => {
    for (const other of [u(ALIF), u(WASL), u(ALIF_MAQSURA), u(TA_MARBUTA), u(0x6de), u(0x64e), ' ', 'n', '']) {
      expect(noonSakinahRule(other)).toBeNull();
    }
  });

  test('it agrees with the detector on every noon the fixture leaves bare', () => {
    let seen = 0;
    for (const ref of REFS) {
      const [surah, ayah] = refOf(ref);
      const { clusters, rules } = tajweedRules(surah, ayah, verse(ref));
      clusters.forEach((cluster, i) => {
        const next = clusters[i + 1];
        if (cluster.base !== u(NOON) || cluster.marks !== '' || !next || !isQuranLetter(next.base)) return;
        if (isMuqattaat(surah, ayah) && cluster.word === 0) return;
        seen++;
        const rule = noonSakinahRule(next.base, next.word === cluster.word);
        // Merged into lam, raa, noon or mim: the noon is not read (the next letter carries the ghunnah, if any).
        const merged = rule === 'idghamWithoutGhunnah' || next.base === u(NOON) || next.base === u(MIM);
        expect(['ikhfa', 'idghamWithGhunnah', 'idghamWithoutGhunnah']).toContain(rule);
        expect(rules[i]).toBe(merged ? 'silent' : 'ghunnah');
      });
    }
    expect(seen).toBeGreaterThan(20);
  });

  test('a noon whose sukun is written is read clearly: before a throat letter, or a waw or yaa of its own word', () => {
    let seen = 0;
    for (const ref of REFS) {
      const clusters = clustersOf(verse(ref));
      clusters.forEach((cluster, i) => {
        const next = clusters[i + 1];
        if (cluster.base !== u(NOON) || cluster.marks !== QURAN_MARKS.sukun || !next || !isQuranLetter(next.base)) return;
        seen++;
        expect(noonSakinahRule(next.base, next.word === cluster.word)).toBe('izhar');
      });
    }
    expect(seen).toBeGreaterThan(5);
  });
});

describe('meemSakinahRule', () => {
  test('hidden before a ba, merged into a mim, read clearly before the others', () => {
    expect(meemSakinahRule(u(BA))).toBe('ikhfaShafawi');
    expect(meemSakinahRule(u(MIM))).toBe('idghamShafawi');
    const others = [...IZHAR_LETTERS, ...IDGHAM_LETTERS, ...IKHFA_LETTERS].filter((letter) => letter !== u(MIM));
    for (const letter of others) expect(meemSakinahRule(letter)).toBe('izharShafawi');
  });

  test('what is not a letter that can follow has no rule', () => {
    for (const other of [u(ALIF), u(0x6de), ' ', 'm', '']) expect(meemSakinahRule(other)).toBeNull();
  });

  test('it agrees with the detector on every mim of the fixture', () => {
    let bare = 0;
    for (const ref of REFS) {
      const [surah, ayah] = refOf(ref);
      const { clusters, rules } = tajweedRules(surah, ayah, verse(ref));
      clusters.forEach((cluster, i) => {
        const next = clusters[i + 1];
        if (cluster.base !== u(MIM) || !next || !isQuranLetter(next.base)) return;
        if (isMuqattaat(surah, ayah) && cluster.word === 0) return;
        const rule = meemSakinahRule(next.base);
        if (cluster.marks === '') {
          bare++;
          expect(rule).not.toBe('izharShafawi');
          expect(rules[i]).toBe(rule === 'ikhfaShafawi' ? 'ghunnah' : 'silent');
        } else if (cluster.marks === QURAN_MARKS.sukun) expect(rule).toBe('izharShafawi');
      });
    }
    expect(bare).toBeGreaterThan(2);
  });
});
