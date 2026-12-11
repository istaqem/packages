/** VerseMarker (src/VerseMarker.tsx): the sign and the number it writes, its colour and font, and the Text props it passes on. */
import { Text } from 'react-native';
import { END_OF_AYAH, TajweedText, ThemeProvider, VerseMarker } from '../src';
import { SPANS, VERSE } from './support/fixtures';
import { render, styleOf, textOf } from './support/render';

const NBSP = ' ';

describe('VerseMarker', () => {
  test('a no-break space, the end-of-verse sign and the number, in gold', () => {
    const view = render(<VerseMarker number={7} />);
    expect(view.top().type).toBe('Text');
    expect(view.words()).toBe(`${NBSP}${END_OF_AYAH}7`);
    expect(END_OF_AYAH.codePointAt(0)).toBe(0x6dd);
    // No size of its own: nested in a verse it takes the verse's. Never a letter spacing of exactly 0.
    expect(styleOf(view.top())).toEqual({ color: '#B8860B', letterSpacing: 0.01 });
  });

  test('nested in a verse it is part of the verse’s text', () => {
    const view = render(
      <Text>
        قُلۡ هُوَ ٱللَّهُ أَحَدٌ
        <VerseMarker number={1} />
      </Text>,
    );
    expect(textOf(view.top())).toBe(`قُلۡ هُوَ ٱللَّهُ أَحَدٌ${NBSP}${END_OF_AYAH}1`);
    // As the child of a TajweedText it follows the verse's runs, inside the verse's own Text.
    const verse = render(
      <TajweedText spans={SPANS}>
        <VerseMarker number={2} />
      </TajweedText>,
    );
    expect(textOf(verse.top())).toBe(`${VERSE}${NBSP}${END_OF_AYAH}2`);
    expect(verse.top().children).toHaveLength(SPANS.length + 1);
  });

  test('your digits, no sign for a font whose digits are the medallion, your own lead', () => {
    const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
    expect(render(<VerseMarker number={286} formatNumber={digits} />).words()).toBe(`${NBSP}${END_OF_AYAH}٢٨٦`);
    expect(render(<VerseMarker number={286} formatNumber={digits} sign="" />).words()).toBe(`${NBSP}٢٨٦`);
    expect(render(<VerseMarker number={3} lead=" " sign="﴿" />).words()).toBe(' ﴿3');
  });

  test('the Quran font of the theme, or the Arabic one, or the interface one', () => {
    const fontOf = (fontFamily: { regular?: string; arabic?: string; quran?: string }) =>
      styleOf(
        render(
          <ThemeProvider theme={{ colors: { gold: '#FFD700' }, typography: { fontFamily } }}>
            <VerseMarker number={1} />
          </ThemeProvider>,
        ).top(),
      );
    expect(fontOf({ regular: 'Inter', arabic: 'Readex', quran: 'Amiri Quran' })).toEqual({
      fontFamily: 'Amiri Quran',
      color: '#FFD700',
      letterSpacing: 0.01,
    });
    expect(fontOf({ regular: 'Inter', arabic: 'Readex' }).fontFamily).toBe('Readex');
    expect(fontOf({ regular: 'Inter' }).fontFamily).toBe('Inter');
  });

  test('its own style goes over the theme’s, and Text props are passed on', () => {
    const onPress = jest.fn();
    const view = render(<VerseMarker number={1} style={{ color: '#7C3AED' }} onPress={onPress} accessibilityLabel="Verse 1" />);
    expect(styleOf(view.top()).color).toBe('#7C3AED');
    expect(view.top().props.accessibilityLabel).toBe('Verse 1');
  });
});
