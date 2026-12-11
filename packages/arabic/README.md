# @istaqem/arabic

Small Arabic text helpers from [Istaqem](https://istaqem.com), in plain TypeScript with no dependencies.

- `stripTashkeel(text)`: the text without its diacritics (harakat, tanwin, shadda, sukun, superscript alif and
  the Quranic annotation marks). Letters are not changed.
- `foldForSearch(text)`: lower case, without Latin accents or Arabic diacritics, so "ramadan" finds "Ramadán",
  "بسم" finds "بِسْمِ", and أ, إ, آ match ا. Fold the text and the query the same way, then compare.
- `isUthmani(text)`: whether the text is in the King Fahd Complex's Uthmanic script (the Quran text).
- `uthmaniRuns(text)`: splits a text that quotes a verse inside ordinary Arabic into runs for the mushaf font
  and the prose font. Runs only change at spaces or punctuation, so no word is split.

## Install

```sh
npm install @istaqem/arabic
```

## Use

```ts
import { foldForSearch, isUthmani, stripTashkeel, uthmaniRuns } from '@istaqem/arabic';

stripTashkeel('بِسْمِ اللَّهِ'); // "بسم الله"

foldForSearch('Ramadán') === foldForSearch('ramadan'); // true
foldForSearch('أحمد') === foldForSearch('احمد'); // true
foldForSearch('Morning Adhkar').includes(foldForSearch('ADHKAR')); // true
foldForSearch('وَلَذِكۡرُ ٱللَّهِ').includes(foldForSearch('الله')); // true: ٱ reads as ا
```

`foldForSearch` is for titles and ordinary text. It keeps the letters ة and ى (they are not folded into ه and
ي), and the Quran's spellings that differ from today's (ٱلصَّلَوٰةَ, written without the alef that الصلاة has)
still differ: a full search over the Quran text needs more than this.

### A verse inside a supplication

The Quran text is drawn with the King Fahd Complex's own font, where its marks sit as designed. Ordinary Arabic
drawn in that font comes out in the mushaf hand, with its comma as a round sign. `uthmaniRuns` tells you which
font each part of a mixed text needs:

```ts
isUthmani('أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ'); // true

uthmaniRuns('أَعْلَمُ أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ');
// [ { text: 'أَعْلَمُ ', mushaf: false },
//   { text: 'أَنَّ ٱللَّهَ عَلَىٰ كُلِّ شَيۡءٖ قَدِيرٞ', mushaf: true },
//   { text: '، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ', mushaf: false } ]

for (const run of uthmaniRuns(dhikr)) {
  // run.mushaf: draw run.text in the Quran font; otherwise in the prose font
}
```

The texts of the runs, joined, are the text you gave. Punctuation, verse numbers and the spaces next to prose
are always prose. A text with nothing Uthmanic in it comes back as one prose run.

The Uthmanic script is recognised by the sukun the King Fahd Complex writes (U+06E1), which ordinary Arabic does
not use. So this works for the Complex's Hafs text (KFGQPC Uthmanic Hafs), not for a Quran text in another
encoding; and a verse so short that it has no sukun (ٱللَّهُ ٱلصَّمَدُ) is not recognised when it stands alone.

## Licence

MIT
