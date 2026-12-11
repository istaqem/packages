import { Text, type TextProps } from 'react-native';

import { formatHijriDate } from './format';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import type { HijriDate, HijriLang } from './types';

/** The props of {@link HijriDateText}: these, and every prop of React Native's `Text` (`style`, `numberOfLines`, …). */
export interface HijriDateTextProps extends Omit<TextProps, 'children'> {
  /** The Hijri date to write: `{ year, month, day }`, as `hijriFor(new Date())` of `@istaqem/hijri` returns it. */
  date: HijriDate;
  /** The language of the month's name: English, French, Spanish, Russian or Arabic. Default: `'en'`. */
  lang?: HijriLang;
  /** Writes the day and the year, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
}

/**
 * A day of the Hijri calendar as one line of quiet text: "28 Jumada al-Akhirah 1448 AH".
 *
 * @param props See {@link HijriDateTextProps}.
 * @returns A `Text` in the theme's footnote size and secondary colour. A date whose fields are NaN (a day
 *   outside the calendar's table) reads "—".
 * @remarks The component writes the date, it does not work it out: convert the day with your calendar library
 *   (`hijriFor` of `@istaqem/hijri`, with your user's sighting adjustment) and pass the result. The common
 *   mistake is passing a JavaScript `Date`: it is not a Hijri date, and TypeScript refuses it. For the date
 *   inside a sentence of your own, use {@link formatHijriDate}.
 * @example
 * ```tsx
 * <HijriDateText date={{ year: 1448, month: 9, day: 1 }} />
 * <HijriDateText date={hijriFor(new Date())} lang="ar" style={{ fontSize: 17 }} />
 * ```
 */
export function HijriDateText({ date, lang = 'en', formatNumber, style, ...text }: HijriDateTextProps) {
  const theme = useTheme();
  return (
    <Text
      {...text}
      style={[
        textStyle(theme, 'footnote', 'regular', lang === 'ar' ? 'arabic' : 'text'),
        { color: theme.colors.textSecondary },
        lang === 'ar' && { writingDirection: 'rtl' },
        style,
      ]}
    >
      {formatHijriDate(date, lang, formatNumber)}
    </Text>
  );
}
