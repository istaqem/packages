# In the Istaqem app

The Istaqem app colours the Hafs text of its mushaf page with this package, and takes its colour key and its
palettes from it. This page shows where, with the code as it is in the app (trimmed).

## The mushaf page: spans, cut into words

`src/features/quran/components/MushafPager.tsx` sets each page line by line, as the King Fahd Complex prints it,
so it needs every verse word by word. It asks for the spans of the whole verse and cuts them with `spansByWord`.
When tajweed is off, or the reading is not Hafs, the verse is one plain span and goes through the same code:

```tsx
import { spansByWord, TAJWEED_RULES, type TajweedRule, type TajweedSpan, tajweedSpans, withJoiners } from '@istaqem/tajweed';

// Each verse on the page, split into words (with tajweed colours when on): spansByWord of @istaqem/tajweed.
const words = useMemo(() => {
  const out = new Map<string, TajweedSpan[][]>();
  for (const line of lines)
    if (line.kind === 'text')
      for (const { surah, ayah } of line.pieces) {
        const key = `${surah}:${ayah}`;
        if (out.has(key)) continue;
        const verse = text.verse(surah, ayah);
        out.set(key, spansByWord(tajweed && hafs ? tajweedSpans(surah, ayah, verse) : [{ text: verse, rule: null }]).map(joinRuns));
      }
  return out;
}, [lines, text, tajweed, hafs]);
```

`spansByWord` replaced a function of the same shape that lived in this file. The detector runs once per verse,
inside `useMemo`, and the result is kept for as long as the page shows the same lines.

## Android: joiners where the colour changes

React Native on Android draws each coloured run of a word on its own, so a letter lost its joined form where the
colour changed. `withJoiners` adds a zero-width joiner on both sides of such a boundary. The app calls it on
Android only:

```tsx
function joinRuns(spans: TajweedSpan[]): TajweedSpan[] {
  return Platform.OS === 'android' ? withJoiners(spans) : spans;
}
```

The joining tables (which letters connect on which side) used to be in the app; they are now in the package.

## Drawing a word

Each word is one `Text`, with a nested `Text` per coloured span. Plain spans are bare strings and take the ink of
the page:

```tsx
<RNText {...press} style={verseStyle}>
  {edge ? EDGE : null}
  {(verseWords[w] ?? []).map((s, k) =>
    s.rule ? (
      <RNText key={k} style={{ color: palette.tajweed[s.rule] }}>
        {s.text}
      </RNText>
    ) : (
      s.text
    ),
  )}
  {edge ? EDGE : null}
</RNText>
```

## The colours of the page

`src/lib/readingFilter.ts` decides the colours the page wears. The mushaf's key and the three colour-vision keys
are `TAJWEED_PALETTES`; the app only adds what depends on its own settings (the night filter, the e-reader
papers):

```ts
import { TAJWEED_PALETTES, type TajweedPalette } from '@istaqem/tajweed';

const TAJWEED = TAJWEED_PALETTES.normal;
const TAJWEED_CVD = TAJWEED_PALETTES;

export function tajweedColors(filter: ReadingFilter, dark: boolean, intensity: number, paper: string): TajweedColors {
  const scheme = dark ? 'dark' : 'light';
  if (filter === 'deutan' || filter === 'protan' || filter === 'tritan') out = TAJWEED_CVD[filter][scheme];
  else if (filter === 'night') {
    const k = Math.min(1, Math.max(0, intensity));
    out = Object.fromEntries(
      Object.entries(TAJWEED.dark).map(([r, v]) => [r, dim(lowBlue(v, 0.3 + 0.4 * k), 0.15 + 0.4 * k)]),
    ) as TajweedColors;
  } else if (OWN_PAPER.includes(filter))
    out = Object.fromEntries(
      Object.entries(TAJWEED[scheme]).map(([r, v]) => [r, ensureContrast(v, paper, r === 'silent' ? 2.2 : 3.2)]),
    ) as TajweedColors;
  else out = TAJWEED[scheme];
  return out;
}
```

The palettes were moved from this file into the package, value for value.

## The colour key

The key over the page (`MushafPager.tsx`) and the dots in the reader's settings
(`src/app/(tabs)/quran/options.tsx`) list the rules in the order of `TAJWEED_RULES`:

```tsx
summary={
  tajweed ? (
    // The colours themselves say it is on.
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, paddingTop: 2 }}>
      {TAJWEED_RULES.map((rule) => (
        <View key={rule} style={{ width: 9, height: 9, borderRadius: 4.5, backgroundColor: palette.tajweed[rule] }} />
      ))}
    </View>
  ) : (
    tq('settingOff')
  )
}
```

The words of the key come from the app's own translations, which its content system can change. They are the
same words as `TAJWEED_LABELS`, and a test of the app keeps the two equal in the five languages
(`__tests__/tajweed-package-test.ts`).

## Checked against the whole text

Two checks in the app run the package over all 6,236 verses of its Hafs text:

- `scripts/verify-tajweed.mjs` checks that the spans of every verse join back to the verse, that every maddah
  is classified, and a list of known heavy and light raa.
- `__tests__/tajweed-package-test.ts` checks the letter groups against the marks of the text: a noon left bare is
  followed only by the letters of ikhfa and idgham, the small meem of iqlab is always before a ba, a noon whose
  sukun is written is before a throat letter.
