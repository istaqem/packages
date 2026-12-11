/**
 * The theme (src/theme.ts, src/ThemeProvider.tsx): the defaults, createTheme's merge, and which theme a component
 * gets with no provider, a whole theme, a few changes, a light and dark pair, and providers inside one another.
 */
import { Text } from 'react-native';
import { createTheme, darkTheme, lightTheme, type Theme, ThemeProvider, useTheme } from '../src';
import { render, setColorScheme } from './support/render';

/** Shows a few values of the theme it is given. */
function Probe({ read = (t) => `${t.scheme} ${t.colors.accent} ${t.colors.card}` }: { read?: (theme: Theme) => string }) {
  return <Text>{read(useTheme())}</Text>;
}

describe('the default themes', () => {
  test('light and dark hold the same keys, and differ in colour only', () => {
    expect(lightTheme.scheme).toBe('light');
    expect(darkTheme.scheme).toBe('dark');
    expect(Object.keys(darkTheme.colors)).toEqual(Object.keys(lightTheme.colors));
    expect(Object.keys(darkTheme.tajweed)).toEqual(Object.keys(lightTheme.tajweed));
    expect(darkTheme.typography).toEqual(lightTheme.typography);
    expect(darkTheme.spacing).toEqual(lightTheme.spacing);
    expect(darkTheme.radii).toEqual(lightTheme.radii);
    expect(lightTheme.colors.accent).toBe('#0B7A5E');
    expect(darkTheme.colors.accent).toBe('#34C79A');
  });
});

describe('createTheme', () => {
  test('changes what it is given, at any depth, and keeps the rest', () => {
    const theme = createTheme({ colors: { accent: '#7C3AED' }, typography: { fontFamily: { quran: 'Hafs' }, fontSize: { body: 18 } } });
    expect(theme.colors).toEqual({ ...lightTheme.colors, accent: '#7C3AED' });
    expect(theme.typography.fontFamily).toEqual({ quran: 'Hafs' });
    expect(theme.typography.fontSize).toEqual({ ...lightTheme.typography.fontSize, body: 18 });
    expect(theme.tajweed).toEqual(lightTheme.tajweed);
    expect(theme.spacing).toBe(lightTheme.spacing);
  });

  test('modifies neither the changes nor the base', () => {
    const before = JSON.stringify(lightTheme);
    const changes = { colors: { accent: '#7C3AED' } };
    const theme = createTheme(changes);
    expect(JSON.stringify(lightTheme)).toBe(before);
    expect(changes).toEqual({ colors: { accent: '#7C3AED' } });
    expect(theme).not.toBe(lightTheme);
    expect(theme.colors).not.toBe(lightTheme.colors);
  });

  test('starts from the dark theme when the changes say dark, from the light one otherwise', () => {
    expect(createTheme({})).toEqual(lightTheme);
    expect(createTheme({ scheme: 'light' })).toEqual(lightTheme);
    expect(createTheme({ scheme: 'dark' })).toEqual(darkTheme);
    expect(createTheme({ scheme: 'dark', radii: { card: 4 } }).colors).toEqual(darkTheme.colors);
  });

  test('starts from the base it is given', () => {
    const brand = createTheme({ colors: { accent: '#7C3AED' }, radii: { card: 8 } }, darkTheme);
    expect(brand.scheme).toBe('dark');
    const rounder = createTheme({ radii: { card: 28 } }, brand);
    expect(rounder.colors.accent).toBe('#7C3AED');
    expect(rounder.radii.card).toBe(28);
    expect(brand.radii.card).toBe(8);
  });

  test('a key set to undefined (or null, from JavaScript) keeps the base value', () => {
    const loose = { colors: { accent: undefined, card: null }, spacing: undefined } as unknown as Parameters<typeof createTheme>[0];
    expect(createTheme(loose)).toEqual(lightTheme);
  });
});

describe('without a provider', () => {
  test('components wear the light theme on a light phone', () => {
    setColorScheme('light');
    expect(render(<Probe />).words()).toBe('light #0B7A5E #FFFFFF');
  });

  test('the dark theme on a dark phone', () => {
    setColorScheme('dark');
    expect(render(<Probe />).words()).toBe('dark #34C79A #1C1C1E');
  });

  test('and the light theme when the phone does not say', () => {
    setColorScheme(null);
    expect(render(<Probe />).words()).toBe('light #0B7A5E #FFFFFF');
  });
});

describe('ThemeProvider', () => {
  test('a whole theme is used as it is, whatever the phone says', () => {
    setColorScheme('dark');
    const brand = createTheme({ colors: { accent: '#7C3AED' } });
    const view = render(
      <ThemeProvider theme={brand}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('light #7C3AED #FFFFFF');
  });

  test('a few changes go over the default for the phone’s colour scheme', () => {
    const changes = { colors: { accent: '#7C3AED' } };
    setColorScheme('light');
    const view = render(
      <ThemeProvider theme={changes}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('light #7C3AED #FFFFFF');
    setColorScheme('dark');
    view.rerender(
      <ThemeProvider theme={changes}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('dark #7C3AED #1C1C1E');
  });

  test('changes that name a scheme go over that scheme’s default', () => {
    setColorScheme('light');
    const view = render(
      <ThemeProvider theme={{ scheme: 'dark', colors: { accent: '#7C3AED' } }}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('dark #7C3AED #1C1C1E');
  });

  test('a light and dark pair follows the phone', () => {
    const pair = { light: { colors: { accent: '#047857' } }, dark: createTheme({ colors: { accent: '#34D399' } }, darkTheme) };
    setColorScheme('light');
    const view = render(
      <ThemeProvider theme={pair}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('light #047857 #FFFFFF');
    setColorScheme('dark');
    view.rerender(
      <ThemeProvider theme={pair}>
        <Probe />
      </ThemeProvider>,
    );
    expect(view.words()).toBe('dark #34D399 #1C1C1E');
  });

  test('the side a pair leaves out is the default theme', () => {
    setColorScheme('dark');
    const onlyLight = render(
      <ThemeProvider theme={{ light: { colors: { accent: '#047857' } } }}>
        <Probe />
      </ThemeProvider>,
    );
    expect(onlyLight.words()).toBe('dark #34C79A #1C1C1E');
    setColorScheme('light');
    const onlyDark = render(
      <ThemeProvider theme={{ dark: { colors: { accent: '#34D399' } } }}>
        <Probe />
      </ThemeProvider>,
    );
    expect(onlyDark.words()).toBe('light #0B7A5E #FFFFFF');
  });

  test('an inner provider changes the outer one’s theme for its own part of the screen', () => {
    setColorScheme('light');
    const view = render(
      <ThemeProvider theme={{ scheme: 'dark', colors: { accent: '#7C3AED' } }}>
        <Probe />
        <ThemeProvider theme={{ colors: { card: '#101010' } }}>
          <Probe />
        </ThemeProvider>
      </ThemeProvider>,
    );
    expect(view.texts().map((text) => text.children[0])).toEqual(['dark #7C3AED #1C1C1E', 'dark #7C3AED #101010']);
  });

  test('the same theme object gives the components the same theme again', () => {
    const seen: Theme[] = [];
    const changes = { colors: { accent: '#7C3AED' } };
    const tree = () => (
      <ThemeProvider theme={changes}>
        <Probe
          read={(theme) => {
            seen.push(theme);
            return '';
          }}
        />
      </ThemeProvider>
    );
    const view = render(tree());
    view.rerender(tree());
    expect(seen.length).toBeGreaterThan(1);
    expect(new Set(seen).size).toBe(1);
  });
});
