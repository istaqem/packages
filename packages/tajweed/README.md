# @istaqem/tajweed

Tajweed colouring for the Quran, from [Istaqem](https://istaqem.com): plain TypeScript, no dependencies, no
annotation data and no UI framework.

It says which letters of a verse follow which tajweed rule, so that a reader can draw them in the colours of the
printed tajweed mushafs. The rules are read from the marks the King Fahd Complex already writes in its Uthmanic
Hafs text for the pronunciation: which sukun a letter carries, which form of tanween, the maddah sign, a letter
left bare. So there is no second text with its own offsets to keep in step, and nothing to download.

| Rule        | Meaning                                                                          | Colour in Istaqem |
| ----------- | -------------------------------------------------------------------------------- | ----------------- |
| `maddLazim` | Madd lazim, 6 counts                                                             | dark red          |
| `maddWajib` | Madd wajib muttasil, 4 to 5 counts                                               | red               |
| `maddJaiz`  | Madd jaiz munfasil and silah kubra, 2, 4 or 5 counts                             | orange            |
| `ghunnah`   | Ghunnah, 2 counts: ikhfa, iqlab, idgham with ghunnah, noon and meem with shaddah | green             |
| `silent`    | Not pronounced: hamzat al-wasl, lam shamsiyyah, silent letters, idgham           | grey              |
| `tafkhim`   | Heavy raa                                                                        | dark blue         |
| `qalqalah`  | Qalqalah                                                                         | light blue        |

The colours of the Istaqem app come with the package (`tajweedPalette`), for a light page and a dark one; they
are plain objects, yours to change.

**The verse must be the KFGQPC Uthmanic Hafs text (version 18), mark for mark.** Other Quran texts and other
readings (Warsh, Qalun) use other marks: they come back split into spans without an error, but the colours mean
nothing. The Quran text is not part of this package.

## Install

```sh
npm install @istaqem/tajweed
```

## Use

```ts
import { tajweedSpans } from '@istaqem/tajweed';

const verse = 'ٱللَّهُ ٱلصَّمَدُ'; // surah 112, ayah 2

tajweedSpans(112, 2, verse);
// → [ { text: 'ٱل', rule: 'silent' },
//     { text: 'لَّهُ ', rule: null },
//     { text: 'ٱل', rule: 'silent' },
//     { text: 'صَّمَ', rule: null },
//     { text: 'دُ', rule: 'qalqalah' } ]
```

The first and third spans are the hamzat al-wasl and the lam after it, which are not read; the last is a dal the
reading stops on. The spans joined together are the verse, unchanged, so drawing is one loop.

For a web page, the package writes the HTML and the style sheet:

```ts
import { tajweedCss, tajweedHtml } from '@istaqem/tajweed';

tajweedHtml(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
// → '<span class="tj-silent">ٱل</span>لَّهُ <span class="tj-silent">ٱل</span>صَّمَ<span class="tj-qalqalah">دُ</span>'

tajweedCss().split('\n')[0]; // → '.tj-maddLazim{color:#A0001C}'
```

For a colour key, it says which rules a verse shows and gives the rows, in five languages:

```ts
import { ruleCounts, rulesIn, tajweedLegend } from '@istaqem/tajweed';

const verse = 'ٱللَّهُ ٱلصَّمَدُ';

rulesIn(112, 2, verse); // → ['silent', 'qalqalah']
ruleCounts(112, 2, verse).silent; // → 4
tajweedLegend(rulesIn(112, 2, verse), { lang: 'fr', scheme: 'dark' });
// → [ { rule: 'silent', name: 'Non prononcé', label: 'Non prononcé', color: '#8E8E93' },
//     { rule: 'qalqalah', name: 'Qalqala', label: 'Qalqala', color: '#6CCBFF' } ]
```

`tajweedRules` gives the letters and the rule of each, for callers that need positions instead of ready-made runs:

```ts
import { tajweedRules } from '@istaqem/tajweed';

const { clusters, rules } = tajweedRules(112, 2, 'ٱللَّهُ ٱلصَّمَدُ');
clusters.length; // → 9
clusters[8]; // → { base: 'د', marks: 'ُ', start: 15, end: 17, word: 1, pos: 4 }
rules[8]; // → 'qalqalah'
```

## What is inside

| Subject               | Functions and data                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Detecting             | `tajweedSpans`, `tajweedRules`, `clustersOf`, `TAJWEED_RULES`; options `only` (some rules) and `merge` (a span per letter)                                                                                                                                                                                                                                                                                        |
| Shapes for a renderer | `tajweedSegments`, `segmentsOf`, `tajweedRanges`, `tajweedRuleAt`, `tajweedWords`, `spansByWord`, `withJoiners`                                                                                                                                                                                                                                                                                                   |
| HTML and CSS          | `tajweedHtml`, `spansToHtml`, `tajweedCss`, `escapeHtml`                                                                                                                                                                                                                                                                                                                                                          |
| Words of the rules    | `tajweedLabel`, `tajweedName`, `tajweedRuleInfo`, `isTajweedRule`; `TAJWEED_LABELS`, `TAJWEED_NAMES` (English, French, Arabic, Spanish, Russian), `TAJWEED_DESCRIPTIONS`, `TAJWEED_COUNTS`, `TAJWEED_LANGS`                                                                                                                                                                                                       |
| Colours               | `tajweedPalette`, `tajweedColor`, `TAJWEED_PALETTES`: light and dark, and three sets for colour-vision deficiencies                                                                                                                                                                                                                                                                                               |
| A colour key          | `tajweedLegend`, `rulesIn`, `ruleCounts`, `countRules`, `sumRuleCounts`, `rulesWithCount`                                                                                                                                                                                                                                                                                                                         |
| Letters and marks     | `QALQALAH_LETTERS`, `MADD_LETTERS`, `ISTILA_LETTERS`, `HAMZA_LETTERS`, `IZHAR_LETTERS`, `IDGHAM_LETTERS`, `IDGHAM_GHUNNAH_LETTERS`, `IDGHAM_NO_GHUNNAH_LETTERS`, `IKHFA_LETTERS`, `IQLAB_LETTER`, `QURAN_MARKS`, `MUQATTAAT_VERSES`; `isQalqalahLetter`, `isMaddLetter`, `isIstilaLetter`, `isHamzaLetter`, `isQuranLetter`, `isQuranMark`, `isMuqattaat`, `vowelOfCluster`, `noonSakinahRule`, `meemSakinahRule` |

Every function has its guidelines in its documentation comment: what it returns, when to use it, the mistake to
avoid, and an example. The guides in `guides/` go further:

- [Getting started](guides/getting-started.md): a first verse, on the web and in React Native.
- [Function guide](guides/choosing-a-function.md): which function for which job.
- [In the Istaqem app](guides/in-the-app.md): how the app's mushaf page uses the package.

There is no UI framework in the package. For ready-made React Native components (`TajweedText`,
`TajweedLegend`), see `@istaqem/ui`.

## What to know

- **Pass a whole verse.** The text is read on from word to word and stops on its last letter, and a stop changes
  the rules: a dal with a vowel is a qalqalah where the reading stops on it (the end of 112:1) and plain where it
  goes on. If you pass half a verse, its last letter is read as a stop.
- **The surah and ayah numbers matter** for the 30 verses that open with letters read by their names (alif lam
  mim): there a bare letter is not a silent one. For every other verse they change nothing.
- **One rule per letter.** Where two could apply, the first of these wins: silent, madd, ghunnah, qalqalah, heavy
  raa. A raa whose tanween is hidden in the next letter is `ghunnah`, not `tafkhim`.
- **What is not coloured:** a madd of two counts, a madd made long only by stopping on it, and heavy letters other
  than the raa.
- **Signs are kept.** A space or a no-break space separates words; the rub' al-hizb and sajdah signs, or a verse
  number you added after the verse, come back in plain spans and change nothing.

## Known limits

The King Fahd Complex writes the end of each verse as it is read on into the next one, and a few letters keep
that colour although a reciter who stops at the end of the verse reads them otherwise:

- 29 verses end on a letter with the small meem of iqlab (112:4, 111:5): it is `ghunnah`, where a stop gives no
  ghunnah, and a qalqalah on six of them.
- 2 verses end on a ba with no mark (94:8, 96:19): it is `silent`, where a stop gives a qalqalah.
- A tanween before a pause sign inside a verse is coloured as read on. Under the sign of the required stop that
  gives three letters a colour they do not have (4:171, 5:73, 29:26).

And one rule is incomplete: a raa with fatha or damma is heavy, but 475 of them are left plain because they carry
an open tanween that is merged into the next letter (2:192) or closes the verse (37:2).

## How it is checked

The tests colour 69 verses and compare every letter with a table read by hand against the rules, and cover every
line and branch of the code. In the Istaqem app, a script also runs the whole text through it: every verse comes
back unchanged, and every madd longer than two counts gets a rule. A test of the app checks the letter groups
(`IKHFA_LETTERS`, `IDGHAM_LETTERS`, `IZHAR_LETTERS`, `IQLAB_LETTER`) against the marks of all 6,236 verses.

## Licence

MIT. The Quran text itself is not part of this package.
