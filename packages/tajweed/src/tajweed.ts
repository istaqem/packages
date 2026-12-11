/**
 * Tajweed colours for the Hafs text (KFGQPC Uthmanic Hafs v18), in the colour scheme of the printed tajweed
 * mushafs (Dar al-Ma'rifah key). The rules are read from the marks the King Fahd Complex already writes for the
 * pronunciation, so no outside annotation (with its own text and offsets) is needed:
 *
 * - a letter with no mark at all is not pronounced on its own: hamzat al-wasl, lam shamsiyyah, a letter merged
 *   into the next one (idgham), or a noon / meem hidden into the next letter (ikhfa)
 * - U+0652 (round sukun) and U+06E0 (rectangular zero) mark letters that are never read in continuous reading
 * - U+06E1 is the pronounced sukun
 * - stacked tanween (U+064B-064D) is read clearly (izhar); the open forms (U+0657, U+065E, U+0656) are merged or
 *   hidden into the next letter; U+06E2 / U+06ED (small meem) mark iqlab
 * - U+0653 (maddah) marks every madd longer than two counts
 *
 * Only the Hafs text can be coloured: other readings and other Quran texts use other marks. Arabic is written as
 * escapes only (editors reorder combining marks). Checked letter by letter on a set of verses by the tests, and
 * over the whole text by scripts/verify-tajweed.mjs in the Istaqem app.
 */

/** A tajweed rule that gives a letter its colour. A letter has one rule at most. */
export type TajweedRule =
  /** Not pronounced (hamzat al-wasl, lam shamsiyyah, silent letters, idgham). */
  | 'silent'
  /** Madd lazim, 6 counts (dark red). */
  | 'maddLazim'
  /** Madd wajib muttasil, 4-5 counts (red). */
  | 'maddWajib'
  /** Madd jaiz munfasil / silah kubra, 2, 4 or 5 counts (orange). */
  | 'maddJaiz'
  /** Ghunnah, 2 counts: ikhfa, iqlab, idgham with ghunnah, noon and meem with shaddah (green). */
  | 'ghunnah'
  /** Qalqalah (light blue). */
  | 'qalqalah'
  /** Heavy raa (dark blue). */
  | 'tafkhim';

/** Every rule, in the order of a colour key: the three madds from longest to shortest, then the rest. */
export const TAJWEED_RULES: TajweedRule[] = ['maddLazim', 'maddWajib', 'maddJaiz', 'ghunnah', 'silent', 'tafkhim', 'qalqalah'];

/** A run of the verse that is drawn in one colour. */
export interface TajweedSpan {
  /** The piece of the verse, unchanged: the spans of a verse joined together give the verse back. */
  text: string;
  /** The rule of every letter in the run, or null for plain text (which includes the spaces). */
  rule: TajweedRule | null;
}

const FATHA = '\u064E';
const DAMMA = '\u064F';
const KASRA = '\u0650';
const SHADDA = '\u0651';
const SILENT = '\u0652';
const MADDAH = '\u0653';
const SUKUN = '\u06E1';
const ZERO = '\u06E0';
const IMALA = '\u06EA';

const FATH_MARKS = new Set([FATHA, '\u064B', '\u0657']);
const DAMM_MARKS = new Set([DAMMA, '\u064C', '\u065E']);
const KASR_MARKS = new Set([KASRA, '\u064D', '\u0656']);
const OPEN_TANWEEN = new Set(['\u0657', '\u065E', '\u0656']);
const IQLAB = new Set(['\u06E2', '\u06ED']);
/** Waqf (pause) signs. */
const PAUSE = new Set(['\u06D6', '\u06D7', '\u06D8', '\u06DA', '\u06DB']);
const HAMZA_MARK = /[\u0654\u0655]/;

const HAMZAS = new Set(['\u0621', '\u0623', '\u0625', '\u0624', '\u0626']);
const MADD_LETTERS = new Set(['\u0627', '\u0648', '\u064A', '\u0649']);
const QALQALAH = new Set(['\u0642', '\u0637', '\u0628', '\u062C', '\u062F']);
const ISTILA = new Set(['\u062E', '\u0635', '\u0636', '\u063A', '\u0637', '\u0642', '\u0638']);
/** Wa, fa and the question hamza, written joined to the next word. */
const PREFIXES = new Set(['\u0648', '\u0641', '\u0623']);
const ALIF = '\u0627';
const HAMZA_ALIF = '\u0623';
const WAW = '\u0648';
const NOON = '\u0646';
const MEEM = '\u0645';
const RAA = '\u0631';
const LAM = '\u0644';
const BAA = '\u0628';
const YAA = '\u064A';
const HAA = '\u0647';
const WASL = '\u0671';
const TATWEEL = '\u0640';

const isMark = (ch: string) => {
  const c = ch.codePointAt(0)!;
  return (
    (c >= 0x0610 && c <= 0x061a) ||
    (c >= 0x064b && c <= 0x065f) ||
    c === 0x0670 ||
    (c >= 0x06d6 && c <= 0x06dc) ||
    (c >= 0x06df && c <= 0x06e8) ||
    (c >= 0x06ea && c <= 0x06ed)
  );
};
const isLetter = (ch: string) => {
  const c = ch.codePointAt(0)!;
  return (c >= 0x0621 && c <= 0x064a) || c === 0x0671 || c === 0x0640;
};

/** A letter with the marks written on it: the unit that takes a colour. */
export interface Cluster {
  /** The letter. A sign that is neither a letter nor a mark (rub' al-hizb, sajdah) is a cluster too. */
  base: string;
  /** The marks that follow the letter, in the order of the text; empty for a bare letter. */
  marks: string;
  /** Where the cluster starts in the verse (index of a UTF-16 code unit, as for `String.slice`). */
  start: number;
  /** Where it ends, exclusive: `verse.slice(start, end)` is `base + marks`. */
  end: number;
  /** Index of its word, from 0. Words are separated by a space or a no-break space. */
  word: number;
  /** Index within its word, from 0. */
  pos: number;
}

/**
 * Verses that open with the muqatta'at letters (read as letter names, so the "bare letter is silent" rule does
 * not hold there). Only the verse's first word is the letters.
 */
const MUQATTAAT: Record<number, number[]> = {
  2: [1],
  3: [1],
  7: [1],
  10: [1],
  11: [1],
  12: [1],
  13: [1],
  14: [1],
  15: [1],
  19: [1],
  20: [1],
  26: [1],
  27: [1],
  28: [1],
  29: [1],
  30: [1],
  31: [1],
  32: [1],
  36: [1],
  38: [1],
  40: [1],
  41: [1],
  42: [1, 2],
  43: [1],
  44: [1],
  45: [1],
  46: [1],
  50: [1],
  68: [1],
};

/**
 * Splits a verse into letters with their marks. Spaces are left out; everything else is in exactly one cluster,
 * in the order of the text.
 */
export function clustersOf(verse: string): Cluster[] {
  const out: Cluster[] = [];
  let word = 0;
  let pos = 0;
  for (let i = 0; i < verse.length; i++) {
    const ch = verse[i];
    if (ch === ' ' || ch === '\u00A0') {
      word++;
      pos = 0;
      continue;
    }
    // A tatweel that only carries vowels belongs to the letter before it (kaf-tatweel-lam, ibrahim's ha); one
    // carrying a hamza is the hamza's seat, a letter of its own.
    let tatweelVowel = false;
    if (ch === TATWEEL) {
      let j = i + 1;
      while (j < verse.length && isMark(verse[j])) j++;
      tatweelVowel = !HAMZA_MARK.test(verse.slice(i + 1, j));
    }
    const last = out[out.length - 1];
    if ((isMark(ch) || tatweelVowel) && last && last.end === i) {
      last.marks += ch;
      last.end = i + 1;
      continue;
    }
    out.push({ base: ch, marks: '', start: i, end: i + 1, word, pos: pos++ });
  }
  return out;
}

const silentMark = (c: Cluster) => c.marks.includes(SILENT) || c.marks.includes(ZERO);
const has = (c: Cluster, set: Set<string>) => [...c.marks].some((m) => set.has(m));
const bare = (c: Cluster) => isLetter(c.base) && c.base !== TATWEEL && c.marks === '';
const isHamza = (c: Cluster | undefined) => !!c && (HAMZAS.has(c.base) || HAMZA_MARK.test(c.marks));

function vowelOf(c: Cluster): 'a' | 'u' | 'i' | 'sukun' | null {
  for (const m of c.marks) {
    if (FATH_MARKS.has(m)) return 'a';
    if (DAMM_MARKS.has(m)) return 'u';
    if (KASR_MARKS.has(m)) return 'i';
    if (m === SUKUN) return 'sukun';
  }
  return null;
}

/**
 * The rule of each letter of a verse: `rules[i]` belongs to `clusters[i]`, and null means plain.
 *
 * The text is read on from word to word and stops on its last letter. `verse` must be the KFGQPC Uthmanic Hafs
 * text: the rules are read from its marks, so any other text gets colours that mean nothing. The README lists
 * the few letters at the end of a verse that keep the colour of reading on.
 *
 * @param surah Surah number, from 1. With `ayah`, it only tells whether the verse opens with muqatta'at letters.
 * @param ayah Ayah number within the surah, from 1.
 * @param verse The text of that verse, or the first words of it.
 */
export function tajweedRules(surah: number, ayah: number, verse: string): { clusters: Cluster[]; rules: (TajweedRule | null)[] } {
  const cs = clustersOf(verse);
  const muqattaat = MUQATTAAT[surah]?.includes(ayah) ?? false;
  let lastLetter = cs.length - 1;
  while (lastLetter > 0 && !isLetter(cs[lastLetter].base)) lastLetter--;

  const rules = cs.map((c, i): TajweedRule | null => {
    if (!isLetter(c.base)) return null;
    const next = cs[i + 1];
    const atStop = i === lastLetter;

    if (muqattaat && c.word === 0) return c.marks.includes(MADDAH) ? 'maddLazim' : null;

    if (c.base === WASL) return 'silent';
    if (silentMark(c)) return 'silent';

    if (c.marks.includes(MADDAH)) {
      // The next letter that is read (the silent alif after a plural waw does not count).
      let j = i + 1;
      while (cs[j] && cs[j].word === c.word && silentMark(cs[j])) j++;
      const after = cs[j] && cs[j].word === c.word ? cs[j] : undefined;
      // A sukun, a shaddah, or a letter merged into the next one (aal-lahu, aal-dhakarayn): madd lazim.
      const lazim =
        !!after && (after.marks.includes(SHADDA) || after.marks.includes(SUKUN) || (bare(after) && !MADD_LETTERS.has(after.base)));
      // Hamza-alif with maddah is a hamza followed by an alif: madd badal, two counts, unless a sukun follows.
      if (c.base === HAMZA_ALIF) return lazim ? 'maddLazim' : null;
      if (after) {
        if (isHamza(after)) {
          // The ya of calling and the ha of attention are separate words written joined: munfasil.
          // (Also after a conjunction or a question hamza: wa-ha'ula'i, a-ha'ula'i, wa-ya-adamu.)
          const lead = cs[i - 1]?.word === c.word ? cs[i - 1] : undefined;
          const prefix = (c.base === YAA || c.base === HAA) && (c.pos === 0 || (c.pos === 1 && !!lead && PREFIXES.has(lead.base)));
          return prefix ? 'maddJaiz' : 'maddWajib';
        }
        return lazim ? 'maddLazim' : null;
      }
      // At the end of the word the madd meets the hamza of the next word (or of the next verse): munfasil.
      return 'maddJaiz';
    }

    if (c.marks.includes(SHADDA) && (c.base === NOON || c.base === MEEM)) return 'ghunnah';
    if (has(c, IQLAB)) return 'ghunnah';

    // Open tanween: hidden (ikhfa) or merged (idgham) into the next word's first letter.
    if (has(c, OPEN_TANWEEN) && !atStop) {
      let j = i + 1;
      while (cs[j] && cs[j].word === c.word) j++;
      const target = cs[j];
      if (!target || !isLetter(target.base)) return null;
      // Into raa / lam: no ghunnah. Into noon / meem: the merged letter (with shaddah) carries it.
      if (target.base === RAA || target.base === LAM || target.base === NOON || target.base === MEEM) return null;
      return 'ghunnah'; // ikhfa, or idgham with ghunnah into waw / yaa
    }

    if (bare(c)) {
      if (MADD_LETTERS.has(c.base)) return null;
      if (c.base === NOON) {
        if (!next || !isLetter(next.base)) return null;
        if (next.base === RAA || next.base === LAM || next.base === NOON || next.base === MEEM) return 'silent';
        return 'ghunnah'; // ikhfa, or idgham with ghunnah into waw / yaa
      }
      if (c.base === MEEM) {
        if (next?.base === BAA) return 'ghunnah'; // ikhfa shafawi
        if (next?.base === MEEM) return 'silent'; // idgham shafawi: the next meem carries the ghunnah
        return null;
      }
      return 'silent';
    }

    if (QALQALAH.has(c.base) && (c.marks.includes(SUKUN) || atStop || has(c, PAUSE))) return 'qalqalah';
    if (c.base === RAA) return heavyRaa(c, i, cs, atStop) ? 'tafkhim' : null;
    return null;
  });
  return { clusters: cs, rules };
}

/** Whether a raa is read heavy. */
function heavyRaa(c: Cluster, i: number, cs: Cluster[], atStop: boolean): boolean {
  if (c.marks.includes(IMALA)) return false;
  const prev = cs[i - 1]?.word === c.word ? cs[i - 1] : undefined;
  const next = cs[i + 1]?.word === c.word ? cs[i + 1] : undefined;
  const v = vowelOf(c);
  if (!atStop) {
    if (v === 'a' || v === 'u') return true;
    if (v !== 'sukun' || !prev) return false;
    if (prev.base === WASL) return true;
    const pv = vowelOf(prev);
    // After a kasra it is light, unless a heavy letter follows in the word (qirtas, mirsad, firqah).
    if (pv === 'i') return !!next && ISTILA.has(next.base) && vowelOf(next) !== 'i';
    return pv === 'a' || pv === 'u';
  }
  // Stopping on the raa: it takes a sukun, and the letters before it decide.
  if (!prev) return v === 'a' || v === 'u';
  if (prev.base === YAA && (bare(prev) || vowelOf(prev) === 'sukun')) return false;
  if (bare(prev) && (prev.base === ALIF || prev.base === WAW)) return true;
  const pv = vowelOf(prev);
  if (pv === 'sukun') {
    const before = cs[i - 2]?.word === c.word ? cs[i - 2] : undefined;
    if (!before) return false;
    const bv = vowelOf(before);
    // Misr is read heavy, al-qitr light: both are allowed; follow the letter before the sukun.
    if (ISTILA.has(prev.base)) return bv !== 'i';
    return bv === 'a' || bv === 'u';
  }
  return pv === 'a' || pv === 'u';
}

/**
 * A verse split into runs of the same rule, ready to draw: neighbouring letters with the same rule share a run,
 * and plain letters and spaces go together. Takes the same arguments as {@link tajweedRules}.
 */
export function tajweedSpans(surah: number, ayah: number, verse: string): TajweedSpan[] {
  const { clusters, rules } = tajweedRules(surah, ayah, verse);
  const out: TajweedSpan[] = [];
  let cursor = 0;
  clusters.forEach((c, i) => {
    const rule = rules[i];
    if (!rule) return;
    push(out, verse.slice(cursor, c.start), null);
    push(out, verse.slice(c.start, c.end), rule);
    cursor = c.end;
  });
  push(out, verse.slice(cursor), null);
  return out;
}

function push(out: TajweedSpan[], text: string, rule: TajweedRule | null) {
  if (!text) return;
  const last = out[out.length - 1];
  if (last && last.rule === rule) last.text += text;
  else out.push({ text, rule });
}
