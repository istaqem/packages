# @istaqem/tajweed

Tajweed colouring for the Quran, from [Istaqem](https://istaqem.com): plain TypeScript, no dependencies and no
annotation data.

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

The package gives the rules, not the colours: those are yours to choose.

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

const verse = 'ٱللَّهُ ٱلصَّمَدُ'; // surah 112, ayah 2

tajweedSpans(112, 2, verse);
// [ { text: 'ٱل', rule: 'silent' },     hamzat al-wasl and the lam after it: not read
//   { text: 'لَّهُ ', rule: null },       plain text, with its space
//   { text: 'ٱل', rule: 'silent' },
//   { text: 'صَّمَ', rule: null },
//   { text: 'دُ', rule: 'qalqalah' } ]  the reading stops on a dal
```

The spans joined together are the verse, unchanged, so drawing is one loop. For a web page:

```ts
const html = tajweedSpans(112, 2, verse)
  .map((span) => (span.rule ? `<span class="tj-${span.rule}">${span.text}</span>` : span.text))
  .join('');
```

`tajweedRules` gives the letters and the rule of each, for callers that need positions instead of ready-made runs:

```ts
import { TAJWEED_RULES, tajweedRules } from '@istaqem/tajweed';

const { clusters, rules } = tajweedRules(112, 2, verse);
clusters.length; // 9: a cluster is a letter with its marks
clusters[8]; // { base: 'د', marks: 'ُ', start: 15, end: 17, word: 1, pos: 4 }
rules[8]; // "qalqalah" (null for a plain letter)

TAJWEED_RULES; // the seven rule names, for a colour key
```

`clustersOf(verse)` gives the clusters alone.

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
back unchanged, and every madd longer than two counts gets a rule.

## Licence

MIT. The Quran text itself is not part of this package.
