import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

/** A change to a store: the fields to replace, or a function that works them out from the current state. */
export type StorePatch<T> = Partial<T> | ((state: T) => Partial<T>);

/**
 * Tiny external store: module state + listeners, read through useSyncExternalStore. With `persistKey` it
 * hydrates from AsyncStorage on creation and writes back (debounced) on every change.
 */
export interface Store<T> {
  /** The current state. A change makes a new object, so the one returned here is never modified afterwards. */
  get: () => T;
  /**
   * Replaces the fields of the patch (a shallow merge) and tells the listeners, also when nothing differs. Give
   * a function to work the patch out from the current state: `set((s) => ({ count: s.count + 1 }))`.
   */
  set: (patch: StorePatch<T>) => void;
  /** The state the store was created with: what it holds before anything is loaded, and on a server render. */
  defaults: T;
  /**
   * Calls `listener` after every `set`, and once when a saved state has been loaded. Returns the function that
   * stops it. A function is held once, however often it is subscribed.
   */
  subscribe: (listener: () => void) => () => void;
  /**
   * Resolves when the saved state has been read (at once for a store without `persistKey`). It never rejects:
   * a failed read or an unreadable save leaves the store on its defaults.
   */
  hydrated: () => Promise<void>;
  /**
   * Saves now, without waiting for the debounce, and resolves when it is written: before the app goes to the
   * background, for example. Does nothing for a store without `persistKey`. It never rejects: a write that
   * fails is dropped.
   */
  flush: () => Promise<void>;
}

/** What {@link createStore} can be told. */
export interface StoreOptions<T> {
  /** The AsyncStorage key to save the state under, as JSON. Without it the store lives in memory only. */
  persistKey?: string;
  /**
   * Builds the state from what was saved, in place of the default `{ ...defaults, ...saved }`: to migrate what
   * an older version of the app saved, or to merge nested objects. `saved` is whatever JSON was stored.
   */
  merge?: (saved: Partial<T>, defaults: T) => T;
}

/** How long a change waits before it is written, so that a burst of changes is one write. */
const WRITE_DELAY_MS = 250;

/**
 * Creates a store. With `persistKey` it starts reading the saved state at once; until that is done the store
 * holds `defaults`, and can already be read and changed.
 *
 * @param defaults The starting state. With `persistKey` it must survive JSON (no Dates, Maps or functions).
 */
export function createStore<T extends object>(defaults: T, options: StoreOptions<T> = {}): Store<T> {
  let state = defaults;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  // Changes made before hydration finished are replayed on what was on disk. An updater runs again on the saved
  // state, so `items: [new, ...s.items]` adds to the saved list instead of replacing it.
  let early: StorePatch<T>[] = [];
  const hydration: Promise<void> = options.persistKey
    ? AsyncStorage.getItem(options.persistKey)
        .then((raw) => {
          if (!raw) return;
          const saved = JSON.parse(raw) as Partial<T>;
          let merged = options.merge ? options.merge(saved, defaults) : { ...defaults, ...saved };
          for (const patch of early) merged = { ...merged, ...(typeof patch === 'function' ? patch(merged) : patch) };
          state = merged;
          emit();
        })
        .catch(() => {})
    : Promise.resolve();
  let isHydrated = !options.persistKey;
  hydration.then(() => {
    isHydrated = true;
    early = [];
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  const write = async () => {
    if (!options.persistKey) return;
    // Never write the pre-hydration state over what is on disk.
    await hydration;
    try {
      await AsyncStorage.setItem(options.persistKey, JSON.stringify(state));
    } catch {
      // A write that fails, or a state that JSON cannot hold, is dropped: the next change is written whole again.
    }
  };

  return {
    get: () => state,
    set(patch) {
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      if (!isHydrated) early.push(patch);
      // Scheduled before the listeners run, so that one of them throwing cannot leave the change unsaved.
      if (options.persistKey) {
        clearTimeout(timer);
        timer = setTimeout(write, WRITE_DELAY_MS);
      }
      emit();
    },
    defaults,
    subscribe,
    hydrated: () => hydration,
    async flush() {
      clearTimeout(timer);
      await write();
    },
  };
}

/**
 * Reads a slice of a store in a React component, which then re-renders only when that slice changes.
 *
 * The selector's result is compared with `Object.is`, so return a value that is already in the state
 * (`(s) => s.count`, `(s) => s.items`), not a new object or array built on each call: that would look changed
 * every time, and React stops with "Maximum update depth exceeded".
 *
 * On a server render the slice is taken from the store's `defaults`.
 */
export function useStore<T, R>(store: Store<T>, selector: (s: T) => R): R {
  return useSyncExternalStore(
    store.subscribe,
    () => selector(store.get()),
    () => selector(store.defaults),
  );
}
