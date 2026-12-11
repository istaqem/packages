import type { ReactNode } from 'react';
import { type StyleProp, StyleSheet, Text, type TextProps, type TextStyle, View, type ViewStyle } from 'react-native';

import { directionOf, type LabelLang, TAJWEED_RULE_NAMES } from './labels';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import { TAJWEED_RULES, type TajweedRule, type TajweedSpan } from './types';

/** The props of {@link TajweedText}: these, and every prop of React Native's `Text` (`style`, `selectable`, …). */
export interface TajweedTextProps extends Omit<TextProps, 'children'> {
  /**
   * The verse, cut into runs of one colour: `{ text, rule }` items, as `tajweedSpans(surah, ayah, text)` of
   * `@istaqem/tajweed` returns them. A run whose `rule` is null is drawn in the text colour.
   */
  spans: readonly TajweedSpan[];
  /** What follows the verse inside its text, on the same line: its {@link VerseMarker}. */
  children?: ReactNode;
  /** A style for the letters of one rule, over its theme colour: `{ silent: { opacity: 0.5 } }`. */
  ruleStyles?: Partial<Record<TajweedRule, StyleProp<TextStyle>>>;
}

/**
 * A verse with its letters in the tajweed colours of the theme.
 *
 * @param props See {@link TajweedTextProps}.
 * @returns One `Text` with a nested `Text` per coloured run: it wraps, selects and is read aloud as one verse.
 *   Set in the theme's Quran font (`typography.fontFamily.quran`), right to left.
 * @remarks The component colours the runs it is given, it does not find the rules: work the spans out once per
 *   verse (in `useMemo`, or ahead of time) and pass them. For a verse without colours pass one span with
 *   `rule: null`. On Android, check your font on a device: some versions of React Native break the joining of
 *   Arabic letters where the colour changes inside a word.
 * @example
 * ```tsx
 * <TajweedText spans={[{ text: 'قُلۡ هُوَ ٱللَّهُ أَحَ', rule: null }, { text: 'دٌ', rule: 'qalqalah' }]} />
 * <TajweedText spans={tajweedSpans(112, 2, verse)} ruleStyles={{ silent: { opacity: 0.5 } }}>
 *   <VerseMarker number={2} />
 * </TajweedText>
 * ```
 */
export function TajweedText({ spans, ruleStyles, style, children, ...rest }: TajweedTextProps) {
  const theme = useTheme();
  return (
    <Text
      accessibilityLanguage="ar"
      {...rest}
      style={[textStyle(theme, 'quran', 'regular', 'quran'), styles.verse, { color: theme.colors.text }, style]}
    >
      {spans.map((span, index) =>
        span.rule ? (
          <Text key={index} style={[{ color: theme.tajweed[span.rule] }, ruleStyles?.[span.rule]]}>
            {span.text}
          </Text>
        ) : (
          span.text
        ),
      )}
      {children}
    </Text>
  );
}

/** The props of {@link TajweedLegend}. */
export interface TajweedLegendProps {
  /** The language of the built-in words. Arabic also lays the legend out right to left. Default: `'en'`. */
  lang?: LabelLang;
  /** Your own words for the rules. The ones you leave out keep the built-in words. */
  labels?: Partial<Record<TajweedRule, string>>;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The whole legend. */
  style?: StyleProp<ViewStyle>;
  /** Every row: a dot and its words. */
  rowStyle?: StyleProp<ViewStyle>;
  /** Every colour dot. Give `width`, `height` and `borderRadius` together to resize it. */
  swatchStyle?: StyleProp<ViewStyle>;
  /** The words. */
  labelStyle?: StyleProp<TextStyle>;
}

/**
 * The key to the tajweed colours: one row per rule, a dot in the rule's theme colour and what it stands for, the
 * three madds first.
 *
 * @param props See {@link TajweedLegendProps}.
 * @returns A list `View` of seven rows.
 * @remarks Show it wherever {@link TajweedText} is shown, under the same {@link ThemeProvider}: the dots are the
 *   theme's tajweed colours, so the key always matches the verse. The words come in English and Arabic; for
 *   another language pass all seven as `labels`.
 * @example
 * ```tsx
 * <TajweedLegend />
 * <TajweedLegend lang="ar" labels={{ qalqalah: 'قلقلة (ق ط ب ج د)' }} />
 * ```
 */
export function TajweedLegend({ lang = 'en', labels, direction, style, rowStyle, swatchStyle, labelStyle }: TajweedLegendProps) {
  const theme = useTheme();
  const { spacing } = theme;
  return (
    <View role="list" style={[{ gap: spacing.xs, direction: directionOf(lang, direction) }, style]}>
      {TAJWEED_RULES.map((rule) => (
        <View key={rule} role="listitem" style={[styles.row, { gap: spacing.sm }, rowStyle]}>
          <View style={[styles.swatch, { backgroundColor: theme.tajweed[rule] }, swatchStyle]} />
          <Text
            style={[
              textStyle(theme, 'footnote', 'regular', lang === 'ar' ? 'arabic' : 'text'),
              styles.label,
              { color: theme.colors.text },
              labelStyle,
            ]}
          >
            {labels?.[rule] ?? TAJWEED_RULE_NAMES[lang][rule]}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  verse: { writingDirection: 'rtl' },
  row: { flexDirection: 'row', alignItems: 'center' },
  swatch: { width: 14, height: 14, borderRadius: 7 },
  // Hugs its words and lets the row place it: the start side is then right in every direction, on every platform.
  label: { flexShrink: 1 },
});
