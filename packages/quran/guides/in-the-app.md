# In the Istaqem app

How the [Istaqem](https://istaqem.com) app uses this package. The code is the app's own, trimmed; the file paths
are in its repository.

## The reader's marks: `src/features/quran/meta.ts`

The list view of a surah shows a small mark where a juz, a hizb quarter or a page starts, and the sajdah sign.
The app asks for the whole surah once and keeps the answer.

```ts
import { surahVerses } from '@istaqem/quran';

const markerCache = new Map<number, (VerseMarker | null)[]>();

/** Markers for every verse of a surah (index = ayah - 1); null when nothing starts at that verse. */
export function surahMarkers(surah: number): (VerseMarker | null)[] {
  const cached = markerCache.get(surah);
  if (cached) return cached;
  const markers = surahVerses(surah).map((verse) => {
    const marker: VerseMarker = { sajdah: verse.sajdah };
    if (verse.startsJuz) marker.juz = verse.juz;
    if (verse.startsQuarter) marker.hizb = { n: verse.hizb, quarter: verse.quarterInHizb - 1 };
    if (verse.startsPage) marker.page = verse.page;
    return marker.juz || marker.hizb || marker.page || marker.sajdah ? marker : null;
  });
  markerCache.set(surah, markers);
  return markers;
}
```

Before the package had pages, this function looked each verse's page up in the book view's layout file and
compared it with the verse before. `startsPage` replaced that.

## Pages for links and "page 42 of 604": `src/features/quran/meta.ts`

Numbers that reach these functions come from links and saved positions, so the app keeps them lenient: a verse
that does not exist is on page 1, and a page outside the mushaf is the nearest one.

```ts
import { isValidVerse, PAGE_COUNT, pageOf as pageOfVerse, pageRange as pageRangeVerses } from '@istaqem/quran';

export const TOTAL_PAGES = PAGE_COUNT;

/** The Madani page a verse is on (a verse that does not exist: page 1). */
export function pageOf(surah: number, ayah: number): number {
  return isValidVerse(surah, ayah) ? pageOfVerse(surah, ayah) : 1;
}

/** The first and last verse of a Madani page (a number outside 1 to 604 gives the nearest page). */
export function pageRange(page: number): Range {
  return pageRangeVerses(Math.min(TOTAL_PAGES, Math.max(1, page)));
}
```

The home screen's "Continue reading" card (`src/components/home/ContinueReading.tsx`), the lock-screen progress
(`src/lib/nowPlaying.ts`) and the website links that open a mushaf page (`src/lib/siteLinks.ts`) all go through
these two.

## The khatma planner: `src/features/quran/khatma.ts`

The planner keeps the reader's goal, the page reached and a log of each day. The maths of the plan is the
package's. When the reader changes the goal part-way, the schedule restarts from the page reached (`basePage`),
so the app plans over the pages that are left and adds the base back.

```ts
import { planDailyShare, planDays as daysOfGoal, planTarget, type ReadingGoal } from '@istaqem/quran';

type Schedule = Pick<Khatma, 'mode' | 'days' | 'pagesPerDay' | 'basePage'>;
const goalOf = (k: Schedule): ReadingGoal => (k.mode === 'days' ? { days: k.days } : { perDay: k.pagesPerDay });

export function planDays(k: Schedule): number {
  return daysOfGoal(goalOf(k), TOTAL_PAGES - k.basePage);
}

/** Pages that should be read by the end of day `dayIndex` (0-based) of the schedule. */
function targetAfterDay(k: Khatma, dayIndex: number): number {
  return k.basePage + planTarget(goalOf(k), dayIndex + 1, TOTAL_PAGES - k.basePage);
}

/** Pages a day the plan asks for. */
export function dailyShare(k: Khatma): number {
  return planDailyShare(goalOf(k), TOTAL_PAGES - k.basePage);
}
```

Today's portion, "3 pages behind" and the reminder texts are all built on `targetAfterDay`.

## Moving the khatma as the reader reads: `src/app/(tabs)/quran/[surah].tsx`

The list view reads verse by verse, the khatma counts pages. A page counts once its last verse has been on
screen:

```ts
import { isValidVerse, pagesCompletedAt } from '@istaqem/quran';

/** The Madani pages read through once Hafs verse `ayah` of `surah` has been read: its page if it ends it. */
function hafsPagesReadTo(surah: number, ayah: number): number {
  return isValidVerse(surah, ayah) ? pagesCompletedAt(surah, ayah) : 0;
}
```

## Thirty beads for a khatma: `src/features/quran/components/JuzRing.tsx`

The khatma screen draws a ring of 30 beads, one per juz, each filled as far as it has been read.

```ts
import { JUZ_COUNT as TOTAL_JUZ, juzCompletion } from '@istaqem/quran';

/** Completion (0–1) of each juz for `page` pages read. */
export const juzFractions = (page: number): number[] => juzCompletion(page);
```

## "Hizb 12" on the page ruler: `src/features/quran/components/BookChrome.tsx`

Under the book view a ruler runs through the 604 pages and names the hizb of the page under the mark. The first
page of each hizb is worked out once.

```ts
import { HIZB_COUNT, hizbStartPage } from '@istaqem/quran';

let hizbPages: number[] | null = null;
function hizbOfPage(page: number): number {
  if (!hizbPages) {
    hizbPages = Array.from({ length: HIZB_COUNT }, (_, i) => hizbStartPage(i + 1));
  }
  let hizb = 1;
  for (let i = 0; i < hizbPages.length; i++) if (hizbPages[i] <= page) hizb = i + 1;
  return hizb;
}
```

## A reference typed into the search box: `src/features/quran/search.ts`

Before searching the text, the search screen checks whether the query is a reference, and shows that verse as
the first row when it is.

```ts
import { parseReference as verseFromText } from '@istaqem/quran';

function parseReference(q: string): { surah: number; ayah: number } | null {
  return verseFromText(q) ?? null;
}
```

## The surah list: `src/lib/content.ts`

Every screen that names a surah reads it from `getSurahs()`. The list is put together from the package: the
facts from `allSurahs`, the names from `surahName`.

```ts
import { allSurahs, surahName } from '@istaqem/quran';

let surahs: Surah[] | undefined;
export function getSurahs(): Surah[] {
  surahs ??= allSurahs().map((info) => {
    const { arabic, transliteration, en, fr, es, ru } = surahName(info.surah);
    return { id: info.surah, name: arabic, transliteration, en, fr, es, ru, type: info.revelation, verses: info.verseCount };
  });
  return surahs;
}
```

## Website links by surah name: `src/lib/siteLinks.ts`

A link such as `istaqem.com/surah/al-kahf/` opens the reader. The app finds the surah from the name in the
address:

```ts
import { surahNames } from '@istaqem/quran';

let slugs: Map<string, number> | undefined;
function surahNumber(segment: string): number | null {
  if (/^\d+$/.test(segment)) return Number(segment) >= 1 && Number(segment) <= 114 ? Number(segment) : null;
  slugs ??= new Map(surahNames().map((s) => [slugify(s.transliteration), s.surah]));
  return slugs.get(segment.toLowerCase()) ?? null;
}
```

## Download sizes: `src/features/quran/downloads.ts`

The size of a reciter's surahs is estimated from their share of the Quran's verses.

```ts
import { VERSE_COUNT } from '@istaqem/quran';

function estimateBytes(reciter: Reciter, surahs: number[]): number {
  const verses = surahs.reduce((sum, s) => sum + getSurahs()[s - 1].verses, 0);
  return (verses / VERSE_COUNT) * quranHours(reciter) * 3600 * ((reciter.kbps * 1000) / 8);
}
```

## On the website: `web/site/features/read.mjs`

istaqem.com draws its surah pages with the same marks as the app (`surahVerses`) and builds its juz pages from
`juzRange`.

## Tests that keep the two in step

- `packages/quran/__tests__/parity-app-test.ts` compares every verse's page and every page's range with the
  book view's layout file, the names with the app's surah list, and the plan maths with the formulas the app had.
- `__tests__/quran-meta-test.ts` and `__tests__/khatma-test.ts` in the app check the same from the app's side.
