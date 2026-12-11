/** HijriDateText (src/HijriDateText.tsx): the date it writes, its language, the theme and the Text props it passes on. */
import { createTheme, formatHijriDate, HijriDateText, ThemeProvider } from '../src';
import { JUMADA_28 as day, NO_DATE } from './support/fixtures';
import { render, styleOf } from './support/render';

describe('HijriDateText', () => {
  test('a day in the Hijri calendar, as one line of quiet text', () => {
    const view = render(<HijriDateText date={day} />);
    expect(view.words()).toBe('28 Jumada al-Akhirah 1448 AH');
    expect(view.top().type).toBe('Text');
    expect(styleOf(view.top())).toEqual({ fontWeight: '400', fontSize: 13, lineHeight: 18, color: 'rgba(60,60,67,0.6)' });
  });

  test('it writes the date it is given, and another one when that changes', () => {
    const view = render(<HijriDateText date={{ year: 1448, month: 9, day: 1 }} />);
    expect(view.words()).toBe('1 Ramadan 1448 AH');
    view.rerender(<HijriDateText date={{ ...day, day: 27 }} />);
    expect(view.words()).toBe('27 Jumada al-Akhirah 1448 AH');
  });

  test('the five languages', () => {
    expect(render(<HijriDateText date={day} lang="fr" />).words()).toBe('28 Joumada ath-thania 1448 H');
    expect(render(<HijriDateText date={day} lang="fr" />).words()).toBe(formatHijriDate(day, 'fr'));
    expect(render(<HijriDateText date={day} lang="es" />).words()).toBe('28 Yumada al-Ajira 1448 H');
    expect(render(<HijriDateText date={day} lang="ru" />).words()).toBe('28 Джумада ас-сани 1448 г. х.');
    expect(render(<HijriDateText date={day} lang="ar" />).words()).toBe('28 جمادى الآخرة 1448 هـ');
  });

  test('Arabic is written right to left, in the Arabic font', () => {
    const theme = createTheme({ typography: { fontFamily: { regular: 'Inter', arabic: 'Readex' }, lineHeight: { text: 1.5 } } });
    const view = render(
      <ThemeProvider theme={theme}>
        <HijriDateText date={day} lang="ar" />
        <HijriDateText date={day} />
      </ThemeProvider>,
    );
    const [arabic, english] = view.texts().map(styleOf);
    expect(arabic).toMatchObject({ writingDirection: 'rtl', fontFamily: 'Readex', lineHeight: 20 });
    expect(english.fontFamily).toBe('Inter');
    expect(english.writingDirection).toBeUndefined();
  });

  test('the numbers are written by the function it is given', () => {
    const view = render(
      <HijriDateText date={day} lang="ar" formatNumber={(n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)])} />,
    );
    expect(view.words()).toBe('٢٨ جمادى الآخرة ١٤٤٨ هـ');
  });

  test('a day outside the calendar’s table is a dash', () => {
    expect(render(<HijriDateText date={NO_DATE} />).words()).toBe('—');
  });

  test('its own style goes over the theme’s, and Text props are passed on', () => {
    const view = render(
      <HijriDateText
        date={day}
        style={{ color: '#B8860B', fontSize: 17 }}
        numberOfLines={1}
        accessibilityLabel="Hijri date"
        testID="hijri"
      />,
    );
    expect(styleOf(view.top())).toMatchObject({ color: '#B8860B', fontSize: 17, fontWeight: '400' });
    expect(view.top().props).toMatchObject({ numberOfLines: 1, accessibilityLabel: 'Hijri date', testID: 'hijri' });
  });
});
