# Getting started

This guide builds the parts every Quran reader needs: a surah list, a "where am I" line, next and previous
buttons, and a page view. The package gives the structure; the text and the audio are yours to bring.

## Install

```sh
npm install @istaqem/quran
```

There is nothing to configure. It is plain TypeScript with no dependencies, and it runs the same in React Native,
in a browser and on a server.

## A surah list

`allSurahs` gives the facts and `surahNames` the names. Both are in mushaf order, so they line up by position.

```ts
import { allSurahs, surahNames } from '@istaqem/quran';

const names = surahNames();
const rows = allSurahs().map((surah, i) => ({
  number: surah.surah,
  title: names[i].transliteration,
  arabic: names[i].arabic,
  meaning: names[i].en,
  verses: surah.verseCount,
  revealed: surah.revelation,
}));

rows.length; // → 114
rows[17]; // → { number: 18, title: 'Al-Kahf', arabic: 'الكهف', meaning: 'The Cave', verses: 110, revealed: 'meccan' }
```

## Where am I

One call gives everything about a verse's place. Use it for the line under the title of your reader.

```ts
import { surahName, versePosition } from '@istaqem/quran';

const place = versePosition(18, 10);
`${surahName(18).transliteration} · Juz ${place.juz} · Hizb ${place.hizb} · Page ${place.page}`; // → 'Al-Kahf · Juz 15 · Hizb 30 · Page 294'
```

To draw a whole surah with its marks (a juz starts here, a page starts here, a sajdah), call `surahVerses` once
and read the flags of each verse. In Al-Kahf the first mark is at verse 5, which opens page 294 (the surah starts
part-way down page 293), and juz 16 starts at verse 75:

```ts
import { surahVerses } from '@istaqem/quran';

const marks = surahVerses(18).filter((verse) => verse.startsJuz || verse.startsPage || verse.sajdah);
marks[0].ayah; // → 5
marks[0].startsPage; // → true
surahVerses(18).find((verse) => verse.startsJuz)?.ayah; // → 75
```

## Next and previous

Verses are named by surah and number, so "the next verse" has to cross surah borders. `nextVerse` and
`previousVerse` do that, and give `undefined` at the two ends of the Quran: that is when to disable the button.

```ts
import { nextVerse, previousVerse } from '@istaqem/quran';

nextVerse(18, 110); // → { surah: 19, ayah: 1 }
previousVerse(18, 1); // → { surah: 17, ayah: 111 }
nextVerse(114, 6); // → undefined
```

## Opening from a link or a bookmark

Store a verse as its key, and read it back with `parseVerseKey`. It gives `undefined` for anything that is not a
real verse, so a broken link cannot crash the reader.

```ts
import { clampVerse, parseVerseKey, verseKey } from '@istaqem/quran';

verseKey(18, 10); // → '18:10'
parseVerseKey('18:10'); // → { surah: 18, ayah: 10 }
parseVerseKey('18:999'); // → undefined

// Or open at the nearest verse instead of refusing
clampVerse(18, 999); // → { surah: 18, ayah: 110 }
```

## A page view

The 604 pages are those of the Madinah mushaf. `pageRange` gives the verses of a page; `rangeBySurah` cuts them
at the surah borders, which is how texts are stored.

```ts
import { pageOf, pageRange, rangeBySurah, surahsStartingOnPage } from '@istaqem/quran';

const page = pageOf(18, 10); // the page to open
page; // → 294
rangeBySurah(pageRange(page)); // → [{ surah: 18, from: 5, to: 15 }]

// Page 293 holds the end of Al-Isra and the title of Al-Kahf
rangeBySurah(pageRange(293)); // → [{ surah: 17, from: 105, to: 111 }, { surah: 18, from: 1, to: 4 }]
surahsStartingOnPage(293); // → [18]
```

## A khatma

`readingPlan` splits the Quran into daily portions. Each day has its pages and the verses they cover.

```ts
import { readingPlan, verseKey } from '@istaqem/quran';

const plan = readingPlan({ days: 30 });
const day = plan[9];
`Day ${day.day}: pages ${day.from} to ${day.to}, from ${verseKey(day.range.first.surah, day.range.first.ayah)}`; // → 'Day 10: pages 182 to 201, from 8:41'
```

## Read next

- [Function guide](choosing-a-function.md): which function to use for what, and the mistakes to avoid.
- [In the Istaqem app](in-the-app.md): how the app uses the package, with its code.
- The [README](../README.md) says where every table comes from and how it was checked.
