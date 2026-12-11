import type { Readable } from './store';

/** What {@link watch} can be told. */
export interface WatchOptions<R> {
  /**
   * Tells whether two selected values are the same, so that the listener is not called. Left out: `Object.is`.
   * Give {@link shallowEqual} for a selector that builds an array or an object.
   */
  equal?: (a: R, b: R) => boolean;
}

/**
 * Calls a listener when one part of a store changes, and only then: the plain `store.subscribe` listener is
 * called on every `set`, whatever changed.
 *
 * @param source The store, or a value from {@link createDerived}.
 * @param selector Picks the part to watch out of the state. It runs after every change, so keep it cheap.
 * @param listener Called with the new selected value and the one before it. Not called at the start.
 * @param options `equal`: how two selected values are compared. See {@link WatchOptions}.
 * @returns The function that stops watching.
 * @remarks Use it for work outside React that follows a few fields: rescheduling notifications when a reminder
 *   time changes, writing a log line when a download ends. In a component use {@link useStore}.
 *
 *   The value to compare with is taken when `watch` is called. For a saved store, call it after
 *   `await store.hydrated()`, or the arrival of the saved state counts as the first change.
 *
 *   To follow several fields, select them as one string (`` (s) => `${s.hour}|${s.minute}` ``) or as an array
 *   with `equal: shallowEqual`. A selector that builds a new array without `equal` fires on every `set`.
 * @example
 * ```ts
 * const khatma = createStore({ page: 1, reminderHour: 20 });
 * const stop = watch(
 *   khatma,
 *   (s) => s.reminderHour,
 *   (hour, before) => console.log(`reminder moved from ${before} to ${hour}`),
 * );
 * khatma.set({ page: 2 }); // nothing: the hour did not change
 * khatma.set({ reminderHour: 21 }); // logs "reminder moved from 20 to 21"
 * stop();
 * ```
 */
export function watch<T, R>(
  source: Readable<T>,
  selector: (state: T) => R,
  listener: (value: R, previous: R) => void,
  options: WatchOptions<R> = {},
): () => void {
  const equal = options.equal ?? Object.is;
  let last = selector(source.get());
  return source.subscribe(() => {
    const next = selector(source.get());
    if (equal(last, next)) return;
    const previous = last;
    last = next;
    listener(next, previous);
  });
}
