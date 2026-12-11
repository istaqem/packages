/** HijriMonthGrid (src/HijriMonthGrid.tsx): the weeks it lays out, today, marked and chosen days, pressing, words and styles. */
import type { TestInstance } from 'test-renderer';
import { createTheme, darkTheme, HijriMonthGrid, ThemeProvider } from '../src';
import { childOf, press, render, styleOf, textOf } from './support/render';

// Ramadan 1448: 29 days, the first on Monday 8 February 2027 (monthLength and gregorianFor of @istaqem/hijri).
const ramadan = { year: 1448, month: 9, length: 29, firstWeekday: 1 };

/** The grid's parts: the headings, and every week as its seven cells' words ('' for an empty cell). */
function parts(view: ReturnType<typeof render>) {
  const [head, body] = view.top().children as TestInstance[];
  const weeks = body.children as TestInstance[];
  return {
    head,
    headings: head.children.map(textOf),
    weeks: weeks.map((week) => week.children.map(textOf)),
    /** The shape of a day (the element with the label and the fill). */
    day: (n: number) => view.all((instance) => instance.props.accessibilityLabel === `${n} Ramadan`)[0],
  };
}

describe('HijriMonthGrid', () => {
  test('a row of weekday headings, then the days in weeks of seven, the first under its weekday', () => {
    const { headings, weeks } = parts(render(<HijriMonthGrid {...ramadan} />));
    expect(headings).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    expect(weeks).toEqual([
      ['', '1', '2', '3', '4', '5', '6'],
      ['7', '8', '9', '10', '11', '12', '13'],
      ['14', '15', '16', '17', '18', '19', '20'],
      ['21', '22', '23', '24', '25', '26', '27'],
      ['28', '29', '', '', '', '', ''],
    ]);
  });

  test('a month of 30 days from a Saturday takes six weeks; from a Sunday it starts in the first cell', () => {
    const six = parts(render(<HijriMonthGrid year={1448} month={1} length={30} firstWeekday={6} />)).weeks;
    expect(six).toHaveLength(6);
    expect(six[0]).toEqual(['', '', '', '', '', '', '1']);
    expect(six[5]).toEqual(['30', '', '', '', '', '', '']);
    expect(parts(render(<HijriMonthGrid year={1448} month={1} length={29} firstWeekday={0} />)).weeks[0][0]).toBe('1');
  });

  test('the week can start on another day: the headings and the days move together', () => {
    const { headings, weeks } = parts(render(<HijriMonthGrid {...ramadan} weekStart={6} />));
    expect(headings).toEqual(['S', 'S', 'M', 'T', 'W', 'T', 'F']);
    expect(weeks[0]).toEqual(['', '', '1', '2', '3', '4', '5']);
    expect(parts(render(<HijriMonthGrid {...ramadan} weekStart={1} />)).weeks[0][0]).toBe('1');
    // Any number is brought back to a weekday.
    expect(parts(render(<HijriMonthGrid {...ramadan} weekStart={8} firstWeekday={-6} />)).weeks[0][0]).toBe('1');
    expect(parts(render(<HijriMonthGrid {...ramadan} weekStart={NaN} firstWeekday={NaN} />)).weeks[0][0]).toBe('1');
  });

  test('a length that is not a number (a month outside the calendar’s table) draws the headings and no days', () => {
    const { headings, weeks } = parts(render(<HijriMonthGrid year={1300} month={1} length={NaN} firstWeekday={NaN} />));
    expect(headings).toHaveLength(7);
    expect(weeks).toEqual([]);
    expect(parts(render(<HijriMonthGrid {...ramadan} length={29.9} />)).weeks[4]).toEqual(['28', '29', '', '', '', '', '']);
  });

  test('a plain day: its number in the text colour, on no fill, read with its month', () => {
    const view = render(<HijriMonthGrid {...ramadan} />);
    const day = parts(view).day(5);
    expect(day.props).toMatchObject({ accessible: true, accessibilityLabel: '5 Ramadan' });
    expect(day.props.role).toBeUndefined();
    expect(styleOf(day)).toEqual({ flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: undefined });
    expect(day.children).toHaveLength(1);
    expect(styleOf(childOf(day, 0))).toEqual({
      fontWeight: '600',
      fontSize: 16,
      lineHeight: 22,
      fontVariant: ['tabular-nums'],
      color: '#000000',
    });
  });

  test('today is filled with the accent, only in its own month and year', () => {
    const today = { year: 1448, month: 9, day: 12 };
    const day = parts(render(<HijriMonthGrid {...ramadan} today={today} />)).day(12);
    expect(styleOf(day).backgroundColor).toBe('#0B7A5E');
    expect(styleOf(childOf(day, 0))).toMatchObject({ color: '#FFFFFF', fontWeight: '700' });
    for (const other of [{ ...today, month: 8 }, { ...today, year: 1447 }, null]) {
      expect(styleOf(parts(render(<HijriMonthGrid {...ramadan} today={other} />)).day(12)).backgroundColor).toBeUndefined();
    }
  });

  test('marked days are gold on a wash of gold; the chosen day is accent on a wash of accent; today wins over both', () => {
    const view = render(<HijriMonthGrid {...ramadan} marked={[1, 27]} selected={15} today={{ year: 1448, month: 9, day: 27 }} />);
    const { day } = parts(view);
    expect(styleOf(day(1)).backgroundColor).toBe('rgba(184,134,11,0.14)');
    expect(styleOf(childOf(day(1), 0))).toMatchObject({ color: '#B8860B', fontWeight: '700' });
    expect(styleOf(day(15)).backgroundColor).toBe('rgba(11,122,94,0.12)');
    expect(styleOf(childOf(day(15), 0))).toMatchObject({ color: '#0B7A5E', fontWeight: '600' });
    expect(styleOf(day(27)).backgroundColor).toBe('#0B7A5E');
    const both = parts(render(<HijriMonthGrid {...ramadan} marked={[15]} selected={15} />)).day(15);
    expect(styleOf(both).backgroundColor).toBe('rgba(11,122,94,0.12)');
    expect(styleOf(childOf(both, 0))).toMatchObject({ color: '#0B7A5E', fontWeight: '700' });
  });

  test('a second line under the days that have one: small and faint, on the accent’s ink for today', () => {
    const view = render(
      <HijriMonthGrid {...ramadan} today={{ year: 1448, month: 9, day: 2 }} dayNote={(day) => (day < 3 ? String(day + 7) : undefined)} />,
    );
    const { day } = parts(view);
    expect(day(1).children.map(textOf)).toEqual(['1', '8']);
    expect(styleOf(childOf(day(1), 1))).toEqual({ fontSize: 9, lineHeight: 11, color: 'rgba(60,60,67,0.3)' });
    expect(styleOf(childOf(day(2), 1)).color).toBe('#FFFFFF');
    expect(day(3).children).toHaveLength(1);
  });

  test('with onDayPress every day is a button that reports its day, and says whether it is the chosen one', () => {
    const onDayPress = jest.fn();
    const view = render(<HijriMonthGrid {...ramadan} selected={9} onDayPress={onDayPress} />);
    const buttons = view.role('button');
    expect(buttons).toHaveLength(29);
    expect(buttons[8].props).toMatchObject({ accessibilityLabel: '9 Ramadan', accessibilityState: { selected: true } });
    expect(buttons[9].props.accessibilityState).toMatchObject({ selected: false });
    press(buttons[26]);
    press(buttons[0]);
    expect(onDayPress.mock.calls).toEqual([[27], [1]]);
    expect(styleOf(buttons[8])).toMatchObject({ flex: 1, borderRadius: 10, backgroundColor: 'rgba(11,122,94,0.12)' });
  });

  test('the headings are hidden from screen readers; the label of a day can be your own', () => {
    const view = render(
      <HijriMonthGrid {...ramadan} marked={[27]} dayLabel={(day) => (day === 27 ? '27 Ramadan, Laylat al-Qadr' : `Day ${day}`)} />,
    );
    expect(parts(view).head.props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' });
    expect(view.all((instance) => instance.props.accessibilityLabel === '27 Ramadan, Laylat al-Qadr')).toHaveLength(1);
    expect(view.all((instance) => instance.props.accessibilityLabel === 'Day 1')).toHaveLength(1);
  });

  test('Arabic: the month’s name and the headings in Arabic, right to left, your digits', () => {
    const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { arabic: 'Readex' } } }}>
        <HijriMonthGrid {...ramadan} lang="ar" formatNumber={digits} />
      </ThemeProvider>,
    );
    const { headings, weeks, head } = parts(view);
    expect(headings).toEqual(
      [0, 1, 2, 3, 4, 5, 6].map((d) =>
        new Intl.DateTimeFormat('ar', { weekday: 'narrow', timeZone: 'UTC' }).format(Date.UTC(2024, 0, 7 + d)),
      ),
    );
    expect(headings[0]).toBe('ح');
    expect(styleOf(childOf(head, 0)).fontFamily).toBe('Readex');
    expect(weeks[0].slice(0, 3)).toEqual(['', '١', '٢']);
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(view.all((instance) => instance.props.accessibilityLabel === '٢٧ رمضان')).toHaveLength(1);
    expect(styleOf(render(<HijriMonthGrid {...ramadan} direction="rtl" />).top()).direction).toBe('rtl');
    expect(styleOf(render(<HijriMonthGrid {...ramadan} lang="ar" direction="ltr" />).top()).direction).toBe('ltr');
  });

  test('the other languages name the month, and your own headings replace Intl’s', () => {
    const view = render(<HijriMonthGrid {...ramadan} lang="fr" weekdays={['di', 'lu', 'ma', 'me', 'je', 've', 'sa']} weekStart={1} />);
    expect(parts(view).headings).toEqual(['lu', 'ma', 'me', 'je', 've', 'sa', 'di']);
    expect(view.all((instance) => instance.props.accessibilityLabel === '1 Ramadan')).toHaveLength(1);
    const unknown = render(<HijriMonthGrid year={1448} month={13} length={1} firstWeekday={0} />);
    expect(unknown.all((instance) => instance.props.accessibilityLabel === '1 ')).toHaveLength(1);
  });

  test('it wears the theme, and each part takes a style of its own', () => {
    const theme = createTheme(
      { radii: { cell: 4 }, spacing: { sm: 6 }, typography: { fontSize: { callout: 18, caption: 16 } } },
      darkTheme,
    );
    const view = render(
      <ThemeProvider theme={theme}>
        <HijriMonthGrid
          {...ramadan}
          today={{ year: 1448, month: 9, day: 3 }}
          dayNote={() => 'x'}
          style={{ padding: 4 }}
          weekdayStyle={{ color: '#111111' }}
          dayStyle={{ borderWidth: 1 }}
          dayTextStyle={{ fontStyle: 'italic' }}
          dayNoteStyle={{ opacity: 0.5 }}
        />
      </ThemeProvider>,
    );
    const { day, head } = parts(view);
    expect(styleOf(view.top())).toEqual({ gap: 6, direction: undefined, padding: 4 });
    expect(styleOf(childOf(head, 0))).toMatchObject({ flex: 1, textAlign: 'center', fontSize: 16, fontWeight: '600', color: '#111111' });
    expect(styleOf(day(3))).toMatchObject({ borderRadius: 4, backgroundColor: darkTheme.colors.accent, borderWidth: 1 });
    expect(styleOf(childOf(day(3), 0))).toMatchObject({ fontSize: 18, color: darkTheme.colors.onAccent, fontStyle: 'italic' });
    expect(styleOf(childOf(day(4), 1))).toEqual({ fontSize: 12, lineHeight: 15, color: darkTheme.colors.textTertiary, opacity: 0.5 });
  });
});
