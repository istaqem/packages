/** The small themed pieces (src/primitives.tsx): Card, Title, Row, Divider and ProgressBar. */
import { StyleSheet, Text } from 'react-native';
import { Card, createTheme, darkTheme, Divider, ProgressBar, Row, textStyle, ThemeProvider, Title } from '../src';
import { childOf, render, styleOf, textOf } from './support/render';

describe('Card', () => {
  test('the card’s colour, corners, hairline and padding, around its children', () => {
    const view = render(
      <Card>
        <Text>Inside</Text>
      </Card>,
    );
    expect(styleOf(view.top())).toEqual({
      backgroundColor: '#FFFFFF',
      borderColor: 'transparent',
      borderRadius: 20,
      borderWidth: StyleSheet.hairlineWidth,
      overflow: 'hidden',
      padding: 16,
      direction: undefined,
    });
    expect(view.words()).toBe('Inside');
  });

  test('flush leaves the padding out; direction, style and View props are passed on', () => {
    const view = render(<Card flush direction="rtl" style={{ margin: 4, borderRadius: 2 }} testID="card" accessibilityLabel="Group" />);
    expect(styleOf(view.top()).padding).toBeUndefined();
    expect(styleOf(view.top())).toMatchObject({ direction: 'rtl', margin: 4, borderRadius: 2 });
    expect(view.top().props).toMatchObject({ testID: 'card', accessibilityLabel: 'Group' });
  });

  test('it wears the theme', () => {
    const theme = createTheme({ colors: { card: '#101010', cardBorder: '#333333' }, radii: { card: 8 }, spacing: { lg: 24 } });
    const view = render(
      <ThemeProvider theme={theme}>
        <Card />
      </ThemeProvider>,
    );
    expect(styleOf(view.top())).toMatchObject({ backgroundColor: '#101010', borderColor: '#333333', borderRadius: 8, padding: 24 });
  });
});

describe('Title', () => {
  test('a heading by default: the title size, emphasised, in the text colour', () => {
    const view = render(<Title>Prayer times</Title>);
    expect(view.top().type).toBe('Text');
    expect(view.words()).toBe('Prayer times');
    expect(styleOf(view.top())).toEqual({ fontWeight: '600', fontSize: 22, lineHeight: 30, color: '#000000' });
    expect(view.top().props.role).toBe('heading');
  });

  test('any size, weight and tone of the theme; only the default size is a heading', () => {
    const view = render(
      <Title size="footnote" weight="regular" tone="secondary">
        Algiers
      </Title>,
    );
    expect(styleOf(view.top())).toEqual({ fontWeight: '400', fontSize: 13, lineHeight: 18, color: 'rgba(60,60,67,0.6)' });
    expect(view.top().props.role).toBeUndefined();
    expect(render(<Title size="body" role="heading" />).top().props.role).toBe('heading');
  });

  test('every tone is a colour role of the theme', () => {
    const tones = ['primary', 'secondary', 'tertiary', 'accent', 'gold', 'onAccent', 'danger'] as const;
    const c = darkTheme.colors;
    const view = render(
      <ThemeProvider theme={darkTheme}>
        {tones.map((tone) => (
          <Title key={tone} tone={tone} />
        ))}
      </ThemeProvider>,
    );
    expect(view.texts().map((text) => styleOf(text).color)).toEqual([
      c.text,
      c.textSecondary,
      c.textTertiary,
      c.accent,
      c.gold,
      c.onAccent,
      c.danger,
    ]);
  });

  test('Arabic takes the Arabic font and is written right to left; its own style goes over', () => {
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { regular: 'Inter', medium: 'Inter-SemiBold', arabic: 'Readex' } } }}>
        <Title lang="ar" style={{ fontSize: 30 }} numberOfLines={1}>
          مواقيت الصلاة
        </Title>
        <Title lang="fr">Horaires</Title>
      </ThemeProvider>,
    );
    const [arabic, french] = view.texts();
    expect(styleOf(arabic)).toMatchObject({ fontFamily: 'Readex', writingDirection: 'rtl', fontSize: 30 });
    expect(arabic.props.numberOfLines).toBe(1);
    expect(styleOf(french).fontFamily).toBe('Inter-SemiBold');
    expect(styleOf(french).writingDirection).toBeUndefined();
  });
});

describe('textStyle', () => {
  const theme = createTheme({ typography: { fontFamily: { regular: 'Inter', bold: 'Inter-Bold', arabic: 'Readex', quran: 'Hafs' } } });

  test('the size, the weight and the line of the theme, and the font when the theme names one', () => {
    expect(textStyle(createTheme({}), 'body')).toEqual({ fontWeight: '400', fontSize: 17, lineHeight: 23 });
    expect(textStyle(createTheme({}), 'title', 'medium')).toEqual({ fontWeight: '600', fontSize: 22, lineHeight: 30 });
    expect(textStyle(createTheme({}), 'quran', 'regular', 'quran')).toEqual({ fontWeight: '400', fontSize: 26, lineHeight: 50 });
    expect(textStyle(theme, 'callout')).toEqual({ fontFamily: 'Inter', fontWeight: '400', fontSize: 16, lineHeight: 22 });
    expect(textStyle(theme, 'subheadline', 'bold')).toMatchObject({ fontFamily: 'Inter-Bold', fontWeight: '700', fontSize: 15 });
  });

  test('the script picks the font slot; a weight without a font of its own takes the regular one', () => {
    expect(textStyle(theme, 'body', 'medium').fontFamily).toBe('Inter');
    expect(textStyle(theme, 'body', 'regular', 'arabic').fontFamily).toBe('Readex');
    expect(textStyle(theme, 'quran', 'regular', 'quran').fontFamily).toBe('Hafs');
  });
});

describe('Row', () => {
  test('what leads, the content taking the room left, what trails', () => {
    const view = render(
      <Row leading={<Text>1</Text>} trailing={<Text>Hafs</Text>}>
        <Text>Reading</Text>
      </Row>,
    );
    expect(view.top().children.map(textOf)).toEqual(['1', 'Reading', 'Hafs']);
    expect(styleOf(view.top())).toEqual({
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      direction: undefined,
    });
    expect(styleOf(childOf(view.top(), 1))).toEqual({ flex: 1 });
  });

  test('alone, flush and right to left; styles and View props are passed on', () => {
    const view = render(
      <Row flush direction="rtl" style={{ minHeight: 52 }} contentStyle={{ gap: 2 }} testID="row">
        <Text>Only</Text>
      </Row>,
    );
    expect(view.top().children).toHaveLength(1);
    expect(styleOf(view.top())).toEqual({ flexDirection: 'row', alignItems: 'center', gap: 12, direction: 'rtl', minHeight: 52 });
    expect(styleOf(childOf(view.top(), 0))).toEqual({ flex: 1, gap: 2 });
    expect(view.top().props.testID).toBe('row');
  });
});

describe('Divider', () => {
  test('a hairline in the separator colour, hidden from screen readers', () => {
    const view = render(<Divider />);
    expect(styleOf(view.top())).toEqual({ height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(60,60,67,0.18)' });
    expect(view.top().props).toMatchObject({ accessibilityElementsHidden: true, importantForAccessibility: 'no' });
  });

  test('inset starts it in from the start side, in either direction; its own style goes over', () => {
    const view = render(<Divider inset style={{ marginVertical: 8, backgroundColor: '#FF0000' }} testID="line" />);
    expect(styleOf(view.top())).toMatchObject({ marginStart: 16, marginVertical: 8, backgroundColor: '#FF0000' });
    expect(view.top().props.testID).toBe('line');
  });
});

describe('ProgressBar', () => {
  const fill = (view: ReturnType<typeof render>) => styleOf(childOf(view.top(), 0));

  test('a rounded track with the part done filled in the accent', () => {
    const view = render(<ProgressBar value={0.4} />);
    expect(styleOf(view.top())).toEqual({
      height: 6,
      borderRadius: 3,
      backgroundColor: 'rgba(120,120,128,0.12)',
      overflow: 'hidden',
      alignItems: 'flex-start',
      direction: undefined,
    });
    expect(fill(view)).toEqual({ width: '40%', height: 6, borderRadius: 3, backgroundColor: '#0B7A5E' });
  });

  test('a screen reader gets a progress bar and its percentage', () => {
    const view = render(<ProgressBar value={0.256} accessibilityLabel="Khatma" />);
    expect(view.top().props).toMatchObject({
      accessible: true,
      role: 'progressbar',
      accessibilityLabel: 'Khatma',
      accessibilityValue: { min: 0, max: 100, now: 26 },
    });
  });

  test('a value outside 0 to 1, or not a number, is the nearest end', () => {
    expect(fill(render(<ProgressBar value={-1} />)).width).toBe('0%');
    expect(fill(render(<ProgressBar value={7} />)).width).toBe('100%');
    expect(fill(render(<ProgressBar value={NaN} />)).width).toBe('0%');
  });

  test('it fills from the start side: the track places the fill, so right to left mirrors it', () => {
    const view = render(<ProgressBar value={0.5} direction="rtl" />);
    expect(styleOf(view.top())).toMatchObject({ direction: 'rtl', alignItems: 'flex-start' });
  });

  test('thickness, colours, style and the theme', () => {
    const view = render(<ProgressBar value={1} height={3} color="#B8860B" trackColor="#EEEEEE" style={{ marginTop: 2 }} />);
    expect(styleOf(view.top())).toMatchObject({ height: 3, borderRadius: 1.5, backgroundColor: '#EEEEEE', marginTop: 2 });
    expect(fill(view)).toEqual({ width: '100%', height: 3, borderRadius: 1.5, backgroundColor: '#B8860B' });
    const themed = render(
      <ThemeProvider theme={darkTheme}>
        <ProgressBar value={0.5} />
      </ThemeProvider>,
    );
    expect(styleOf(themed.top()).backgroundColor).toBe(darkTheme.colors.fill);
    expect(fill(themed).backgroundColor).toBe(darkTheme.colors.accent);
  });
});
