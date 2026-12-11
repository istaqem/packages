# Function guide

Which function to use for what. Every function has its own page in the reference with parameters and examples;
this guide is the map.

## I want to…

| I want to…                                               | Use                                                    |
| -------------------------------------------------------- | ------------------------------------------------------ |
| know how many verses a surah has                         | `verseCount(surah)`                                    |
| show a surah's name                                      | `surahName(surah)`, or `surahNameIn(surah, lang)`      |
| draw the list of all surahs                              | `allSurahs()` with `surahNames()`                      |
| know whether to draw a Basmalah above a surah            | `basmalah(surah) === 'header'`                         |
| check a surah and verse number from a link or a form     | `isValidVerse(surah, ayah)`                            |
| open the reader at a number that may be out of range     | `clampVerse(surah, ayah)`                              |
| store a verse in a bookmark, a link or a list key        | `verseKey(surah, ayah)` and `parseVerseKey(key)`       |
| read what a person typed in a search box ("2 255", "36") | `parseReference(text)`                                 |
| store a passage ("2:255-257")                            | `rangeKey(range)` and `parseRangeKey(key)`             |
| sort bookmarks in mushaf order                           | `bookmarks.sort(compareVerses)`                        |
| go to the next or the previous verse                     | `nextVerse(surah, ayah)`, `previousVerse(surah, ayah)` |
| jump ten verses back                                     | `verseOffset(surah, ayah, -10)`                        |
| show "Juz 3 · Hizb 5 · Page 42" for a verse              | `versePosition(surah, ayah)`                           |
| draw a surah with its juz, hizb, page and sajdah marks   | `surahVerses(surah)`                                   |
| list the 30 juz with where each starts                   | `juzStart(juz)`, `juzStartPage(juz)`                   |
| know the verses of a juz, a hizb or a quarter            | `juzRange`, `hizbRange`, `quarterRange`                |
| list the surahs of a juz                                 | `surahsInJuz(juz)`, `surahsStartingInJuz(juz)`         |
| open a page view at a verse                              | `pageOf(surah, ayah)`                                  |
| know the verses on a page                                | `pageRange(page)`                                      |
| write a page's running head                              | `surahsOnPage(page)`, `juzOfPage(page)`                |
| load the text or audio of a juz, a page or a portion     | `rangeBySurah(range)`                                  |
| count the verses of a passage                            | `rangeLength(range)`                                   |
| know whether the verse being recited is on this page     | `isInRange(pageRange(page), surah, ayah)`              |
| mark the sajdah verses                                   | `isSajdah(surah, ayah)`, `sajdahVerses()`              |
| list the Meccan or the Medinan surahs                    | `meccanSurahs()`, `medinanSurahs()`                    |
| list the surahs in the order they were revealed          | `surahsByRevelation()`                                 |
| plan a khatma in 30 days                                 | `readingPlan({ days: 30 })`                            |
| say "3 pages behind" in a running plan                   | `planTarget(goal, day)` against the pages read         |
| show a progress bar through the Quran or a surah         | `quranProgress`, `rangeProgress`                       |
| move a page-based plan forward from a verse reader       | `pagesCompletedAt(surah, ayah)`                        |
| draw 30 beads for a khatma, one per juz                  | `juzCompletion(pagesRead)`                             |
| offer weekly reading (manzil) or ruku to readers         | `manzilRange`, `rukuRange`, `manzilOf`, `rukuOf`       |

## Checking input

`isValidSurah`, `isValidVerse`, `isValidPage` and `isValidRange` answer yes or no and never throw. Every other
function throws a `RangeError` for a number that does not exist, with a message that names the value.

- **When:** on anything you did not compute yourself: route parameters, saved bookmarks, a number field.
- **When not:** on values that came out of this package. `juzStart(7)` is always a real verse.
- **Common mistake:** catching the `RangeError` to mean "not found". Check first, or use `clampVerse` when the
  reader should open at the nearest verse instead of being refused.

```ts
import { clampVerse, isValidVerse } from '@istaqem/quran';

isValidVerse(2, 300); // → false
clampVerse(2, 300); // → { surah: 2, ayah: 286 }
```

## Keys and parsing

Three parsers, from strict to forgiving:

- `parseVerseKey('2:255')` reads only what `verseKey` writes. Use it for data your code stored.
- `parseRangeKey('2:255-257')` does the same for a passage (`rangeKey` writes it).
- `parseReference('2 255')` reads what people type: a colon, a dot or a space between the numbers, or a surah
  number alone.

All three give `undefined` instead of throwing.

- **Common mistake:** splitting on `':'` by hand. `'2:255'.split(':')` gives strings, accepts `'2:abc'`, and
  does not know that surah 2 has no verse 300.
- **Common mistake:** using `parseReference` on stored data. It would accept `'36'` as verse 36:1, which hides a
  damaged bookmark.

## Comparing and stepping

A verse is a pair of numbers, so "before", "after" and "next" need the verse counts. `compareVerses` orders two
verses and says how far apart they are. `nextVerse` and `previousVerse` step across surah borders and give
`undefined` at 114:6 and 1:1. `verseOffset` moves by any number of verses.

- **Common mistake:** `ayah + 1` for the next verse. It breaks at the last verse of every surah.
- **When to use the index instead:** for a slider or a progress bar over the whole Quran, `verseIndex` turns a
  verse into a number from 1 to 6236, and `verseAt` turns it back.

```ts
import { compareVerses, verseAt, verseIndex } from '@istaqem/quran';

compareVerses({ surah: 2, ayah: 286 }, { surah: 3, ayah: 1 }); // → -1
verseAt(verseIndex(2, 286) + 1); // → { surah: 3, ayah: 1 }
```

## Ranges

A `VerseRange` is `{ first, last }`, both included. `juzRange`, `hizbRange`, `quarterRange`, `pageRange`,
`surahRange`, `manzilRange`, `rukuRange` and each day of `readingPlan` all give one, and the range functions take
any of them.

- `rangeLength` counts; `versesInRange` lists every verse; `rangeBySurah` gives one piece per surah.
- `isInRange` tests a verse; `intersectRanges` gives the part two ranges share.
- **When to use `rangeBySurah`:** whenever you load something stored by surah. A juz is two or three pieces, not
  hundreds of verse references.
- **Common mistake:** building a range with the ends the wrong way round. The functions throw a `RangeError`;
  check ranges you did not build with `isValidRange`.

```ts
import { intersectRanges, juzRange, pageRange, rangeBySurah } from '@istaqem/quran';

// The part of juz 1 on page 21
intersectRanges(juzRange(1), pageRange(21)); // → { first: { surah: 2, ayah: 135 }, last: { surah: 2, ayah: 141 } }
rangeBySurah(juzRange(30)).length; // → 37
```

## Juz, hizb and quarters

A juz is two hizb and a hizb is four quarters, 240 quarters in all. For each division there is `…Of` (which one
a verse is in), `…Start` (its first verse) and `…Range` (its first and last verse).

- **When to use `versePosition` instead:** when you need more than one of them for the same verse.
- **`surahsInJuz` or `surahsStartingInJuz`:** the first lists every surah with a verse in the juz; the second
  only those whose first verse is in it, so each surah appears under exactly one juz. Juz 2 lies inside
  Al-Baqarah and has no surah starting in it.
- **Common mistake:** assuming a juz starts at the top of a page or at the start of a surah. Most start in the
  middle of a surah, and juz 7 and 11 start at the foot of a page.

## Pages

The pages are those of the King Fahd Complex's Madinah mushaf, 604 pages of 15 lines. `pageOf` gives a verse's
page; `pageStart` and `pageRange` give a page's verses; `surahPages` and `juzPages` give the pages of a surah or
a juz.

- **When not:** with a text or a layout that follows another print, or another reading. The page numbers will be
  off by one in places.
- **`juzOfPage`:** a page counts with the juz of its first verse, also when the next juz starts lower on it.
- **Common mistake:** counting a page as read when the reader reaches it. `pagesCompletedAt` counts it only at
  its last verse.

## Reading plans and progress

A goal is `{ days: 30 }` or `{ perDay: 20 }`. `planDays` and `planDailyShare` turn one into the other for
display, `planTarget` says how much is due by the end of a given day, and `readingPlan` lists the days.

- **When to use `readingPlan`:** to show the whole schedule, or to plan a surah or a juz by verse.
- **When to use `planTarget`:** in a running plan, where the reader may be ahead or behind. Keep the pages read
  yourself and compare; when the goal changes part-way, pass what is left as `total` and add what was read.
- **The package has no clock and no storage.** "Today is day 12" is yours to work out from the start date.
- **Common mistake:** showing `planDailyShare` as every day's portion. A plan in days spreads the pages so they
  add up exactly, so some days are one page shorter.

```ts
import { planDailyShare, planTarget } from '@istaqem/quran';

const goal = { days: 30 };
planDailyShare(goal); // → 21
planTarget(goal, 12) - planTarget(goal, 11); // → 21
planTarget(goal, 13) - planTarget(goal, 12); // → 20

// Day 12 with 230 pages read: 12 pages behind
230 - planTarget(goal, 12); // → -12
```

## Names, the Basmalah and revelation

- `surahName` gives all the names of a surah; `surahNameIn` gives the Arabic name or the meaning in one
  language. Show the transliteration as the title for readers who do not read Arabic, with the meaning beside it.
- `basmalah` says `'header'` for the 112 surahs that have it above verse 1, `'verse'` for Al-Fatihah and `'none'`
  for At-Tawbah. **Common mistake:** drawing it above Al-Fatihah too, which shows its first verse twice.
- `surahInfo(surah).revelation` is the label printed at the head of the surah. `surahsByRevelation` is the
  traditional order, which scholars report with some differences: present it as such.

## Sajdah, manzil and ruku

- `isSajdah` and `sajdahVerses` follow the sign printed in the mushaf: 15 verses. The schools differ on which
  call for a prostration, and the package does not decide for the reader.
- The seven manzil are for reading the Quran in a week. Each starts a surah.
- Ruku are the sections marked in South Asian mushafs. Offer them where readers know them; the Madinah mushaf does
  not print them.
