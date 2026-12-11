/** PrayerTimesList (src/PrayerTimesList.tsx): the rows, the highlighted prayer, names, times, direction, styles and what a screen reader gets. */
import { computeDayOn, PRAYERS } from '@istaqem/prayer';
import { createTheme, formatClock, PRAYER_NAMES, PrayerTimesList, ThemeProvider } from '../src';
import { childOf, render, styleOf, textOf } from './support/render';

const algiers = { latitude: 36.7538, longitude: 3.0588, timeZone: 'Africa/Algiers' };
const day = computeDayOn(algiers, { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }, { year: 2026, month: 12, day: 5 });
const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: algiers.timeZone, hour: '2-digit', minute: '2-digit' });
const TIMES = ['06:13', '07:45', '12:40', '15:13', '17:34', '18:58'];

describe('PrayerTimesList', () => {
  test('six rows, Fajr to Isha, each with its name and its time', () => {
    const view = render(<PrayerTimesList times={day.times} formatTime={clock} />);
    expect(view.role('list')).toHaveLength(1);
    const rows = view.role('listitem');
    expect(rows.map((row) => row.children.map(textOf))).toEqual(PRAYERS.map((key, i) => [PRAYER_NAMES.en[key], TIMES[i]]));
  });

  test('by default the times are written by formatClock on the place’s clock', () => {
    const view = render(<PrayerTimesList times={day.times} timeZone="Asia/Riyadh" />);
    expect(textOf(view.role('listitem')[0].children[1])).toBe(formatClock(day.times.fajr, 'Asia/Riyadh'));
    expect(formatClock(day.times.fajr, 'Asia/Riyadh')).toMatch(/8:13/);
  });

  test('a time the sun does not give reads as a dash', () => {
    const view = render(<PrayerTimesList times={{ ...day.times, sunrise: new Date(NaN) }} />);
    expect(textOf(view.role('listitem')[1])).toBe('Sunrise—');
  });

  test('the next prayer is highlighted: accent ink, a soft accent row, a heavier weight', () => {
    const view = render(<PrayerTimesList times={day.times} next="asr" formatTime={clock} />);
    const rows = view.role('listitem');
    const asr = rows[3];
    expect(styleOf(asr).backgroundColor).toBe('rgba(11,122,94,0.12)');
    expect([0, 1].map((i) => styleOf(childOf(asr, i)).color)).toEqual(['#0B7A5E', '#0B7A5E']);
    expect([0, 1].map((i) => styleOf(childOf(asr, i)).fontWeight)).toEqual(['600', '600']);
    const dhuhr = rows[2];
    expect(styleOf(dhuhr).backgroundColor).toBeUndefined();
    expect(styleOf(view.text('Dhuhr'))).toMatchObject({ color: '#000000', fontWeight: '400', fontSize: 17, lineHeight: 23 });
    // Sunrise is not a prayer: quieter ink.
    expect(styleOf(view.text('Sunrise')).color).toBe('rgba(60,60,67,0.6)');
  });

  test('no row stands out without a next prayer', () => {
    const view = render(<PrayerTimesList times={day.times} next={null} />);
    expect(view.role('listitem').map((row) => styleOf(row).backgroundColor)).toEqual(Array(6).fill(undefined));
  });

  test('rows are divided by a hairline, but for the first', () => {
    const view = render(<PrayerTimesList times={day.times} />);
    const widths = view.role('listitem').map((row) => styleOf(row).borderTopWidth);
    expect(widths[0]).toBeUndefined();
    expect(widths.slice(1).every((width) => typeof width === 'number' && width > 0)).toBe(true);
  });

  test('a screen reader gets each row as one phrase, and which one is next', () => {
    const view = render(<PrayerTimesList times={day.times} next="maghrib" formatTime={clock} />);
    const rows = view.role('listitem');
    expect(rows.map((row) => row.props.accessibilityLabel)).toEqual(PRAYERS.map((key, i) => `${PRAYER_NAMES.en[key]} ${TIMES[i]}`));
    expect(rows.every((row) => row.props.accessible === true)).toBe(true);
    expect(rows.map((row) => row.props.accessibilityState.selected)).toEqual([false, false, false, false, true, false]);
  });

  test('Arabic names, laid out right to left, in the Arabic font', () => {
    const theme = createTheme({ typography: { fontFamily: { regular: 'Inter', arabic: 'Readex' } } });
    const view = render(
      <ThemeProvider theme={theme}>
        <PrayerTimesList times={day.times} lang="ar" formatTime={clock} />
      </ThemeProvider>,
    );
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(view.role('listitem').map((row) => textOf(row.children[0]))).toEqual(PRAYERS.map((key) => PRAYER_NAMES.ar[key]));
    expect(styleOf(view.text('الفجر')).fontFamily).toBe('Readex');
    // Times stay in the interface font.
    expect(styleOf(view.text('06:13')).fontFamily).toBe('Inter');
  });

  test('other languages follow the app’s direction, unless one is given', () => {
    expect(styleOf(render(<PrayerTimesList times={day.times} />).top()).direction).toBeUndefined();
    expect(styleOf(render(<PrayerTimesList times={day.times} direction="rtl" />).top()).direction).toBe('rtl');
    expect(styleOf(render(<PrayerTimesList times={day.times} lang="ar" direction="ltr" />).top()).direction).toBe('ltr');
  });

  test('rows use start and end, never left and right, so they mirror by themselves', () => {
    const view = render(<PrayerTimesList times={day.times} next="asr" />);
    const keys = view.all(() => true).flatMap((instance) => Object.keys(styleOf(instance)));
    expect(keys.filter((key) => /left|right/i.test(key))).toEqual([]);
  });

  test('your own names replace the built-in ones, one by one', () => {
    const view = render(<PrayerTimesList times={day.times} labels={{ fajr: 'Sobh', sunrise: 'Chourouk' }} formatTime={clock} />);
    expect(view.role('listitem').map((row) => textOf(row.children[0]))).toEqual(['Sobh', 'Chourouk', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']);
    expect(view.role('listitem')[0].props.accessibilityLabel).toBe('Sobh 06:13');
  });

  test('it wears the theme: card, corners, spacing, separators', () => {
    const theme = createTheme({
      colors: { card: '#101010', cardBorder: '#333333', separator: '#444444', text: '#EEEEEE' },
      radii: { card: 6 },
      spacing: { md: 10, lg: 24 },
    });
    const view = render(
      <ThemeProvider theme={theme}>
        <PrayerTimesList times={day.times} />
      </ThemeProvider>,
    );
    expect(styleOf(view.top())).toMatchObject({ backgroundColor: '#101010', borderColor: '#333333', borderRadius: 6, overflow: 'hidden' });
    expect(styleOf(view.role('listitem')[1])).toMatchObject({
      paddingVertical: 10,
      paddingHorizontal: 24,
      gap: 10,
      borderTopColor: '#444444',
    });
    expect(styleOf(view.text('Fajr')).color).toBe('#EEEEEE');
  });

  test('each part takes a style of its own, over the theme', () => {
    const view = render(
      <PrayerTimesList
        times={day.times}
        next="isha"
        formatTime={clock}
        style={{ borderRadius: 0, margin: 8 }}
        rowStyle={{ paddingVertical: 6, backgroundColor: '#FAFAFA' }}
        nextRowStyle={{ backgroundColor: '#FFF7E0' }}
        labelStyle={{ fontSize: 15, color: '#111111' }}
        timeStyle={{ fontFamily: 'Menlo' }}
        nextTextStyle={{ color: '#B8860B' }}
      />,
    );
    expect(styleOf(view.top())).toMatchObject({ borderRadius: 0, margin: 8, backgroundColor: '#FFFFFF' });
    const [fajr, , , , , isha] = view.role('listitem');
    expect(styleOf(fajr)).toMatchObject({ paddingVertical: 6, paddingHorizontal: 16, backgroundColor: '#FAFAFA' });
    expect(styleOf(isha).backgroundColor).toBe('#FFF7E0');
    expect(styleOf(view.text('Fajr'))).toMatchObject({ fontSize: 15, color: '#111111' });
    expect(styleOf(view.text('06:13'))).toMatchObject({ fontFamily: 'Menlo', fontVariant: ['tabular-nums'] });
    expect(styleOf(view.text('Isha')).color).toBe('#B8860B');
    expect(styleOf(view.text('18:58')).color).toBe('#B8860B');
  });
});
