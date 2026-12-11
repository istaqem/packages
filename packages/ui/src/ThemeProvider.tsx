import { createContext, type ReactNode, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import { createTheme, darkTheme, lightTheme, type Theme, type ThemeOverride } from './theme';

const ThemeContext = createContext<Theme | null>(null);

/** A theme for each colour scheme of the phone: {@link ThemeProvider} shows the one that matches. */
export interface SchemeThemes {
  /** While the phone is in light mode: a theme, or changes to {@link lightTheme}. Left out: {@link lightTheme}. */
  light?: ThemeOverride;
  /** While the phone is in dark mode: a theme, or changes to {@link darkTheme}. Left out: {@link darkTheme}. */
  dark?: ThemeOverride;
}

/** The props of {@link ThemeProvider}. */
export interface ThemeProviderProps {
  /**
   * One of three things:
   *
   * - a whole {@link Theme} (from {@link createTheme}): used as it is, whatever the phone's colour scheme;
   * - a few changes (`{ colors: { accent: '#7C3AED' } }`): laid over the theme of the provider above, or over the
   *   default for the phone's colour scheme when there is none (over {@link darkTheme} when the changes say
   *   `scheme: 'dark'`, over {@link lightTheme} when they say `'light'`);
   * - `{ light, dark }`: one of each, and the phone's colour scheme picks.
   *
   * Keep the object the same between renders (a constant outside the component, or `useMemo`): a new object makes
   * every component under the provider draw again.
   */
  theme: ThemeOverride | SchemeThemes;
  /** The part of your app that wears the theme. */
  children?: ReactNode;
}

const DEFAULTS = { light: lightTheme, dark: darkTheme };

/**
 * Gives a theme to every component of this package below it.
 *
 * @param props See {@link ThemeProviderProps}.
 * @returns Its children, unchanged, with the theme in force for them.
 * @remarks Optional: without one the components wear {@link lightTheme} or {@link darkTheme}, following the
 *   phone. Providers nest: an inner one changes the theme for its own part of the screen. The mistake to avoid
 *   is writing the theme inline (`theme={{ colors: … }}` inside a component that renders often): a new object
 *   each time makes everything below draw again. Keep it in a constant or in `useMemo`.
 * @example
 * ```tsx
 * const brand = { light: { colors: { accent: '#047857' } }, dark: { colors: { accent: '#34D399' } } };
 *
 * <ThemeProvider theme={brand}>
 *   <PrayerTimesList times={day.times} next={next.key} />
 * </ThemeProvider>
 * ```
 */
export function ThemeProvider({ theme, children }: ThemeProviderProps) {
  const inherited = useContext(ThemeContext);
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const value = useMemo(() => {
    if ('light' in theme || 'dark' in theme) return createTheme((theme as SchemeThemes)[system] ?? {}, DEFAULTS[system]);
    const changes = theme as ThemeOverride;
    return createTheme(changes, inherited ?? DEFAULTS[changes.scheme ?? system]);
  }, [theme, inherited, system]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/**
 * The theme in force where the component is.
 *
 * @returns The nearest {@link ThemeProvider}'s theme, or without one {@link lightTheme} or {@link darkTheme},
 *   following the phone's colour scheme.
 * @remarks A hook: call it inside a component. Use it to paint what the package does not: the screen behind the
 *   cards, your own buttons. For text, {@link Title} and {@link textStyle} already read it.
 * @example
 * ```tsx
 * function Screen({ children }: { children: ReactNode }) {
 *   const { colors, spacing } = useTheme();
 *   return <View style={{ flex: 1, backgroundColor: colors.background, padding: spacing.lg }}>{children}</View>;
 * }
 * ```
 */
export function useTheme(): Theme {
  const provided = useContext(ThemeContext);
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  return provided ?? DEFAULTS[system];
}
