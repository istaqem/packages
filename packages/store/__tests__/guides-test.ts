/**
 * The examples of the guides (guides/*.md) and the README, run as written, so that the text stays true.
 */
import { createDerived, createStore, createTestStore, shallowEqual, watch, type StoreStorage } from '../src';

describe('getting-started.md', () => {
  test('the tasbih store: increment, a target, restart, and watching for the end', () => {
    const store = createStore({ count: 0, target: 3 });
    const increment = () => store.set((s) => ({ count: s.count + 1 }));
    const chimes: boolean[] = [];
    watch(
      store,
      (s) => s.count >= s.target,
      (done) => {
        if (done) chimes.push(done);
      },
    );
    increment();
    increment();
    expect(chimes).toEqual([]);
    increment();
    expect(chimes).toEqual([true]);
    store.reset();
    expect(store.get()).toEqual({ count: 0, target: 3 });
  });

  test('a tap made before the read finished counts on from the saved count', async () => {
    const { store } = createTestStore({ count: 0, target: 33 }, { saved: { count: 7 } });
    store.set((s) => ({ count: s.count + 1 }));
    expect(store.get().count).toBe(1);
    await store.hydrated();
    expect(store.get().count).toBe(8);
  });
});

describe('saving.md', () => {
  test('what is written', async () => {
    const { store, storage, key } = createTestStore({ count: 0, target: 33 }, { persistKey: 'tasbih.v1' });
    store.set({ count: 7 });
    await store.flush();
    expect(storage.getItem(key)).toBe('{"count":7,"target":33}');
  });

  test('saving some fields only', async () => {
    const { store, storage, key } = createTestStore(
      { installed: [] as string[], status: {} as Record<string, 'downloading' | 'ready' | 'failed'> },
      { persistKey: 'readings.v1', persist: ['installed'] },
    );
    store.set({ installed: ['warsh'], status: { warsh: 'ready' } });
    await store.flush();
    expect(storage.getItem(key)).toBe('{"installed":["warsh"]}');
  });

  test('merge fills in a nested object', async () => {
    const { store } = createTestStore(
      { days: {} as Record<string, string>, qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } },
      {
        saved: { qada: { fajr: 2 } },
        merge: (saved, defaults) => ({ days: saved.days ?? {}, qada: { ...defaults.qada, ...saved.qada } }),
      },
    );
    await store.hydrated();
    expect(store.get()).toEqual({ days: {}, qada: { fajr: 2, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 } });
  });

  interface Settings {
    language: string;
    textScale: number;
  }
  const settingsOptions = {
    version: 2,
    migrate: (saved: Record<string, unknown>, version: number): Partial<Settings> => {
      // Before version 2 the language was saved as `lang`, and the text size as a percentage.
      if (version < 2) return { language: saved.lang as string, textScale: (saved.textPercent as number) / 100 };
      return saved;
    },
  };

  test('version and migrate: a save without a version is converted, and written back with the number', async () => {
    const { store, storage, key } = createTestStore<Settings>(
      { language: 'en', textScale: 1 },
      { ...settingsOptions, saved: { lang: 'ar', textPercent: 120 } },
    );
    await store.hydrated();
    expect(store.get()).toEqual({ language: 'ar', textScale: 1.2 });
    await store.flush();
    expect(storage.getItem(key)).toBe('{"language":"ar","textScale":1.2,"__version":2}');
  });

  test('version and migrate: a save of the current version is taken as it is', async () => {
    const { store } = createTestStore<Settings>(
      { language: 'en', textScale: 1 },
      { ...settingsOptions, saved: { language: 'fr', textScale: 1.5, __version: 2 } },
    );
    await store.hydrated();
    expect(store.get()).toEqual({ language: 'fr', textScale: 1.5 });
  });

  test('a storage of one’s own is two functions', async () => {
    const held = new Map<string, string>();
    const storage: StoreStorage = {
      getItem: (key) => held.get(key) ?? null,
      setItem: (key, value) => void held.set(key, value),
    };
    const tasbih = createStore({ count: 0 }, { persistKey: 'tasbih.v1', storage });
    tasbih.set({ count: 1 });
    await tasbih.flush();
    expect(held.get('tasbih.v1')).toBe('{"count":1}');
  });
});

describe('testing.md', () => {
  test('reaching the target restarts the count', () => {
    const store = createStore({ count: 32, target: 33, rounds: 0 });
    const tap = () => store.set((s) => (s.count + 1 >= s.target ? { count: 0, rounds: s.rounds + 1 } : { count: s.count + 1 }));
    tap();
    expect(store.get()).toEqual({ count: 0, target: 33, rounds: 1 });
  });

  const options = {
    version: 2,
    migrate: (saved: Record<string, unknown>, version: number) => (version < 2 ? { count: saved.total as number } : saved),
  };

  test('a save from version 1 is converted', async () => {
    const { store, saved } = createTestStore({ count: 0, target: 33 }, { ...options, saved: { total: 7, __version: 1 } });
    await store.hydrated();
    expect(store.get()).toEqual({ count: 7, target: 33 });
    // What the store writes back.
    expect(await saved()).toEqual({ count: 7, target: 33, __version: 2 });
  });

  test('the count is still there after a restart', async () => {
    const first = createTestStore({ count: 0 });
    first.store.set({ count: 12 });
    await first.saved();

    const reopened = createStore({ count: 0 }, { persistKey: first.key, storage: first.storage });
    await reopened.hydrated();
    expect(reopened.get().count).toBe(12);
  });

  test('a disk that cannot be read leaves the defaults', async () => {
    const broken: StoreStorage = {
      getItem: () => Promise.reject(new Error('disk')),
      setItem: () => {},
    };
    const store = createStore({ count: 0 }, { persistKey: 'k', storage: broken });
    await store.hydrated();
    expect(store.get()).toEqual({ count: 0 });
  });
});

describe('choosing-a-function.md', () => {
  test('set(defaults) keeps a field set since; reset() does not', () => {
    const defaults: { count: number; note?: string } = { count: 0 };
    const store = createStore(defaults);
    store.set({ count: 3, note: 'x' });
    store.set(defaults);
    expect(store.get()).toEqual({ count: 0, note: 'x' });
    store.reset();
    expect(store.get()).toEqual({ count: 0 });
  });

  test('a nested object is replaced whole unless the updater spreads it', () => {
    const store = createStore({ alarm: { hour: 5, minute: 30 } });
    store.set((s) => ({ alarm: { ...s.alarm, hour: 6 } }));
    expect(store.get()).toEqual({ alarm: { hour: 6, minute: 30 } });
  });

  test('a derived value joins two stores and is computed once for all its readers', () => {
    const a = createStore({ n: 1 });
    const b = createStore({ n: 2 });
    const compute = jest.fn((x: { n: number }, y: { n: number }) => [x.n, y.n]);
    const both = createDerived([a, b], compute, { equal: shallowEqual });
    compute.mockClear();
    expect(both.get()).toEqual([1, 2]);
    expect(both.get()).toBe(both.get());
    expect(compute).toHaveBeenCalledTimes(1);
  });
});
