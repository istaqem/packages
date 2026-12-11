# @istaqem/arabic

Arabic text for apps, from [Istaqem](https://istaqem.com): diacritics, letter forms, search that ignores tashkeel
and highlights the match in the original text, digits and number formatting, plural forms, direction and script,
counting, and the Quran's Uthmanic script. Plain TypeScript functions, no dependencies, and no use of `Intl`: the
same results in Node, in browsers and on Hermes (React Native).

## Install

```sh
npm install @istaqem/arabic
```

## Use

```ts
import {
  findMatches,
  foldForSearch,
  formatArabicNumber,
  pickArabicPlural,
  stripTashkeel,
  textDirection,
  toArabicDigits,
} from '@istaqem/arabic';

stripTashkeel('بِسْمِ اللَّهِ'); // → 'بسم الله'

foldForSearch('Ramadán') === foldForSearch('ramadan'); // → true
foldForSearch('أحمد') === foldForSearch('احمد'); // → true

// Where is the query, in the text as it is displayed?
findMatches('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'الله'); // → [{ start: 10, end: 17 }]

toArabicDigits('2:255'); // → '٢:٢٥٥'
formatArabicNumber(1234.5); // → '١٬٢٣٤٫٥'
pickArabicPlural({ one: 'يوم واحد', two: 'يومان', few: 'أيام', many: 'يومًا', other: 'يوم' }, 3); // → 'أيام'
textDirection('آية الكرسي (2:255)'); // → 'rtl'
```

## What is inside

| Subject         | Functions                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Marks           | `stripTashkeel`, `hasTashkeel`, `isArabicMark`, `stripTatweel`, `stripQuranMarks`, `stripInvisible`, `stripAccents`, `collapseSpaces` |
| Letter forms    | `normalizeAlef`, `normalizeHamza`, `stripHamza`, `normalizeYa`, `normalizeTaMarbuta`                                                  |
| Folding         | `foldForSearch`, `foldArabic`, `foldUthmani`, `foldLatin`, and the `…Mapped` forms that keep source positions                         |
| Matching        | `findMatches`, `findMatch`, `findFirstOf`, `uthmaniPattern`, `splitAtRange`, `markRanges`                                             |
| Digits          | `toArabicDigits`, `toPersianDigits`, `toLatinDigits`, `formatArabicNumber`, `parseArabicNumber`, `ARABIC_DIGITS`, `PERSIAN_DIGITS`    |
| Plurals         | `arabicPlural`, `pickArabicPlural`, `ARABIC_PLURAL_CATEGORIES`                                                                        |
| Detection       | `hasArabic`, `isArabic`, `textDirection`, `scriptOf`, `isArabicLetter`                                                                |
| Counting        | `graphemes`, `arabicWords`, `wordCount`, `letterCount`                                                                                |
| Uthmanic script | `isUthmani`, `uthmaniRuns`                                                                                                            |

Every function has a documentation comment with its parameters, what it returns, when to use it and an example.
The guides in `guides/` go further:

- `getting-started.md`: install and first examples.
- `choosing-a-function.md`: which function for which job, and the common mistakes.
- `searching.md`: a complete search over Arabic text, step by step.
- `in-the-app.md`: how the Istaqem app uses the package.

## Search that ignores tashkeel

There are three ways to fold a text for comparison. Fold the text and the query the same way.

- `foldForSearch`: gentle, for titles and names in several languages. It keeps ة and ى.
- `foldArabic`: strong, for Arabic prose (hadith, adhkar). It reads ة as ه, ى as ي, and drops the lone hamza.
- `foldUthmani` with `uthmaniPattern`: for the Quran text, whose spelling differs from today's (ٱلصَّلَوٰةَ for
  الصلاة, ٱلرَّحۡمَٰنِ for الرحمن).

`findMatches(text, query, kind)` uses the right fold and gives the matches as ranges of the original string, so
the highlight covers the letters with their vowels:

```ts
import { findMatch, splitAtRange } from '@istaqem/arabic';

const verse = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
const range = findMatch(verse, 'الرحمن', 'uthmani');

range && splitAtRange(verse, range); // → ['بِسۡمِ ٱللَّهِ ', 'ٱلرَّحۡمَٰنِ', ' ٱلرَّحِيمِ']
```

## A verse inside a supplication

The Quran text is drawn with the King Fahd Complex's own font, where its marks sit as designed. Ordinary Arabic
drawn in that font comes out in the mushaf hand, with its comma as a round sign. `uthmaniRuns` tells you which
font each part of a mixed text needs:

```ts
import { isUthmani, uthmaniRuns } from '@istaqem/arabic';

isUthmani('أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ'); // → true

uthmaniRuns('أَعْلَمُ أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ').map((run) => run.mushaf); // → [false, true, false]
```

The texts of the runs, joined, are the text you gave. Punctuation, verse numbers and the spaces next to prose
are always prose. A text with nothing Uthmanic in it comes back as one prose run.

The Uthmanic script is recognised by the sukun the King Fahd Complex writes (U+06E1), which ordinary Arabic does
not use. So this works for the Complex's Hafs text (KFGQPC Uthmanic Hafs), not for a Quran text in another
encoding; and a verse so short that it has no sukun (ٱللَّهُ ٱلصَّمَدُ) is not recognised when it stands alone.

## What it does not do

- No transliteration and no abjad values.
- No morphology: it does not find the root of a word or remove prefixes.
- `wordCount` and `letterCount` count what is written in the string you give. They are not the scholars' counts
  of the Quran's words and letters, which follow conventions of their own.
- `isArabic` and `textDirection` know Arabic, Hebrew and the scripts with capital letters well; other scripts
  are handled roughly (see their documentation).

## Licence

MIT
