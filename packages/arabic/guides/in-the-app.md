# In the Istaqem app

Every function of this package came out of the Istaqem app, and the app now calls the package instead of its own
copy. This page shows where, with the code as it is in the app (trimmed).

## Filtering the adhkar chapters

`src/app/(tabs)/adhkar/index.tsx` filters the list of chapters as the reader types. A chapter has a title in each
language, so the gentle fold is used: one query finds "أذكار الصباح", "Morning Adhkar" and "Adhkar du matin".

```tsx
import { foldForSearch } from '@istaqem/arabic';

const filtered = useMemo(() => {
  const q = foldForSearch(query.trim());
  return chapters.filter(
    (c) => (!ids || ids.has(c.id)) && (!q || foldForSearch([chapterTitle(c), ...Object.values(c.title)].join(' ')).includes(q)),
  );
}, [query, categories, chapters]);
```

## A verse inside a dhikr, and the diacritics switch

`src/app/(tabs)/adhkar/[chapter].tsx` draws each dhikr. Many adhkar quote a verse inside an ordinary
supplication, so the text is cut into runs: the verse in the mushaf font, the prose around it in the prose font.
The same loop applies the reader's "diacritics" setting.

```tsx
import { stripTashkeel, uthmaniRuns } from '@istaqem/arabic';

{
  uthmaniRuns(dhikr.ar).map((run, i, runs) => {
    const shown = diacritics ? run.text : stripTashkeel(run.text);
    return run.mushaf ? (
      <RNText key={i} style={{ fontFamily: mushafFont, fontSize: runs.length > 1 ? Math.round(22 * scale * 1.15) : undefined }}>
        {shown}
      </RNText>
    ) : (
      shown
    );
  });
}
```

The share card (`src/features/share/ShareCard.tsx`) and the website's adhkar pages (`web/site/platform.mjs`) make
the same split, so a dhikr looks the same in the app, on a shared image and on istaqem.com:

```js
import { uthmaniRuns } from '@istaqem/arabic';

const dhikrArabic = (text) =>
  uthmaniRuns(text)
    .map((r) => (r.mushaf ? `<span class="dhikr-q">${esc(r.text)}</span>` : esc(r.text)))
    .join('');
```

## Sharing as plain text

`src/app/share.tsx` lets the reader share a verse or a dhikr with or without its vowels:

```ts
import { stripTashkeel } from '@istaqem/arabic';

const arabicPart = (plain: boolean) => (plain ? stripTashkeel(built.arabicText) : built.arabicText);
```

## Searching the Quran

`src/features/quran/search.ts` keeps an index of the 6,236 verses, folded once with `foldUthmani`. A query typed
in today's spelling becomes a pattern, and the match is marked in the verse as the mushaf writes it.

```ts
import { findMatch, foldLatin, foldLatinMapped, foldUthmani, foldUthmaniMapped, splitAtRange, uthmaniPattern } from '@istaqem/arabic';

// The index, built on the first search.
ar.push(normalizeArabic(stripBismillah(surah.id, text)).text); // normalizeArabic is foldUthmani

// A search.
const q = normalizeArabic(query).text;
if (q.length >= 2) {
  const pattern = uthmaniPattern(q);
  idx.ar.forEach((text, i) => {
    if (pattern.test(text)) hits.push({ surah: idx.refs[i][0], ayah: idx.refs[i][1], kind: 'ar' });
  });
}

// The match to colour in a result row.
export function highlight(text: string, query: string, kind: 'ar' | TranslationId): [string, string, string] | null {
  if (kind === 'ar') {
    const range = findMatch(text, query, 'uthmani');
    return range && splitAtRange(text, range);
  }
  const q = foldLatin(query.trim());
  const norm = foldLatinMapped(text);
  const at = q ? norm.text.indexOf(q) : -1;
  if (at < 0) return null;
  return splitAtRange(text, { start: norm.map[at], end: norm.map[at + q.length - 1] + 1 });
}
```

Before the package had these functions, this file held the folding rules, the pattern and the mapping itself
(about 130 lines). The outputs were compared on every verse and on the four translations before the switch.

## Searching the hadith library

`src/features/hadith/search.ts` folds each collection once (some fifteen thousand hadiths, in slices so the screen
stays alive) and searches the folded copies. A result row marks the phrase, or the first of its words:

```ts
import { collapseSpaces, findFirstOf, foldArabic, foldLatin, splitAtRange } from '@istaqem/arabic';

const fold = (text: string, arabic: boolean) => (arabic ? foldArabic(text) : collapseSpaces(foldLatin(text)));

export function markMatch(text: string, terms: string[], arabic: boolean): [string, string, string] | null {
  const range = findFirstOf(text, terms, arabic ? 'arabic' : 'latin');
  return range && splitAtRange(text, range);
}
```

The hadith text shown without vowels (`src/features/hadith/data.ts`) also drops the signs that stand between
words:

```ts
import { stripQuranMarks, stripTashkeel as stripArabicTashkeel } from '@istaqem/arabic';

export const stripTashkeel = (text: string) => stripQuranMarks(stripArabicTashkeel(text));
```

## The 99 Names

`src/features/names/data.ts` finds a name by its Arabic (with or without vowels), its transliteration or a
meaning:

```ts
import { foldArabic } from '@istaqem/arabic';

h = names.map((name) => ({
  arabic: foldArabic(name.ar),
  latin: foldLatin([name.translit, ...name.en, ...name.fr, ...name.es, ...name.ru].join(' ')).replace(/[-'ʿʾ]/g, ''),
}));
```

## Digits everywhere

`src/lib/i18n.ts` is where every number the app shows goes through. The reader chooses Western or Arabic-Indic
digits in the settings; `toArabicDigits` does the conversion.

```ts
import { arabicPlural, toArabicDigits } from '@istaqem/arabic';

export { toArabicDigits };

/** Converts any Western digits in `text` to the user's digit style. */
export function localizeDigits(text: string): string {
  return arabicDigitsOn ? toArabicDigits(text) : text;
}
```

The Zakat calculator (`src/features/zakat/zakat.ts`) goes the other way: an amount typed on an Arabic or a
Persian keyboard is read as a number.

```ts
import { toLatinDigits } from '@istaqem/arabic';

let s = toLatinDigits(text)
  .replace(/\u066B/g, decimal)
  .replace(/[\s'\u2019\u066C]/g, '');
```

## Plurals

The app's strings have up to six forms in Arabic ("يوم واحد", "يومان", "٣ أيام"…). The form is chosen with
`Intl.PluralRules` where the engine has it; where it does not, the Arabic rule comes from this package
(`src/lib/i18n.ts`, and the same in `src/features/ramadan/strings.ts`):

```ts
export function pluralCategory(n: number, language: Lang = lang): Intl.LDMLPluralRule {
  if (typeof Intl !== 'undefined' && typeof Intl.PluralRules === 'function') {
    pluralRules[language] ??= new Intl.PluralRules(language);
    return pluralRules[language].select(n);
  }
  switch (language) {
    case 'ar':
      return arabicPlural(n);
    // …
  }
}
```

## What the app does not use yet

These are in the package and tested (against `Intl` and the Unicode tables where there is something to compare
with), but no screen of the app calls them today: `formatArabicNumber`, `parseArabicNumber`, `toPersianDigits`,
`hasArabic`, `isArabic`, `textDirection`, `scriptOf`, `isArabicLetter`, `isArabicMark`, `hasTashkeel`,
`graphemes`, `arabicWords`, `wordCount`, `letterCount`, `findMatches`, `markRanges`, `pickArabicPlural`,
`stripTatweel`, `stripInvisible`, `stripAccents`, `stripHamza` and the `normalize*` functions. The last six are
the steps `foldArabic` and `foldForSearch` are made of.
