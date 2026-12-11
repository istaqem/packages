/** TasbihCounter (src/TasbihCounter.tsx): the count, the beads lit, pressing, what a screen reader gets, the theme and styles. */
import type { TestInstance } from 'test-renderer';
import { createTheme, darkTheme, TasbihCounter, ThemeProvider } from '../src';
import { childOf, press, render, styleOf, textOf } from './support/render';

/** The ring's parts: the beads (each in its turned layer), then the texts. */
function parts(view: ReturnType<typeof render>) {
  const layers = (view.top().children as TestInstance[]).filter((child) => child.type === 'View');
  return {
    turns: layers.map((layer) => parseFloat(String((styleOf(layer).transform as { rotate: string }[])[0].rotate))),
    beads: layers.map((layer) => styleOf(childOf(layer, 0))),
    texts: view.texts(),
  };
}
const lit = (view: ReturnType<typeof render>) => parts(view).beads.filter((bead) => bead.backgroundColor === '#0B7A5E').length;

describe('TasbihCounter', () => {
  test('the count in a ring of 33 beads, with the target under it', () => {
    const view = render(<TasbihCounter count={12} target={33} />);
    const { turns, beads, texts } = parts(view);
    expect(beads).toHaveLength(33);
    expect(turns[0]).toBe(0);
    expect(turns[11]).toBeCloseTo((11 / 33) * 360, 6);
    expect(texts.map(textOf)).toEqual(['12', '/ 33']);
    expect(styleOf(view.top())).toEqual({ alignItems: 'center', justifyContent: 'center', direction: 'ltr', width: 240, height: 240 });
  });

  test('the beads light up in the accent, clockwise from the top, as the count nears the target', () => {
    const view = render(<TasbihCounter count={12} target={33} />);
    const { beads } = parts(view);
    expect(beads.map((bead) => bead.backgroundColor === '#0B7A5E')).toEqual([...Array(12).fill(true), ...Array(21).fill(false)]);
    expect(beads[0]).toEqual({ width: 12, height: 12, borderRadius: 6, backgroundColor: '#0B7A5E', transform: [{ scale: 1.1 }] });
    expect(beads[12]).toEqual({
      width: 12,
      height: 12,
      borderRadius: 6,
      backgroundColor: 'rgba(60,60,67,0.3)',
      opacity: 0.25,
      transform: [{ scale: 0.8 }],
    });
    expect(lit(render(<TasbihCounter count={0} target={33} />))).toBe(0);
    expect(lit(render(<TasbihCounter count={50} target={100} />))).toBe(17);
    expect(lit(render(<TasbihCounter count={120} target={100} />))).toBe(33);
  });

  test('a free count goes round the ring, and has no words under it unless you give some', () => {
    expect(lit(render(<TasbihCounter count={34} />))).toBe(1);
    expect(lit(render(<TasbihCounter count={66} target={0} />))).toBe(33);
    expect(parts(render(<TasbihCounter count={34} />)).texts.map(textOf)).toEqual(['34']);
    expect(parts(render(<TasbihCounter count={34} caption="Tap to count" />)).texts.map(textOf)).toEqual(['34', 'Tap to count']);
    expect(parts(render(<TasbihCounter count={5} target={33} caption="of 33" />)).texts.map(textOf)).toEqual(['5', 'of 33']);
  });

  test('another number of beads; a number that is none is one bead', () => {
    const view = render(<TasbihCounter count={5} target={10} beads={10} />);
    expect(parts(view).beads).toHaveLength(10);
    expect(lit(view)).toBe(5);
    expect(parts(view).turns[5]).toBe(180);
    expect(parts(render(<TasbihCounter count={1} beads={0} />)).beads).toHaveLength(1);
    expect(parts(render(<TasbihCounter count={1} beads={NaN} />)).beads).toHaveLength(1);
    expect(parts(render(<TasbihCounter count={1} beads={11.9} />)).beads).toHaveLength(11);
  });

  test('it is a picture with the count as its value; with onPress, a button that reports each tap', () => {
    const still = render(<TasbihCounter count={12} target={33} />);
    expect(still.top().props).toMatchObject({
      accessible: true,
      role: 'img',
      accessibilityLabel: 'Tasbih',
      accessibilityValue: { text: '12 / 33' },
    });
    expect(render(<TasbihCounter count={12} />).top().props.accessibilityValue).toEqual({ text: '12' });
    const onPress = jest.fn();
    const view = render(<TasbihCounter count={12} target={33} onPress={onPress} accessibilityLabel="Subhan Allah" />);
    expect(view.top().props).toMatchObject({ role: 'button', accessibilityLabel: 'Subhan Allah', accessibilityValue: { text: '12 / 33' } });
    expect(parts(view).beads).toHaveLength(33);
    press(view.top());
    press(view.top());
    expect(onPress).toHaveBeenCalledTimes(2);
    expect(styleOf(view.top())).toMatchObject({ width: 240, height: 240, direction: 'ltr' });
  });

  test('the numbers are written by the function it is given', () => {
    const digits = (n: number) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[Number(d)]);
    const view = render(<TasbihCounter count={12} target={33} formatNumber={digits} />);
    expect(parts(view).texts.map(textOf)).toEqual(['١٢', '/ ٣٣']);
    expect(view.top().props.accessibilityValue).toEqual({ text: '١٢ / ٣٣' });
  });

  test('the count is large, shrinks to fit, and follows the theme’s display size', () => {
    const [count, caption] = parts(render(<TasbihCounter count={12} target={33} />)).texts;
    expect(styleOf(count)).toEqual({
      fontWeight: '600',
      fontSize: 76,
      lineHeight: 84,
      fontVariant: ['tabular-nums'],
      textAlign: 'center',
      maxWidth: 192,
      color: '#000000',
    });
    expect(count.props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
    expect(styleOf(caption)).toEqual({ fontWeight: '400', fontSize: 15, lineHeight: 21, color: 'rgba(60,60,67,0.6)' });
    const theme = createTheme({ typography: { fontSize: { display: 30 } } }, darkTheme);
    const themed = render(
      <ThemeProvider theme={theme}>
        <TasbihCounter count={12} target={33} size={160} />
      </ThemeProvider>,
    );
    expect(styleOf(parts(themed).texts[0])).toMatchObject({ fontSize: 57, lineHeight: 63, maxWidth: 128, color: '#FFFFFF' });
    expect(parts(themed).beads[0]).toMatchObject({ width: 8, backgroundColor: darkTheme.colors.accent });
    expect(parts(themed).beads[32].backgroundColor).toBe(darkTheme.colors.textTertiary);
  });

  test('each part takes a style of its own, over the theme', () => {
    const view = render(
      <TasbihCounter
        count={1}
        target={33}
        style={{ margin: 8 }}
        beadStyle={{ width: 6, height: 6, borderRadius: 3 }}
        litBeadStyle={{ backgroundColor: '#B8860B' }}
        countStyle={{ fontSize: 50 }}
        captionStyle={{ color: '#111111' }}
      />,
    );
    const { beads, texts } = parts(view);
    expect(styleOf(view.top()).margin).toBe(8);
    expect(beads[0]).toMatchObject({ width: 6, height: 6, borderRadius: 3, backgroundColor: '#B8860B' });
    expect(beads[1]).toMatchObject({ width: 6, backgroundColor: 'rgba(60,60,67,0.3)' });
    expect(styleOf(texts[0]).fontSize).toBe(50);
    expect(styleOf(texts[1]).color).toBe('#111111');
  });
});
