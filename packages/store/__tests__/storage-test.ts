/**
 * The storage adapters (src/storage.ts): memory, the browser's localStorage, AsyncStorage, and the one a store
 * picks by itself. AsyncStorage is replaced per test (installed, installed with a default export, not installed),
 * and `globalThis.localStorage` is put in place and taken away again.
 */
import { createAsyncStorage, createMemoryStorage, createStore, createWebStorage, defaultStorage, type WebStorageArea } from '../src';

const ASYNC_STORAGE = '@react-native-async-storage/async-storage';

/** Makes `require('@react-native-async-storage/async-storage')` give what `factory` returns (or throw as it does). */
function asyncStorageIs(factory: () => unknown) {
  jest.resetModules();
  jest.doMock(ASYNC_STORAGE, factory);
}
const notInstalled = () => {
  throw new Error("Cannot find module '@react-native-async-storage/async-storage'");
};
/** An AsyncStorage over a Map, with the calls it received. */
function fakeAsyncStorage(held = new Map<string, string>()) {
  return {
    held,
    getItem: jest.fn(async (key: string) => held.get(key) ?? null),
    setItem: jest.fn(async (key: string, value: string) => {
      held.set(key, value);
    }),
  };
}

/** A localStorage over a Map. */
function fakeArea(held = new Map<string, string>()): WebStorageArea & { held: Map<string, string> } {
  return { held, getItem: (key) => held.get(key) ?? null, setItem: (key, value) => void held.set(key, value) };
}
const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
function localStorageIs(descriptor: PropertyDescriptor | undefined) {
  delete (globalThis as { localStorage?: unknown }).localStorage;
  if (descriptor) Object.defineProperty(globalThis, 'localStorage', { configurable: true, ...descriptor });
}

afterEach(() => {
  localStorageIs(original);
  jest.resetModules();
  jest.dontMock(ASYNC_STORAGE);
});

describe('createMemoryStorage', () => {
  test('it starts empty, reads null for a key it does not hold, and gives back what was set', () => {
    const storage = createMemoryStorage();
    expect(storage.getItem('a')).toBeNull();
    expect(storage.keys()).toEqual([]);
    storage.setItem('a', '1');
    storage.setItem('a', '2');
    expect(storage.getItem('a')).toBe('2');
  });

  test('it can start with saved strings, lists its keys in the order written, and can be emptied', () => {
    const storage = createMemoryStorage({ 'tasbih.v1': '{"count":7}' });
    expect(storage.getItem('tasbih.v1')).toBe('{"count":7}');
    expect(storage.getItem('other')).toBeNull();
    storage.setItem('other', '{}');
    expect(storage.keys()).toEqual(['tasbih.v1', 'other']);
    storage.clear();
    expect(storage.keys()).toEqual([]);
    expect(storage.getItem('tasbih.v1')).toBeNull();
  });

  test('two memory storages share nothing, and the object given at the start is not modified', () => {
    const initial = { a: '1' };
    const [one, two] = [createMemoryStorage(initial), createMemoryStorage(initial)];
    one.setItem('a', 'changed');
    one.setItem('b', 'new');
    expect(two.getItem('a')).toBe('1');
    expect(two.keys()).toEqual(['a']);
    expect(initial).toEqual({ a: '1' });
  });
});

describe('createWebStorage', () => {
  test('it reads and writes the area it is given', () => {
    const area = fakeArea(new Map([['k', 'v']]));
    const storage = createWebStorage(() => area);
    expect(storage.getItem('k')).toBe('v');
    expect(storage.getItem('missing')).toBeNull();
    storage.setItem('k', 'w');
    expect(area.held.get('k')).toBe('w');
  });

  test('the area is looked for on each call, so one that appears later is used', () => {
    let area: WebStorageArea | undefined;
    const storage = createWebStorage(() => area);
    expect(storage.getItem('k')).toBeNull();
    expect(storage.setItem('k', 'lost')).toBeUndefined();
    area = fakeArea();
    storage.setItem('k', 'kept');
    expect(storage.getItem('k')).toBe('kept');
  });

  test('left to itself it uses globalThis.localStorage', () => {
    const area = fakeArea();
    localStorageIs({ value: area });
    const storage = createWebStorage();
    storage.setItem('k', 'v');
    expect(area.held.get('k')).toBe('v');
    expect(storage.getItem('k')).toBe('v');
  });

  test('where there is no localStorage, or it throws, or it is not a storage, it reads null and saves nothing', () => {
    const storage = createWebStorage();
    localStorageIs(undefined);
    expect(storage.getItem('k')).toBeNull();
    expect(() => storage.setItem('k', 'v')).not.toThrow();

    localStorageIs({
      get: () => {
        throw new Error('SecurityError');
      },
    });
    expect(storage.getItem('k')).toBeNull();
    expect(() => storage.setItem('k', 'v')).not.toThrow();

    localStorageIs({ value: { getItem: 'no' } });
    expect(storage.getItem('k')).toBeNull();
    localStorageIs({ value: { getItem: () => null } });
    expect(storage.getItem('k')).toBeNull();
  });

  test('a store saves in it and loads from it', async () => {
    const area = fakeArea();
    const storage = createWebStorage(() => area);
    const first = createStore({ dark: false }, { persistKey: 'theme.v1', storage });
    first.set({ dark: true });
    await first.flush();
    expect(area.held.get('theme.v1')).toBe('{"dark":true}');
    const second = createStore({ dark: false }, { persistKey: 'theme.v1', storage });
    await second.hydrated();
    expect(second.get()).toEqual({ dark: true });
  });

  test('a localStorage that is full throws on writing: the store drops that write and carries on', async () => {
    const area: WebStorageArea = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    const store = createStore({ n: 0 }, { persistKey: 'k', storage: createWebStorage(() => area) });
    store.set({ n: 1 });
    await expect(store.flush()).resolves.toBeUndefined();
    expect(store.get()).toEqual({ n: 1 });
  });
});

describe('createAsyncStorage', () => {
  test('it passes reads and writes to the object it is given', async () => {
    const fake = fakeAsyncStorage();
    const storage = createAsyncStorage(fake);
    await storage.setItem('k', 'v');
    expect(await storage.getItem('k')).toBe('v');
    expect(fake.setItem).toHaveBeenCalledWith('k', 'v');
    expect(fake.getItem).toHaveBeenCalledWith('k');
  });

  test('a function replaced on the object afterwards is the one called', async () => {
    const fake = fakeAsyncStorage();
    const storage = createAsyncStorage(fake);
    fake.getItem = jest.fn(async (key: string): Promise<string | null> => `replaced ${key}`);
    expect(await storage.getItem('k')).toBe('replaced k');
  });

  test('left to itself it loads the installed library, with or without a default export', async () => {
    const plain = fakeAsyncStorage(new Map([['k', 'plain']]));
    asyncStorageIs(() => plain);
    expect(await createAsyncStorage().getItem('k')).toBe('plain');

    const wrapped = fakeAsyncStorage(new Map([['k', 'default']]));
    asyncStorageIs(() => ({ __esModule: true, default: wrapped }));
    expect(await createAsyncStorage().getItem('k')).toBe('default');
  });

  test('it throws, naming the library, when that is not installed', () => {
    asyncStorageIs(notInstalled);
    expect(() => createAsyncStorage()).toThrow('@react-native-async-storage/async-storage is not installed');
    expect(() => createAsyncStorage(undefined)).toThrow(Error);
  });
});

describe('defaultStorage, and so a store given a persistKey and no storage', () => {
  test('AsyncStorage when it is installed, even if there is a localStorage', async () => {
    const fake = fakeAsyncStorage();
    const area = fakeArea();
    asyncStorageIs(() => fake);
    localStorageIs({ value: area });
    await defaultStorage().setItem('k', 'v');
    expect(fake.held.get('k')).toBe('v');
    expect(area.held.size).toBe(0);

    const store = createStore({ n: 0 }, { persistKey: 'store.v1' });
    store.set({ n: 1 });
    await store.flush();
    expect(fake.held.get('store.v1')).toBe('{"n":1}');
  });

  test('else the browser’s localStorage', async () => {
    const area = fakeArea();
    asyncStorageIs(notInstalled);
    localStorageIs({ value: area });
    await defaultStorage().setItem('k', 'v');
    expect(area.held.get('k')).toBe('v');

    const store = createStore({ n: 0 }, { persistKey: 'store.v1' });
    store.set({ n: 1 });
    await store.flush();
    expect(area.held.get('store.v1')).toBe('{"n":1}');
  });

  test('else memory: the store works, and each store has its own', async () => {
    asyncStorageIs(notInstalled);
    localStorageIs(undefined);
    const storage = defaultStorage();
    await storage.setItem('k', 'v');
    expect(await storage.getItem('k')).toBe('v');
    expect(await defaultStorage().getItem('k')).toBeNull();

    const store = createStore({ n: 0 }, { persistKey: 'store.v1' });
    store.set({ n: 1 });
    await store.flush();
    expect(store.get()).toEqual({ n: 1 });
    const again = createStore({ n: 0 }, { persistKey: 'store.v1' });
    await again.hydrated();
    expect(again.get()).toEqual({ n: 0 });
  });

  test('a store without persistKey never looks for a storage', () => {
    const factory = jest.fn(notInstalled);
    asyncStorageIs(factory);
    createStore({ n: 0 }).set({ n: 1 });
    createStore({ n: 0 }, { storage: createMemoryStorage() }).set({ n: 1 });
    expect(factory).not.toHaveBeenCalled();
  });

  test('a store given a storage never loads AsyncStorage', async () => {
    const factory = jest.fn(notInstalled);
    asyncStorageIs(factory);
    const store = createStore({ n: 0 }, { persistKey: 'k', storage: createMemoryStorage() });
    store.set({ n: 1 });
    await store.flush();
    expect(factory).not.toHaveBeenCalled();
  });
});
