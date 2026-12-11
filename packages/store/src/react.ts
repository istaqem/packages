import { useMemo, useSyncExternalStore } from 'react';

import type { Readable, Store } from './store';

/** Gives a value back as it is: the selector of a {@link useStore} call that reads the whole state. */
const whole = <T>(state: T): T => state;

/**
 * Wraps a selector so that a result equal to the last one comes back as that last one (the same object), which
 * is what React needs to see "nothing changed".
 */
function remember<T, R>(selector: (state: T) => R, equal: (a: R, b: R) => boolean): (state: T) => R {
  let last: { value: R } | undefined;
  return (state) => {
    const next = selector(state);
    if (last && equal(last.value, next)) return last.value;
    last = { value: next };
    return next;
  };
}

/**
 * Reads a store in a React component, which then re-renders when what it reads changes.
 *
 * @param store The store, or a value from {@link createDerived}.
 * @returns The whole state. The component re-renders on every change to the store.
 * @example
 * ```tsx
 * const khatma = useStore(khatmaStore); // the whole state
 * ```
 */
export function useStore<T>(store: Readable<T>): T;
/**
 * Reads a slice of a store in a React component, which then re-renders only when that slice changes.
 *
 * @param store The store, or a value from {@link createDerived}.
 * @param selector Picks the slice out of the state. Left out: the whole state.
 * @param equal Tells whether two slices are the same, so that the component does not re-render. Left out:
 *   `Object.is`. Give {@link shallowEqual} for a selector that builds an array or an object.
 * @returns The slice. On a server render it is taken from the store's `defaults`.
 * @remarks Select the smallest thing the component shows: `(s) => s.count`, not the whole state, so that a
 *   change elsewhere in the store does not re-render it.
 *
 *   The mistake people make: a selector that builds a new array or object on each call
 *   (`(s) => [s.count, s.target]`) with no `equal`. It never compares equal, and React stops with "Maximum
 *   update depth exceeded". Select a value that is already in the state, call `useStore` once per value, or
 *   pass `shallowEqual`.
 *
 *   Outside a component use `store.get()`, and {@link watch} to be told of changes.
 * @example
 * ```tsx
 * import { createStore, shallowEqual, useStore } from '@istaqem/store';
 * import { Text } from 'react-native';
 *
 * const tasbih = createStore({ count: 0, target: 33, history: [] as string[] });
 *
 * function Count() {
 *   const count = useStore(tasbih, (s) => s.count); // re-renders when count changes, not when target does
 *   const done = useStore(tasbih, (s) => s.count >= s.target); // a value worked out from the state is fine
 *   const [first, second] = useStore(tasbih, (s) => s.history.slice(0, 2), shallowEqual); // a new array: say how to compare
 *   return <Text>{done ? 'Done' : count}</Text>;
 * }
 * ```
 */
export function useStore<T, R>(store: Readable<T>, selector: (state: T) => R, equal?: (a: R, b: R) => boolean): R;
export function useStore<T, R>(store: Readable<T>, selector?: (state: T) => R, equal: (a: R, b: R) => boolean = Object.is): R {
  const [getSnapshot, getServerSnapshot] = useMemo(() => {
    const select = selector ?? (whole as (state: T) => R);
    // The device and the server each remember their own last slice.
    const [now, atStart] = [remember(select, equal), remember(select, equal)];
    return [() => now(store.get()), () => atStart(store.defaults)];
  }, [store, selector, equal]);
  return useSyncExternalStore(store.subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Tells a React component whether a store's saved state has been read, and re-renders it when it has.
 *
 * @param store The store.
 * @returns `false` until the saved state has loaded (and on a server render), then `true`. Always `true` for a
 *   store without `persistKey`.
 * @remarks Use it to hold back what must not show default values first: a splash screen until the settings are
 *   in, an onboarding that must not flash for a returning user. Most screens do not need it: they render the
 *   defaults and update when the saved state arrives.
 *
 *   Outside a component use `await store.hydrated()` or `store.isHydrated()`.
 * @example
 * ```tsx
 * const settings = createStore({ onboarded: false }, { persistKey: 'settings.v1' });
 *
 * function Root() {
 *   const ready = useHydrated(settings);
 *   const onboarded = useStore(settings, (s) => s.onboarded);
 *   if (!ready) return <Splash />;
 *   return onboarded ? <Home /> : <Onboarding />;
 * }
 * ```
 */
export function useHydrated<T>(store: Store<T>): boolean {
  const subscribe = useMemo(
    () => (listener: () => void) => {
      let listening = true;
      store.hydrated().then(() => {
        if (listening) listener();
      });
      return () => {
        listening = false;
      };
    },
    [store],
  );
  return useSyncExternalStore(subscribe, store.isHydrated, () => false);
}
