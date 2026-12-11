# Getting started

`@istaqem/arabic` is a set of plain functions for Arabic text: removing and testing diacritics, unifying letter
forms, searching text that has tashkeel, digits and numbers, plural forms, direction and script, counting, and the
Quran's Uthmanic script. It has no dependencies and does not use `Intl`, so it gives the same results in Node, in a
browser and on Hermes (React Native).

## Install

```sh
npm install @istaqem/arabic
```

There is nothing to configure. Every function is a named export:

```ts
import { stripTashkeel, toArabicDigits } from '@istaqem/arabic';
```

## A first example: a search box over vocalised text

Arabic religious text is written with its vowels, and nobody types them. So a search has to ignore them, and it
has to mark the match in the text as it is shown, vowels included. `findMatches` does both: it returns ranges of
the original string.

```ts
import { findMatches, markRanges } from '@istaqem/arabic';

const dhikr = 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ';

const ranges = findMatches(dhikr, 'سبحان الله');
ranges.length; // → 2
dhikr.slice(ranges[0].start, ranges[0].end); // → 'سُبْحَانَ اللَّهِ'

markRanges(dhikr, ranges).map((part) => part.match); // → [true, false, true, false]
```

`markRanges` gives the pieces to draw: give the ones with `match: true` your highlight colour.

In React Native that is:

```tsx
import { findMatches, markRanges } from '@istaqem/arabic';
import { Text } from 'react-native';

export function Highlighted({ text, query }: { text: string; query: string }) {
  return (
    <Text style={{ writingDirection: 'rtl' }}>
      {markRanges(text, findMatches(text, query)).map((part, i) => (
        <Text key={i} style={part.match ? { backgroundColor: '#F5D76E' } : undefined}>
          {part.text}
        </Text>
      ))}
    </Text>
  );
}
```

## Diacritics on and off

```ts
import { hasTashkeel, stripTashkeel } from '@istaqem/arabic';

stripTashkeel('بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ'); // → 'بسم الله الرحمن الرحيم'
hasTashkeel('بسم الله'); // → false
```

## Numbers the way your readers write them

```ts
import { arabicPlural, formatArabicNumber, pickArabicPlural, toArabicDigits, toLatinDigits } from '@istaqem/arabic';

toArabicDigits('2:255'); // → '٢:٢٥٥'
formatArabicNumber(6236); // → '٦٬٢٣٦'
Number(toLatinDigits('٢٥٥')); // → 255

arabicPlural(3); // → 'few'
pickArabicPlural({ one: 'آية واحدة', two: 'آيتان', few: '{n} آيات', many: '{n} آية', other: '{n} آية' }, 2); // → 'آيتان'
```

## Which way does this text read?

```ts
import { isArabic, textDirection } from '@istaqem/arabic';

textDirection('آية الكرسي (2:255)'); // → 'rtl'
textDirection('Ayat al-Kursi آية الكرسي'); // → 'ltr'
isArabic('آية الكرسي'); // → true
```

## What to read next

- [Function guide](../choosing-a-function/): which function for which job, and the mistakes to avoid.
- [Searching Arabic text](../searching/): the three folds, and how to keep a search fast.
- [In the Istaqem app](../in-the-app/): where the app uses each function, with its code.
- The API reference on this site lists every function with its parameters and examples.
