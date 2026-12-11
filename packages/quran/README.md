# @istaqem/quran

The structure and navigation of the Quran behind [Istaqem](https://istaqem.com): the Madani mushaf in the reading
of Hafs (6,236 verses), in plain TypeScript with no dependencies. It holds no Quran text: it tells you where
things are, so you can bring any text or recitation.

- **The 114 surahs:** verse counts, Meccan or Medinan, the traditional order of revelation, where the Basmalah
  stands, and names in Arabic, Latin letters, English, French, Spanish and Russian.
- **Verse references:** write and read "2:255", compare two verses, step to the next or previous one across
  surah borders, measure, list and cut ranges.
- **Juz, hizb and quarters:** which of the 30 juz, 60 hizb and 240 quarters (rub al-hizb) a verse is in, where
  each starts and ends, and the surahs of a juz.
- **Pages:** the 604 pages of the King Fahd Complex's Madinah mushaf: the page of a verse, the verses and surahs
  of a page, the pages of a surah or a juz.
- **Manzil and ruku:** the seven manzil and the 556 ruku.
- **Prostration verses:** the 15 verses the mushaf marks with the sajdah sign.
- **Reading plans:** a khatma in N days or N pages a day, by page, quarter or verse; what is due by a given day;
  progress through the Quran, a range or each juz.
- **A whole surah at once:** every verse with its juz, hizb, quarter, page and what starts there, ready for
  drawing the marks beside the text.

Every argument and result is a plain `number`, string or object, and numbers count from 1.

## Install

```sh
npm install @istaqem/quran
```

## Use

```ts
import { juzOf, nextVerse, pageOf, pageRange, parseVerseKey, readingPlan, surahName, verseCount, versePosition } from '@istaqem/quran';

verseCount(2); // → 286
surahName(2).transliteration; // → 'Al-Baqarah'

// Ayat al-Kursi
juzOf(2, 255); // → 3
pageOf(2, 255); // → 42
versePosition(2, 255).hizb; // → 5

// Getting around
parseVerseKey('2:286'); // → { surah: 2, ayah: 286 }
nextVerse(2, 286); // → { surah: 3, ayah: 1 }
pageRange(42); // → { first: { surah: 2, ayah: 253 }, last: { surah: 2, ayah: 256 } }

// A khatma in 30 days: day 1 is pages 1 to 20
readingPlan({ days: 30 })[0]; // → { day: 1, from: 1, to: 20, range: { first: { surah: 1, ayah: 1 }, last: { surah: 2, ayah: 134 } } }
```

The marks to draw beside a surah come in one call:

```ts
import { surahVerses } from '@istaqem/quran';

// Ya-Sin: a quarter starts at verses 28 and 60
const yaSin = surahVerses(36);
yaSin.filter((verse) => verse.startsQuarter).map((verse) => verse.ayah); // → [28, 60]
```

## What is inside

| Group                 | Functions                                                                                                                                                                             |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surahs                | `verseCount`, `surahInfo`, `allSurahs`, `surahRange`, `basmalah`, `isValidSurah`, `isValidVerse`                                                                                      |
| Surah names           | `surahName`, `surahNames`, `surahNameIn`                                                                                                                                              |
| Verse numbers         | `verseIndex`, `verseAt`                                                                                                                                                               |
| Keys                  | `verseKey`, `parseVerseKey`, `parseReference`, `rangeKey`, `parseRangeKey`                                                                                                            |
| Comparing, stepping   | `compareVerses`, `nextVerse`, `previousVerse`, `verseOffset`, `clampVerse`                                                                                                            |
| Ranges                | `quranRange`, `isValidRange`, `isInRange`, `rangeLength`, `versesInRange`, `rangeBySurah`, `intersectRanges`                                                                          |
| Juz, hizb, quarters   | `juzOf`, `hizbOf`, `quarterOf`, `juzStart`, `hizbStart`, `quarterStart`, `juzRange`, `hizbRange`, `quarterRange`, `juzOfSurah`, `surahsInJuz`, `surahsStartingInJuz`                  |
| Pages                 | `pageOf`, `pageStart`, `pageRange`, `isValidPage`, `surahsOnPage`, `surahsStartingOnPage`, `surahPages`, `juzPages`, `juzStartPage`, `hizbStartPage`, `quarterStartPage`, `juzOfPage` |
| Manzil and ruku       | `manzilOf`, `manzilStart`, `manzilRange`, `rukuOf`, `rukuStart`, `rukuRange`                                                                                                          |
| Sajdah                | `isSajdah`, `sajdahVerses`                                                                                                                                                            |
| Revelation            | `meccanSurahs`, `medinanSurahs`, `surahsByRevelation`, `surahAtRevelationOrder`                                                                                                       |
| A verse's whole place | `versePosition`, `surahVerses`                                                                                                                                                        |
| Plans and progress    | `planDays`, `planDailyShare`, `planTarget`, `readingPlan`, `quranProgress`, `rangeProgress`, `versesRemaining`, `pagesCompletedAt`, `juzCompletion`                                   |
| Totals                | `SURAH_COUNT` (114), `VERSE_COUNT` (6236), `JUZ_COUNT` (30), `HIZB_COUNT` (60), `QUARTER_COUNT` (240), `PAGE_COUNT` (604), `MANZIL_COUNT` (7), `RUKU_COUNT` (556)                     |

The guides say which to pick: [Getting started](guides/getting-started.md), the
[Function guide](guides/choosing-a-function.md) and [In the Istaqem app](guides/in-the-app.md).

### Numbers that do not exist

A surah, verse, juz, hizb, quarter or page that does not exist is a `RangeError`, not a silent wrong answer:

```ts
juzOf(2, 287); // → throws RangeError: Verse of surah 2 must be a whole number from 1 to 286, got 287
```

Check input you do not control with `isValidSurah`, `isValidVerse`, `isValidPage` or `isValidRange` first, or bring
it into range with `clampVerse`. The parsers (`parseVerseKey`, `parseReference`, `parseRangeKey`) never throw: they
give `undefined` for text that is not a reference.

## Where the facts come from

The surah, juz, hizb, quarter, sajdah, manzil and ruku tables were taken from
[quran-meta](https://github.com/quran-center/quran-meta) (Hafs) and written out again in this package's own form.
The pages and the surah names are the ones the Istaqem app ships. Each table was then compared with other sources:

| Table                   | Compared with                                                                                                                           | Result                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Verse counts            | Tanzil's [quran-data](https://tanzil.net/docs/quran_metadata); the King Fahd Complex's Uthmanic Hafs text (v18), counted verse by verse | All 114 agree                           |
| Meccan or Medinan       | Tanzil; the surah list that ships in the Istaqem app                                                                                    | All 114 agree                           |
| Order of revelation     | Tanzil                                                                                                                                  | All 114 agree                           |
| Juz starts              | Tanzil; quran.com's API                                                                                                                 | All 30 agree                            |
| Quarter and hizb starts | Tanzil; quran.com's API; the rub al-hizb sign (۞) in the King Fahd Complex text                                                         | 239 of 240 agree everywhere (see below) |
| Sajdah verses           | Tanzil; the sajdah sign (۩) in the King Fahd Complex text                                                                               | All 15 agree                            |
| Pages                   | The page of every verse in the King Fahd Complex's Uthmanic Hafs data (v18), as the Istaqem app's book view lays it out                 | All 6,236 verses agree                  |
| Manzil starts           | quran-meta                                                                                                                              | All 7 agree                             |
| Ruku starts             | quran-meta                                                                                                                              | All 556 agree                           |
| Surah names             | The surah list that ships in the Istaqem app (from [quran-json](https://github.com/risan/quran-json))                                   | All 114 agree in six columns            |

The King Fahd Complex text prints the ۞ sign inside a verse for 199 quarters. The other 41 start at the first
verse of a surah, where the text has no sign, so for those the check rests on Tanzil and quran.com.

The tests compare every surah, all 6,236 verses, every juz, hizb, quarter, manzil and ruku with quran-meta, and
every page and name with the app's data, on each run. They also run every example in this documentation.

### The one place where the sources differ

Quarter 106 (the second quarter of hizb 27) starts at **15:50** in quran-meta and Tanzil, and at **15:49** in
the King Fahd Complex text (which prints the ۞ sign there) and on quran.com. This package follows quran-meta
and Tanzil, so `quarterOf(15, 49)` is 105. Juz and hizb are not affected.

### Pages belong to a print

The page numbers are those of the King Fahd Complex's current 15-line Hafs print, the mushaf most readers know
as "the Madinah mushaf". In it every page ends at the end of a verse. Other prints differ: quran-meta follows
the Complex's 1405 AH print, which places 56 verses one page away from this one, and the mushafs of other
readings are paged differently again. Do not mix these page numbers with another source's.

### Sajdah verses

The list is the mushaf's: every verse that carries the sajdah sign, including both verses of Al-Hajj (22:18 and
22:77) and the verse of Sad (38:24). The schools of law differ on which of them call for a prostration; the
package does not rank them.

### Ruku

Ruku are the sections marked in the margin of mushafs printed in South Asia. The Madinah mushaf does not print
them. This table has one source (quran-meta), so it could not be cross-checked the way the others were.

### Surah names

The names are the ones the Istaqem app shows, taken from quran-json with its translations. Sources spell a few
Arabic names differently (with or without a hamza, for example) and each transliterates in its own way, so these
are one consistent set, not the only correct spellings. The meanings in English, French, Spanish and Russian
are glosses of the name: show them beside the name, not in its place.

### Hafs only

Other readings count verses differently (Warsh and Qalun have 6,214), so their verse numbers, and everything
built on them here, do not line up with this package.

## Credit

The tables come from [quran-meta](https://github.com/quran-center/quran-meta) by Quran-Center (MIT), and were
checked against [Tanzil](https://tanzil.net)'s quran-data. The pages follow the King Fahd Glorious Qur'an Printing
Complex's Hafs data. The names come from [quran-json](https://github.com/risan/quran-json) by Risan Bagja Pradana, under its Creative Commons licence.

## Licence

MIT
