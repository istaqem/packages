import {
  angleDiff,
  CARDINAL_POINTS,
  cardinalLabel,
  cardinalPoint,
  HEADING_SMOOTHING,
  headingFromRotation,
  headingFromSensors,
  isFacing,
  isFieldDisturbed,
  isTilted,
  magneticBearing,
  magneticDeclination,
  normalizeDegrees,
  type PrayerLang,
  FACING_TOLERANCE,
  qiblaBearing,
  turnTo,
  type SmoothedHeading,
  smoothHeading,
  trueHeading,
  type Vector3,
} from '../src';
import { ALGIERS } from './support/places';

describe('normalizeDegrees and angleDiff', () => {
  test('an angle is brought back between 0 and 360', () => {
    expect([normalizeDegrees(370), normalizeDegrees(-90), normalizeDegrees(360), normalizeDegrees(0), normalizeDegrees(725.5)]).toEqual([
      10, 270, 0, 0, 5.5,
    ]);
    expect(normalizeDegrees(NaN)).toBeNaN();
  });

  test('the shortest way round, signed', () => {
    expect([angleDiff(2, 358), angleDiff(358, 2), angleDiff(105, 90), angleDiff(90, 105), angleDiff(270, 90)]).toEqual([
      4, -4, 15, -15, -180,
    ]);
    expect(angleDiff(40, 40)).toBe(0);
    // Angles outside 0–360 are read as the directions they are.
    expect(angleDiff(725, -5)).toBe(10);
  });

  test('always from −180 (included) to 180', () => {
    for (let a = -720; a <= 720; a += 37) {
      for (let b = -720; b <= 720; b += 41) {
        const diff = angleDiff(a, b);
        expect(diff).toBeGreaterThanOrEqual(-180);
        expect(diff).toBeLessThan(180);
        expect(normalizeDegrees(b + diff)).toBeCloseTo(normalizeDegrees(a), 9);
      }
    }
  });
});

describe('true and magnetic north', () => {
  test('a magnetic reading turned to true north', () => {
    expect([trueHeading(100, 2.5), trueHeading(359, 2.5), trueHeading(5, -12), trueHeading(0, 0)]).toEqual([102.5, 1.5, 353, 0]);
  });

  test('a true bearing as a plain compass reads it', () => {
    expect([magneticBearing(105.5, 2.5), magneticBearing(1, 3), magneticBearing(350, -15)]).toEqual([103, 358, 5]);
  });

  test('one undoes the other', () => {
    for (const heading of [0, 1, 90, 179.5, 271, 359]) {
      for (const declination of [-20, -2.5, 0, 2.5, 15]) {
        expect(magneticBearing(trueHeading(heading, declination), declination)).toBeCloseTo(heading, 9);
      }
    }
  });

  test('with the package’s own bearing and declination: the Qibla on a compass in Algiers', () => {
    const declination = magneticDeclination(ALGIERS.latitude, ALGIERS.longitude, new Date('2026-12-05T12:00:00Z'));
    expect(magneticBearing(qiblaBearing(ALGIERS), declination).toFixed(2)).toBe('103.25');
  });
});

describe('turnTo and isFacing', () => {
  test('how far to turn, and which way', () => {
    expect([turnTo(105, 90), turnTo(105, 120), turnTo(10, 350), turnTo(350, 10), turnTo(105, 105)]).toEqual([15, -15, 20, -20, 0]);
  });

  test('facing within the tolerance, either side and across north', () => {
    expect(FACING_TOLERANCE).toBe(4);
    expect([isFacing(105, 102), isFacing(105, 109), isFacing(105, 101), isFacing(105, 110), isFacing(105, 100.9)]).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
    expect(isFacing(1, 358)).toBe(true);
    expect(isFacing(105, 110, 10)).toBe(true);
    expect(isFacing(105, 105, 0)).toBe(true);
  });

  test('a heading that is not a number faces nothing', () => {
    expect(isFacing(105, NaN)).toBe(false);
    expect(isFacing(NaN, 105)).toBe(false);
  });
});

describe('cardinal points', () => {
  test('each point owns the 45° around it', () => {
    expect(CARDINAL_POINTS).toEqual(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']);
    CARDINAL_POINTS.forEach((point, index) => {
      expect(cardinalPoint(index * 45)).toBe(point);
      expect(cardinalPoint(index * 45 - 22)).toBe(point);
      expect(cardinalPoint(index * 45 + 22)).toBe(point);
    });
    expect([
      cardinalPoint(105.4),
      cardinalPoint(58.5),
      cardinalPoint(350),
      cardinalPoint(360),
      cardinalPoint(-45),
      cardinalPoint(405),
    ]).toEqual(['E', 'NE', 'N', 'N', 'NW', 'NE']);
  });

  test('labels in the five languages', () => {
    expect([
      cardinalLabel(135),
      cardinalLabel(225, 'fr'),
      cardinalLabel(225, 'es'),
      cardinalLabel(135, 'ru'),
      cardinalLabel(105.4, 'ar'),
    ]).toEqual(['SE', 'SO', 'SO', 'ЮВ', 'ق']);
    for (const lang of ['en', 'fr', 'es', 'ru', 'ar'] as PrayerLang[]) {
      const labels = CARDINAL_POINTS.map((_, index) => cardinalLabel(index * 45, lang));
      expect(new Set(labels).size).toBe(8);
    }
    // English is the point itself, and stands in for a language the package does not have.
    expect(CARDINAL_POINTS.map((_, index) => cardinalLabel(index * 45))).toEqual([...CARDINAL_POINTS]);
    expect(cardinalLabel(270, 'de' as PrayerLang)).toBe('W');
    expect(cardinalLabel(270, 'toString' as PrayerLang)).toBe('W');
  });

  test('what is not a bearing throws', () => {
    expect(() => cardinalPoint(NaN)).toThrow(new RangeError('Not a bearing: NaN'));
    expect(() => cardinalLabel(Infinity, 'fr')).toThrow(RangeError);
  });
});

describe('smoothHeading', () => {
  test('the first reading is taken as it is', () => {
    const first = smoothHeading(null, 358);
    expect(first.heading).toBeCloseTo(358, 9);
    expect(first.x).toBeCloseTo(Math.sin((358 * Math.PI) / 180), 12);
    expect(first.y).toBeCloseTo(Math.cos((358 * Math.PI) / 180), 12);
  });

  test('it passes through north, not through the south', () => {
    const second = smoothHeading(smoothHeading(null, 358), 4);
    expect(second.heading).toBeCloseTo(0.09925, 4);
    expect(HEADING_SMOOTHING).toBe(0.35);
  });

  test('the weight sets how much of the new reading is taken', () => {
    const first = smoothHeading(null, 90);
    expect(smoothHeading(first, 100, 1).heading).toBeCloseTo(100, 9);
    expect(smoothHeading(first, 100, 0).heading).toBeCloseTo(90, 9);
    expect(smoothHeading(first, 100, 0.5).heading).toBeCloseTo(95, 9);
  });

  test('a steady hand settles on the reading, and the state passed in is not changed', () => {
    const start = smoothHeading(null, 10);
    const frozen = { ...start };
    let state: SmoothedHeading = start;
    for (let i = 0; i < 40; i++) state = smoothHeading(state, 200);
    expect(state.heading).toBeCloseTo(200, 4);
    expect(start).toEqual(frozen);
  });
});

describe('headingFromSensors', () => {
  const flat: Vector3 = [0, 0, 9.81];
  /** The field for a phone held flat with its top edge `heading` degrees from magnetic north (north and down). */
  const fieldAt = (heading: number): Vector3 => {
    const r = (heading * Math.PI) / 180;
    return [-22 * Math.sin(r), 22 * Math.cos(r), -40];
  };

  test('held flat: the top edge gives the heading all the way round', () => {
    for (const heading of [0, 30, 90, 135, 180, 225, 270, 315, 359]) {
      const result = headingFromSensors(flat, fieldAt(heading));
      expect(result?.level).toBeCloseTo(1, 9);
      expect(angleDiff(result?.heading ?? NaN, heading)).toBeCloseTo(0, 6);
    }
    expect(headingFromSensors([0, 0, 9.81], [0, 22, -40])).toEqual({ heading: 0, level: 1 });
    expect(headingFromSensors([0, 0, 9.81], [-22, 0, -40])).toEqual({ heading: 90, level: 1 });
  });

  test('a little tilt does not change the heading, and lowers the level', () => {
    // Pitched up by 30°: gravity and the field turned about the phone's x axis.
    const pitch = (v: Vector3, degrees: number): Vector3 => {
      const r = (degrees * Math.PI) / 180;
      return [v[0], v[1] * Math.cos(r) + v[2] * Math.sin(r), -v[1] * Math.sin(r) + v[2] * Math.cos(r)];
    };
    const tilted = headingFromSensors(pitch(flat, 30), pitch(fieldAt(0), 30));
    expect(tilted?.heading).toBeCloseTo(0, 6);
    expect(tilted?.level).toBeCloseTo(Math.cos((30 * Math.PI) / 180), 6);
    // Upright: the top edge points at the sky, no direction to read.
    expect(headingFromSensors(pitch(flat, 90), pitch(fieldAt(0), 90))).toEqual({ heading: 0, level: 0 });
  });

  test('free fall, or a field along gravity: no reading', () => {
    expect(headingFromSensors([0, 0, 0], [0, 22, -40])).toBeNull();
    expect(headingFromSensors([0, 0, 9.81], [0, 0, -40])).toBeNull();
    expect(headingFromSensors([0, 0, 9.81], [0, 0, 0])).toBeNull();
    expect(headingFromSensors([0, 0, 0.05], [0, 22, -40])).toBeNull();
  });

  test('a sensor that reports NaN gives no reading', () => {
    expect(headingFromSensors([NaN, 0, 9.81], [0, 22, -40])).toBeNull();
  });
});

describe('headingFromRotation', () => {
  test('flat: the heading follows alpha', () => {
    expect(headingFromRotation(0, 0)).toEqual({ heading: 0, level: 1 });
    expect(headingFromRotation(-Math.PI / 2, 0)).toEqual({ heading: 90, level: 1 });
    expect(headingFromRotation(Math.PI / 2, 0)?.heading).toBeCloseTo(270, 9);
    expect(headingFromRotation(Math.PI, 0)?.heading).toBeCloseTo(180, 9);
  });

  test('pitched: the same heading, a lower level; upright: level 0', () => {
    const pitched = headingFromRotation(-Math.PI / 4, Math.PI / 3);
    expect(pitched?.heading).toBeCloseTo(45, 9);
    expect(pitched?.level).toBeCloseTo(0.5, 9);
    expect(headingFromRotation(0, Math.PI / 2)).toEqual({ heading: 0, level: 0 });
  });

  test('no sample yet: no reading', () => {
    expect(headingFromRotation(NaN, 0)).toBeNull();
    expect(headingFromRotation(0, NaN)).toBeNull();
  });
});

describe('isTilted', () => {
  test('tilted below 0.34, level again only above 0.42', () => {
    expect([isTilted(1), isTilted(0.34), isTilted(0.3), isTilted(0)]).toEqual([false, false, true, true]);
    expect([isTilted(0.4, true), isTilted(0.4, false), isTilted(0.42, true), isTilted(0.5, true), isTilted(0.3, true)]).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
  });

  test('a phone lifted and laid back down does not flicker at the limit', () => {
    const levels = [0.9, 0.5, 0.36, 0.33, 0.36, 0.4, 0.43, 0.36];
    const seen: boolean[] = [];
    levels.reduce((was, level) => {
      const now = isTilted(level, was);
      seen.push(now);
      return now;
    }, false);
    expect(seen).toEqual([false, false, false, true, true, true, false, false]);
  });
});

describe('isFieldDisturbed', () => {
  test('outside 18 to 80 µT is not the Earth’s field', () => {
    expect([isFieldDisturbed(45), isFieldDisturbed(18), isFieldDisturbed(80), isFieldDisturbed(17.9), isFieldDisturbed(140)]).toEqual([
      false,
      false,
      false,
      true,
      true,
    ]);
  });

  test('once disturbed, normal again only between 22 and 72 µT', () => {
    expect([
      isFieldDisturbed(75, true),
      isFieldDisturbed(75, false),
      isFieldDisturbed(50, true),
      isFieldDisturbed(20, true),
      isFieldDisturbed(22, true),
    ]).toEqual([true, false, false, true, true]);
  });

  test('a reading that is not a number changes nothing', () => {
    expect(isFieldDisturbed(NaN)).toBe(false);
    expect(isFieldDisturbed(NaN, true)).toBe(true);
  });
});
