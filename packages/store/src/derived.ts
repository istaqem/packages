import type { Readable } from './store';

/** The states of a list of stores, in the same order: what the `compute` of {@link createDerived} is given. */
export type StatesOf<S extends readonly Readable<unknown>[]> = { [K in keyof S]: S[K] extends Readable<infer T> ? T : never };

/** What {@link createDerived} can be told. */
export interface DerivedOptions<R> {
  /**
   * Tells whether two computed values are the same. When they are, the earlier one is kept (the very same
   * object) and listeners are not told. Left out: `Object.is`. Give {@link shallowEqual} when `compute` builds
   * an array or an object.
   */
  equal?: (a: R, b: R) => boolean;
}

/**
 * Gives a value worked out from one or more stores, kept up to date and read like a store: `get()`,
 * `subscribe()`, and {@link useStore} in a component.
 *
 * @param sources The stores (or other derived values) it is worked out from.
 * @param compute Builds the value from their states, given in the same order. It must depend on nothing else.
 * @param options `equal`: how two computed values are compared. See {@link DerivedOptions}.
 * @returns The derived value. Its `defaults` is `compute` applied to the sources' defaults.
 * @remarks Use it when the same sum, filter or join is needed in several places, or when a value depends on
 *   two stores. For a value used by one component, a selector in {@link useStore} is enough.
 *
 *   `compute` runs only when a source's state object has changed since the last time, and never while nobody
 *   reads: it is as lazy as it can be. Listeners are told only when the computed value differs.
 *
 *   The mistake people make: reading something outside the sources in `compute` (the clock, a module variable).
 *   The value is then stale until a source changes. Put that input in a store.
 * @example
 * ```ts
 * const cart = createStore({ gold: 85, silver: 0 });
 * const prices = createStore({ gold: 100, silver: 1 });
 * const total = createDerived([cart, prices], (c, p) => c.gold * p.gold + c.silver * p.silver);
 *
 * total.get(); // → 8500
 * prices.set({ gold: 110 });
 * total.get(); // → 9350
 * ```
 */
export function createDerived<const S extends readonly Readable<unknown>[], R>(
  sources: S,
  compute: (...states: StatesOf<S>) => R,
  options: DerivedOptions<R> = {},
): Readable<R> {
  const equal = options.equal ?? Object.is;
  const statesNow = () => sources.map((source) => source.get()) as StatesOf<S>;
  const defaults = compute(...(sources.map((source) => source.defaults) as StatesOf<S>));

  // The last computation: the states it was made from, and its result.
  let seen: readonly unknown[] | undefined;
  let value = defaults;
  const get = () => {
    const states = statesNow();
    const before = seen;
    if (before && states.every((state, i) => Object.is(state, before[i]))) return value;
    const next = compute(...states);
    // An equal result keeps the earlier object, so readers that compare by identity see no change.
    if (!equal(value, next)) value = next;
    seen = states;
    return value;
  };

  const listeners = new Set<() => void>();
  // The value the listeners were last told about. Kept apart from `value`, which any get() may move on.
  let told = defaults;
  let stops: (() => void)[] = [];
  const onSourceChange = () => {
    const next = get();
    if (Object.is(next, told)) return;
    told = next;
    for (const listener of listeners) listener();
  };

  return {
    get,
    defaults,
    subscribe(listener) {
      // The sources are listened to only while somebody listens here.
      if (listeners.size === 0) {
        told = get();
        stops = sources.map((source) => source.subscribe(onSourceChange));
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size > 0 || stops.length === 0) return;
        for (const stop of stops) stop();
        stops = [];
      };
    },
  };
}
