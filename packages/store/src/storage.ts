/**
 * Where a store keeps its saved state: a key and a string, nothing more. Every adapter here is a plain object
 * with these two functions, and so is one you write yourself (for MMKV, SecureStore, a file).
 *
 * Both functions may answer at once or with a promise. The store waits either way.
 *
 * @example
 * ```ts
 * import { createStore, type StoreStorage } from '@istaqem/store';
 *
 * const session: StoreStorage = {
 *   getItem: (key) => sessionStorage.getItem(key),
 *   setItem: (key, value) => sessionStorage.setItem(key, value),
 * };
 * const draft = createStore({ text: '' }, { persistKey: 'draft.v1', storage: session });
 * ```
 */
export interface StoreStorage {
  /** The string saved under `key`, or `null` when there is none. */
  getItem: (key: string) => string | null | Promise<string | null>;
  /** Saves `value` under `key`, replacing what was there. */
  setItem: (key: string, value: string) => void | Promise<void>;
}

/** A {@link StoreStorage} held in memory, which also shows what is in it: what {@link createMemoryStorage} gives. */
export interface MemoryStorage extends StoreStorage {
  /** The string saved under `key`, or `null`. It answers at once, without a promise. */
  getItem: (key: string) => string | null;
  /** Saves `value` under `key`. It is there as soon as the call returns. */
  setItem: (key: string, value: string) => void;
  /** The keys that hold something, in the order they were first written. */
  keys: () => string[];
  /** Empties it. */
  clear: () => void;
}

/**
 * The part of `@react-native-async-storage/async-storage` a store uses. The library's default export fits it.
 */
export interface AsyncStorageLike {
  /** Resolves to the string saved under `key`, or `null`. */
  getItem: (key: string) => Promise<string | null>;
  /** Saves `value` under `key`. */
  setItem: (key: string, value: string) => Promise<void>;
}

/** The part of the browser's `localStorage` or `sessionStorage` a store uses. */
export interface WebStorageArea {
  /** The string saved under `key`, or `null`. */
  getItem: (key: string) => string | null;
  /** Saves `value` under `key`. */
  setItem: (key: string, value: string) => void;
}

/**
 * Gives a storage that lives in memory and is gone when the program ends.
 *
 * @param initial What it holds to begin with: the saved strings by key.
 * @returns The storage, with `keys()` and `clear()` to look at and empty it.
 * @remarks Use it in tests (see also {@link createTestStore}), and on a server, where nothing must be shared
 *   between two requests: make one per request. For data that must still be there tomorrow use
 *   {@link createAsyncStorage} or {@link createWebStorage}.
 *
 *   The values are the strings a store writes, so JSON: `{ 'tasbih.v1': '{"count":7}' }`, not `{ count: 7 }`.
 * @example
 * ```ts
 * const storage = createMemoryStorage({ 'tasbih.v1': '{"count":7}' });
 * storage.getItem('tasbih.v1'); // → '{"count":7}'
 * storage.getItem('other'); // → null
 * storage.setItem('other', '{}');
 * storage.keys(); // → ['tasbih.v1', 'other']
 * ```
 */
export function createMemoryStorage(initial: Record<string, string> = {}): MemoryStorage {
  const held = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key) => held.get(key) ?? null,
    setItem: (key, value) => {
      held.set(key, value);
    },
    keys: () => [...held.keys()],
    clear: () => held.clear(),
  };
}

/** The browser's localStorage, or nothing where there is none (a server, a phone) or it may not be touched. */
function findLocalStorage(): WebStorageArea | undefined {
  try {
    const area = (globalThis as { localStorage?: WebStorageArea }).localStorage;
    return area && typeof area.getItem === 'function' && typeof area.setItem === 'function' ? area : undefined;
  } catch {
    // A browser that blocks storage throws on the property itself.
    return undefined;
  }
}

/**
 * Gives a storage over the browser's `localStorage`, or over another area of the same shape.
 *
 * @param area Finds the area each time it is needed. Left out: `globalThis.localStorage`. Give
 *   `() => sessionStorage` to keep the state for one tab only.
 * @returns The storage. Where the area is missing (a server render, a phone) it reads `null` and saves nothing.
 * @remarks Use it for a web app. In React Native use {@link createAsyncStorage}; a store given no storage picks
 *   between them by itself (see {@link defaultStorage}).
 *
 *   The area is looked up on each call, so the storage can be made in a module that also loads on the server.
 *   A full or blocked `localStorage` throws on writing: the store drops that write and carries on.
 * @example
 * ```ts
 * import { createStore, createWebStorage } from '@istaqem/store';
 *
 * const theme = createStore({ dark: false }, { persistKey: 'theme.v1', storage: createWebStorage() });
 * const tab = createStore({ step: 1 }, { persistKey: 'wizard.v1', storage: createWebStorage(() => sessionStorage) });
 * ```
 */
export function createWebStorage(area: () => WebStorageArea | undefined = findLocalStorage): StoreStorage {
  return {
    getItem: (key) => area()?.getItem(key) ?? null,
    setItem: (key, value) => area()?.setItem(key, value),
  };
}

/**
 * `require` where the program has one (Metro, Node's CommonJS, a bundler). Declared here because the package is
 * compiled without Node's types.
 */
declare const require: (id: string) => unknown;

/** AsyncStorage if the app has it installed. Looked for only when a store asks, never when the package loads. */
function findAsyncStorage(): AsyncStorageLike | undefined {
  try {
    // Inside `try`, Metro and webpack treat the package as optional: an app without it still bundles.
    const loaded = require('@react-native-async-storage/async-storage') as AsyncStorageLike & { default?: AsyncStorageLike };
    return loaded.default ?? loaded;
  } catch {
    return undefined;
  }
}

/**
 * Gives a storage over AsyncStorage, the usual place for a React Native app's saved state.
 *
 * @param asyncStorage The AsyncStorage object. Left out: the installed
 *   `@react-native-async-storage/async-storage`, loaded now.
 * @returns The storage.
 * @throws Error when `asyncStorage` is left out and the library is not installed.
 * @remarks You rarely call it: a store with a `persistKey` and no `storage` already uses AsyncStorage when it is
 *   installed. Call it to hand over the object yourself, for example a wrapped one that logs or encrypts.
 * @example
 * ```ts
 * import AsyncStorage from '@react-native-async-storage/async-storage';
 * import { createAsyncStorage, createStore } from '@istaqem/store';
 *
 * const storage = createAsyncStorage(AsyncStorage);
 * const tasbih = createStore({ count: 0 }, { persistKey: 'tasbih.v1', storage });
 * ```
 */
export function createAsyncStorage(asyncStorage: AsyncStorageLike | undefined = findAsyncStorage()): StoreStorage {
  if (!asyncStorage) {
    throw new Error(
      '@istaqem/store: @react-native-async-storage/async-storage is not installed. Install it, or give the store a `storage`.',
    );
  }
  return {
    // Looked up on each call, so a test that replaces AsyncStorage.getItem is heard.
    getItem: (key) => asyncStorage.getItem(key),
    setItem: (key, value) => asyncStorage.setItem(key, value),
  };
}

/**
 * Gives the storage a store uses when it has a `persistKey` and no `storage`: AsyncStorage if it is installed,
 * else the browser's `localStorage`, else memory.
 *
 * @returns A new storage of the first kind that is there.
 * @remarks So the same store module works in a React Native app, on a website and in a server render. The
 *   memory fallback keeps nothing after the program ends: on a platform with another disk (MMKV, a file), give
 *   the store your own {@link StoreStorage}.
 * @example
 * ```ts
 * // Two stores that share one storage object, picked the way a store would pick it.
 * const storage = defaultStorage();
 * const a = createStore({ n: 0 }, { persistKey: 'a.v1', storage });
 * const b = createStore({ n: 0 }, { persistKey: 'b.v1', storage });
 * ```
 */
export function defaultStorage(): StoreStorage {
  const asyncStorage = findAsyncStorage();
  if (asyncStorage) return createAsyncStorage(asyncStorage);
  return findLocalStorage() ? createWebStorage() : createMemoryStorage();
}
