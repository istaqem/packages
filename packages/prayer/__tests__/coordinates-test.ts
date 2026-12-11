import { parseCoordinate, validCoordinates } from '../src';

describe('parseCoordinate', () => {
  test.each([
    ['36.7538', 36.7538],
    ['  3.0588 ', 3.0588],
    ['0', 0],
    ['-33.9', -33.9],
    // A decimal comma, as many keyboards give.
    ['36,75', 36.75],
    // Arabic digits with the Arabic decimal separator, or the Arabic comma.
    ['٣٦٫٧٥', 36.75],
    ['٣٦،٧٥', 36.75],
    // Persian digits.
    ['۳۶٫۷۵', 36.75],
    // A typographic minus, and an en dash.
    ['−33.9', -33.9],
    ['–33.9', -33.9],
    ['−٣٣٫٩', -33.9],
  ])('%p reads as %p', (text, value) => {
    expect(parseCoordinate(text)).toBe(value);
  });

  test.each(['', '   ', 'north', '1.2.3', '36,7,5', '12°30′'])('%p is not a number', (text) => {
    expect(parseCoordinate(text)).toBeNaN();
  });
});

describe('validCoordinates', () => {
  test('inside the globe, edges included', () => {
    expect(validCoordinates(36.75, 3.05)).toBe(true);
    expect(validCoordinates(0, 0)).toBe(true);
    expect(validCoordinates(-90, 180)).toBe(true);
    expect(validCoordinates(90, -180)).toBe(true);
  });

  test('past the poles or the date line', () => {
    expect(validCoordinates(90.1, 0)).toBe(false);
    expect(validCoordinates(-90.1, 0)).toBe(false);
    expect(validCoordinates(0, 180.5)).toBe(false);
    expect(validCoordinates(0, -180.5)).toBe(false);
  });

  test('not numbers at all', () => {
    expect(validCoordinates(NaN, 0)).toBe(false);
    expect(validCoordinates(0, NaN)).toBe(false);
    expect(validCoordinates(Infinity, 0)).toBe(false);
    expect(validCoordinates(0, -Infinity)).toBe(false);
  });

  test('what parseCoordinate could not read is not valid', () => {
    expect(validCoordinates(parseCoordinate('north'), parseCoordinate('3.05'))).toBe(false);
  });
});
