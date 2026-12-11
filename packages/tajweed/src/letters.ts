/**
 * The letters and marks of tajweed: the groups the detector reads (tajweed.ts), under public names, and the
 * classic groups around the noon and the meem with a sukun. The letters are built from their code points: an
 * editor never gets to reorder or normalise them.
 *
 * Every group here was checked against the whole KFGQPC Hafs text by the Istaqem app's tests: for example, a noon
 * the text leaves bare inside a word is always followed by one of the fifteen letters of {@link IKHFA_LETTERS}.
 */
import {
  type Cluster,
  DAMMA,
  FATHA,
  HAMZAS,
  IMALA,
  IQLAB,
  ISTILA,
  isLetter,
  isMark,
  KASRA,
  MADD_LETTERS as MADD,
  MADDAH,
  MUQATTAAT,
  OPEN_TANWEEN,
  PAUSE,
  QALQALAH,
  SHADDA,
  SILENT,
  SUKUN,
  vowelOf,
  ZERO,
} from './tajweed';

const letters = (...codes: number[]): readonly string[] => codes.map((code) => String.fromCodePoint(code));

const BA = String.fromCodePoint(0x628);
const MEEM = String.fromCodePoint(0x645);

/**
 * The five letters of qalqalah: qaf, tta, ba, jim and dal (the letters of "qutb jad").
 *
 * @remarks A letter of this group is only a qalqalah when it has a sukun or the reading stops on it: the group
 * alone does not tell. `tajweedRules` decides that from the verse.
 * @example
 * ```ts
 * import { QALQALAH_LETTERS } from '@istaqem/tajweed';
 *
 * QALQALAH_LETTERS; // → ['ق', 'ط', 'ب', 'ج', 'د']
 * ```
 */
export const QALQALAH_LETTERS: readonly string[] = [...QALQALAH];

/**
 * The letters that lengthen a vowel: alif, waw and yaa, and the alif maqsura the text writes for a final alif.
 *
 * @remarks These are letters, not madds: a waw or a yaa is a madd letter only when it has no vowel of its own
 * and follows a damma or a kasra.
 * @example
 * ```ts
 * import { MADD_LETTERS } from '@istaqem/tajweed';
 *
 * MADD_LETTERS; // → ['ا', 'و', 'ي', 'ى']
 * ```
 */
export const MADD_LETTERS: readonly string[] = [...MADD];

/**
 * The seven heavy letters (isti'la): kha, sad, dad, ghayn, tta, qaf and dha (the letters of "khussa daghtin
 * qiz"). After a raa with a sukun they keep it heavy (qirtas, mirsad).
 *
 * @remarks The detector colours the heavy raa only, not these letters: they are always heavy, so a key has nothing
 * to tell about them.
 * @example
 * ```ts
 * import { ISTILA_LETTERS } from '@istaqem/tajweed';
 *
 * ISTILA_LETTERS; // → ['خ', 'ص', 'ض', 'غ', 'ط', 'ق', 'ظ']
 * ```
 */
export const ISTILA_LETTERS: readonly string[] = [...ISTILA];

/**
 * The letters that are a hamza: alone on the line, on or under an alif, on a waw and on a yaa.
 *
 * @remarks The Uthmani text also writes the hamza as a mark (U+0654, U+0655) on a tatweel or on another letter;
 * that is a mark, not one of these letters. Hamzat al-wasl (U+0671) is not a hamza here either: it is not read in
 * continuous reading.
 * @example
 * ```ts
 * import { HAMZA_LETTERS } from '@istaqem/tajweed';
 *
 * HAMZA_LETTERS; // → ['ء', 'أ', 'إ', 'ؤ', 'ئ']
 * ```
 */
export const HAMZA_LETTERS: readonly string[] = [...HAMZAS];

/**
 * The letters of izhar, the six throat letters: hamza (in its five written forms), ha, 'ayn, hha, ghayn and kha.
 * A noon with a sukun or a tanween before one of them is read clearly.
 *
 * @example
 * ```ts
 * import { IZHAR_LETTERS } from '@istaqem/tajweed';
 *
 * IZHAR_LETTERS.length; // → 10: five forms of the hamza and the five other letters
 * ```
 */
export const IZHAR_LETTERS: readonly string[] = [...HAMZAS, ...letters(0x647, 0x639, 0x62d, 0x63a, 0x62e)];

/**
 * The four letters a noon with a sukun or a tanween merges into with a ghunnah: yaa, noon, meem and waw (the
 * letters of "yanmu").
 *
 * @remarks The merging only happens between two words. Inside a word (dunya, bunyan, qinwan, sinwan) the noon is
 * read clearly; {@link noonSakinahRule} takes that into account.
 * @example
 * ```ts
 * import { IDGHAM_GHUNNAH_LETTERS } from '@istaqem/tajweed';
 *
 * IDGHAM_GHUNNAH_LETTERS; // → ['ي', 'ن', 'م', 'و']
 * ```
 */
export const IDGHAM_GHUNNAH_LETTERS: readonly string[] = letters(0x64a, 0x646, 0x645, 0x648);

/**
 * The two letters a noon with a sukun or a tanween merges into without a ghunnah: lam and raa.
 *
 * @example
 * ```ts
 * import { IDGHAM_NO_GHUNNAH_LETTERS } from '@istaqem/tajweed';
 *
 * IDGHAM_NO_GHUNNAH_LETTERS; // → ['ل', 'ر']
 * ```
 */
export const IDGHAM_NO_GHUNNAH_LETTERS: readonly string[] = letters(0x644, 0x631);

/**
 * The six letters of idgham (the letters of "yarmalun"): {@link IDGHAM_GHUNNAH_LETTERS}, then
 * {@link IDGHAM_NO_GHUNNAH_LETTERS}.
 *
 * @example
 * ```ts
 * import { IDGHAM_LETTERS } from '@istaqem/tajweed';
 *
 * IDGHAM_LETTERS; // → ['ي', 'ن', 'م', 'و', 'ل', 'ر']
 * ```
 */
export const IDGHAM_LETTERS: readonly string[] = [...IDGHAM_GHUNNAH_LETTERS, ...IDGHAM_NO_GHUNNAH_LETTERS];

/**
 * The letter of iqlab: ba. A noon with a sukun or a tanween before it is read as a meem, which the text shows
 * with a small meem ({@link QURAN_MARKS}).
 *
 * @example
 * ```ts
 * import { IQLAB_LETTER } from '@istaqem/tajweed';
 *
 * IQLAB_LETTER; // → 'ب'
 * ```
 */
export const IQLAB_LETTER: string = BA;

/**
 * The fifteen letters of ikhfa, in the order of the alphabet: ta, tha, jim, dal, dhal, zay, sin, shin, sad, dad,
 * tta, dha, fa, qaf and kaf. A noon with a sukun or a tanween before one of them is hidden, with a ghunnah.
 *
 * @remarks They are what is left of the alphabet once the letters of izhar, idgham and iqlab are taken out (and
 * the alif, which never follows a sukun).
 * @example
 * ```ts
 * import { IKHFA_LETTERS } from '@istaqem/tajweed';
 *
 * IKHFA_LETTERS.length; // → 15
 * IKHFA_LETTERS[0]; // → 'ت'
 * ```
 */
export const IKHFA_LETTERS: readonly string[] = letters(
  0x62a,
  0x62b,
  0x62c,
  0x62f,
  0x630,
  0x632,
  0x633,
  0x634,
  0x635,
  0x636,
  0x637,
  0x638,
  0x641,
  0x642,
  0x643,
);

/** The marks of the KFGQPC Uthmanic Hafs text the rules are read from: the value of {@link QURAN_MARKS}. */
export interface QuranMarks {
  /** Fatha (U+064E). */
  fatha: string;
  /** Damma (U+064F). */
  damma: string;
  /** Kasra (U+0650). */
  kasra: string;
  /** Shaddah (U+0651). */
  shadda: string;
  /** The pronounced sukun, written as a small head of kha (U+06E1). */
  sukun: string;
  /** The round sukun (U+0652): in this text it marks a letter that is not read, not a sukun that is pronounced. */
  silent: string;
  /** The rectangular zero (U+06E0): a letter that is not read in continuous reading. */
  zero: string;
  /** The maddah sign (U+0653): every madd longer than two counts carries it. */
  maddah: string;
  /** The mark under the raa of majraha (11:41), read with imalah (U+06EA). */
  imala: string;
  /** Tanween read clearly (izhar): fathatan, dammatan, kasratan in their stacked form (U+064B to U+064D). */
  tanween: readonly string[];
  /** Tanween merged or hidden into the next letter: the open forms (U+0657, U+065E, U+0656). */
  openTanween: readonly string[];
  /** The small meem over (U+06E2) or under (U+06ED) a letter: iqlab. */
  iqlab: readonly string[];
  /** The pause signs the detector knows: sly, qly, the required stop, the permitted stop and the three dots. */
  pause: readonly string[];
}

/**
 * The marks of the KFGQPC Uthmanic Hafs text that carry the tajweed, by name.
 *
 * @remarks Use it to read or to build text in this encoding without typing combining marks, which editors
 * reorder. The text does not use the marks the way everyday Arabic does: its sukun is U+06E1, and U+0652 means "not
 * read". Text typed with an ordinary keyboard therefore gives colours that mean nothing.
 * @example
 * ```ts
 * import { clustersOf, QURAN_MARKS } from '@istaqem/tajweed';
 *
 * const [alif, lam] = clustersOf('ٱلۡحَمۡدُ');
 * lam.marks === QURAN_MARKS.sukun; // → true
 * alif.marks; // → ''
 * ```
 */
export const QURAN_MARKS: QuranMarks = {
  fatha: FATHA,
  damma: DAMMA,
  kasra: KASRA,
  shadda: SHADDA,
  sukun: SUKUN,
  silent: SILENT,
  zero: ZERO,
  maddah: MADDAH,
  imala: IMALA,
  tanween: letters(0x64b, 0x64c, 0x64d),
  openTanween: [...OPEN_TANWEEN],
  iqlab: [...IQLAB],
  pause: [...PAUSE],
};

/** A verse by its numbers: surah from 1 to 114, ayah from 1. */
export interface VerseRef {
  /** Surah number, from 1. */
  surah: number;
  /** Ayah number within the surah, from 1. */
  ayah: number;
}

/**
 * The 30 verses that open with the separate letters (muqatta'at: alif lam mim, ya sin, …), in the order of the
 * Quran. They open 29 surahs; surah 42 has two such verses.
 *
 * @remarks In these verses the first word is read letter by letter, each by its name, so a letter with no mark is
 * not a silent one. That is why the functions of this package ask for the surah and the ayah.
 * @example
 * ```ts
 * import { MUQATTAAT_VERSES } from '@istaqem/tajweed';
 *
 * MUQATTAAT_VERSES.length; // → 30
 * MUQATTAAT_VERSES[0]; // → { surah: 2, ayah: 1 }
 * ```
 */
export const MUQATTAAT_VERSES: readonly VerseRef[] = Object.entries(MUQATTAAT).flatMap(([surah, ayahs]) =>
  ayahs.map((ayah) => ({ surah: Number(surah), ayah })),
);

/**
 * Whether a verse opens with the separate letters (muqatta'at).
 *
 * @param surah Surah number, from 1.
 * @param ayah Ayah number within the surah, from 1.
 * @returns True for the 30 verses of {@link MUQATTAAT_VERSES}; false for every other pair of numbers, valid or not.
 * @remarks Only the first word of such a verse is the letters: in 2:1 that is the whole verse, in 10:1 it is
 * followed by ordinary words.
 * @example
 * ```ts
 * import { isMuqattaat } from '@istaqem/tajweed';
 *
 * isMuqattaat(2, 1); // → true
 * isMuqattaat(42, 2); // → true
 * isMuqattaat(2, 2); // → false
 * ```
 */
export function isMuqattaat(surah: number, ayah: number): boolean {
  return MUQATTAAT[surah]?.includes(ayah) ?? false;
}

/**
 * Whether a character is an Arabic letter of the Quran text: hamza to yaa, hamzat al-wasl, and the tatweel that
 * seats a hamza.
 *
 * @param char One character.
 * @returns True for a letter; false for a mark, a space, a sign, a digit or an empty string.
 * @remarks The base of a {@link Cluster} is either a letter (this is true) or a sign such as the rub' al-hizb.
 * Only letters ever get a rule.
 * @example
 * ```ts
 * import { isQuranLetter } from '@istaqem/tajweed';
 *
 * isQuranLetter('ب'); // → true
 * isQuranLetter('ٱ'); // → true
 * isQuranLetter('۞'); // → false
 * ```
 */
export function isQuranLetter(char: string): boolean {
  return char !== '' && isLetter(char);
}

/**
 * Whether a character is a mark written on a letter in the Quran text: vowels, tanween, shaddah, the sukuns, the
 * maddah, the small letters and the pause signs.
 *
 * @param char One character.
 * @returns True for a mark; false for anything else, and for an empty string.
 * @remarks Use it to strip or to skip marks in the KFGQPC text. The sajdah sign and the rub' al-hizb are signs,
 * not marks: they stand on their own.
 * @example
 * ```ts
 * import { isQuranMark, QURAN_MARKS } from '@istaqem/tajweed';
 *
 * isQuranMark(QURAN_MARKS.shadda); // → true
 * isQuranMark('ب'); // → false
 * [...'بِسۡمِ'].filter((char) => !isQuranMark(char)).join(''); // → 'بسم'
 * ```
 */
export function isQuranMark(char: string): boolean {
  return char !== '' && isMark(char);
}

/**
 * Whether a letter is one of the five letters of qalqalah ({@link QALQALAH_LETTERS}).
 *
 * @param letter One letter, without marks.
 * @returns True for qaf, tta, ba, jim and dal.
 * @remarks It says the letter can take a qalqalah, not that it does here: for that the letter needs a sukun or a
 * stop, which `tajweedRules` reads from the verse.
 * @example
 * ```ts
 * import { isQalqalahLetter } from '@istaqem/tajweed';
 *
 * isQalqalahLetter('د'); // → true
 * isQalqalahLetter('ر'); // → false
 * ```
 */
export function isQalqalahLetter(letter: string): boolean {
  return QALQALAH.has(letter);
}

/**
 * Whether a letter is one of the letters that lengthen a vowel ({@link MADD_LETTERS}).
 *
 * @param letter One letter, without marks.
 * @returns True for alif, waw, yaa and alif maqsura.
 * @example
 * ```ts
 * import { isMaddLetter } from '@istaqem/tajweed';
 *
 * isMaddLetter('ا'); // → true
 * isMaddLetter('ٱ'); // → false: hamzat al-wasl is not an alif of madd
 * ```
 */
export function isMaddLetter(letter: string): boolean {
  return MADD.has(letter);
}

/**
 * Whether a letter is one of the seven heavy letters ({@link ISTILA_LETTERS}).
 *
 * @param letter One letter, without marks.
 * @returns True for kha, sad, dad, ghayn, tta, qaf and dha.
 * @example
 * ```ts
 * import { isIstilaLetter } from '@istaqem/tajweed';
 *
 * isIstilaLetter('ص'); // → true
 * isIstilaLetter('س'); // → false
 * ```
 */
export function isIstilaLetter(letter: string): boolean {
  return ISTILA.has(letter);
}

/**
 * Whether a letter is a hamza in one of its five written forms ({@link HAMZA_LETTERS}).
 *
 * @param letter One letter, without marks.
 * @returns True for the hamza alone, on or under an alif, on a waw and on a yaa.
 * @remarks A hamza written as a mark over a tatweel is not a letter: look for it in the marks of the cluster.
 * @example
 * ```ts
 * import { isHamzaLetter } from '@istaqem/tajweed';
 *
 * isHamzaLetter('أ'); // → true
 * isHamzaLetter('ا'); // → false
 * ```
 */
export function isHamzaLetter(letter: string): boolean {
  return HAMZAS.has(letter);
}

/**
 * The vowel a letter carries, read from its marks.
 *
 * @param cluster A letter with its marks, as {@link clustersOf} gives it.
 * @returns `'a'`, `'u'` or `'i'` for a fatha, a damma or a kasra (a tanween counts as its vowel), `'sukun'` for
 * the pronounced sukun, and null for a letter with none of them.
 * @remarks A letter with only a shaddah, a maddah or the "not read" sukun gives null. Null therefore does not
 * mean "bare": compare `cluster.marks` with `''` for that.
 * @example
 * ```ts
 * import { clustersOf, vowelOfCluster } from '@istaqem/tajweed';
 *
 * clustersOf('بِسۡمِ').map(vowelOfCluster); // → ['i', 'sukun', 'i']
 * ```
 */
export function vowelOfCluster(cluster: Cluster): 'a' | 'u' | 'i' | 'sukun' | null {
  return vowelOf(cluster);
}

/** How a noon with a sukun, or a tanween, is read before a letter: the answer of {@link noonSakinahRule}. */
export type NoonSakinahRule =
  /** Read clearly, before a throat letter. */
  | 'izhar'
  /** Merged into the next letter with a ghunnah (yaa, noon, meem, waw). */
  | 'idghamWithGhunnah'
  /** Merged into the next letter without a ghunnah (lam, raa). */
  | 'idghamWithoutGhunnah'
  /** Turned into a meem, before a ba. */
  | 'iqlab'
  /** Hidden, with a ghunnah, before the fifteen other letters. */
  | 'ikhfa';

/**
 * How a noon with a sukun, or a tanween, is read before a given letter.
 *
 * @param next The letter that follows, without marks. For a hamza the text writes as a mark over its seat, pass a
 * hamza.
 * @param sameWord Whether that letter is in the same word as the noon. Default false. A tanween always ends its
 * word, so leave it out for a tanween.
 * @returns The rule, or null when `next` is not a letter that can follow (an alif, hamzat al-wasl, a sign, a Latin
 * letter, an empty string).
 * @remarks Use it to explain a rule or to build an exercise. To colour a verse, call `tajweedSpans`: it reads the
 * answer from the marks of the text and does not need this. Idgham needs two words: inside one word the noon is
 * read clearly, which in the Quran happens before a waw or a yaa only (dunya, bunyan, qinwan, sinwan). The function
 * gives the general rule; it does not know the few places where a reading stops or reads clearly by exception.
 * @example
 * ```ts
 * import { noonSakinahRule } from '@istaqem/tajweed';
 *
 * noonSakinahRule('ع'); // → 'izhar'
 * noonSakinahRule('ب'); // → 'iqlab'
 * noonSakinahRule('ي'); // → 'idghamWithGhunnah'
 * noonSakinahRule('ي', true); // → 'izhar', as in dunya
 * noonSakinahRule('ر'); // → 'idghamWithoutGhunnah'
 * noonSakinahRule('ت'); // → 'ikhfa'
 * noonSakinahRule('ا'); // → null
 * ```
 */
export function noonSakinahRule(next: string, sameWord = false): NoonSakinahRule | null {
  if (IZHAR_LETTERS.includes(next)) return 'izhar';
  if (next === IQLAB_LETTER) return 'iqlab';
  if (IDGHAM_LETTERS.includes(next)) {
    if (sameWord) return 'izhar';
    return IDGHAM_GHUNNAH_LETTERS.includes(next) ? 'idghamWithGhunnah' : 'idghamWithoutGhunnah';
  }
  return IKHFA_LETTERS.includes(next) ? 'ikhfa' : null;
}

/** How a meem with a sukun is read before a letter: the answer of {@link meemSakinahRule}. */
export type MeemSakinahRule =
  /** Hidden, with a ghunnah, before a ba (ikhfa shafawi). */
  | 'ikhfaShafawi'
  /** Merged into a following meem, with a ghunnah (idgham shafawi). */
  | 'idghamShafawi'
  /** Read clearly, before every other letter (izhar shafawi). */
  | 'izharShafawi';

/**
 * How a meem with a sukun is read before a given letter.
 *
 * @param next The letter that follows, without marks.
 * @returns The rule, or null when `next` is not a letter that can follow (an alif, a sign, a Latin letter, an
 * empty string).
 * @remarks The sibling of {@link noonSakinahRule} for the meem. In the KFGQPC text the first two cases are a meem
 * left bare, and the third a meem with its sukun written, which is what `tajweedRules` reads.
 * @example
 * ```ts
 * import { meemSakinahRule } from '@istaqem/tajweed';
 *
 * meemSakinahRule('ب'); // → 'ikhfaShafawi'
 * meemSakinahRule('م'); // → 'idghamShafawi'
 * meemSakinahRule('ف'); // → 'izharShafawi'
 * ```
 */
export function meemSakinahRule(next: string): MeemSakinahRule | null {
  if (next === BA) return 'ikhfaShafawi';
  if (next === MEEM) return 'idghamShafawi';
  return noonSakinahRule(next) ? 'izharShafawi' : null;
}
