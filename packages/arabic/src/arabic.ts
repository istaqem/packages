/**
 * The Uthmanic script of the Quran text, and telling it from ordinary Arabic. This file imports nothing, so it
 * can be loaded on its own.
 */

/**
 * Whether a text is written in the King Fahd Complex's Uthmanic Hafs script (the Quran text, and adhkar that
 * quote it): its sukun is U+06E1, which other Arabic texts do not use.
 *
 * @param text Any text.
 * @returns True when the text has the Uthmanic sukun in it. False for ordinary vocalised Arabic, for text
 *   without Arabic and for the empty string.
 * @remarks Such text is drawn with the mushaf font, where its marks (open tanween, pause signs) sit as the
 *   Complex designed them. Use it to choose the font of a whole text; when a text mixes a verse with ordinary
 *   Arabic, use {@link uthmaniRuns}. A few very short verses have no sukun at all (ٱللَّهُ ٱلصَّمَدُ) and are not
 *   recognised on their own. It recognises the Complex's encoding (KFGQPC Uthmanic Hafs), not a Quran text in
 *   another encoding.
 * @example
 * ```ts
 * isUthmani('قُلۡ هُوَ ٱللَّهُ أَحَدٌ'); // → true
 * isUthmani('قُلْ هُوَ اللَّهُ أَحَدٌ'); // → false
 * isUthmani('ٱللَّهُ ٱلصَّمَدُ'); // → false
 * ```
 */
export function isUthmani(text: string): boolean {
  return text.includes('\u06E1');
}

/** Letters and marks only the Uthmanic script uses: the Quranic annotation signs and alif wasla (ٱ). */
const UTHMANI_MARK = /[\u0671\u06D6-\u06ED]/;
/**
 * A word in the ordinary script: the plain sukun (U+0652) on a consonant, or Latin letters. The Uthmanic text uses
 * U+0652 only for a silent alif, waw or ya (كَانُواْ), never on a consonant.
 */
const PROSE_WORD = /[\u0621-\u0626\u0628-\u0647\u0649]\u0652|[A-Za-z]/;
/** Where a clause ends: Arabic and Latin punctuation, brackets, quotes and line breaks. */
const CLAUSE_BREAK = /([\s]*[\u060C\u061B\u061F,.:;!?()«»"“”﴿﴾*\n]+[\s]*)/;

/** A stretch of text to draw in one font, as {@link uthmaniRuns} returns it. */
export interface UthmaniRun {
  /** The characters of the run, exactly as they are in the source text. */
  text: string;
  /** True for a quoted verse (the mushaf font), false for ordinary Arabic, punctuation and spaces. */
  mushaf: boolean;
}

/**
 * A text cut into runs for the mushaf font and the prose font: the verses it quotes, and everything else.
 *
 * Many adhkar quote a verse inside an ordinary supplication: drawn wholly in the mushaf font, the prose came out
 * in the mushaf hand and its «،» as a round ayah-like sign. Within each clause, words with Uthmanic marks (and the
 * unmarked words next to them, such as فِي) go to the mushaf font; words with the ordinary sukun on a consonant and
 * all punctuation stay prose. Runs only change at spaces or punctuation, so no word is split (Android shapes each
 * run on its own).
 *
 * @param text A dhikr, a supplication or any Arabic text that may quote the Quran in the Uthmanic script.
 * @returns The runs in reading order: joined, their texts give back `text` exactly, and no two runs in a row
 *   are of the same kind. A text that is not Uthmanic at all is one prose run.
 * @remarks Draw each run with `run.mushaf ? mushafFont : proseFont` inside one text element. Punctuation, verse
 *   numbers and the spaces next to prose are always prose. A text that is only verses with their numbers (the
 *   three Quls) is taken verse by verse, so a verse with no Uthmanic mark of its own is still a verse. It
 *   depends on {@link isUthmani}, so the limits of that function apply: a short verse without a sukun, quoted
 *   alone in ordinary text, is not found.
 * @example
 * ```ts
 * uthmaniRuns('أَعْلَمُ أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ').map((run) => run.mushaf); // → [false, true, false]
 * uthmaniRuns('سبحان الله'); // → [{ text: 'سبحان الله', mushaf: false }]
 * ```
 */
export function uthmaniRuns(text: string): UthmaniRun[] {
  if (!isUthmani(text)) return [{ text, mushaf: false }];
  const runs: UthmaniRun[] = [];
  const push = (part: string, mushaf: boolean) => {
    if (!part) return;
    const last = runs[runs.length - 1];
    if (last && last.mushaf === mushaf) last.text += part;
    else runs.push({ text: part, mushaf });
  };
  // A card that is only verses with their numbers (the three Quls): every verse is Quran, also one without an
  // Uthmanic mark of its own (مِن شَرِّ مَا خَلَقَ).
  const onlyVerses = !PROSE_WORD.test(text) && !/[\u060C\u061B\u061F,.:;!?()«»"“”*\n]/.test(text);
  for (const piece of text.split(CLAUSE_BREAK)) {
    if (onlyVerses && !CLAUSE_BREAK.test(piece) && !/^[\s\d\u0660-\u0669\u06F0-\u06F9]*$/.test(piece)) {
      push(piece, true);
      continue;
    }
    if (!UTHMANI_MARK.test(piece) || CLAUSE_BREAK.test(piece)) {
      push(piece, false);
      continue;
    }
    // Groups of words between prose words; a group with an Uthmanic word is Quran.
    let group: string[] = [];
    const flush = () => {
      const words = group.filter((w) => !/^\s+$/.test(w));
      const quran = words.some((w) => UTHMANI_MARK.test(w));
      // Spaces at the group's edges stay prose, so the mushaf run holds only the verse's own words.
      const joined = group.join('');
      const lead = joined.match(/^\s*/)![0];
      const trail = joined.slice(lead.length).match(/\s*$/)![0];
      push(lead, false);
      push(joined.slice(lead.length, joined.length - trail.length), quran);
      push(trail, false);
      group = [];
    };
    for (const w of piece.split(/(\s+)/)) {
      if (PROSE_WORD.test(w)) {
        flush();
        push(w, false);
      } else group.push(w);
    }
    flush();
  }
  return runs;
}
