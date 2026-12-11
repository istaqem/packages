# Function guide

Find the job in the table, then read the notes for its group. Every function is pure: it returns a new value and
leaves what you passed as it was.

## I want to…

| I want to…                                             | Use this                                           |
| ------------------------------------------------------ | -------------------------------------------------- |
| show a text without its vowels                         | `stripTashkeel`                                    |
| know whether a text has vowels                         | `hasTashkeel`                                      |
| remove the stretching line (ـ)                         | `stripTatweel`                                     |
| remove pause marks and the ayah, hizb and sajdah signs | `stripQuranMarks`                                  |
| remove zero-width characters from pasted text          | `stripInvisible`                                   |
| remove accents from Latin letters                      | `stripAccents`                                     |
| read أ, إ, آ, ٱ as ا                                   | `normalizeAlef`                                    |
| read ؤ as و and ئ as ي                                 | `normalizeHamza`                                   |
| read ى as ي, or ة as ه                                 | `normalizeYa`, `normalizeTaMarbuta`                |
| filter a list of titles in several languages           | `foldForSearch`                                    |
| search hadith, adhkar or other Arabic prose            | `foldArabic`, or `findMatches` to highlight        |
| search the Quran text typed in today's spelling        | `foldUthmani` + `uthmaniPattern`, or `findMatches` |
| search a translation or a transliteration              | `foldLatin`, or `findMatches` to highlight         |
| highlight a match in text shown with its tashkeel      | `findMatch` / `findMatches`, then `markRanges`     |
| highlight the first of several words                   | `findFirstOf`, then `splitAtRange`                 |
| write 255 as ٢٥٥                                       | `toArabicDigits` (`toPersianDigits` for ۲۵۵)       |
| write 1234.5 as ١٬٢٣٤٫٥                                | `formatArabicNumber`                               |
| read a number typed on an Arabic keyboard              | `toLatinDigits`, or `parseArabicNumber`            |
| choose between يوم, يومان, أيام                        | `arabicPlural`, `pickArabicPlural`                 |
| know whether a string has Arabic in it, or is Arabic   | `hasArabic`, `isArabic`                            |
| lay out user text right to left or left to right       | `textDirection`                                    |
| pick a font per character                              | `scriptOf`, `isArabicLetter`, `isArabicMark`       |
| reveal, animate or truncate text letter by letter      | `graphemes`                                        |
| count or list the words of an Arabic text              | `wordCount`, `arabicWords`                         |
| count letters without the marks                        | `letterCount`                                      |
| know whether a text is in the Quran's Uthmanic script  | `isUthmani`                                        |
| draw a verse quoted inside a dua in the mushaf font    | `uthmaniRuns`                                      |

## Removing marks

`stripTashkeel` is the one you need most: it removes the vowels, the shadda, the sukun and the recitation marks,
and nothing else. Letters do not change, so the result is still correct Arabic and can be shown.

- **When:** a "diacritics off" setting, plain text for the clipboard, a share message.
- **When not:** to compare two texts. Stripping leaves أ and ا different; use a fold (below).
- **Mistakes:** expecting the tatweel to go (it is a letter-like character: `stripTatweel`); expecting ۞ and ۩ to
  go (they stand between words: `stripQuranMarks`); showing a verse after `stripQuranMarks` alone, which removes
  the Uthmanic sukun and leaves the vocalisation incomplete.

The `strip*` functions can be chained in any order: each removes its own characters.

```ts
import { collapseSpaces, stripQuranMarks, stripTashkeel, stripTatweel } from '@istaqem/arabic';

collapseSpaces(stripTatweel(stripQuranMarks(stripTashkeel('۞ ٱللَّهُ لَآ إِلَٰهَ إِلَّا هُوَ')))); // → 'ٱلله لا إله إلا هو'
```

## Letter forms

`normalizeAlef`, `normalizeHamza`, `stripHamza`, `normalizeYa` and `normalizeTaMarbuta` each unify one thing
people type loosely. They change the spelling, so they are for comparing only: never show their result.

- **When:** you want your own fold, stricter or looser than the ready-made ones.
- **When not:** for ordinary search. `foldArabic` already applies all of them in one pass.
- **Mistakes:** normalising one side only. Whatever you do to the text, do to the query.

## Folding for search

There are three folds, from gentle to specific. Choose by what you search in.

| Fold            | For                                                 | Unifies                                                                                          |
| --------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `foldForSearch` | short titles and names in several languages at once | case, Latin accents, Arabic marks, hamza seats, alif wasla                                       |
| `foldLatin`     | translations, transliterations, city names          | case, accents, the apostrophe                                                                    |
| `foldArabic`    | hadith, adhkar, any Arabic prose                    | marks, tatweel, all alifs, ى / ي, ة / ه, hamza seats, lone hamza, spaces                         |
| `foldUthmani`   | the Quran text in the Uthmanic script               | all of the above, plus the superscript alif and the waw of ٱلصَّلَوٰةَ; compare with `uthmaniPattern` |

- **When:** every search. Fold the text once, keep it, and fold the query on each keystroke.
- **Mistakes:** using `foldArabic` on the mushaf text ("الصلاة" then finds nothing, because the mushaf writes
  ٱلصَّلَوٰةَ); using `includes` on text folded with `foldUthmani` instead of `uthmaniPattern` ("الرحمن" is
  "الرحمان" there); showing folded text to the reader.

See [Searching Arabic text](../searching/) for a complete search.

## Finding and highlighting

`findMatches` returns where the query is **in the original string**, so you can colour the match in text that
still has its tashkeel. `findMatch` gives the first one, `findFirstOf` the earliest of several words.

- **When:** drawing search results.
- **When not:** deciding which of ten thousand texts match. For that, compare folded strings you computed once;
  call `findMatch` only for the rows on screen.
- **Mistakes:** searching the stripped text and using those indexes on the vocalised one (they do not line up);
  forgetting to pass `'uthmani'` for the Quran text (left out, the kind is `'arabic'` or `'latin'`).

```ts
import { findMatch, splitAtRange } from '@istaqem/arabic';

const verse = 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ';
const range = findMatch(verse, 'رب العالمين', 'uthmani');

range !== null && splitAtRange(verse, range)[1] === 'رَبِّ ٱلۡعَٰلَمِينَ'; // → true
```

## Digits and numbers

- `toArabicDigits` / `toPersianDigits` change digits only. Use them on text you formatted yourself: a clock, a
  verse reference, a page number.
- `formatArabicNumber` also writes the Arabic separators (١٬٢٣٤٫٥) and rounds. Use it for amounts and counts.
- `toLatinDigits` is for input: call it on everything typed before `Number()` or a `\d` pattern.
- `parseArabicNumber` reads a whole formatted number back, or gives `NaN`.

**Mistakes:** forcing Arabic-Indic digits on every Arabic reader (Morocco, Algeria and Tunisia write 0 to 9: make
it a setting); `Number('٢٥٥')`, which is `NaN`; mixing ٤ (Arabic) with ۴ (Persian), which are different
characters.

## Plurals

Arabic has six plural categories. `arabicPlural(count)` names the category, and `pickArabicPlural(forms, count)`
picks your phrase for it. It gives the same category as `Intl.PluralRules('ar')` for every whole number, and
works where that API is missing.

**Mistakes:** two forms as in English; forgetting that 103 is `few` and 111 is `many` again; putting a number in
the `one` and `two` forms (يوم واحد, يومان have none).

## Detection

- `hasArabic`: is there any Arabic character? Use it to route a query.
- `isArabic`: is the text Arabic and not mixed with Latin or Cyrillic? Use it to choose a font or layout for a
  whole string.
- `textDirection`: the direction by the first letter, as browsers do for `dir="auto"`.
- `scriptOf`, `isArabicLetter`, `isArabicMark`: one character at a time.

**Mistakes:** using `hasArabic` to set the direction ("iPhone في الجزائر" starts left to right); expecting digits
to decide a direction (they never do).

## Counting and splitting

`graphemes` gives each letter with its marks, which is what you want before any per-character work. `arabicWords`
and `wordCount` work on words as written; `letterCount` counts letter characters.

**Mistakes:** `text.length` or `text.split('')` on vocalised text (they count marks as characters); presenting
`letterCount` or `wordCount` of a verse as a scholarly count of the Quran's letters or words: those follow
conventions this package does not implement.

```ts
import { graphemes, letterCount, wordCount } from '@istaqem/arabic';

const text = 'قُلْ هُوَ اللَّهُ أَحَدٌ';

text.length; // → 24
graphemes(text).length; // → 14
letterCount(text); // → 11
wordCount(text); // → 4
```

## The Uthmanic script

`isUthmani` tells the King Fahd Complex's Quran text from ordinary Arabic, and `uthmaniRuns` splits a text that
mixes the two, so each part gets its font.

- **When:** adhkar and duas that quote a verse; anything where the Quran font and a prose font share a line.
- **When not:** to detect "is this a verse of the Quran". It detects a script, not a source.
- **Mistakes:** drawing a whole mixed text in the mushaf font (its comma comes out as a round sign); using it on
  a Quran text in another encoding, which it does not recognise.
