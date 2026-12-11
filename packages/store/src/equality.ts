/** An array, or an object written with braces: what can be compared item by item. */
function isPlain(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  return Array.isArray(value) || prototype === Object.prototype || prototype === null;
}

/**
 * Tells whether two values are the same one level deep: the same value, or two arrays or two plain objects whose
 * items are each the same (`Object.is`).
 *
 * @param a One value.
 * @param b The other.
 * @returns `true` when nothing differs at the first level.
 * @remarks Give it to {@link useStore}, {@link watch} or {@link createDerived} when the selector builds a new
 *   array or object on each call (`(s) => [s.count, s.target]`), so that an equal result does not count as a
 *   change.
 *
 *   It does not look inside nested values: `{ a: [1] }` and `{ a: [1] }` differ, because the two inner arrays
 *   are two arrays. An array never equals an object, and Maps, Sets and Dates are compared by identity only.
 * @example
 * ```ts
 * shallowEqual([1, 2], [1, 2]); // → true
 * shallowEqual({ count: 1, target: 33 }, { count: 1, target: 33 }); // → true
 * shallowEqual({ count: 1 }, { count: 1, target: 33 }); // → false
 * shallowEqual({ list: [1] }, { list: [1] }); // → false
 * ```
 */
export function shallowEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || a === null || b === null) return false;
  if (!isPlain(a) || !isPlain(b) || Array.isArray(a) !== Array.isArray(b)) return false;
  const [left, right] = [a as Record<string, unknown>, b as Record<string, unknown>];
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => Object.prototype.hasOwnProperty.call(right, key) && Object.is(left[key], right[key]));
}
