/**
 * What a store does beyond get and set (src/store.ts): reset, batch, the hydration flag, and the saving options
 * (storage, persist, version and migrate, writeDelay). The disk is a memory storage; nothing here touches
 * AsyncStorage.
 */
import { createMemoryStorage, createStore, type StoreStorage } from '../src';

interface Tasbih {
  count: number;
  target: number;
  note?: string;
}
const DEFAULTS: Tasbih = { count: 0, target: 33 };
const KEY = 'tasbih.v1';

/** A memory storage holding `saved` under the key, as a store would have written it. */
const diskWith = (saved?: unknown) => createMemoryStorage(saved === undefined ? {} : { [KEY]: JSON.stringify(saved) });
const onDisk = (storage: StoreStorage) => JSON.parse((storage.getItem(KEY) as string | null) ?? 'null') as unknown;

describe('reset', () => {
  test('it puts the defaults back: the very object, without the fields set since', () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 9, note: 'after Fajr' });
    store.reset();
    expect(store.get()).toBe(DEFAULTS);
    expect('note' in store.get()).toBe(false);
  });

  test('listeners are told, once', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    store.reset();
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('a saved store writes the defaults', async () => {
    const storage = diskWith({ count: 9, target: 99 });
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    await store.hydrated();
    store.reset();
    await store.flush();
    expect(onDisk(storage)).toEqual({ count: 0, target: 33 });
  });

  test('called before the saved state has loaded, it wins over what was saved; later changes still count', async () => {
    const storage = diskWith({ count: 9, target: 99, note: 'old' });
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    store.set({ count: 1 });
    store.reset();
    store.set((s) => ({ count: s.count + 5 }));
    await store.hydrated();
    expect(store.get()).toEqual({ count: 5, target: 33 });
  });
});

describe('batch', () => {
  test('several changes are told once, at the end, and each is in place as soon as it is made', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    store.batch(() => {
      store.set({ count: 1 });
      expect(store.get().count).toBe(1);
      store.set({ target: 99 });
      store.reset();
      store.set({ count: 2 });
      expect(heard).not.toHaveBeenCalled();
    });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(store.get()).toEqual({ count: 2, target: 33 });
  });

  test('it gives back what the function returned', () => {
    const store = createStore(DEFAULTS);
    expect(store.batch(() => 'done')).toBe('done');
  });

  test('a batch that changes nothing tells nobody', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    store.batch(() => store.get());
    expect(heard).not.toHaveBeenCalled();
  });

  test('a batch inside a batch joins it: one telling, when the outer one ends', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    store.batch(() => {
      store.batch(() => store.set({ count: 1 }));
      expect(heard).not.toHaveBeenCalled();
      store.set({ count: 2 });
    });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('if the function throws, the changes made so far stay and are told, and the error comes out', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    expect(() =>
      store.batch(() => {
        store.set({ count: 1 });
        throw new Error('stop');
      }),
    ).toThrow('stop');
    expect(store.get().count).toBe(1);
    expect(heard).toHaveBeenCalledTimes(1);
    // The store is not left inside a batch.
    store.set({ count: 2 });
    expect(heard).toHaveBeenCalledTimes(2);
  });

  test('the changes of a batch are one write', async () => {
    const storage = diskWith();
    const setItem = jest.spyOn(storage, 'setItem');
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    store.batch(() => {
      store.set({ count: 1 });
      store.set({ count: 2 });
    });
    await store.flush();
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(onDisk(storage)).toEqual({ count: 2, target: 33 });
  });
});

describe('isHydrated', () => {
  test('a store in memory is hydrated from the start', () => {
    expect(createStore(DEFAULTS).isHydrated()).toBe(true);
  });

  test('a saved store is not, until the saved state has been read', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY, storage: diskWith({ count: 7 }) });
    expect(store.isHydrated()).toBe(false);
    await store.hydrated();
    expect(store.isHydrated()).toBe(true);
    expect(store.get().count).toBe(7);
  });

  test('it also turns true when there was nothing saved, and when reading failed', async () => {
    const empty = createStore(DEFAULTS, { persistKey: KEY, storage: diskWith() });
    await empty.hydrated();
    expect(empty.isHydrated()).toBe(true);

    const broken: StoreStorage = { getItem: () => Promise.reject(new Error('disk')), setItem: () => {} };
    const failed = createStore(DEFAULTS, { persistKey: KEY, storage: broken });
    await failed.hydrated();
    expect(failed.isHydrated()).toBe(true);
    expect(failed.get()).toBe(DEFAULTS);
  });
});

describe('storage', () => {
  test('a storage that answers at once, and one that answers with promises, both load and save', async () => {
    const held = new Map<string, string>([[KEY, '{"count":4}']]);
    const slow: StoreStorage = {
      getItem: async (key) => held.get(key) ?? null,
      setItem: async (key, value) => void held.set(key, value),
    };
    for (const storage of [diskWith({ count: 4 }), slow]) {
      const store = createStore(DEFAULTS, { persistKey: KEY, storage });
      await store.hydrated();
      expect(store.get()).toEqual({ count: 4, target: 33 });
      store.set({ count: 5 });
      await store.flush();
      expect(JSON.parse((await storage.getItem(KEY)) as string)).toEqual({ count: 5, target: 33 });
    }
  });

  test('a storage that throws on reading leaves the defaults, and the store still saves', async () => {
    const held = new Map<string, string>();
    const storage: StoreStorage = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: (key, value) => void held.set(key, value),
    };
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    await store.hydrated();
    expect(store.get()).toBe(DEFAULTS);
    store.set({ count: 1 });
    await store.flush();
    expect(held.get(KEY)).toBe('{"count":1,"target":33}');
  });

  test('a saved string that is not JSON leaves the defaults', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY, storage: createMemoryStorage({ [KEY]: 'not json' }) });
    await store.hydrated();
    expect(store.get()).toBe(DEFAULTS);
  });

  test('without persistKey the storage is not used', async () => {
    const storage = diskWith({ count: 7 });
    const getItem = jest.spyOn(storage, 'getItem');
    const store = createStore(DEFAULTS, { storage });
    store.set({ count: 1 });
    await store.flush();
    expect(getItem).not.toHaveBeenCalled();
    expect(onDisk(storage)).toEqual({ count: 7 });
  });
});

describe('persist', () => {
  interface Riwayat {
    installed: string[];
    status: Record<string, string>;
  }
  const defaults: Riwayat = { installed: [], status: {} };

  test('only the named fields are written', async () => {
    const storage = diskWith();
    const store = createStore(defaults, { persistKey: KEY, storage, persist: ['installed'] });
    store.set({ installed: ['warsh'], status: { warsh: 'ready', qalun: 'downloading' } });
    await store.flush();
    expect(storage.getItem(KEY)).toBe('{"installed":["warsh"]}');
  });

  test('on loading, the fields that were not saved take their defaults', async () => {
    const storage = diskWith({ installed: ['warsh'] });
    const store = createStore(defaults, { persistKey: KEY, storage, persist: ['installed'] });
    await store.hydrated();
    expect(store.get()).toEqual({ installed: ['warsh'], status: {} });
  });

  test('an empty list saves an empty object', async () => {
    const storage = diskWith();
    const store = createStore(defaults, { persistKey: KEY, storage, persist: [] });
    store.set({ installed: ['warsh'] });
    await store.flush();
    expect(storage.getItem(KEY)).toBe('{}');
  });
});

describe('version and migrate', () => {
  test('without a version nothing is added to what is saved', async () => {
    const storage = diskWith();
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    store.set({ count: 1 });
    await store.flush();
    expect(storage.getItem(KEY)).toBe('{"count":1,"target":33}');
  });

  test('the version is written with the state, and is not part of the state when it is read back', async () => {
    const storage = diskWith();
    const first = createStore(DEFAULTS, { persistKey: KEY, storage, version: 2 });
    first.set({ count: 1 });
    await first.flush();
    expect(onDisk(storage)).toEqual({ count: 1, target: 33, __version: 2 });

    const migrate = jest.fn();
    const second = createStore(DEFAULTS, { persistKey: KEY, storage, version: 2, migrate });
    await second.hydrated();
    expect(second.get()).toEqual({ count: 1, target: 33 });
    expect(migrate).not.toHaveBeenCalled();
  });

  test('a save with another version goes through migrate, with the number it carried', async () => {
    const storage = diskWith({ total: 7, __version: 1 });
    const migrate = jest.fn((saved: Record<string, unknown>) => ({ count: saved.total as number }));
    const store = createStore(DEFAULTS, { persistKey: KEY, storage, version: 2, migrate });
    await store.hydrated();
    expect(migrate).toHaveBeenCalledWith({ total: 7 }, 1);
    expect(store.get()).toEqual({ count: 7, target: 33 });
    // The next write carries the new number, so it is not migrated twice.
    await store.flush();
    expect(onDisk(storage)).toEqual({ count: 7, target: 33, __version: 2 });
  });

  test('a save made before the store had a version counts as version 0', async () => {
    for (const saved of [{ total: 3 }, { total: 3, __version: 'one' }]) {
      const migrate = jest.fn((old: Record<string, unknown>, version: number) => ({ count: (old.total as number) + version }));
      const store = createStore(DEFAULTS, { persistKey: KEY, storage: diskWith(saved), version: 1, migrate });
      await store.hydrated();
      expect(migrate).toHaveBeenCalledWith({ total: 3 }, 0);
      expect(store.get().count).toBe(3);
    }
  });

  test('what migrate returns then goes through merge', async () => {
    const storage = diskWith({ total: 7 });
    const store = createStore(DEFAULTS, {
      persistKey: KEY,
      storage,
      version: 1,
      migrate: (saved) => ({ count: saved.total as number }),
      merge: (saved, defaults) => ({ ...defaults, ...saved, target: 100 }),
    });
    await store.hydrated();
    expect(store.get()).toEqual({ count: 7, target: 100 });
  });

  test('another version without a migrate: the saved fields are taken as they are', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY, storage: diskWith({ count: 7, __version: 1 }), version: 2 });
    await store.hydrated();
    expect(store.get()).toEqual({ count: 7, target: 33 });
  });

  test('a migrate that throws leaves the defaults', async () => {
    const store = createStore(DEFAULTS, {
      persistKey: KEY,
      storage: diskWith({ count: 7 }),
      version: 1,
      migrate: () => {
        throw new Error('cannot read this');
      },
    });
    await store.hydrated();
    expect(store.get()).toBe(DEFAULTS);
    expect(store.isHydrated()).toBe(true);
  });

  test('version and persist together: the named fields and the number', async () => {
    const storage = diskWith();
    const store = createStore(DEFAULTS, { persistKey: KEY, storage, version: 3, persist: ['count'] });
    store.set({ count: 4, target: 99 });
    await store.flush();
    expect(storage.getItem(KEY)).toBe('{"count":4,"__version":3}');
  });
});

describe('writeDelay', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('a change waits that long before it is written', async () => {
    const storage = diskWith();
    const store = createStore(DEFAULTS, { persistKey: KEY, storage, writeDelay: 1000 });
    await store.hydrated();
    store.set({ count: 1 });
    await jest.advanceTimersByTimeAsync(999);
    expect(storage.getItem(KEY)).toBeNull();
    await jest.advanceTimersByTimeAsync(1);
    expect(onDisk(storage)).toEqual({ count: 1, target: 33 });
  });

  test('left out, it is 250 ms', async () => {
    const storage = diskWith();
    const store = createStore(DEFAULTS, { persistKey: KEY, storage });
    await store.hydrated();
    store.set({ count: 1 });
    await jest.advanceTimersByTimeAsync(249);
    expect(storage.getItem(KEY)).toBeNull();
    await jest.advanceTimersByTimeAsync(1);
    expect(onDisk(storage)).toEqual({ count: 1, target: 33 });
  });
});

describe('the examples in the documentation of createStore', () => {
  test('set, an updater and reset', () => {
    const tasbih = createStore({ count: 0, target: 33 });
    tasbih.set({ count: 5 });
    tasbih.set((s) => ({ count: s.count + 1 }));
    expect(tasbih.get()).toEqual({ count: 6, target: 33 });
    tasbih.reset();
    expect(tasbih.get()).toEqual({ count: 0, target: 33 });
  });

  test('a saved store with a version, a migrate and a merge', async () => {
    const storage = createMemoryStorage({ 'settings.v1': JSON.stringify({ lang: 'fr', alarm: { hour: 4 } }) });
    const settings = createStore(
      { language: 'en', alarm: { hour: 5, minute: 30 } },
      {
        persistKey: 'settings.v1',
        storage,
        version: 2,
        migrate: (saved, version) => (version < 2 ? { ...saved, language: saved.lang as string } : saved),
        merge: (saved, defaults) => ({ language: saved.language ?? defaults.language, alarm: { ...defaults.alarm, ...saved.alarm } }),
      },
    );
    await settings.hydrated();
    expect(settings.get()).toEqual({ language: 'fr', alarm: { hour: 4, minute: 30 } });
    settings.set({ language: 'ar' });
    await settings.flush();
    expect(JSON.parse(storage.getItem('settings.v1') as string)).toEqual({ language: 'ar', alarm: { hour: 4, minute: 30 }, __version: 2 });
  });
});
