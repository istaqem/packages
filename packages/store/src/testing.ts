import { createMemoryStorage, type MemoryStorage } from './storage';
import { createStore, type Store, type StoreOptions } from './store';

/** What {@link createTestStore} can be told: the options of {@link createStore}, and what is already saved. */
export interface TestStoreOptions<T> extends Omit<StoreOptions<T>, 'storage'> {
  /**
   * What is on disk when the store is created, as a value (it is turned into JSON for you). Left out: nothing,
   * as on a first launch.
   */
  saved?: unknown;
}

/** A store over a memory storage, with what a test needs to look at the disk: what {@link createTestStore} gives. */
export interface TestStore<T> {
  /** The store, saved in `storage` under `key`. */
  store: Store<T>;
  /** The memory storage the store saves in. Hand it to a second store to act out the app being reopened. */
  storage: MemoryStorage;
  /** The key the store saves under: `persistKey`, or "test" when none was given. */
  key: string;
  /**
   * Waits for the saved state to be loaded, writes the store's state now (as `flush()` does) and gives what is
   * then on disk, parsed. `undefined` when nothing is there: the state could not be written as JSON.
   */
  saved: () => Promise<unknown>;
}

/**
 * Creates a saved store over a memory storage, for tests: no AsyncStorage mock, no fake timers.
 *
 * @param defaults The starting state.
 * @param options The options of {@link createStore} (`merge`, `version`, `migrate`, `persist`…), and `saved`:
 *   what is already on disk.
 * @returns `{ store, storage, key, saved }`. `await saved()` waits for loading, writes the state now and gives
 *   what is on disk.
 * @remarks Use it to test your own `merge` and `migrate` against what an older version saved, and to check what
 *   your store writes. To test code that only reads and changes a store, a plain `createStore(defaults)` is
 *   enough.
 *
 *   The store loads like a real one: right after creation it still holds its defaults. `await
 *   store.hydrated()` (or `await saved()`) before you look at the loaded state.
 *
 *   `saved()` writes first, so it shows what the store saves, not what was on disk before: to see the disk
 *   untouched, read `storage.getItem(key)`.
 * @example
 * ```ts
 * const { store, saved } = createTestStore({ count: 0, target: 33 }, { saved: { count: 7 } });
 * await store.hydrated();
 * store.get(); // → { count: 7, target: 33 }
 * store.set({ count: 8 });
 * await saved(); // → { count: 8, target: 33 }
 * ```
 */
export function createTestStore<T extends object>(defaults: T, options: TestStoreOptions<T> = {}): TestStore<T> {
  const { saved, ...storeOptions } = options;
  const key = options.persistKey ?? 'test';
  const storage = createMemoryStorage(saved === undefined ? {} : { [key]: JSON.stringify(saved) });
  const store = createStore(defaults, { ...storeOptions, persistKey: key, storage });
  return {
    store,
    storage,
    key,
    async saved() {
      await store.flush();
      const raw = storage.getItem(key);
      return raw === null ? undefined : (JSON.parse(raw) as unknown);
    },
  };
}
