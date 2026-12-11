# Searching Arabic text

This guide builds a search over Arabic text step by step: which fold to use, how to keep it fast, and how to
highlight the match in text shown with its tashkeel.

## Why folding

What is stored and what is typed are rarely the same string:

| Stored            | Typed     | Difference                                                 |
| ----------------- | --------- | ---------------------------------------------------------- |
| `الْأَعْمَالُ`         | `الاعمال` | vowels, hamza on the alif                                  |
| `الصَّلَاة`          | `الصلاه`  | ة typed as ه                                               |
| `ٱلرَّحۡمَٰنِ` (mushaf) | `الرحمن`  | alif wasla, an alif written as a superscript sign          |
| `ٱلصَّلَوٰةَ` (mushaf) | `الصلاة`  | the mushaf writes a waw where today's spelling has an alif |
| `Ramadán`         | `ramadan` | case, accent                                               |

A fold turns both sides into the same plain string. Fold the text, fold the query the same way, then compare.

## Titles in several languages: `foldForSearch`

For a list of chapter titles, names or cities, in whatever language the reader types:

```ts
import { foldForSearch } from '@istaqem/arabic';

const chapters = ['أذكار الصباح', 'أذكار المساء', 'Morning Adhkar', 'Adhkar du matin'];

const filter = (query: string) => chapters.filter((title) => foldForSearch(title).includes(foldForSearch(query)));

filter('اذكار'); // → ['أذكار الصباح', 'أذكار المساء']
filter('MATIN'); // → ['Adhkar du matin']
```

It is gentle: ة and ى stay, so two different words are not confused in a short list.

## Arabic prose: `foldArabic`

For hadith, adhkar, tafsir, where people type fast and loosely:

```ts
import { foldArabic } from '@istaqem/arabic';

const hadith = 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى';

foldArabic(hadith); // → 'انما الاعمال بالنيات، وانما لكل امري ما نوي'
foldArabic(hadith).includes(foldArabic('لكل امرىء')); // → true
```

## The Quran text: `foldUthmani` and `uthmaniPattern`

The mushaf's spelling is older than today's. `foldUthmani` reduces a verse to a skeleton, and `uthmaniPattern`
turns the query into a pattern that allows an alif between any two letters and makes the space between words
optional:

```ts
import { foldUthmani, uthmaniPattern } from '@istaqem/arabic';

const verse = 'وَأَقِيمُواْ ٱلصَّلَوٰةَ وَءَاتُواْ ٱلزَّكَوٰةَ';

foldUthmani(verse); // → 'واقيموا الصلاه واتوا الزكاه'
uthmaniPattern('الصلاة').test(foldUthmani(verse)); // → true
uthmaniPattern('واتوا الزكاة').test(foldUthmani(verse)); // → true
```

## Keep it fast: fold once

Folding six thousand verses takes a moment; doing it on every keystroke makes typing lag. Fold the texts once and
keep the result, then only the query is folded as the reader types.

```ts
import { foldUthmani, uthmaniPattern } from '@istaqem/arabic';

const verses = ['بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ', 'ٱلۡحَمۡدُ لِلَّهِ رَبِّ ٱلۡعَٰلَمِينَ', 'ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'];
const index = verses.map(foldUthmani); // once

function search(query: string): number[] {
  if (foldUthmani(query).length < 2) return [];
  const pattern = uthmaniPattern(query);
  return index.flatMap((text, i) => (pattern.test(text) ? [i] : []));
}

search('الرحمن'); // → [0, 2]
search('العالمين'); // → [1]
```

Check that the folded query is not empty before building the pattern: a query of spaces or marks only gives a
pattern that matches every verse.

## Highlight the match

The index tells you which texts match. To colour the match, ask `findMatch` for the range in the text as it is
shown, only for the rows on screen:

```ts
import { findMatch, splitAtRange } from '@istaqem/arabic';

const verse = 'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ';
const range = findMatch(verse, 'الرحمن', 'uthmani');

range && splitAtRange(verse, range); // → ['بِسۡمِ ٱللَّهِ ', 'ٱلرَّحۡمَٰنِ', ' ٱلرَّحِيمِ']
```

The range starts at the first letter of the match and ends after the marks of its last letter, so no vowel is
left outside the highlight.

Pass the kind that matches the text: `'uthmani'` for the Quran, `'arabic'` for other Arabic, `'latin'` for a
translation. Left out, it is `'arabic'` when the query has Arabic in it and `'latin'` otherwise.

## Phrase first, then words

A good search tries the whole phrase, and falls back to "all of these words" when no text has it. `findFirstOf`
then marks the first of the words that appears:

```ts
import { findFirstOf, foldArabic } from '@istaqem/arabic';

const hadith = 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى';
const words = foldArabic('نوى الاعمال').split(' ');

foldArabic(hadith).includes(foldArabic('نوى الاعمال')); // → false
words.every((word) => foldArabic(hadith).includes(word)); // → true

const first = findFirstOf(hadith, words);
first && hadith.slice(first.start, first.end); // → 'الْأَعْمَالُ'
```

## Numbers in the search box

A reader may type a hadith number or a verse reference with an Arabic keyboard. Turn the digits first:

```ts
import { toLatinDigits } from '@istaqem/arabic';

const query = toLatinDigits('٢:٢٥٥'); // → '2:255'
/^\d{1,3}:\d{1,3}$/.test(query); // → true
```

## Your own matching

When you need something else (whole words only, several kinds at once), take the folded text with its map and
do the matching yourself. `map[i]` is the index, in the original text, of the character behind `text[i]`:

```ts
import { foldArabicMapped } from '@istaqem/arabic';

const source = 'سُبْحَانَ اللَّهِ';
const folded = foldArabicMapped(source);
const at = folded.text.indexOf('الله');

folded.text; // → 'سبحان الله'
source.slice(folded.map[at], folded.map[at + 3] + 1); // → 'اللَّه'
```

The slice above stops at the last letter: the kasra after it is left out. `findMatches` extends the range over
those trailing marks for you.
