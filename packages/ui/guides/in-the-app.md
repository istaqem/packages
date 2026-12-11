# In the Istaqem app

`@istaqem/ui` comes out of the [Istaqem](https://istaqem.com) app, and the app uses it. This page shows where, with
the app's own code (trimmed). The app computes with the sibling packages and hands the results to the components:
data in, pixels out.

## One theme for the whole app

The app has thirteen themes, each light and dark, a Basic mode with larger text, and five languages. One function
turns the app's theme into a `Theme` of this package, with `createTheme`:

`src/lib/uiTheme.ts`

```ts
export function toUiTheme(theme: Theme, language: Lang): UiTheme {
  const c = theme.colors;
  // …
  return createTheme(
    {
      colors: {
        background: c.background,
        card: c.card,
        cardBorder: c.cardBorder,
        text: c.text,
        // …
        gold: c.gold,
        goldSoft: c.goldSoft,
        danger: c.danger,
      },
      tajweed: tajweedColors('none', theme.dark, 0, c.card),
      radii: { card: theme.radius.lg, cell: theme.radius.sm },
      spacing: { xs: spacing.xs, sm: spacing.sm, md: spacing.md, lg: spacing.lg, xl: spacing.xl },
      // …
    },
    theme.dark ? darkTheme : lightTheme,
  );
}
```

A small component gives the result to `ThemeProvider`. It keeps the theme object the same between renders with
`useMemo`, so the components under it draw again only when the user changes theme or language:

`src/components/UiThemeProvider.tsx`

```tsx
export function UiThemeProvider({ children }: { children: ReactNode }) {
  const theme = useTheme();
  const language = useLanguage();
  const ui = useMemo(() => toUiTheme(theme, language), [theme, language]);
  return <ThemeProvider theme={ui}>{children}</ThemeProvider>;
}
```

It is mounted once, at the root, so every component of the package anywhere in the app wears the user's theme:

`src/app/_layout.tsx`

```tsx
        {/* The @istaqem/ui components anywhere in the app wear the user's theme. */}
        <UiThemeProvider>
```

## The Hijri date on Today

The line under "Prayer times" on the Today tab is a `HijriDateText`. The app works the date out with `hijriFor` of
`@istaqem/hijri`, with the user's sighting adjustment, and passes the result straight in. The digits follow the
user's digit style through `formatNumber`, and `style` lends the line the app's fainter ink:

`src/app/(tabs)/(today)/index.tsx`

```tsx
<HijriDateText
  key={String(arabicDigits)}
  date={hijriFor(day, hijriOffset)}
  lang={language}
  formatNumber={formatNumber}
  numberOfLines={1}
  style={{ color: colors.textTertiary }}
/>
```

## The tajweed key of the Quran options

The key to the tajweed colours in the reader's options is a `TajweedLegend`. The reader has its own colours
(they follow the paper and the reading filter), so the app wraps the legend in an inner `ThemeProvider` that
changes the tajweed colours only, and passes its own translated words as `labels`:

`src/app/(tabs)/quran/options.tsx`

```tsx
function TajweedKey({ colors }: { colors: Record<TajweedRule, string> }) {
  // Read here, not through localizeDigits: the words follow the digit style when it changes.
  const arabicDigits = useSettings((s) => s.arabicDigits);
  const theme = useMemo(() => ({ tajweed: colors }), [colors]);
  const labels = Object.fromEntries(
    TAJWEED_RULES.map((rule) => {
      const words = tq(`tajweed_${rule}` as const);
      return [rule, arabicDigits ? toArabicDigits(words) : words];
    }),
  );
  return (
    <UiThemeProvider theme={theme}>
      <TajweedLegend labels={labels} />
    </UiThemeProvider>
  );
}
```

(`UiThemeProvider` is here the package's `ThemeProvider`, imported under that name: the file also uses React
Navigation's `ThemeProvider`.)

## Where the other components come from

The newer components are drawn from screens of the app and keep their look, without the app's animation and
gesture libraries, so that they install anywhere:

| Component                         | The app's screen it is drawn from                                    |
| --------------------------------- | -------------------------------------------------------------------- |
| `HijriMonthGrid`                  | The Hijri calendar (`src/components/CalendarScreen.tsx`)             |
| `TasbihCounter`, `beadsLit`       | The tasbih (`src/app/(tabs)/more/tasbih.tsx`, `src/features/tasbih`) |
| `SurahRow`, `SurahBadge`          | The surah list of the Quran tab (`src/app/(tabs)/quran/index.tsx`)   |
| `VerseMarker`, `ProgressBar`      | The reader's small parts (`src/features/quran/components/bits.tsx`)  |
| `Card`, `Title`, `Row`, `Divider` | The app's own building blocks (`src/components/ui.tsx`)              |

The app's screens still draw these with their own animated versions.
