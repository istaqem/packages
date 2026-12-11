import type { TextStyle } from 'react-native';

import type { TajweedRule } from './types';

/** The colour roles every component draws with. Any CSS colour string React Native accepts. */
export interface ThemeColors {
  /** Your screen behind the components. They never paint it themselves: it is here for you to read. */
  background: string;
  /** The surface of a card: the prayer list, the Qibla dial, {@link Card}. */
  card: string;
  /** The line around a card (`'transparent'` for none). */
  cardBorder: string;
  /** Main text: prayer names and times, the verse, the legend, the days of the month grid, the tasbih count. */
  text: string;
  /** Quieter text: the Hijri date, sunrise in the prayer list, the Qibla bearing. */
  textSecondary: string;
  /** The faintest marks: the east, south and west ticks of the Qibla dial, the weekday letters of the month grid, the unlit beads of the tasbih ring. */
  textTertiary: string;
  /** The hairline between the rows of the prayer list, the rim of the Qibla dial, {@link Divider}. */
  separator: string;
  /** A faint wash behind quiet shapes: the track of {@link ProgressBar}. */
  fill: string;
  /** Your brand colour: the next-prayer card, the next prayer's name and time in the list, the Qibla needle once you face it. */
  accent: string;
  /** A light wash of the accent, behind the next prayer's row and behind the number of {@link SurahBadge}. */
  accentSoft: string;
  /** Text and marks drawn on the accent (the next-prayer card). */
  onAccent: string;
  /** The second highlight: the Qibla needle while you are turned away from it, the verse marker, the marked days of the month grid. */
  gold: string;
  /** A light wash of the gold, behind the marked days of the month grid and the gold {@link SurahBadge}. */
  goldSoft: string;
  /** The north mark of the Qibla dial. */
  danger: string;
}

/** A font weight as React Native writes it (`'400'`, `'600'`, `'bold'`, …). */
export type ThemeFontWeight = NonNullable<TextStyle['fontWeight']>;

/** Fonts, sizes, weights and line heights. */
export interface ThemeTypography {
  /**
   * The font families. All unset by default: the system font. A font that ships one file per weight (most custom
   * fonts in React Native) gets a family per weight here, and `'normal'` for every {@link ThemeTypography.fontWeight}.
   */
  fontFamily: {
    /** Ordinary text. */
    regular?: string;
    /** Emphasised text: the next prayer, the name on the next-prayer card. Falls back to `regular`. */
    medium?: string;
    /** The countdown. Falls back to `regular`. */
    bold?: string;
    /** Arabic interface text (prayer names, the Hijri date and the legend in Arabic). Falls back to the three above. */
    arabic?: string;
    /** Quran text ({@link TajweedText}). Falls back to `arabic`. */
    quran?: string;
  };
  /** The weight asked of the font for each of the three emphases. */
  fontWeight: {
    /** Ordinary text. */
    regular: ThemeFontWeight;
    /** Emphasised text. */
    medium: ThemeFontWeight;
    /** The countdown. */
    bold: ThemeFontWeight;
  };
  /** Text sizes, in points. */
  fontSize: {
    /** The small heading of the next-prayer card. */
    caption: number;
    /** The Hijri date, the tajweed legend, the Qibla bearing, the second line of a surah row. */
    footnote: number;
    /** The words under the tasbih count, the number in a surah badge. */
    subheadline: number;
    /** The days of the month grid. */
    callout: number;
    /** Rows of the prayer list, the time on the next-prayer card. */
    body: number;
    /** The prayer's name on the next-prayer card. */
    title: number;
    /** The countdown. */
    display: number;
    /** Quran text. */
    quran: number;
  };
  /** Line heights, as a multiple of the font size (rounded up to a whole point). */
  lineHeight: {
    /** Interface text. Arabic interface fonts with deep tails want about 1.5. */
    text: number;
    /** Quran text: its marks above and below the line need room. */
    quran: number;
  };
}

/** Everything the components read to draw themselves. Make one with {@link createTheme}. */
export interface Theme {
  /** Whether this is a light or a dark theme. Components do not read it: it tells {@link createTheme} which default to start from, and your own code which one is on. */
  scheme: 'light' | 'dark';
  /** The colour roles. */
  colors: ThemeColors;
  /** The colour of each tajweed rule, for {@link TajweedText} and {@link TajweedLegend}. */
  tajweed: Record<TajweedRule, string>;
  /** Corner radii, in points. */
  radii: {
    /** Cards: the prayer list, the next-prayer card, {@link Card}. */
    card: number;
    /** Small shapes: a day of the month grid. */
    cell: number;
  };
  /** Distances, in points. */
  spacing: {
    /** Between lines of text that belong together; between the rows of the legend. */
    xs: number;
    /** Between a colour dot and its label. */
    sm: number;
    /** Above and below a row of the prayer list; between a name and its time. */
    md: number;
    /** At the sides of a row of the prayer list. */
    lg: number;
    /** Inside the next-prayer card. */
    xl: number;
  };
  /** Fonts, sizes, weights and line heights. */
  typography: ThemeTypography;
}

type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K] };

/** A theme with every key optional, at every depth: what {@link createTheme} and {@link ThemeProvider} take as changes. */
export type ThemeOverride = DeepPartial<Theme>;

const typography: ThemeTypography = {
  fontFamily: {},
  fontWeight: { regular: '400', medium: '600', bold: '700' },
  fontSize: { caption: 12, footnote: 13, subheadline: 15, callout: 16, body: 17, title: 22, display: 40, quran: 26 },
  lineHeight: { text: 1.35, quran: 1.9 },
};
const radii = { card: 20, cell: 10 };
const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 };

/** The default light theme: Istaqem's Classic look, emerald and gold on white cards, in the system font. */
export const lightTheme: Theme = {
  scheme: 'light',
  colors: {
    background: '#F6F8F6',
    card: '#FFFFFF',
    cardBorder: 'transparent',
    text: '#000000',
    textSecondary: 'rgba(60,60,67,0.6)',
    textTertiary: 'rgba(60,60,67,0.3)',
    separator: 'rgba(60,60,67,0.18)',
    fill: 'rgba(120,120,128,0.12)',
    accent: '#0B7A5E',
    accentSoft: 'rgba(11,122,94,0.12)',
    onAccent: '#FFFFFF',
    gold: '#B8860B',
    goldSoft: 'rgba(184,134,11,0.14)',
    danger: '#FF3B30',
  },
  // The key of the printed tajweed mushafs.
  tajweed: {
    maddLazim: '#A0001C',
    maddWajib: '#E2262F',
    maddJaiz: '#EA7A0C',
    ghunnah: '#17913A',
    silent: '#9C9A94',
    tafkhim: '#1C3D9E',
    qalqalah: '#2C97D3',
  },
  radii,
  spacing,
  typography,
};

/** The default dark theme: Classic at night, on true black, with the tajweed key brightened to stay readable. */
export const darkTheme: Theme = {
  scheme: 'dark',
  colors: {
    background: '#000000',
    card: '#1C1C1E',
    cardBorder: 'transparent',
    text: '#FFFFFF',
    textSecondary: 'rgba(235,235,245,0.6)',
    textTertiary: 'rgba(235,235,245,0.3)',
    separator: 'rgba(84,84,88,0.6)',
    fill: 'rgba(120,120,128,0.24)',
    accent: '#34C79A',
    accentSoft: 'rgba(52,199,154,0.16)',
    onAccent: '#00261B',
    gold: '#E3B341',
    goldSoft: 'rgba(227,179,65,0.16)',
    danger: '#FF453A',
  },
  tajweed: {
    maddLazim: '#FF5C70',
    maddWajib: '#FF8A7A',
    maddJaiz: '#FFB45E',
    ghunnah: '#5FD47E',
    silent: '#8E8E93',
    tafkhim: '#86A8FF',
    qalqalah: '#6CCBFF',
  },
  radii,
  spacing,
  typography,
};

/** `base` with every value `changes` sets, at any depth. Neither is modified. */
function merge<T extends object>(base: T, changes: object): T {
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === null) continue;
    out[key] = typeof value === 'object' ? merge(out[key] as object, value) : value;
  }
  return out as T;
}

/**
 * A complete theme from the changes you want: every key you leave out keeps the value of `base`.
 *
 * @param overrides What to change, at any depth (`{ colors: { accent: '#0F766E' } }`).
 * @param base The theme to start from. Default: {@link darkTheme} when `overrides.scheme` is `'dark'`,
 *   {@link lightTheme} otherwise.
 * @returns A new theme. Neither argument is modified.
 * @remarks Call it once, outside your components (or in `useMemo`), and hand the result to {@link ThemeProvider}:
 *   a theme made anew on every render makes everything under the provider draw again. A new `accent` does not
 *   change `accentSoft` or `onAccent` by itself: set the three together. For a few changes you do not need it at
 *   all: `ThemeProvider` takes the changes as they are.
 * @example
 * ```ts
 * const emerald = createTheme({ colors: { accent: '#047857', accentSoft: 'rgba(4,120,87,0.12)' } });
 * emerald.colors.accent; // → "#047857"
 * emerald.colors.card; // → "#FFFFFF"
 * const emeraldNight = createTheme({ scheme: 'dark', colors: { accent: '#34D399' } });
 * emeraldNight.colors.card; // → "#1C1C1E"
 * const rounder = createTheme({ radii: { card: 28 } }, emerald);
 * rounder.radii.card; // → 28
 * ```
 */
export function createTheme(overrides: ThemeOverride, base: Theme = overrides.scheme === 'dark' ? darkTheme : lightTheme): Theme {
  return merge(base, overrides);
}

/**
 * The text style of one size and emphasis in a theme: the font, its weight, the size and the line height, as the
 * components of this package set their own text.
 *
 * @param theme The theme, from {@link useTheme}.
 * @param size The size, by its name in `theme.typography.fontSize`.
 * @param weight The emphasis. Default: `'regular'`.
 * @param script The font slot: `'text'` for interface text, `'arabic'` for Arabic interface text, `'quran'` for
 *   Quran text (which also takes the taller Quran line). Default: `'text'`.
 * @returns A style for a React Native `Text`: `fontWeight`, `fontSize`, `lineHeight`, and `fontFamily` when the
 *   theme names one. No colour: add `theme.colors.text` or another role yourself.
 * @remarks Use it for text of your own that must sit beside the package's components and match them. For
 *   ordinary cases {@link Title} is shorter: it calls this and adds the colour. Do not pass `'quran'` for Arabic
 *   interface words: they would take the Quran font and its tall line.
 * @example
 * ```ts
 * textStyle(lightTheme, 'body'); // → { fontWeight: '400', fontSize: 17, lineHeight: 23 }
 * textStyle(lightTheme, 'title', 'medium'); // → { fontWeight: '600', fontSize: 22, lineHeight: 30 }
 * textStyle(lightTheme, 'quran', 'regular', 'quran'); // → { fontWeight: '400', fontSize: 26, lineHeight: 50 }
 * ```
 */
export function textStyle(
  theme: Theme,
  size: keyof ThemeTypography['fontSize'],
  weight: keyof ThemeTypography['fontWeight'] = 'regular',
  script: 'text' | 'arabic' | 'quran' = 'text',
): TextStyle {
  const { fontFamily, fontWeight, fontSize, lineHeight } = theme.typography;
  const text = fontFamily[weight] ?? fontFamily.regular;
  const arabic = fontFamily.arabic ?? text;
  const family = script === 'quran' ? (fontFamily.quran ?? arabic) : script === 'arabic' ? arabic : text;
  return {
    ...(family ? { fontFamily: family } : null),
    fontWeight: fontWeight[weight],
    fontSize: fontSize[size],
    lineHeight: Math.ceil(fontSize[size] * (script === 'quran' ? lineHeight.quran : lineHeight.text)),
  };
}
