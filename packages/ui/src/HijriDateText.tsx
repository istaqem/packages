import { hijriFor, type HijriLang } from '@istaqem/hijri';
import { Text, type TextProps } from 'react-native';

import { formatHijriDate } from './format';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';

/** The props of {@link HijriDateText}: these, and every prop of React Native's `Text` (`style`, `numberOfLines`, …). */
export interface HijriDateTextProps extends Omit<TextProps, 'children'> {
  /** The day to show: its local year, month and day are read. Default: today. */
  date?: Date;
  /** The sighting adjustment in days, as `hijriFor` of `@istaqem/hijri` takes it (-1 where the month began a day late). Default: 0. */
  offset?: number;
  /** The language of the month's name: English, French, Spanish, Russian or Arabic. Default: `'en'`. */
  lang?: HijriLang;
  /** Writes the day and the year, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
}

/**
 * A day in the Hijri (Umm al-Qura) calendar, as one line of quiet text: "28 Jumada al-Akhirah 1448 AH". A day
 * outside the calendar's table (before 1937 or after 2077) reads "—".
 *
 * @example
 * <HijriDateText />
 * <HijriDateText date={new Date(2027, 1, 8)} lang="ar" style={{ fontSize: 17 }} />
 */
export function HijriDateText({ date = new Date(), offset = 0, lang = 'en', formatNumber, style, ...text }: HijriDateTextProps) {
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
      {formatHijriDate(hijriFor(date, offset), lang, formatNumber)}
    </Text>
  );
}
