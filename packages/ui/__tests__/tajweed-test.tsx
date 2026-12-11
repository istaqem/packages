/** TajweedText and TajweedLegend (src/TajweedText.tsx): the coloured runs of a verse and the key to the colours. */
import { TAJWEED_RULES, tajweedSpans } from '@istaqem/tajweed';
import { createTheme, darkTheme, lightTheme, TAJWEED_RULE_NAMES, TajweedLegend, TajweedText, ThemeProvider } from '../src';
import { childOf, render, styleOf, textOf } from './support/render';

// Surah al-Ikhlas, verse 2, in the KFGQPC Uthmanic Hafs text.
const VERSE = 'ٱللَّهُ ٱلصَّمَدُ';

describe('TajweedText', () => {
  test('one Text for the verse, with a nested Text for each coloured run and plain strings between', () => {
    const view = render(<TajweedText surah={112} ayah={2} text={VERSE} />);
    const verse = view.top();
    expect(verse.type).toBe('Text');
    expect(textOf(verse)).toBe(VERSE);
    const spans = tajweedSpans(112, 2, VERSE);
    expect(spans.map((span) => span.rule)).toEqual(['silent', null, 'silent', null, 'qalqalah']);
    expect(verse.children.map((child) => (typeof child === 'string' ? null : styleOf(child).color))).toEqual([
      lightTheme.tajweed.silent,
      null,
      lightTheme.tajweed.silent,
      null,
      lightTheme.tajweed.qalqalah,
    ]);
    expect(verse.children.map(textOf)).toEqual(spans.map((span) => span.text));
  });

  test('written right to left in the ink of the theme, at the Quran size, and announced as Arabic', () => {
    const view = render(<TajweedText surah={112} ayah={2} text={VERSE} />);
    expect(styleOf(view.top())).toEqual({ fontWeight: '400', fontSize: 26, lineHeight: 50, writingDirection: 'rtl', color: '#000000' });
    expect(view.top().props.accessibilityLanguage).toBe('ar');
  });

  test('the colours and the Quran font come from the theme', () => {
    const theme = createTheme({
      scheme: 'dark',
      tajweed: { qalqalah: '#00FFFF' },
      typography: {
        fontFamily: { regular: 'Inter', arabic: 'Readex', quran: 'KFGQPC Hafs' },
        fontSize: { quran: 30 },
        lineHeight: { quran: 2 },
      },
    });
    const view = render(
      <ThemeProvider theme={theme}>
        <TajweedText surah={112} ayah={2} text={VERSE} />
      </ThemeProvider>,
    );
    expect(styleOf(view.top())).toMatchObject({ fontFamily: 'KFGQPC Hafs', fontSize: 30, lineHeight: 60, color: '#FFFFFF' });
    const colours = view.top().children.flatMap((child) => (typeof child === 'string' ? [] : [styleOf(child).color]));
    expect(colours).toEqual([darkTheme.tajweed.silent, darkTheme.tajweed.silent, '#00FFFF']);
  });

  test('without a Quran font the verse takes the Arabic font, and without that the interface font', () => {
    const fontOf = (fontFamily: { regular?: string; arabic?: string }) =>
      styleOf(
        render(
          <ThemeProvider theme={{ typography: { fontFamily } }}>
            <TajweedText surah={112} ayah={2} text={VERSE} />
          </ThemeProvider>,
        ).top(),
      ).fontFamily;
    expect(fontOf({ regular: 'Inter', arabic: 'Readex' })).toBe('Readex');
    expect(fontOf({ regular: 'Inter' })).toBe('Inter');
    expect(fontOf({})).toBeUndefined();
  });

  test('a rule takes a style of its own over its colour', () => {
    const view = render(
      <TajweedText surah={112} ayah={2} text={VERSE} ruleStyles={{ silent: { opacity: 0.4 }, qalqalah: { color: '#0000FF' } }} />,
    );
    const runs = view.top().children.flatMap((child) => (typeof child === 'string' ? [] : [styleOf(child)]));
    expect(runs).toEqual([
      { color: lightTheme.tajweed.silent, opacity: 0.4 },
      { color: lightTheme.tajweed.silent, opacity: 0.4 },
      { color: '#0000FF' },
    ]);
  });

  test('its own style goes over the theme’s, and Text props are passed on', () => {
    const view = render(
      <TajweedText
        surah={112}
        ayah={2}
        text={VERSE}
        style={{ fontSize: 34, textAlign: 'center' }}
        selectable
        accessibilityLanguage="ar-SA"
      />,
    );
    expect(styleOf(view.top())).toMatchObject({ fontSize: 34, textAlign: 'center', writingDirection: 'rtl' });
    expect(view.top().props).toMatchObject({ selectable: true, accessibilityLanguage: 'ar-SA' });
  });

  test('a verse with nothing to colour is plain text; another verse replaces it', () => {
    const view = render(<TajweedText surah={1} ayah={1} text="abc" />);
    expect(view.top().children).toEqual(['abc']);
    view.rerender(<TajweedText surah={112} ayah={2} text={VERSE} />);
    expect(textOf(view.top())).toBe(VERSE);
    expect(view.top().children).toHaveLength(5);
  });
});

describe('TajweedLegend', () => {
  test('a row for each rule, the three madds first: a dot in the rule’s colour and what it stands for', () => {
    const view = render(<TajweedLegend />);
    expect(view.role('list')).toHaveLength(1);
    const rows = view.role('listitem');
    expect(rows.map((row) => textOf(row))).toEqual(TAJWEED_RULES.map((rule) => TAJWEED_RULE_NAMES.en[rule]));
    expect(rows.map((row) => styleOf(childOf(row, 0)).backgroundColor)).toEqual(TAJWEED_RULES.map((rule) => lightTheme.tajweed[rule]));
    expect(styleOf(childOf(rows[0], 0))).toMatchObject({ width: 14, height: 14, borderRadius: 7 });
    expect(styleOf(rows[0])).toEqual({ flexDirection: 'row', alignItems: 'center', gap: 8 });
    expect(styleOf(view.top())).toEqual({ gap: 4 });
    expect(styleOf(view.texts()[0])).toMatchObject({ fontSize: 13, color: '#000000', flexShrink: 1 });
  });

  test('the colours follow the theme, and an inner provider can change them for one legend', () => {
    const view = render(
      <ThemeProvider theme={darkTheme}>
        <TajweedLegend />
        <ThemeProvider theme={{ tajweed: { ghunnah: '#00CE85' } }}>
          <TajweedLegend />
        </ThemeProvider>
      </ThemeProvider>,
    );
    const dots = view.role('listitem').map((row) => styleOf(childOf(row, 0)).backgroundColor);
    expect(dots.slice(0, 7)).toEqual(TAJWEED_RULES.map((rule) => darkTheme.tajweed[rule]));
    expect(dots.slice(7)).toEqual(TAJWEED_RULES.map((rule) => (rule === 'ghunnah' ? '#00CE85' : darkTheme.tajweed[rule])));
  });

  test('Arabic words, right to left, in the Arabic font', () => {
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { arabic: 'Readex' } } }}>
        <TajweedLegend lang="ar" />
      </ThemeProvider>,
    );
    expect(view.texts().map(textOf)).toEqual(TAJWEED_RULES.map((rule) => TAJWEED_RULE_NAMES.ar[rule]));
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(styleOf(view.texts()[0]).fontFamily).toBe('Readex');
    expect(styleOf(render(<TajweedLegend direction="rtl" />).top()).direction).toBe('rtl');
  });

  test('your own words replace the built-in ones, one by one', () => {
    const view = render(<TajweedLegend labels={{ qalqalah: 'Echo', silent: 'Silent letter' }} />);
    expect(view.texts().map(textOf)).toEqual(
      TAJWEED_RULES.map(
        (rule) => ({ qalqalah: 'Echo', silent: 'Silent letter' })[rule as 'qalqalah' | 'silent'] ?? TAJWEED_RULE_NAMES.en[rule],
      ),
    );
  });

  test('each part takes a style of its own, over the theme', () => {
    const view = render(
      <TajweedLegend
        style={{ gap: 10, padding: 12 }}
        rowStyle={{ gap: 12 }}
        swatchStyle={{ width: 9, height: 9, borderRadius: 2 }}
        labelStyle={{ fontSize: 15, color: '#333333' }}
      />,
    );
    expect(styleOf(view.top())).toEqual({ gap: 10, padding: 12 });
    const row = view.role('listitem')[0];
    expect(styleOf(row).gap).toBe(12);
    expect(styleOf(childOf(row, 0))).toEqual({
      width: 9,
      height: 9,
      borderRadius: 2,
      backgroundColor: lightTheme.tajweed.maddLazim,
    });
    expect(styleOf(view.texts()[0])).toMatchObject({ fontSize: 15, color: '#333333' });
  });
});
