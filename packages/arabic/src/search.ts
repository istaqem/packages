import { hasArabic } from './detect';
import { normalizeAlef } from './letters';
import { collapseSpaces, stripAccents, stripTashkeel } from './marks';

const ALEF = '\u0627';
const DAGGER_ALEF = '\u0670';
const WAW = '\u0648';
const YA = '\u064A';
const HA = '\u0647';
const TA_MARBUTA = '\u0629';

/**
 * Text folded for search: lower case, without Latin accents or Arabic diacritics, with a hamza on a seat read
 * as the seat (أ, إ, آ match ا; ؤ matches و, ئ matches ي), and with the Quran script's alef wasla read as alef
 * (ٱللَّهِ matches الله).
 *
 * @param text A title, a name or a query, in any of the languages of your app.
 * @returns The folded text. Spaces, digits and punctuation are untouched.
 * @remarks Fold both the text and the query, then compare with `includes` or `===`. This is the gentle fold,
 *   for titles and names in several languages at once: it keeps ة and ى as they are, keeps the lone hamza and
 *   the tatweel, and does not touch spaces. For a search inside long Arabic text use the stronger
 *   {@link foldArabic}; for the Quran's own spelling use {@link foldUthmani}. Other letters with a detachable
 *   sign fold too, as Unicode decomposes them: Russian й matches и. Do not show the folded text: it is for
 *   comparing only.
 * @example
 * ```ts
 * foldForSearch('Ramadán') === foldForSearch('ramadan'); // → true
 * foldForSearch('أذكار الصباح'); // → 'اذكار الصباح'
 * foldForSearch('وَلَذِكۡرُ ٱللَّهِ').includes(foldForSearch('الله')); // → true
 * foldForSearch('Morning Adhkar').includes(foldForSearch('ADHKAR')); // → true
 * ```
 */
export function foldForSearch(text: string): string {
  return normalizeAlef(stripTashkeel(stripAccents(text.toLowerCase())));
}

/**
 * Latin, Cyrillic or Greek text folded for search: without accents, in lower case, and with the curly
 * apostrophe and the backtick read as a straight apostrophe.
 *
 * @param text A translation, a transliteration, a city name, a query.
 * @returns The folded text. Spaces are untouched.
 * @remarks Use it for text that is not Arabic: "Sha’bán" and "sha'ban" fold to the same string. Arabic letters
 *   pass through, but a hamza on a seat is split from it and left as a mark: for Arabic use {@link foldArabic}.
 *   Add {@link collapseSpaces} when the text may have line breaks or double spaces.
 * @example
 * ```ts
 * foldLatin('Sha’bán'); // → "sha'ban"
 * foldLatin('Prière du MATIN'); // → 'priere du matin'
 * foldLatin('Ṣalāh'); // → 'salah'
 * ```
 */
export function foldLatin(text: string): string {
  return stripAccents(text)
    .toLowerCase()
    .replace(/[\u2019`]/g, "'");
}

/** Everything {@link foldArabic} drops: the marks, the Quranic signs, the tatweel, the lone hamza, invisible characters. */
const ARABIC_DROP = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u0621\u200B-\u200F]/g;
const ARABIC_ALEFS = /[\u0622\u0623\u0625\u0671]/g;
const ARABIC_YAS = /[\u0649\u0626\u06CC]/g;
const WAW_HAMZA = /\u0624/g;
const TA_MARBUTAS = /\u0629/g;

/**
 * Arabic text folded for a loose search: without diacritics, Quranic signs, tatweel or invisible characters; all
 * forms of alif as ا; ى, ئ and ی as ي; ؤ as و; ة as ه; the lone hamza dropped; one space between words.
 *
 * @param text Arabic text: a hadith, a dhikr, a name, a query.
 * @returns The folded text, without spaces at either end.
 * @remarks This is the strong fold: it makes what people type on a phone ("الصلاه", "مومن", "شي") find the
 *   correct spelling. It is the same as applying {@link stripTashkeel}, {@link stripQuranMarks},
 *   {@link stripTatweel}, {@link stripInvisible}, {@link stripHamza}, {@link normalizeAlef},
 *   {@link normalizeHamza}, {@link normalizeYa}, {@link normalizeTaMarbuta} and {@link collapseSpaces} in a
 *   row, in one pass. Fold the text once and keep the result if you search it often. It does not know the
 *   Quran's own spelling (ٱلصَّلَوٰةَ for الصلاة): use {@link foldUthmani} for the mushaf text. Latin letters are
 *   not changed: use {@link foldLatin} for them.
 * @example
 * ```ts
 * foldArabic('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ'); // → 'انما الاعمال بالنيات'
 * foldArabic('الصَّلَاة'); // → 'الصلاه'
 * foldArabic('شَيْءٌ'); // → 'شي'
 * foldArabic('  رمضـــان   كريم '); // → 'رمضان كريم'
 * ```
 */
export function foldArabic(text: string): string {
  return text
    .replace(ARABIC_DROP, '')
    .replace(ARABIC_ALEFS, ALEF)
    .replace(ARABIC_YAS, YA)
    .replace(WAW_HAMZA, WAW)
    .replace(TA_MARBUTAS, HA)
    .replace(/\s+/g, ' ')
    .trim();
}

/** A folded text with, for each of its characters, where that character came from in the text it was made of. */
export interface FoldedText {
  /** The folded text. */
  text: string;
  /** `map[i]` is the index, in the source text, of the character that gave `text[i]`. As long as `text`. */
  map: number[];
}

/**
 * Harakat, Quranic marks (U+0610 to 061A, 064B to 065F, 06D6 to 06ED, 08D3 to 08FF) and the tatweel. The small ya
 * signs (U+06E6, U+06E7) are letters here, and so is the superscript alif, which {@link foldUthmani} reads as an alif.
 */
function isSkeletonMark(char: string): boolean {
  const code = char.charCodeAt(0);
  return (
    (code >= 0x0610 && code <= 0x061a) ||
    (code >= 0x064b && code <= 0x065f) ||
    (code >= 0x06d6 && code <= 0x06ed && code !== 0x06e6 && code !== 0x06e7) ||
    (code >= 0x08d3 && code <= 0x08ff) ||
    code === 0x0640
  );
}

const isSkeletonSpace = (char: string) => char === ' ' || char === '\n' || char === '\u00A0' || char === '\t';

/** The next base letter after position `at` (skipping marks), or '' at the end. */
function baseAfter(text: string, at: number): string {
  let next = at + 1;
  while (next < text.length && isSkeletonMark(text[next])) next++;
  return text[next] ?? '';
}

/** What the letter at `at` is in the skeleton: itself, another letter, or nothing. */
function skeletonLetter(text: string, at: number): string {
  const char = text[at];
  switch (char) {
    case '\u0623': // alef with hamza above
    case '\u0625': // alef with hamza below
    case '\u0622': // alef with madda
    case '\u0671': // alef wasla
    case DAGGER_ALEF:
      return ALEF;
    case '\u0649': // alef maqsura
    case '\u0626': // ya with hamza
    case '\u06CC': // Persian ya
    case '\u06E6': // small ya
    case '\u06E7': // small high ya
      return YA;
    case '\u0624': // waw with hamza
      return WAW;
    case TA_MARBUTA:
      return HA;
    case '\u0621': // lone hamza
      return '';
    case WAW: {
      // waw + superscript alef before a ta marbuta, an alef or the end of the word (salah, zakah, riba) is an
      // alef: the waw goes and the superscript alef becomes the alef. Elsewhere (walidayhi) it is a real waw.
      if (baseAfter(text, at) !== DAGGER_ALEF) return WAW;
      const after = baseAfter(text, text.indexOf(DAGGER_ALEF, at));
      return after === '' || after === TA_MARBUTA || after === ALEF || isSkeletonSpace(after) ? '' : WAW;
    }
    default:
      return char;
  }
}

/**
 * The Quran's Uthmanic text folded to the skeleton a modern spelling can be compared with, together with the
 * position of each kept character in the source. {@link foldUthmani} is the same without the positions.
 *
 * @param text A verse in the Uthmanic script, or a query.
 * @returns The skeleton and its map. `map[i]` is the index in `text` of the character behind `text[i]` of the
 *   result; a space stands for the first of the spaces it replaced.
 * @remarks Use the map to mark a match in the verse as it is written, with all its marks: find the match in
 *   `folded.text`, then take `map[at]` and `map[at + length - 1]`. {@link findMatches} does exactly that for
 *   you; call this directly only for your own matching.
 * @example
 * ```ts
 * const folded = foldUthmaniMapped('ٱلرَّحۡمَٰنِ');
 *
 * folded.text; // → 'الرحمان'
 * folded.map; // → [0, 1, 2, 5, 7, 9, 10]
 * ```
 */
export function foldUthmaniMapped(text: string): FoldedText {
  let out = '';
  const map: number[] = [];
  let afterSpace = true;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (isSkeletonSpace(char)) {
      if (afterSpace) continue;
      out += ' ';
      map.push(i);
      afterSpace = true;
      continue;
    }
    if (isSkeletonMark(char)) continue;
    const letter = skeletonLetter(text, i);
    if (!letter) continue;
    out += letter;
    map.push(i);
    afterSpace = false;
  }
  // Only a space at the end can need trimming (those at the start are never written); its position goes with it.
  if (out.endsWith(' ')) {
    map.pop();
    return { text: out.slice(0, -1), map };
  }
  return { text: out, map };
}

/**
 * The Quran's Uthmanic text folded to a skeleton that a modern spelling can be compared with: no diacritics,
 * recitation marks or tatweel; one form of alif, ya and waw; ة as ه; no lone hamza; the superscript alif written
 * as a full alif (ٱلرَّحۡمَٰنِ gives الرحمان); and the waw that carries a superscript alif before a ta marbuta, an
 * alif or the end of the word read as that alif (ٱلصَّلَوٰةَ gives الصلاه, as الصلاة does).
 *
 * @param text A verse in the Uthmanic script (KFGQPC Hafs), or a query to compare with one.
 * @returns The skeleton, with one space between words and none at the ends.
 * @remarks Use it for the Quran text only; for hadith, adhkar and other Arabic use {@link foldArabic}. Folding
 *   is half of the comparison: today's spelling leaves out alifs the mushaf marks, or writes alifs the mushaf
 *   leaves to a superscript sign (الرحمن against الرحمان), so compare with {@link uthmaniPattern} rather than
 *   `includes`. {@link findMatches} with the kind `'uthmani'` does both.
 * @example
 * ```ts
 * foldUthmani('ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'); // → 'الرحمان الرحيم'
 * foldUthmani('ٱلصَّلَوٰةَ') === foldUthmani('الصلاة'); // → true
 * uthmaniPattern('الرحمن').test(foldUthmani('ٱلرَّحۡمَٰنِ')); // → true
 * ```
 */
export function foldUthmani(text: string): string {
  return foldUthmaniMapped(text).text;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The source of {@link uthmaniPattern}: an alef may sit between any two letters, spaces between words are optional. */
function uthmaniPatternSource(skeleton: string): string {
  let out = '';
  for (let i = 0; i < skeleton.length; i++) {
    const char = skeleton[i];
    if (char === ' ') {
      out += ' ?';
      continue;
    }
    out += escapeRegExp(char);
    const next = skeleton[i + 1];
    if (next && next !== ' ' && char !== ALEF && next !== ALEF) out += `${ALEF}?`;
  }
  return out;
}

/**
 * A pattern that finds a query, typed in today's spelling, in text folded with {@link foldUthmani}: between any
 * two letters of the query an alif may be present in the text, and the space between two words is optional.
 *
 * @param query What the person typed, with or without diacritics. It is folded with {@link foldUthmani} first.
 * @returns A regular expression to `test` or `exec` on a folded verse. It has no flags.
 * @remarks Modern spelling omits alifs that the mushaf marks with a superscript sign (الرحمن, هذا, ذلك), and the
 *   mushaf writes as one word what is typed as two (يا أيها). Build the pattern once per query and run it over
 *   verses you folded once. A query with no letter in it gives a pattern that matches everything: check that
 *   `foldUthmani(query)` is not empty first.
 * @example
 * ```ts
 * const pattern = uthmaniPattern('الرحمن');
 *
 * pattern.test(foldUthmani('بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ')); // → true
 * uthmaniPattern('يا أيها').test(foldUthmani('يَٰٓأَيُّهَا ٱلنَّاسُ')); // → true
 * uthmaniPattern('الرحيم').test(foldUthmani('ٱلرَّحۡمَٰنِ')); // → false
 * ```
 */
export function uthmaniPattern(query: string): RegExp {
  return new RegExp(uthmaniPatternSource(foldUthmani(query)));
}

/** The options of {@link foldLatinMapped}. */
export interface FoldLatinMappedOptions {
  /** Turn every run of spaces and line breaks into one space and drop those at the ends. Default false. */
  collapseSpaces?: boolean;
}

/** Folds a text one character at a time, keeping where each folded character came from; spaces are collapsed. */
function foldCollapsed(text: string, foldChar: (char: string) => string): FoldedText {
  let out = '';
  const map: number[] = [];
  let afterSpace = true;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (/\s/.test(char)) {
      if (!afterSpace) {
        out += ' ';
        map.push(i);
        afterSpace = true;
      }
      continue;
    }
    // One character at a time folds the same way as the whole text: none of the rules look at a neighbour
    // (a precomposed Latin letter folds to its base letter; a combining accent on its own folds to nothing).
    for (const folded of foldChar(char)) {
      out += folded;
      map.push(i);
      afterSpace = false;
    }
  }
  if (out.endsWith(' ')) {
    map.pop();
    return { text: out.slice(0, -1), map };
  }
  return { text: out, map };
}

/**
 * Arabic text folded as {@link foldArabic} does, together with the position of each kept character in the
 * source.
 *
 * @param text Arabic text with its diacritics.
 * @returns The folded text (the same string as `foldArabic(text)`) and its map.
 * @remarks Use the map to mark a match in the text as it is written. {@link findMatches} does that for you;
 *   call this directly only for your own matching.
 * @example
 * ```ts
 * const folded = foldArabicMapped('بِسْمِ اللَّهِ');
 *
 * folded.text; // → 'بسم الله'
 * folded.map; // → [0, 2, 4, 6, 7, 8, 9, 12]
 * ```
 */
export function foldArabicMapped(text: string): FoldedText {
  return foldCollapsed(text, foldArabic);
}

/**
 * Latin text folded as {@link foldLatin} does, together with the position of each kept character in the source.
 *
 * @param text A translation, a transliteration, a name.
 * @param options `collapseSpaces: true` writes one space for each run of spaces and line breaks and none at the
 *   ends (what `collapseSpaces(foldLatin(text))` gives). Left out, spaces are kept as they are.
 * @returns The folded text and its map.
 * @remarks Use the map to mark a match in the text as it is written. A letter typed as a letter and a separate
 *   accent keeps the position of the letter; the accent gives nothing. {@link findMatches} with the kind
 *   `'latin'` does the matching for you.
 * @example
 * ```ts
 * const folded = foldLatinMapped('Ṣalāh  time', { collapseSpaces: true });
 *
 * folded.text; // → 'salah time'
 * folded.map; // → [0, 1, 2, 3, 4, 5, 7, 8, 9, 10]
 * ```
 */
export function foldLatinMapped(text: string, options: FoldLatinMappedOptions = {}): FoldedText {
  if (options.collapseSpaces) return foldCollapsed(text, foldLatin);
  let out = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    for (const folded of foldLatin(text[i])) {
      out += folded;
      map.push(i);
    }
  }
  return { text: out, map };
}

/** A stretch of a text: from `start` up to, not including, `end`. `text.slice(start, end)` gives it. */
export interface TextRange {
  /** The index of the first character. */
  start: number;
  /** The index after the last character. */
  end: number;
}

/**
 * How {@link findMatches} compares a query with a text: `'arabic'` with {@link foldArabic} (hadith, adhkar, any
 * ordinary Arabic), `'uthmani'` with {@link foldUthmani} and {@link uthmaniPattern} (the Quran text), `'latin'`
 * with {@link foldLatin} (translations and transliterations).
 */
export type MatchKind = 'arabic' | 'uthmani' | 'latin';

/** The folded text of each kind, and what a character of the source gives on its own (nothing: it is a mark). */
const foldedFor = (text: string, kind: MatchKind): FoldedText =>
  kind === 'uthmani'
    ? foldUthmaniMapped(text)
    : kind === 'arabic'
      ? foldArabicMapped(text)
      : foldLatinMapped(text, { collapseSpaces: true });

const foldQuery = (query: string, kind: MatchKind): string =>
  kind === 'uthmani' ? foldUthmani(query.trim()) : kind === 'arabic' ? foldArabic(query) : collapseSpaces(foldLatin(query));

/** Whether the character after a match still belongs to its last letter: a mark, or anything the fold drops. */
function belongsToLetter(char: string, kind: MatchKind): boolean {
  if (kind === 'uthmani') return isSkeletonMark(char);
  return !/\s/.test(char) && (kind === 'arabic' ? foldArabic(char) : foldLatin(char)) === '';
}

/** The stretch of the source text behind `length` characters of the folded text from `at`, with the marks that follow. */
function sourceRange(text: string, folded: FoldedText, at: number, length: number, kind: MatchKind): TextRange {
  let end = folded.map[at + length - 1] + 1;
  while (end < text.length && belongsToLetter(text[end], kind)) end++;
  return { start: folded.map[at], end };
}

/** Where each query (already folded) first is in the folded text from `from` on: `[at, length]`, or null. */
function locate(folded: string, query: string, kind: MatchKind, from: number): [number, number] | null {
  if (kind === 'uthmani') {
    const found = new RegExp(uthmaniPatternSource(query), 'g');
    found.lastIndex = from;
    const match = found.exec(folded);
    return match ? [match.index, match[0].length] : null;
  }
  const at = folded.indexOf(query, from);
  return at < 0 ? null : [at, query.length];
}

/**
 * Every place a query is found in a text, ignoring diacritics and letter forms, as ranges of the ORIGINAL text:
 * what you need to highlight the matches in text shown with its tashkeel.
 *
 * @param text The text as it is displayed: a verse, a hadith, a dhikr, a translation.
 * @param query What the person typed, with or without diacritics.
 * @param kind How to compare. Left out: `'arabic'` when the query has Arabic in it, else `'latin'`. Pass
 *   `'uthmani'` yourself for the Quran text.
 * @returns The matches in reading order, without overlaps. Each range starts at the first letter of the match
 *   and ends after the diacritics of its last letter. An empty list when there is none, or when the query folds
 *   to nothing (only spaces or marks).
 * @remarks The whole query must be found as one phrase. Give each range to {@link splitAtRange}, or all of them
 *   to {@link markRanges}, to get the pieces to draw. To know only whether a text matches, fold the text once
 *   with the fold of the kind and keep it: folding on every keystroke is what makes a search slow. The common
 *   mistake is to search the stripped text and use those indexes on the vocalised one: they do not line up.
 * @example
 * ```ts
 * const text = 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ';
 *
 * findMatches(text, 'الله'); // → [{ start: 7, end: 14 }]
 * findMatches(text, 'الر').length; // → 2
 * findMatches('The Night Prayer; the night', 'NIGHT'); // → [{ start: 4, end: 9 }, { start: 22, end: 27 }]
 * findMatches(text, 'xyz'); // → []
 * ```
 */
export function findMatches(text: string, query: string, kind: MatchKind = hasArabic(query) ? 'arabic' : 'latin'): TextRange[] {
  const needle = foldQuery(query, kind);
  if (!needle) return [];
  const folded = foldedFor(text, kind);
  const ranges: TextRange[] = [];
  let from = 0;
  for (let found = locate(folded.text, needle, kind, from); found; found = locate(folded.text, needle, kind, from)) {
    ranges.push(sourceRange(text, folded, found[0], found[1], kind));
    from = found[0] + found[1];
  }
  return ranges;
}

/**
 * The first place a query is found in a text, ignoring diacritics and letter forms, as a range of the ORIGINAL
 * text.
 *
 * @param text The text as it is displayed.
 * @param query What the person typed.
 * @param kind How to compare, as in {@link findMatches}. Left out: `'arabic'` when the query has Arabic in it,
 *   else `'latin'`.
 * @returns The range of the first match, or `null` when there is none.
 * @remarks Use it for a list of search results, where one marked match per row is enough; use
 *   {@link findMatches} to mark them all.
 * @example
 * ```ts
 * findMatch('ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ', 'العالمين', 'uthmani'); // → { start: 24, end: 37 }
 * findMatch('In the name of Allah', 'ALLAH'); // → { start: 15, end: 20 }
 * findMatch('In the name of Allah', 'mercy'); // → null
 * ```
 */
export function findMatch(text: string, query: string, kind: MatchKind = hasArabic(query) ? 'arabic' : 'latin'): TextRange | null {
  const needle = foldQuery(query, kind);
  if (!needle) return null;
  const folded = foldedFor(text, kind);
  const found = locate(folded.text, needle, kind, 0);
  return found && sourceRange(text, folded, found[0], found[1], kind);
}

/**
 * The earliest match of any of several queries in a text, as a range of the ORIGINAL text.
 *
 * @param text The text as it is displayed.
 * @param queries The phrases or words to look for. Empty ones are skipped.
 * @param kind How to compare, as in {@link findMatches}. Left out: `'arabic'` when a query has Arabic in it,
 *   else `'latin'`.
 * @returns The range of the match that starts first; when two start at the same place, the one listed first.
 *   `null` when none is found.
 * @remarks Use it when a search falls back from a phrase to its words ("all of these words, anywhere"): pass
 *   the words and mark the first one that appears in each result.
 * @example
 * ```ts
 * findFirstOf('إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', ['النيات', 'الاعمال']); // → { start: 9, end: 21 }
 * findFirstOf('Actions are by intentions', ['intentions', 'actions']); // → { start: 0, end: 7 }
 * findFirstOf('Actions are by intentions', ['deeds']); // → null
 * ```
 */
export function findFirstOf(
  text: string,
  queries: readonly string[],
  kind: MatchKind = queries.some(hasArabic) ? 'arabic' : 'latin',
): TextRange | null {
  const folded = foldedFor(text, kind);
  let first: [number, number] | null = null;
  for (const query of queries) {
    const needle = foldQuery(query, kind);
    const found = needle ? locate(folded.text, needle, kind, 0) : null;
    if (found && (!first || found[0] < first[0])) first = found;
  }
  return first && sourceRange(text, folded, first[0], first[1], kind);
}

/**
 * A text cut at a range: what is before it, the range itself, and what is after it.
 *
 * @param text The text the range was found in.
 * @param range A range, as {@link findMatch} returns it.
 * @returns `[before, match, after]`. Joined, the three give back the text.
 * @remarks Draw the three pieces in a row and give the middle one the highlight colour. On Android, nested
 *   coloured runs can break the joining of Arabic letters when a range ends inside a word: test there.
 * @example
 * ```ts
 * splitAtRange('In the name of Allah', { start: 15, end: 20 }); // → ['In the name of ', 'Allah', '']
 *
 * const text = 'بِسْمِ اللَّهِ';
 * const match = findMatch(text, 'الله');
 * if (match) splitAtRange(text, match)[1] === 'اللَّهِ'; // → true
 * ```
 */
export function splitAtRange(text: string, range: TextRange): [before: string, match: string, after: string] {
  return [text.slice(0, range.start), text.slice(range.start, range.end), text.slice(range.end)];
}

/** A piece of a text, as {@link markRanges} returns it. */
export interface MarkedPart {
  /** The characters of the piece, exactly as they are in the source text. */
  text: string;
  /** True when the piece is one of the ranges (a match to highlight). */
  match: boolean;
}

/**
 * A text cut into the pieces to draw when several ranges of it are highlighted.
 *
 * @param text The text the ranges were found in.
 * @param ranges Ranges in reading order that do not overlap, as {@link findMatches} returns them.
 * @returns The pieces in order: joined, their texts give back `text`. Empty pieces are left out, so a text
 *   without ranges is one piece (and the empty text gives no piece).
 * @example
 * ```ts
 * markRanges('The Night Prayer', [{ start: 4, end: 9 }]);
 * // → [{ text: 'The ', match: false }, { text: 'Night', match: true }, { text: ' Prayer', match: false }]
 *
 * const verse = 'قُلۡ هُوَ ٱللَّهُ أَحَدٌ';
 * markRanges(verse, findMatches(verse, 'الله', 'uthmani')).map((part) => part.match); // → [false, true, false]
 * ```
 */
export function markRanges(text: string, ranges: readonly TextRange[]): MarkedPart[] {
  const parts: MarkedPart[] = [];
  let at = 0;
  for (const range of ranges) {
    if (range.start > at) parts.push({ text: text.slice(at, range.start), match: false });
    if (range.end > range.start) parts.push({ text: text.slice(range.start, range.end), match: true });
    at = range.end;
  }
  if (at < text.length) parts.push({ text: text.slice(at), match: false });
  return parts;
}
