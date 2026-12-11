# Getting started

This guide colours one verse by tajweed rule, first as data, then on a web page and in React Native, and ends
with a colour key. The package is plain TypeScript: it has no dependencies and no UI framework.

## Install

```sh
npm install @istaqem/tajweed
```

## What you need: the right text

The rules are read from the marks of the **King Fahd Complex Uthmanic Hafs text (version 18)**: which sukun a
letter carries, which form of tanween, the maddah sign, a letter left bare. The Quran text is not in the package:
bring your own copy of that text, mark for mark. Another Quran text, or another reading (Warsh, Qalun), comes back
split into spans without an error, but the colours mean nothing.

## Your first verse

`tajweedSpans` takes the surah number, the ayah number and the verse, and gives the verse back in runs. Each run
has its text and its rule, or `null` for plain text.

```ts
import { tajweedSpans } from '@istaqem/tajweed';

const verse = 'ٱللَّهُ ٱلصَّمَدُ'; // surah 112, ayah 2

const spans = tajweedSpans(112, 2, verse);
spans.length; // → 5
spans[0]; // → { text: 'ٱل', rule: 'silent' }
spans[4]; // → { text: 'دُ', rule: 'qalqalah' }
spans.map((span) => span.text).join('') === verse; // → true
```

The spans joined together are the verse, unchanged. Drawing is one loop over them.

## Colours

The package has the colours of the Istaqem app: the key of the printed tajweed mushafs, for a light page and for
a dark one.

```ts
import { tajweedColor, tajweedPalette } from '@istaqem/tajweed';

tajweedPalette().qalqalah; // → '#2C97D3'
tajweedPalette('dark').qalqalah; // → '#6CCBFF'
tajweedColor('silent'); // → '#9C9A94'
tajweedColor(null); // → null
```

They are a starting point: a palette is a plain object, so spread it and change what you like.

## On a web page

`tajweedHtml` writes the verse with a `<span>` per coloured run, and `tajweedCss` the style sheet for its class
names.

```ts
import { tajweedCss, tajweedHtml } from '@istaqem/tajweed';

const verse = 'ٱللَّهُ ٱلصَّمَدُ';

tajweedHtml(112, 2, verse);
// → '<span class="tj-silent">ٱل</span>لَّهُ <span class="tj-silent">ٱل</span>صَّمَ<span class="tj-qalqalah">دُ</span>'

tajweedCss().split('\n')[6]; // → '.tj-qalqalah{color:#2C97D3}'
```

Put the HTML in an element with `dir="rtl"` and `lang="ar"`, and the CSS in a `<style>` element. Where no style
sheet reaches (an e-mail), pass `{ colors: tajweedPalette() }` and the colours are written inline.

## In React Native, or any component framework

Map over the segments. `tajweedSegments` is `tajweedSpans` with the place of each run in the verse, which makes a
stable key.

```tsx
import { tajweedPalette, tajweedSegments } from '@istaqem/tajweed';
import { Text, useColorScheme } from 'react-native';

export function Verse({ surah, ayah, text }: { surah: number; ayah: number; text: string }) {
  const palette = tajweedPalette(useColorScheme() === 'dark' ? 'dark' : 'light');
  return (
    <Text style={{ writingDirection: 'rtl' }}>
      {tajweedSegments(surah, ayah, text).map((segment) =>
        segment.rule ? (
          <Text key={segment.start} style={{ color: palette[segment.rule] }}>
            {segment.text}
          </Text>
        ) : (
          segment.text
        ),
      )}
    </Text>
  );
}
```

If you use `@istaqem/ui`, its `TajweedText` component does this for you.

## A colour key

`rulesIn` says which rules a verse shows, and `tajweedLegend` gives the rows of a key: the words in one of five
languages, and the colour.

```ts
import { rulesIn, tajweedLegend } from '@istaqem/tajweed';

const verse = 'ٱللَّهُ ٱلصَّمَدُ';

rulesIn(112, 2, verse); // → ['silent', 'qalqalah']

tajweedLegend(rulesIn(112, 2, verse));
// → [ { rule: 'silent', name: 'Not pronounced', label: 'Not pronounced', color: '#9C9A94' },
//     { rule: 'qalqalah', name: 'Qalqalah', label: 'Qalqalah', color: '#2C97D3' } ]

tajweedLegend(undefined, { lang: 'ar' })[0].label; // → 'مد لازم 6 حركات'
```

## Three things to remember

- **Pass a whole verse, one verse at a time.** The reading stops on the last letter of what you pass, and a stop
  changes the rules. To lay a verse out word by word, use `tajweedWords`, which cuts after the rules are known.
- **Pass the surah and ayah numbers.** They matter for the 30 verses that open with separate letters (alif lam
  mim), where a letter without a mark is read by its name and is not silent.
- **Do not normalise the text.** `String.prototype.normalize` and some editors reorder combining marks. Keep the
  text as you received it.

## What to read next

- [Function guide](../choosing-a-function/): which function for which job, and the mistakes to avoid.
- [In the Istaqem app](../in-the-app/): how the app's mushaf page uses the package.
- The README lists the known limits: the few letters at the end of a verse that keep the colour of reading on.
