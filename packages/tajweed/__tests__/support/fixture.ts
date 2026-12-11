/**
 * The fixture, for the tests of every file: the verses of verses.json and the opening letters of muqattaat.json,
 * copied from the King Fahd Complex Uthmanic Hafs text (v18). No Arabic is typed in the tests: letters are built
 * from their code points with `u`.
 */
import MUQATTAAT from '../muqattaat.json';
import VERSES from '../verses.json';

/** Every verse of the fixture, by "surah:ayah". */
export const verses: Record<string, string> = VERSES;
/** The opening letters of the 30 verses that have them, by "surah:ayah". */
export const openings: Record<string, string> = MUQATTAAT;
/** The references of the fixture's verses. */
export const REFS = Object.keys(verses);

/** A string from code points. */
export const u = (...codes: number[]) => String.fromCodePoint(...codes);
/** The code points of a string. */
export const codesOf = (text: string) => [...text].map((ch) => ch.codePointAt(0) ?? 0);

/** "surah:ayah" as numbers. */
export const refOf = (ref: string): [number, number] => {
  const [surah, ayah] = ref.split(':').map(Number);
  return [surah, ayah];
};

/** A verse of the fixture. */
export function verse(ref: string): string {
  const text = verses[ref];
  if (text === undefined) throw new Error(`${ref} is not in verses.json`);
  return text;
}

/** [surah, ayah, text] of a verse of the fixture: the arguments of the package's functions. */
export const args = (ref: string): [number, number, string] => [...refOf(ref), verse(ref)];
