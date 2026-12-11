# @istaqem/quran

The structure of the Quran behind [Istaqem](https://istaqem.com): the Madani mushaf in the reading of Hafs
(6,236 verses), in plain TypeScript with no dependencies.

- **The 114 surahs:** verse counts, Meccan or Medinan, and the traditional order of revelation.
- **Juz, hizb and quarters:** which of the 30 juz, 60 hizb and 240 quarters (rub al-hizb) a verse is in, and
  where each of them starts and ends.
- **Verse numbers through the whole Quran:** 2:255 is verse 262 of 6,236, and back.
- **Prostration verses:** the 15 verses the mushaf marks with the sajdah sign.
- **A whole surah at once:** every verse with its juz, hizb, quarter and what starts there, ready for drawing
  the marks beside the text.

Every argument and result is a plain `number` counted from 1. There is no Quran text in this package, no page
numbers (they depend on the print) and no surah names (see below).

## Install

```sh
npm install @istaqem/quran
```

## Use

```ts
import {
  hizbOf,
  isSajdah,
  isValidVerse,
  juzOf,
  juzRange,
  juzStart,
  quarterOf,
  sajdahVerses,
  surahInfo,
  surahVerses,
  verseAt,
  verseCount,
  verseIndex,
  versePosition,
} from '@istaqem/quran';

verseCount(2); // 286
surahInfo(18); // { surah: 18, verseCount: 110, revelation: 'meccan', revelationOrder: 69 }
isValidVerse(2, 287); // false

// Ayat al-Kursi
juzOf(2, 255); // 3
hizbOf(2, 255); // 5
quarterOf(2, 255); // 17, of 240
verseIndex(2, 255); // 262, of 6236
verseAt(262); // { surah: 2, ayah: 255 }

juzStart(30); // { surah: 78, ayah: 1 }
juzRange(1); // { first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 141 } }

isSajdah(32, 15); // true
sajdahVerses().length; // 15

versePosition(2, 142);
// { surah: 2, ayah: 142, index: 149, juz: 2, hizb: 3, quarter: 9, quarterInHizb: 1,
//   startsJuz: true, startsHizb: true, startsQuarter: true, sajdah: false }

// The marks to draw in Ya-Sin: a quarter starts at verses 28 and 60
surahVerses(36)
  .filter((verse) => verse.startsQuarter)
  .map((verse) => verse.ayah); // [28, 60]
```

`hizbStart`, `hizbRange`, `quarterStart` and `quarterRange` work like their juz counterparts. The totals are
exported as `SURAH_COUNT` (114), `VERSE_COUNT` (6236), `JUZ_COUNT` (30), `HIZB_COUNT` (60) and `QUARTER_COUNT`
(240), so a list of every juz is one line:

```ts
import { JUZ_COUNT, juzStart } from '@istaqem/quran';

Array.from({ length: JUZ_COUNT }, (_, i) => juzStart(i + 1));
// [{ surah: 1, ayah: 1 }, { surah: 2, ayah: 142 }, { surah: 2, ayah: 253 }, …]
```

### Numbers that do not exist

A surah, verse, juz, hizb or quarter that does not exist is a `RangeError`, not a silent wrong answer:

```ts
juzOf(2, 287); // RangeError: Verse of surah 2 must be a whole number from 1 to 286, got 287
```

Check input you do not control with `isValidSurah(surah)` or `isValidVerse(surah, ayah)` first.

## Where the facts come from

The tables were taken from [quran-meta](https://github.com/quran-center/quran-meta) (Hafs) and written out again
in this package's own form. Each one was then compared with other sources:

| Table                   | Compared with                                                                                                                           | Result                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Verse counts            | Tanzil's [quran-data](https://tanzil.net/docs/quran_metadata); the King Fahd Complex's Uthmanic Hafs text (v18), counted verse by verse | All 114 agree                           |
| Meccan or Medinan       | Tanzil; the surah list that ships in the Istaqem app                                                                                    | All 114 agree                           |
| Order of revelation     | Tanzil                                                                                                                                  | All 114 agree                           |
| Juz starts              | Tanzil; quran.com's API                                                                                                                 | All 30 agree                            |
| Quarter and hizb starts | Tanzil; quran.com's API; the rub al-hizb sign (۞) in the King Fahd Complex text                                                         | 239 of 240 agree everywhere (see below) |
| Sajdah verses           | Tanzil; the sajdah sign (۩) in the King Fahd Complex text                                                                               | All 15 agree                            |

The King Fahd Complex text prints the ۞ sign inside a verse for 199 quarters. The other 41 start at the first
verse of a surah, where the text has no sign, so for those the check rests on Tanzil and quran.com.

The tests compare every surah, all 6,236 verses and every juz, hizb and quarter with quran-meta on each run.

### The one place where the sources differ

Quarter 106 (the second quarter of hizb 27) starts at **15:50** in quran-meta and Tanzil, and at **15:49** in
the King Fahd Complex text (which prints the ۞ sign there) and on quran.com. This package follows quran-meta
and Tanzil, so `quarterOf(15, 49)` is 105. Juz and hizb are not affected.

### Sajdah verses

The list is the mushaf's: every verse that carries the sajdah sign, including both verses of Al-Hajj (22:18 and
22:77) and the verse of Sad (38:24). The schools of law differ on which of them call for a prostration; the
package does not rank them.

### No surah names

Names are left out on purpose. The sources we compared spell seven of the Arabic names differently (with or
without a hamza, for example), and every source transliterates in its own way, so there was no single list we
could check name by name. Use the names your own text or translation comes with.

## Credit

The tables come from [quran-meta](https://github.com/quran-center/quran-meta) by Quran-Center (MIT), and were
checked against [Tanzil](https://tanzil.net)'s quran-data.

## Licence

MIT
