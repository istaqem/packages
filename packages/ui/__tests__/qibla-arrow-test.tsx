/** QiblaArrow (src/QiblaArrow.tsx): where the arrow points, how it turns with the phone, facing the Qibla, the theme and styles. */
import { qiblaBearing } from '@istaqem/prayer';
import type { TestInstance } from 'test-renderer';
import { createTheme, QiblaArrow, ThemeProvider } from '../src';
import { childOf, render, styleOf } from './support/render';

const algiers = { latitude: 36.7538, longitude: 3.0588 };
const bearing = qiblaBearing(algiers); // 105.41°

/** The parts of the dial: the four marks' layers (north first), the arrow's layer, and the hub. */
function parts(view: ReturnType<typeof render>) {
  const dial = view.top().children[0] as TestInstance;
  const layers = dial.children as TestInstance[];
  const turn = (layer: TestInstance) => parseFloat(String((styleOf(layer).transform as { rotate: string }[])[0].rotate));
  const arrow = layers[4];
  return {
    dial,
    marks: layers.slice(0, 4).map((layer) => ({ turn: turn(layer), style: styleOf(childOf(layer, 0)) })),
    arrowTurn: turn(arrow),
    head: styleOf(childOf(arrow, 0)),
    shaft: styleOf(childOf(arrow, 1)),
    hub: styleOf(layers[5]),
    label: view.texts()[0],
  };
}

describe('QiblaArrow', () => {
  test('north up: the arrow is turned to the bearing of the Kaaba, written under the dial', () => {
    const view = render(<QiblaArrow place={algiers} />);
    const { marks, arrowTurn, label } = parts(view);
    expect(bearing.toFixed(2)).toBe('105.41');
    expect(arrowTurn).toBeCloseTo(bearing, 6);
    expect(marks.map((mark) => mark.turn)).toEqual([0, 90, 180, 270]);
    expect(label.children).toEqual(['105°']);
  });

  test('with the phone’s heading the dial turns against it, and the arrow points at the Kaaba in the room', () => {
    const { marks, arrowTurn } = parts(render(<QiblaArrow place={algiers} heading={60} />));
    expect(arrowTurn).toBeCloseTo(bearing - 60, 6);
    expect(marks.map((mark) => mark.turn)).toEqual([-60, 30, 120, 210]);
  });

  test('a heading that is not known yet is north up', () => {
    expect(parts(render(<QiblaArrow place={algiers} heading={null} />)).arrowTurn).toBeCloseTo(bearing, 6);
  });

  test('the arrow is gold, and turns to the accent within 5° of the Qibla, either side and across north', () => {
    const colour = (place: typeof algiers, heading?: number) =>
      parts(render(<QiblaArrow place={place} heading={heading} />)).head.borderBottomColor;
    expect(colour(algiers)).toBe('#B8860B');
    expect(colour(algiers, bearing - 5.5)).toBe('#B8860B');
    expect(colour(algiers, bearing - 4.5)).toBe('#0B7A5E');
    expect(colour(algiers, bearing + 4.5)).toBe('#0B7A5E');
    expect(colour(algiers, bearing + 5.5)).toBe('#B8860B');
    // Due south of the Kaaba the bearing is north (0°, or a hair under 360°): a heading of 358° is 2° away, not 358°.
    const south = { latitude: 0, longitude: 39.8262 };
    expect(Math.cos((qiblaBearing(south) * Math.PI) / 180)).toBeCloseTo(1, 6);
    expect(colour(south, 358)).toBe('#0B7A5E');
    expect(colour(south, 180)).toBe('#B8860B');
  });

  test('head, shaft and hub share the arrow’s colour; the bearing turns accent when facing', () => {
    const away = parts(render(<QiblaArrow place={algiers} heading={0} />));
    expect([away.head.borderBottomColor, away.shaft.backgroundColor, away.hub.backgroundColor]).toEqual(Array(3).fill('#B8860B'));
    expect(styleOf(away.label).color).toBe('rgba(60,60,67,0.6)');
    const facing = parts(render(<QiblaArrow place={algiers} heading={bearing} />));
    expect([facing.head.borderBottomColor, facing.shaft.backgroundColor, facing.hub.backgroundColor]).toEqual(Array(3).fill('#0B7A5E'));
    expect(styleOf(facing.label).color).toBe('#0B7A5E');
    expect(facing.arrowTurn).toBeCloseTo(0, 6);
  });

  test('north is marked in red and larger; east, south and west are faint', () => {
    const { marks } = parts(render(<QiblaArrow place={algiers} />));
    expect(marks.map((mark) => mark.style.backgroundColor)).toEqual(['#FF3B30', ...Array(3).fill('rgba(60,60,67,0.3)')]);
    expect(Number(marks[0].style.height)).toBeGreaterThan(Number(marks[1].style.height));
    expect(Number(marks[0].style.width)).toBeGreaterThan(Number(marks[1].style.width));
  });

  test('a screen reader gets one picture with the bearing, or that the phone faces the Qibla', () => {
    const view = render(<QiblaArrow place={algiers} />);
    expect(view.top().props).toMatchObject({ accessible: true, role: 'img', accessibilityLabel: 'Qibla 105°' });
    expect(render(<QiblaArrow place={algiers} heading={bearing + 1} />).top().props.accessibilityLabel).toBe('Facing the Qibla');
    expect(render(<QiblaArrow place={algiers} accessibilityLabel="القبلة 105 درجة" />).top().props.accessibilityLabel).toBe(
      'القبلة 105 درجة',
    );
  });

  test('the dial never mirrors: it is laid out left to right whatever the app’s direction', () => {
    expect(parts(render(<QiblaArrow place={algiers} />)).dial.props.style).toBeDefined();
    expect(styleOf(parts(render(<QiblaArrow place={algiers} />)).dial).direction).toBe('ltr');
  });

  test('the size sets the dial, and the bearing is written by the function it is given', () => {
    const view = render(<QiblaArrow place={algiers} size={240} formatBearing={(degrees) => `${degrees.toFixed(1)}° from north`} />);
    expect(styleOf(parts(view).dial)).toMatchObject({ width: 240, height: 240, borderRadius: 120 });
    expect(parts(view).label.children).toEqual(['105.4° from north']);
    expect(view.top().props.accessibilityLabel).toBe('Qibla 105.4° from north');
    expect(styleOf(parts(render(<QiblaArrow place={algiers} />)).dial)).toMatchObject({ width: 160, height: 160, borderRadius: 80 });
  });

  test('it wears the theme', () => {
    const theme = createTheme({
      colors: { card: '#101010', separator: '#333333', gold: '#FFD700', danger: '#FF0000', textTertiary: '#555555' },
    });
    const { dial, head, marks } = parts(
      render(
        <ThemeProvider theme={theme}>
          <QiblaArrow place={algiers} />
        </ThemeProvider>,
      ),
    );
    expect(styleOf(dial)).toMatchObject({ backgroundColor: '#101010', borderColor: '#333333' });
    expect(head.borderBottomColor).toBe('#FFD700');
    expect(marks.map((mark) => mark.style.backgroundColor)).toEqual(['#FF0000', '#555555', '#555555', '#555555']);
  });

  test('each part takes a style of its own; the shaft’s colour is the whole arrow’s', () => {
    const view = render(
      <QiblaArrow
        place={algiers}
        heading={bearing}
        style={{ padding: 8 }}
        dialStyle={{ borderWidth: 0, backgroundColor: '#F1F5F9' }}
        needleStyle={{ backgroundColor: '#7C3AED', width: 6 }}
        labelStyle={{ fontSize: 17, color: '#111111' }}
      />,
    );
    const { dial, head, shaft, hub, label } = parts(view);
    expect(styleOf(view.top())).toMatchObject({ padding: 8, alignItems: 'center' });
    expect(styleOf(dial)).toMatchObject({ borderWidth: 0, backgroundColor: '#F1F5F9', width: 160 });
    expect([head.borderBottomColor, shaft.backgroundColor, hub.backgroundColor]).toEqual(Array(3).fill('#7C3AED'));
    expect(shaft.width).toBe(6);
    expect(styleOf(label)).toMatchObject({ fontSize: 17, color: '#111111' });
  });
});
