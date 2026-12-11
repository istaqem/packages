import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, type TextProps, View, type ViewProps, type ViewStyle } from 'react-native';

import { textStyle, type ThemeColors, type ThemeTypography } from './theme';
import { useTheme } from './ThemeProvider';

/** The props of {@link Card}: these, and every prop of React Native's `View`. */
export interface CardProps extends ViewProps {
  /** Leaves out the padding, for content that goes edge to edge (rows with their own padding, a picture). Default: false. */
  flush?: boolean;
  /** The layout direction of what is inside. Default: the app's own. */
  direction?: 'ltr' | 'rtl';
}

/**
 * The themed surface the other components sit on: the card colour, the card corners, a hairline in
 * `colors.cardBorder` and `spacing.lg` of padding.
 *
 * @param props See {@link CardProps}.
 * @returns A `View` with the card's look and your children inside.
 * @remarks Use it to group your own content so that it matches {@link PrayerTimesList}. With rows of
 *   {@link Row} inside, pass `flush`: the rows bring their own padding. It does not paint a shadow: add one with
 *   `style` if your design has them.
 * @example
 * ```tsx
 * <Card>
 *   <Title>Ramadan 1448</Title>
 *   <HijriMonthGrid year={1448} month={9} length={29} firstWeekday={1} />
 * </Card>
 * ```
 */
export function Card({ flush = false, direction, style, ...view }: CardProps) {
  const theme = useTheme();
  const { colors } = theme;
  return (
    <View
      {...view}
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder, borderRadius: theme.radii.card, direction },
        !flush && { padding: theme.spacing.lg },
        style,
      ]}
    />
  );
}

/** The colour of a {@link Title}, by its role in the theme. */
export type TextTone = 'primary' | 'secondary' | 'tertiary' | 'accent' | 'gold' | 'onAccent' | 'danger';

const TONES: Record<TextTone, keyof ThemeColors> = {
  primary: 'text',
  secondary: 'textSecondary',
  tertiary: 'textTertiary',
  accent: 'accent',
  gold: 'gold',
  onAccent: 'onAccent',
  danger: 'danger',
};

/** The props of {@link Title}: these, and every prop of React Native's `Text`. */
export interface TitleProps extends TextProps {
  /** The size, by its name in `theme.typography.fontSize`. Default: `'title'`. */
  size?: keyof ThemeTypography['fontSize'];
  /** The emphasis. Default: `'medium'`. */
  weight?: keyof ThemeTypography['fontWeight'];
  /** The colour, by its role. Default: `'primary'` (`colors.text`). */
  tone?: TextTone;
  /** The language of the words: `'ar'` takes the theme's Arabic font and writes right to left. Default: any other. */
  lang?: string;
}

/**
 * Themed text: a heading by default, and with `size`, `weight` and `tone` any line of text in the theme's fonts
 * and colours.
 *
 * @param props See {@link TitleProps}.
 * @returns A `Text` with the theme's font, size, line height and colour.
 * @remarks Use it for the words around the package's components, so that they follow the theme with them. Only
 *   at its default size is it announced as a heading by screen readers: at another size that is a heading too,
 *   pass `role="heading"`. For Quran text use {@link TajweedText}.
 * @example
 * ```tsx
 * <Title>Prayer times</Title>
 * <Title size="footnote" weight="regular" tone="secondary">Algiers</Title>
 * <Title lang="ar">مواقيت الصلاة</Title>
 * ```
 */
export function Title({ size = 'title', weight = 'medium', tone = 'primary', lang, style, ...text }: TitleProps) {
  const theme = useTheme();
  const arabic = lang === 'ar';
  return (
    <Text
      role={size === 'title' ? 'heading' : undefined}
      {...text}
      style={[
        textStyle(theme, size, weight, arabic ? 'arabic' : 'text'),
        { color: theme.colors[TONES[tone]] },
        arabic && styles.rtl,
        style,
      ]}
    />
  );
}

/** The props of {@link Row}: these, and every prop of React Native's `View`. */
export interface RowProps extends ViewProps {
  /** What stands at the start of the row (left, or right in a right-to-left layout): a badge, an icon. */
  leading?: ReactNode;
  /** What stands at the end of the row: a value, a time, a chevron. */
  trailing?: ReactNode;
  /** Leaves out the row's padding, for a row that is not inside a flush {@link Card}. Default: false. */
  flush?: boolean;
  /** The layout direction. Default: the app's own. */
  direction?: 'ltr' | 'rtl';
  /** The middle part, which takes the room left over. */
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * One line of a list: something at the start, your content in the middle taking the room left, something at the
 * end. Laid out with the theme's spacing, and mirrored in a right-to-left layout.
 *
 * @param props See {@link RowProps}.
 * @returns A horizontal `View`: `leading`, the children, `trailing`.
 * @remarks Use it for rows of your own beside {@link SurahRow} and {@link PrayerTimesList}. Put a
 *   {@link Divider} between rows. It is not pressable: wrap it in a `Pressable` of your own.
 * @example
 * ```tsx
 * <Card flush>
 *   <Row trailing={<Title size="body" weight="regular" tone="secondary">Hafs</Title>}>
 *     <Title size="body" weight="regular">Reading</Title>
 *   </Row>
 *   <Divider inset />
 *   <Row leading={<SurahBadge number={36} />}>
 *     <Title size="body">Ya-Sin</Title>
 *   </Row>
 * </Card>
 * ```
 */
export function Row({ leading, trailing, flush = false, direction, contentStyle, style, children, ...view }: RowProps) {
  const { spacing } = useTheme();
  return (
    <View
      {...view}
      style={[styles.row, { gap: spacing.md, direction }, !flush && { paddingVertical: spacing.md, paddingHorizontal: spacing.lg }, style]}
    >
      {leading}
      <View style={[styles.content, contentStyle]}>{children}</View>
      {trailing}
    </View>
  );
}

/** The props of {@link Divider}: these, and every prop of React Native's `View`. */
export interface DividerProps extends ViewProps {
  /** Starts the line `spacing.lg` in from the start side, under the text of a {@link Row} and not under its edge. Default: false. */
  inset?: boolean;
}

/**
 * A hairline in the theme's separator colour, for between two rows or two blocks.
 *
 * @param props See {@link DividerProps}.
 * @returns A `View` one hairline tall, hidden from screen readers.
 * @remarks {@link PrayerTimesList} draws its own lines: this one is for your own rows. Inside a row layout
 *   (`flexDirection: 'row'`) it has no width: give it one with `style`.
 * @example
 * ```tsx
 * <Divider />
 * <Divider inset style={{ marginVertical: 8 }} />
 * ```
 */
export function Divider({ inset = false, style, ...view }: DividerProps) {
  const { colors, spacing } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no"
      {...view}
      style={[styles.divider, { backgroundColor: colors.separator }, inset && { marginStart: spacing.lg }, style]}
    />
  );
}

/** The props of {@link ProgressBar}: these, and every prop of React Native's `View`. */
export interface ProgressBarProps extends ViewProps {
  /** How much is done, from 0 to 1. Outside that, or not a number: the nearest end. */
  value: number;
  /** The bar's thickness, in points. Default: 6. */
  height?: number;
  /** The colour of the part done. Default: `colors.accent`. */
  color?: string;
  /** The colour of the track. Default: `colors.fill`. */
  trackColor?: string;
  /** The layout direction: the bar fills from the start side. Default: the app's own. */
  direction?: 'ltr' | 'rtl';
}

/**
 * A thin track with the part done filled in, from the start side: left to right, or right to left in a
 * right-to-left layout. A screen reader gets it as a progress bar with its percentage.
 *
 * @param props See {@link ProgressBarProps}.
 * @returns A rounded track `View` with the fill inside.
 * @remarks Use it for anything with a share done: a khatma, a download, the time of a prayer (which
 *   {@link PrayerProgress} does for you). It does not animate: it draws the value it is given. Give it an
 *   `accessibilityLabel` saying what is progressing.
 * @example
 * ```tsx
 * <ProgressBar value={pagesRead / 604} accessibilityLabel="Khatma" />
 * <ProgressBar value={0.4} height={3} color="#B8860B" />
 * ```
 */
export function ProgressBar({ value, height = 6, color, trackColor, direction, style, ...view }: ProgressBarProps) {
  const { colors } = useTheme();
  const done = Math.round(Math.min(1, Math.max(0, value || 0)) * 100);
  return (
    <View
      accessible
      role="progressbar"
      // Both spellings: React Native reads the first, react-native-web the aria ones.
      accessibilityValue={{ min: 0, max: 100, now: done }}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={done}
      {...view}
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor ?? colors.fill, direction }, style]}
    >
      <View style={{ width: `${done}%`, height, borderRadius: height / 2, backgroundColor: color ?? colors.accent }} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  rtl: { writingDirection: 'rtl' },
  row: { flexDirection: 'row', alignItems: 'center' },
  content: { flex: 1 },
  divider: { height: StyleSheet.hairlineWidth },
  // The fill hugs the start side: left, or right in a right-to-left layout.
  track: { overflow: 'hidden', alignItems: 'flex-start' },
});
