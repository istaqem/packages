import { Pressable, type StyleProp, StyleSheet, Text, type TextStyle, View, type ViewStyle } from 'react-native';

import { directionOf, HIJRI_MONTH_NAMES } from './labels';
import { textStyle } from './theme';
import { useTheme } from './ThemeProvider';
import type { HijriDate, HijriLang } from './types';

/** The props of {@link HijriMonthGrid}. */
export interface HijriMonthGridProps {
  /** The Hijri year of the month shown. */
  year: number;
  /** The month shown, 1 (Muharram) to 12 (Dhu al-Hijjah). */
  month: number;
  /** How many days the month has, 29 or 30: `monthLength(year, month)` of `@istaqem/hijri`. Not a number: no days. */
  length: number;
  /**
   * The day of the week the month's first day falls on, 0 (Sunday) to 6 (Saturday):
   * `gregorianFor({ year, month, day: 1 }).getDay()` with `@istaqem/hijri`.
   */
  firstWeekday: number;
  /** Today's Hijri date (`hijriFor(new Date())`): its day is filled with the accent when it is in this month. */
  today?: HijriDate | null;
  /** A day to show as chosen, on a wash of the accent. */
  selected?: number | null;
  /** The days to mark in gold: the month's events (the days `eventOn` of `@istaqem/hijri` answers for). */
  marked?: readonly number[];
  /** A small second line under a day's number: the day of the Gregorian month, as a rule. Left out: none. */
  dayNote?: (day: number) => string | undefined;
  /** What a screen reader says for a day. Default: the day and the month's name ("27 Ramadan"). */
  dayLabel?: (day: number) => string;
  /** Called with the day that was pressed. Given, every day is a button. */
  onDayPress?: (day: number) => void;
  /** The day the week starts on, 0 (Sunday) to 6 (Saturday). Default: 0. */
  weekStart?: number;
  /** The seven headings, Sunday first whatever `weekStart` is. Default: the narrow names `Intl` has for `lang` ("S", "M", …). */
  weekdays?: readonly string[];
  /** The language of the month's name and of the weekday headings. Arabic also lays the grid out right to left. Default: `'en'`. */
  lang?: HijriLang;
  /** Writes the day numbers, e.g. in Arabic-Indic digits. Default: Western digits. */
  formatNumber?: (n: number) => string;
  /** The layout direction. Default: right to left in Arabic, the app's own direction otherwise. */
  direction?: 'ltr' | 'rtl';
  /** The whole grid. */
  style?: StyleProp<ViewStyle>;
  /** Every weekday heading. */
  weekdayStyle?: StyleProp<TextStyle>;
  /** The shape of every day. */
  dayStyle?: StyleProp<ViewStyle>;
  /** Every day's number. */
  dayTextStyle?: StyleProp<TextStyle>;
  /** Every day's second line. */
  dayNoteStyle?: StyleProp<TextStyle>;
}

/** A Sunday, to count the weekdays from. */
const SUNDAY = Date.UTC(2024, 0, 7);
const WEEK = [0, 1, 2, 3, 4, 5, 6];
/** A whole number from 0 to 6, whatever was given. */
const weekday = (n: number) => (((Math.trunc(n) || 0) % 7) + 7) % 7;

/**
 * One month of the Hijri calendar as a grid of weeks: a row of weekday headings, then the days, with today
 * filled in the accent colour and the marked days in gold.
 *
 * @param props See {@link HijriMonthGridProps}.
 * @returns A `View` of rows of seven. Each day is read by a screen reader with its month ("27 Ramadan"), and is
 *   a button when `onDayPress` is given.
 * @remarks The grid draws a month it is told about: it does not know how long a Hijri month is or what weekday
 *   it starts on. Take both from your calendar library, with the same sighting adjustment you use everywhere
 *   else, or the weekdays will be a day off. It has no heading and no arrows: write the heading with
 *   {@link formatHijriMonth} and keep the month shown in your own state.
 * @example
 * ```tsx
 * // Ramadan 1448: 29 days, the first on a Monday (8 February 2027).
 * <HijriMonthGrid year={1448} month={9} length={29} firstWeekday={1} today={{ year: 1448, month: 9, day: 12 }} marked={[27]} />
 *
 * // From @istaqem/hijri:
 * <HijriMonthGrid
 *   year={year}
 *   month={month}
 *   length={monthLength(year, month)}
 *   firstWeekday={gregorianFor({ year, month, day: 1 }).getDay()}
 *   today={hijriFor(new Date())}
 *   dayNote={(day) => String(gregorianFor({ year, month, day }).getDate())}
 * />
 * ```
 */
export function HijriMonthGrid({
  year,
  month,
  length,
  firstWeekday,
  today,
  selected,
  marked,
  dayNote,
  dayLabel,
  onDayPress,
  weekStart = 0,
  weekdays,
  lang = 'en',
  formatNumber = String,
  direction,
  style,
  weekdayStyle,
  dayStyle,
  dayTextStyle,
  dayNoteStyle,
}: HijriMonthGridProps) {
  const theme = useTheme();
  const { colors, spacing } = theme;
  const script = lang === 'ar' ? 'arabic' : 'text';
  const start = weekday(weekStart);
  const names =
    weekdays ?? WEEK.map((day) => new Intl.DateTimeFormat(lang, { weekday: 'narrow', timeZone: 'UTC' }).format(SUNDAY + day * 86_400_000));
  const leading = weekday(weekday(firstWeekday) - start);
  const days = length > 0 ? Math.trunc(length) : 0;
  const weeks = Array.from({ length: Math.ceil((leading + days) / 7) }, (_, week) =>
    WEEK.map((column) => {
      const day = week * 7 + column - leading + 1;
      return day >= 1 && day <= days ? day : null;
    }),
  );
  const todayIs = today && today.year === year && today.month === month ? today.day : null;
  const monthName = HIJRI_MONTH_NAMES[lang][month - 1] ?? '';
  const noteSize = Math.round(theme.typography.fontSize.caption * 0.75);
  return (
    <View style={[{ gap: spacing.sm, direction: directionOf(lang, direction) }, style]}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.week}>
        {WEEK.map((column) => (
          <Text
            key={column}
            style={[textStyle(theme, 'caption', 'medium', script), styles.weekday, { color: colors.textTertiary }, weekdayStyle]}
          >
            {names[(column + start) % 7]}
          </Text>
        ))}
      </View>
      <View>
        {weeks.map((week, index) => (
          <View key={index} style={styles.week}>
            {week.map((day, column) => {
              if (day === null) return <View key={column} style={styles.cell} />;
              const isToday = day === todayIs;
              const isMarked = !!marked?.includes(day);
              const isSelected = day === selected;
              const note = dayNote?.(day);
              const fill = isToday ? colors.accent : isSelected ? colors.accentSoft : isMarked ? colors.goldSoft : undefined;
              const ink = isToday ? colors.onAccent : isSelected ? colors.accent : isMarked ? colors.gold : colors.text;
              const label = dayLabel ? dayLabel(day) : `${formatNumber(day)} ${monthName}`;
              const shape = [styles.day, { borderRadius: theme.radii.cell, backgroundColor: fill }, dayStyle];
              const inside = (
                <>
                  <Text
                    style={[
                      textStyle(theme, 'callout', isToday || isMarked ? 'bold' : 'medium'),
                      styles.number,
                      { color: ink },
                      dayTextStyle,
                    ]}
                  >
                    {formatNumber(day)}
                  </Text>
                  {note ? (
                    <Text
                      style={[
                        {
                          fontSize: noteSize,
                          lineHeight: Math.ceil(noteSize * 1.2),
                          color: isToday ? colors.onAccent : colors.textTertiary,
                        },
                        dayNoteStyle,
                      ]}
                    >
                      {note}
                    </Text>
                  ) : null}
                </>
              );
              return (
                <View key={column} style={styles.cell}>
                  {onDayPress ? (
                    <Pressable
                      role="button"
                      accessibilityLabel={label}
                      accessibilityState={{ selected: isSelected }}
                      onPress={() => onDayPress(day)}
                      style={shape}
                    >
                      {inside}
                    </Pressable>
                  ) : (
                    <View accessible accessibilityLabel={label} style={shape}>
                      {inside}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center' },
  cell: { flex: 1, aspectRatio: 1, padding: 2 },
  day: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  number: { fontVariant: ['tabular-nums'] },
});
