/** SurahRow and SurahBadge (src/SurahRow.tsx): the badge, the names, pressing, what a screen reader gets, the theme and styles. */
import { Text } from 'react-native';
import { darkTheme, SurahBadge, SurahRow, ThemeProvider } from '../src';
import { childOf, press, render, styleOf, textOf } from './support/render';

const fatihah = { number: 1, name: 'Al-Fatihah', detail: 'The Opening · Meccan · 7 verses', arabicName: 'الفاتحة' };

describe('SurahBadge', () => {
  test('the number, upright, in a rounded square stood on its corner, accent on its wash', () => {
    const view = render(<SurahBadge number={36} />);
    expect(view.words()).toBe('36');
    expect(styleOf(view.top())).toEqual({
      alignItems: 'center',
      justifyContent: 'center',
      transform: [{ rotate: '45deg' }],
      width: 34,
      height: 34,
      margin: 34 * 0.09,
      borderRadius: 34 * 0.3,
      backgroundColor: 'rgba(11,122,94,0.12)',
    });
    expect(styleOf(view.texts()[0])).toEqual({
      fontWeight: '700',
      fontSize: 15,
      lineHeight: 21,
      fontVariant: ['tabular-nums'],
      transform: [{ rotate: '-45deg' }],
      color: '#0B7A5E',
    });
  });

  test('hidden from screen readers: the row says the number', () => {
    expect(render(<SurahBadge number={1} />).top().props).toMatchObject({
      accessibilityElementsHidden: true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  test('gold, smaller (with smaller digits), your digits and your styles', () => {
    const view = render(
      <ThemeProvider theme={darkTheme}>
        <SurahBadge
          number={30}
          tone="gold"
          size={28}
          formatNumber={(n) => `#${n}`}
          style={{ opacity: 0.9 }}
          textStyle={{ fontStyle: 'italic' }}
        />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('#30');
    expect(styleOf(view.top())).toMatchObject({ width: 28, height: 28, backgroundColor: darkTheme.colors.goldSoft, opacity: 0.9 });
    expect(styleOf(view.texts()[0])).toMatchObject({ fontSize: 12, color: darkTheme.colors.gold, fontStyle: 'italic' });
  });
});

describe('SurahRow', () => {
  test('the badge, the name with its quieter line, and the Arabic name at the end', () => {
    const view = render(<SurahRow {...fatihah} />);
    expect(view.texts().map(textOf)).toEqual(['1', 'Al-Fatihah', 'The Opening · Meccan · 7 verses', 'الفاتحة']);
    expect(styleOf(view.top())).toEqual({
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 12,
      paddingHorizontal: 16,
      direction: undefined,
    });
    const [, name, detail, arabic] = view.texts();
    expect(styleOf(name)).toEqual({ fontWeight: '600', fontSize: 17, lineHeight: 23, color: '#000000' });
    expect(styleOf(detail)).toEqual({ fontWeight: '400', fontSize: 13, lineHeight: 18, color: 'rgba(60,60,67,0.6)' });
    expect(styleOf(arabic)).toEqual({
      fontWeight: '400',
      fontSize: 22,
      lineHeight: 42,
      flexShrink: 0,
      writingDirection: 'rtl',
      color: '#000000',
    });
    expect(styleOf(childOf(view.top(), 1))).toEqual({ flex: 1, gap: 2 });
  });

  test('only what it is given: no second line, no Arabic name', () => {
    const view = render(<SurahRow number={2} name="Al-Baqarah" />);
    expect(view.texts().map(textOf)).toEqual(['2', 'Al-Baqarah']);
    expect(view.top().children).toHaveLength(2);
  });

  test('a screen reader gets one phrase: the number, the name and the detail, or your own', () => {
    expect(render(<SurahRow {...fatihah} />).top().props).toMatchObject({
      accessible: true,
      accessibilityLabel: '1. Al-Fatihah, The Opening · Meccan · 7 verses',
    });
    expect(render(<SurahRow number={2} name="Al-Baqarah" />).top().props.accessibilityLabel).toBe('2. Al-Baqarah');
    expect(render(<SurahRow {...fatihah} accessibilityLabel="Surah 1" />).top().props.accessibilityLabel).toBe('Surah 1');
  });

  test('with onPress the row is a button', () => {
    const onPress = jest.fn();
    const view = render(<SurahRow {...fatihah} onPress={onPress} />);
    expect(view.top().props).toMatchObject({ role: 'button', accessibilityLabel: '1. Al-Fatihah, The Opening · Meccan · 7 verses' });
    expect(view.texts().map(textOf)).toEqual(['1', 'Al-Fatihah', 'The Opening · Meccan · 7 verses', 'الفاتحة']);
    press(view.top());
    expect(onPress).toHaveBeenCalledTimes(1);
    expect(styleOf(view.top())).toMatchObject({ flexDirection: 'row', paddingHorizontal: 16 });
  });

  test('the Arabic name is in the Quran font; gold badge, your digits, something trailing, right to left', () => {
    const view = render(
      <ThemeProvider theme={{ typography: { fontFamily: { regular: 'Inter', quran: 'Amiri Quran' } } }}>
        <SurahRow {...fatihah} tone="gold" formatNumber={(n) => `${n}.`} trailing={<Text>▶</Text>} direction="rtl" />
      </ThemeProvider>,
    );
    const texts = view.texts();
    expect(texts.map(textOf)).toEqual(['1.', 'Al-Fatihah', 'The Opening · Meccan · 7 verses', 'الفاتحة', '▶']);
    expect(styleOf(texts[0]).color).toBe('#B8860B');
    expect(styleOf(texts[1]).fontFamily).toBe('Inter');
    expect(styleOf(texts[3]).fontFamily).toBe('Amiri Quran');
    expect(styleOf(view.top()).direction).toBe('rtl');
    expect(view.top().props.accessibilityLabel).toBe('1.. Al-Fatihah, The Opening · Meccan · 7 verses');
  });

  test('each part takes a style of its own, over the theme', () => {
    const view = render(
      <ThemeProvider theme={darkTheme}>
        <SurahRow
          {...fatihah}
          style={{ paddingHorizontal: 0 }}
          nameStyle={{ fontSize: 19 }}
          detailStyle={{ color: '#999999' }}
          arabicNameStyle={{ fontSize: 26 }}
        />
      </ThemeProvider>,
    );
    const [, name, detail, arabic] = view.texts();
    expect(styleOf(view.top()).paddingHorizontal).toBe(0);
    expect(styleOf(name)).toMatchObject({ fontSize: 19, color: '#FFFFFF' });
    expect(styleOf(detail).color).toBe('#999999');
    expect(styleOf(arabic)).toMatchObject({ fontSize: 26, color: '#FFFFFF' });
  });
});
