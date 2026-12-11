import { Text, type TextProps } from 'react-native';

import { useTheme } from './ThemeProvider';

/** The Arabic end-of-verse sign (U+06DD): a Quran font draws it as a ring around the digits that follow it. */
export const END_OF_AYAH = '۝';
const NO_BREAK_SPACE = ' ';

/** The props of {@link VerseMarker}: these, and every prop of React Native's `Text` (`style`, `onPress`, …). */
export interface VerseMarkerProps extends Omit<TextProps, 'children'> {
  /** The verse's number in its surah. */
  number: number;
  /** Writes the number, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
  /**
   * What stands before the digits. Default: the end-of-verse sign {@link END_OF_AYAH}, which fonts such as Amiri
   * draw around the number. Pass `''` for a font whose Arabic-Indic digits are already the medallion (the King
   * Fahd Complex Hafs font).
   */
  sign?: string;
  /** What separates the marker from the verse's last word. Default: a no-break space, so the marker never starts a line alone. */
  lead?: string;
}

/**
 * The number that closes a verse, to nest at the end of the verse's own `Text`: the end-of-verse sign and the
 * number, in the theme's gold and Quran font.
 *
 * @param props See {@link VerseMarkerProps}.
 * @returns An inline `Text` that takes the size of the verse around it.
 * @remarks Put it inside the verse's text (as the child of a {@link TajweedText}, or the last child of your own
 *   `Text`), not beside it: outside, it would sit on a line of its own and lose the verse's size. Whether the
 *   number is drawn inside the ring depends on the font: check yours, and use `sign` as the prop explains. Do
 *   not set `letterSpacing: 0` on it: on iOS that switches off the positioning that puts the digits in the ring.
 * @example
 * ```tsx
 * <TajweedText spans={spans}>
 *   <VerseMarker number={1} />
 * </TajweedText>
 *
 * <Text style={{ fontFamily: 'Amiri Quran', fontSize: 26 }}>
 *   قُلۡ هُوَ ٱللَّهُ أَحَدٌ
 *   <VerseMarker number={1} />
 * </Text>
 * ```
 */
export function VerseMarker({
  number,
  formatNumber = String,
  sign = END_OF_AYAH,
  lead = NO_BREAK_SPACE,
  style,
  ...text
}: VerseMarkerProps) {
  const theme = useTheme();
  const { quran, arabic, regular } = theme.typography.fontFamily;
  const family = quran ?? arabic ?? regular;
  return (
    <Text {...text} style={[family ? { fontFamily: family } : null, { color: theme.colors.gold, letterSpacing: 0.01 }, style]}>
      {`${lead}${sign}${formatNumber(number)}`}
    </Text>
  );
}
