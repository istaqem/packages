/**
 * Verse references and runs of verses: writing and reading "2:255", comparing two verses, stepping to the next
 * or the previous one across surah borders, and measuring, listing and cutting ranges.
 */
import { isValidVerse, SURAH_COUNT, VERSE_COUNT, type VerseRange, type VerseRef, verseAt, verseCount, verseIndex } from './quran';

/** The part of a range that lies in one surah. */
export interface SurahSpan {
  /** Surah number, 1 to 114. */
  surah: number;
  /** The first verse of the range in this surah. */
  from: number;
  /** The last verse of the range in this surah. */
  to: number;
}

const whole = (digits: string) => Number(digits);

/** The whole-Quran numbers of a range's two ends, after checking both exist and are in order. */
function ends(range: VerseRange): [number, number] {
  const first = verseIndex(range.first.surah, range.first.ayah);
  const last = verseIndex(range.last.surah, range.last.ayah);
  if (last < first) {
    throw new RangeError(`A range must not end before it starts, got ${keyOf(range.first)} to ${keyOf(range.last)}`);
  }
  return [first, last];
}

const keyOf = ({ surah, ayah }: VerseRef) => `${surah}:${ayah}`;
const refOrUndefined = (surah: number, ayah: number): VerseRef | undefined => (isValidVerse(surah, ayah) ? { surah, ayah } : undefined);

// ---------- Keys ----------

/**
 * A verse written the usual way, "surah:ayah".
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The key, for example "2:255".
 * @throws RangeError when the verse does not exist.
 * @remarks Use the key as an id: for a bookmark, a list key, a link or a file name. `parseVerseKey` reads it
 *   back. It is not meant for showing to readers in languages that write other digits.
 * @example
 * ```ts
 * verseKey(2, 255); // → '2:255'
 * ```
 */
export function verseKey(surah: number, ayah: number): string {
  verseIndex(surah, ayah);
  return `${surah}:${ayah}`;
}

/**
 * The verse a "surah:ayah" key names: the opposite of `verseKey`.
 *
 * @param key Text such as "2:255". Spaces around it are ignored.
 * @returns The verse, or `undefined` when the text is not a key or the verse does not exist.
 * @remarks Strict on purpose: it reads what `verseKey` writes and nothing else, so it is safe on saved data and
 *   links. For what a person types into a search box ("2 255", "2.255", "36") use `parseReference`.
 * @example
 * ```ts
 * parseVerseKey('2:255'); // → { surah: 2, ayah: 255 }
 * parseVerseKey('2:287'); // → undefined
 * parseVerseKey('2'); // → undefined
 * ```
 */
export function parseVerseKey(key: string): VerseRef | undefined {
  const match = /^(\d{1,3}):(\d{1,3})$/.exec(key.trim());
  return match ? refOrUndefined(whole(match[1]), whole(match[2])) : undefined;
}

/**
 * The verse a person means when they type a reference.
 *
 * @param text What was typed: "2:255", "2 255", "2.255", or a surah number alone ("36"), which means its first
 *   verse.
 * @returns The verse, or `undefined` when the text is not a reference or the verse does not exist.
 * @remarks Made for a search box: try it on the query before searching the text. It reads Western digits only,
 *   and no surah names. For keys your own code wrote, use the stricter `parseVerseKey`.
 * @example
 * ```ts
 * parseReference('2 255'); // → { surah: 2, ayah: 255 }
 * parseReference('2.255'); // → { surah: 2, ayah: 255 }
 * parseReference('36'); // → { surah: 36, ayah: 1 }
 * parseReference('115'); // → undefined
 * parseReference('mercy'); // → undefined
 * ```
 */
export function parseReference(text: string): VerseRef | undefined {
  const match = /^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/.exec(text) ?? /^(\d{1,3})$/.exec(text);
  return match ? refOrUndefined(whole(match[1]), whole(match[2] ?? '1')) : undefined;
}

/**
 * A run of verses written as a key.
 *
 * @param range The run, both ends included.
 * @returns "2:255" for a single verse, "2:255-257" inside one surah, "2:285-3:2" across surahs.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @remarks `parseRangeKey` reads it back.
 * @example
 * ```ts
 * rangeKey({ first: { surah: 2, ayah: 255 }, last: { surah: 2, ayah: 257 } }); // → '2:255-257'
 * rangeKey({ first: { surah: 2, ayah: 285 }, last: { surah: 3, ayah: 2 } }); // → '2:285-3:2'
 * rangeKey({ first: { surah: 2, ayah: 255 }, last: { surah: 2, ayah: 255 } }); // → '2:255'
 * ```
 */
export function rangeKey(range: VerseRange): string {
  const [first, last] = ends(range);
  if (first === last) return keyOf(range.first);
  const end = range.first.surah === range.last.surah ? String(range.last.ayah) : keyOf(range.last);
  return `${keyOf(range.first)}-${end}`;
}

/**
 * The run of verses a range key names: the opposite of `rangeKey`.
 *
 * @param key "2:255-257", "2:285-3:2", or a single verse "2:255". Spaces around it are ignored.
 * @returns The range, or `undefined` when the text is not a range key, a verse does not exist, or the range ends
 *   before it starts.
 * @example
 * ```ts
 * parseRangeKey('2:255-257'); // → { first: { surah: 2, ayah: 255 }, last: { surah: 2, ayah: 257 } }
 * parseRangeKey('2:285-3:2'); // → { first: { surah: 2, ayah: 285 }, last: { surah: 3, ayah: 2 } }
 * parseRangeKey('2:255'); // → { first: { surah: 2, ayah: 255 }, last: { surah: 2, ayah: 255 } }
 * parseRangeKey('2:257-255'); // → undefined
 * ```
 */
export function parseRangeKey(key: string): VerseRange | undefined {
  const match = /^(\d{1,3}):(\d{1,3})(?:-(?:(\d{1,3}):)?(\d{1,3}))?$/.exec(key.trim());
  if (!match) return undefined;
  const first = { surah: whole(match[1]), ayah: whole(match[2]) };
  const last = { surah: whole(match[3] ?? match[1]), ayah: whole(match[4] ?? match[2]) };
  const range = { first, last };
  return isValidRange(range) ? range : undefined;
}

// ---------- Comparing ----------

/**
 * Which of two verses comes first in the mushaf.
 *
 * @param a A verse.
 * @param b Another verse.
 * @returns A negative number when `a` comes before `b`, zero when they are the same verse, a positive number
 *   when `a` comes after. The number is how many verses apart they are.
 * @throws RangeError when either verse does not exist.
 * @remarks It has the shape `Array.prototype.sort` wants, so `verses.sort(compareVerses)` puts bookmarks in
 *   mushaf order. Comparing surah then ayah by hand works too, but this also gives the distance.
 * @example
 * ```ts
 * compareVerses({ surah: 2, ayah: 255 }, { surah: 3, ayah: 1 }); // → -32
 * compareVerses({ surah: 2, ayah: 255 }, { surah: 2, ayah: 255 }); // → 0
 * [{ surah: 3, ayah: 1 }, { surah: 1, ayah: 5 }].sort(compareVerses)[0]; // → { surah: 1, ayah: 5 }
 * ```
 */
export function compareVerses(a: VerseRef, b: VerseRef): number {
  return verseIndex(a.surah, a.ayah) - verseIndex(b.surah, b.ayah);
}

/**
 * Whether a range is usable: both ends exist and the last is not before the first.
 *
 * @param range The range to check.
 * @returns True when every range function will accept it.
 * @remarks Never throws. Check ranges that come from a link or saved data with it first.
 * @example
 * ```ts
 * isValidRange({ first: { surah: 2, ayah: 1 }, last: { surah: 2, ayah: 5 } }); // → true
 * isValidRange({ first: { surah: 2, ayah: 5 }, last: { surah: 2, ayah: 1 } }); // → false
 * isValidRange({ first: { surah: 2, ayah: 1 }, last: { surah: 2, ayah: 300 } }); // → false
 * ```
 */
export function isValidRange(range: VerseRange): boolean {
  const { first, last } = range;
  if (!isValidVerse(first.surah, first.ayah) || !isValidVerse(last.surah, last.ayah)) return false;
  return compareVerses(first, last) <= 0;
}

/**
 * Whether a verse lies inside a range.
 *
 * @param range The range, both ends included.
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns True when the verse is the first, the last or between them.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @example
 * ```ts
 * isInRange(juzRange(3), 2, 255); // → true
 * isInRange(juzRange(3), 2, 142); // → false
 * ```
 */
export function isInRange(range: VerseRange, surah: number, ayah: number): boolean {
  const [first, last] = ends(range);
  const index = verseIndex(surah, ayah);
  return index >= first && index <= last;
}

// ---------- Stepping ----------

/**
 * The verse a number of verses away, across surah borders.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @param by How many verses to move: positive forwards, negative backwards. A whole number.
 * @returns The verse reached, or `undefined` when that would be before 1:1 or after 114:6.
 * @throws RangeError when the starting verse does not exist or `by` is not a whole number.
 * @example
 * ```ts
 * verseOffset(2, 286, 1); // → { surah: 3, ayah: 1 }
 * verseOffset(2, 255, -10); // → { surah: 2, ayah: 245 }
 * verseOffset(114, 6, 1); // → undefined
 * ```
 */
export function verseOffset(surah: number, ayah: number, by: number): VerseRef | undefined {
  const index = verseIndex(surah, ayah);
  if (!Number.isInteger(by)) throw new RangeError(`The number of verses to move must be a whole number, got ${by}`);
  const target = index + by;
  return target >= 1 && target <= VERSE_COUNT ? verseAt(target) : undefined;
}

/**
 * The verse after a verse.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The next verse (the first verse of the next surah after a surah's last), or `undefined` after 114:6.
 * @throws RangeError when the verse does not exist.
 * @remarks The mistake to avoid is `ayah + 1`: it leaves the surah at its last verse.
 * @example
 * ```ts
 * nextVerse(2, 255); // → { surah: 2, ayah: 256 }
 * nextVerse(2, 286); // → { surah: 3, ayah: 1 }
 * nextVerse(114, 6); // → undefined
 * ```
 */
export function nextVerse(surah: number, ayah: number): VerseRef | undefined {
  return verseOffset(surah, ayah, 1);
}

/**
 * The verse before a verse.
 *
 * @param surah Surah number, 1 to 114.
 * @param ayah Verse number inside the surah.
 * @returns The previous verse (the last verse of the surah before, from a surah's first), or `undefined`
 *   before 1:1.
 * @throws RangeError when the verse does not exist.
 * @example
 * ```ts
 * previousVerse(3, 1); // → { surah: 2, ayah: 286 }
 * previousVerse(1, 1); // → undefined
 * ```
 */
export function previousVerse(surah: number, ayah: number): VerseRef | undefined {
  return verseOffset(surah, ayah, -1);
}

/**
 * The existing verse nearest to a surah and verse number that may be out of range.
 *
 * @param surah A surah number; below 1 becomes 1, above 114 becomes 114, a fraction is rounded down.
 * @param ayah A verse number; below 1 becomes 1, past the surah's end becomes its last verse.
 * @returns A verse that exists. A value that is not a number counts as 1.
 * @remarks Never throws. Use it to open the reader from a link or an old bookmark, where a rejected number
 *   would leave the reader nowhere. Use `isValidVerse` when a wrong number should be refused instead.
 * @example
 * ```ts
 * clampVerse(2, 300); // → { surah: 2, ayah: 286 }
 * clampVerse(0, 5); // → { surah: 1, ayah: 5 }
 * clampVerse(120, 0); // → { surah: 114, ayah: 1 }
 * clampVerse(NaN, NaN); // → { surah: 1, ayah: 1 }
 * ```
 */
export function clampVerse(surah: number, ayah: number): VerseRef {
  const within = (value: number, max: number) => Math.min(max, Math.max(1, Math.floor(value) || 1));
  const s = within(surah, SURAH_COUNT);
  return { surah: s, ayah: within(ayah, verseCount(s)) };
}

// ---------- Ranges ----------

/**
 * The whole Quran as a range.
 *
 * @returns From 1:1 to 114:6 (a new object on every call).
 * @example
 * ```ts
 * quranRange(); // → { first: { surah: 1, ayah: 1 }, last: { surah: 114, ayah: 6 } }
 * ```
 */
export function quranRange(): VerseRange {
  return { first: verseAt(1), last: verseAt(VERSE_COUNT) };
}

/**
 * How many verses a range holds.
 *
 * @param range The range, both ends included.
 * @returns The number of verses, at least 1.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @example
 * ```ts
 * rangeLength(juzRange(1)); // → 148
 * rangeLength(quranRange()); // → 6236
 * ```
 */
export function rangeLength(range: VerseRange): number {
  const [first, last] = ends(range);
  return last - first + 1;
}

/**
 * Every verse of a range, in order.
 *
 * @param range The range, both ends included.
 * @returns One reference per verse (a new list on every call).
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @remarks Fine for a page, a quarter or a juz. For a count use `rangeLength`, and to work surah by surah
 *   (downloading audio, loading text) use `rangeBySurah`, which does not build a long list.
 * @example
 * ```ts
 * versesInRange({ first: { surah: 1, ayah: 6 }, last: { surah: 2, ayah: 2 } }); // → [{ surah: 1, ayah: 6 }, { surah: 1, ayah: 7 }, { surah: 2, ayah: 1 }, { surah: 2, ayah: 2 }]
 * ```
 */
export function versesInRange(range: VerseRange): VerseRef[] {
  const [first, last] = ends(range);
  return Array.from({ length: last - first + 1 }, (_, i) => verseAt(first + i));
}

/**
 * A range cut at the surah borders.
 *
 * @param range The range, both ends included.
 * @returns One piece per surah the range touches, in order, each with the first and last verse number it
 *   covers in that surah.
 * @throws RangeError when a verse does not exist or the range ends before it starts.
 * @remarks Texts and recitations are stored by surah, so this is the shape to loop over when loading a juz, a
 *   page or a day's portion.
 * @example
 * ```ts
 * rangeBySurah(juzRange(1)); // → [{ surah: 1, from: 1, to: 7 }, { surah: 2, from: 1, to: 141 }]
 * ```
 */
export function rangeBySurah(range: VerseRange): SurahSpan[] {
  ends(range);
  const { first, last } = range;
  return Array.from({ length: last.surah - first.surah + 1 }, (_, i) => {
    const surah = first.surah + i;
    return {
      surah,
      from: surah === first.surah ? first.ayah : 1,
      to: surah === last.surah ? last.ayah : verseCount(surah),
    };
  });
}

/**
 * The verses two ranges share.
 *
 * @param a A range.
 * @param b Another range.
 * @returns The part that lies in both, or `undefined` when they do not meet.
 * @throws RangeError when a verse does not exist or a range ends before it starts.
 * @example
 * ```ts
 * intersectRanges(juzRange(1), surahRange(2)); // → { first: { surah: 2, ayah: 1 }, last: { surah: 2, ayah: 141 } }
 * intersectRanges(juzRange(1), juzRange(2)); // → undefined
 * ```
 */
export function intersectRanges(a: VerseRange, b: VerseRange): VerseRange | undefined {
  const [aFirst, aLast] = ends(a);
  const [bFirst, bLast] = ends(b);
  const first = Math.max(aFirst, bFirst);
  const last = Math.min(aLast, bLast);
  return first <= last ? { first: verseAt(first), last: verseAt(last) } : undefined;
}
