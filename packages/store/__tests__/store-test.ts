/**
 * The store without React (src/store.ts): state and listeners, loading the saved state from AsyncStorage,
 * replaying the changes made before it was loaded, and the debounced write.
 *
 * AsyncStorage is its official in-memory mock. Time is faked, so the 250 ms write delay is stepped through.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStore } from '../src';

// Jest lifts this call above the imports, so the mock can only be loaded with require.
jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

interface Tasbih {
  count: number;
  target: number;
  history: string[];
}
const DEFAULTS: Tasbih = { count: 0, target: 33, history: [] };
const KEY = 'tasbih.v1';

const getItem = jest.mocked(AsyncStorage.getItem);
const setItem = jest.mocked(AsyncStorage.setItem);
/** What is on disk under a key, parsed. */
const onDisk = async (key = KEY) => JSON.parse((await AsyncStorage.getItem(key)) ?? 'null') as unknown;
/** The writes made so far, as [key, parsed state]. */
const writes = () => setItem.mock.calls.map(([key, value]) => [key, JSON.parse(value)]);

/** Makes the next read wait until `release` is called, like a slow disk. */
function slowRead(saved: unknown) {
  let release = () => {};
  getItem.mockImplementationOnce(
    () =>
      new Promise<string | null>((resolve) => {
        release = () => resolve(saved === undefined ? null : JSON.stringify(saved));
      }),
  );
  return () => release();
}

beforeEach(async () => {
  jest.useFakeTimers();
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a store in memory', () => {
  test('it starts as its defaults, and gives them out', () => {
    const store = createStore(DEFAULTS);
    expect(store.get()).toBe(DEFAULTS);
    expect(store.defaults).toBe(DEFAULTS);
  });

  test('set replaces the fields given and keeps the others', () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 5 });
    expect(store.get()).toEqual({ count: 5, target: 33, history: [] });
    store.set({ target: 99, history: ['a'] });
    expect(store.get()).toEqual({ count: 5, target: 99, history: ['a'] });
  });

  test('a change makes a new state object: earlier ones and the defaults are never modified', () => {
    const store = createStore(DEFAULTS);
    const first = store.get();
    store.set({ count: 1 });
    const second = store.get();
    store.set({ count: 2 });
    expect(first).toEqual({ count: 0, target: 33, history: [] });
    expect(second).toEqual({ count: 1, target: 33, history: [] });
    expect(store.get()).not.toBe(second);
    expect(store.defaults).toEqual({ count: 0, target: 33, history: [] });
    // Fields that were not changed are the same values, not copies.
    expect(store.get().history).toBe(DEFAULTS.history);
  });

  test('an updater gets the current state, so changes in a row build on each other', () => {
    const store = createStore(DEFAULTS);
    const increment = () => store.set((s) => ({ count: s.count + 1 }));
    increment();
    increment();
    increment();
    expect(store.get().count).toBe(3);
    store.set((s) => ({ history: [`reached ${s.count}`, ...s.history], count: 0 }));
    expect(store.get()).toEqual({ count: 0, target: 33, history: ['reached 3'] });
  });

  test('the merge is shallow: a nested object is replaced whole', () => {
    const store = createStore({ alarm: { hour: 5, minute: 30 }, on: true });
    store.set({ alarm: { hour: 6, minute: 0 } });
    expect(store.get()).toEqual({ alarm: { hour: 6, minute: 0 }, on: true });
  });

  test('it never touches AsyncStorage and sets no timer', async () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 1 });
    await store.hydrated();
    await store.flush();
    await jest.advanceTimersByTimeAsync(10_000);
    expect(jest.getTimerCount()).toBe(0);
    expect(getItem).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
  });

  test('two stores do not share anything', () => {
    const a = createStore(DEFAULTS);
    const b = createStore(DEFAULTS);
    const heard = jest.fn();
    b.subscribe(heard);
    a.set({ count: 7 });
    expect(b.get().count).toBe(0);
    expect(heard).not.toHaveBeenCalled();
  });
});

describe('subscribe', () => {
  test('a listener is called once after each change, when the new state is already in place', () => {
    const store = createStore(DEFAULTS);
    const seen: number[] = [];
    store.subscribe(() => seen.push(store.get().count));
    store.set({ count: 1 });
    store.set((s) => ({ count: s.count + 1 }));
    expect(seen).toEqual([1, 2]);
  });

  test('it is called for every set, also one that changes nothing: comparing is the reader’s work', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    store.subscribe(heard);
    store.set({});
    store.set({ count: 0 });
    expect(heard).toHaveBeenCalledTimes(2);
  });

  test('listeners are called in the order they subscribed', () => {
    const store = createStore(DEFAULTS);
    const order: string[] = [];
    store.subscribe(() => order.push('first'));
    store.subscribe(() => order.push('second'));
    store.subscribe(() => order.push('third'));
    store.set({ count: 1 });
    expect(order).toEqual(['first', 'second', 'third']);
  });

  test('the function it returns stops that listener, and only that one', () => {
    const store = createStore(DEFAULTS);
    const stays = jest.fn();
    const leaves = jest.fn();
    store.subscribe(stays);
    const unsubscribe = store.subscribe(leaves);
    store.set({ count: 1 });
    unsubscribe();
    store.set({ count: 2 });
    // Calling it again is harmless.
    unsubscribe();
    store.set({ count: 3 });
    expect(leaves).toHaveBeenCalledTimes(1);
    expect(stays).toHaveBeenCalledTimes(3);
  });

  test('a listener can unsubscribe itself while being called; the others still hear that change', () => {
    const store = createStore(DEFAULTS);
    const after = jest.fn();
    const once = jest.fn(() => unsubscribe());
    const unsubscribe = store.subscribe(once);
    store.subscribe(after);
    store.set({ count: 1 });
    store.set({ count: 2 });
    expect(once).toHaveBeenCalledTimes(1);
    expect(after).toHaveBeenCalledTimes(2);
  });

  test('the same function subscribed twice is held once', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    const first = store.subscribe(heard);
    store.subscribe(heard);
    store.set({ count: 1 });
    expect(heard).toHaveBeenCalledTimes(1);
    first();
    store.set({ count: 2 });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('a listener may change the store: the state ends up right', () => {
    const store = createStore(DEFAULTS);
    // Wrap the count back to zero when it reaches the target.
    store.subscribe(() => {
      if (store.get().count >= store.get().target) store.set({ count: 0 });
    });
    store.set({ count: 32 });
    expect(store.get().count).toBe(32);
    store.set({ count: 33 });
    expect(store.get().count).toBe(0);
  });
});

describe('loading the saved state', () => {
  test('it is read once, at creation, under the key', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    jest.clearAllMocks();
    const store = createStore(DEFAULTS, { persistKey: KEY });
    expect(getItem).toHaveBeenCalledTimes(1);
    expect(getItem).toHaveBeenCalledWith(KEY);
    await store.hydrated();
    await store.hydrated();
    expect(getItem).toHaveBeenCalledTimes(1);
  });

  test('until it is read the store holds its defaults; then the saved fields over the defaults', async () => {
    const release = slowRead({ count: 12, history: ['yesterday'] });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    expect(store.get()).toBe(DEFAULTS);
    let done = false;
    void store.hydrated().then(() => (done = true));
    await jest.advanceTimersByTimeAsync(5_000);
    expect(done).toBe(false);
    expect(store.get()).toBe(DEFAULTS);

    release();
    await store.hydrated();
    expect(done).toBe(true);
    expect(store.get()).toEqual({ count: 12, target: 33, history: ['yesterday'] });
    expect(store.defaults).toBe(DEFAULTS);
  });

  test('listeners are told once when it arrives', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const seen: number[] = [];
    store.subscribe(() => seen.push(store.get().count));
    await store.hydrated();
    expect(seen).toEqual([12]);
  });

  test('a field added since the save takes its default; a field the app no longer has is carried along', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 4, oldField: 'x' }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    expect(store.get()).toEqual({ count: 4, target: 33, history: [], oldField: 'x' });
  });

  test('nothing saved: the defaults stay, and listeners are not told', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const heard = jest.fn();
    store.subscribe(heard);
    await store.hydrated();
    expect(store.get()).toBe(DEFAULTS);
    expect(heard).not.toHaveBeenCalled();
  });

  test.each([
    ['text that is not JSON', '{"count": 12'],
    ['an empty string', ''],
    ['JSON null', 'null'],
  ])('%s on disk: the defaults stay and hydrated() still resolves', async (_name, raw) => {
    await AsyncStorage.setItem(KEY, raw);
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await expect(store.hydrated()).resolves.toBeUndefined();
    expect(store.get()).toEqual(DEFAULTS);
  });

  test('a read that fails: the defaults stay, hydrated() still resolves, and the store works', async () => {
    getItem.mockRejectedValueOnce(new Error('disk error'));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await expect(store.hydrated()).resolves.toBeUndefined();
    expect(store.get()).toEqual(DEFAULTS);
    store.set({ count: 1 });
    expect(store.get().count).toBe(1);
  });

  test('each store reads its own key', async () => {
    await AsyncStorage.setItem('a', JSON.stringify({ count: 1 }));
    await AsyncStorage.setItem('b', JSON.stringify({ count: 2 }));
    const a = createStore(DEFAULTS, { persistKey: 'a' });
    const b = createStore(DEFAULTS, { persistKey: 'b' });
    await Promise.all([a.hydrated(), b.hydrated()]);
    expect([a.get().count, b.get().count]).toEqual([1, 2]);
  });
});

describe('merge', () => {
  test('it gets what was saved and the defaults, and what it returns is the state', async () => {
    // An older version saved the count under another name.
    await AsyncStorage.setItem(KEY, JSON.stringify({ total: 21, target: 99 }));
    const merge = jest.fn((saved: Partial<Tasbih> & { total?: number }, defaults: Tasbih) => ({
      ...defaults,
      target: saved.target ?? defaults.target,
      count: saved.total ?? saved.count ?? 0,
    }));
    const store = createStore(DEFAULTS, { persistKey: KEY, merge });
    await store.hydrated();
    expect(merge).toHaveBeenCalledTimes(1);
    expect(merge).toHaveBeenCalledWith({ total: 21, target: 99 }, DEFAULTS);
    expect(store.get()).toEqual({ count: 21, target: 99, history: [] });
  });

  test('it can merge a nested object that the default merge would replace whole', async () => {
    const defaults = { alarm: { hour: 5, minute: 30, sound: 'adhan' }, on: true };
    await AsyncStorage.setItem(KEY, JSON.stringify({ alarm: { hour: 6, minute: 0 } }));
    const plain = createStore(defaults, { persistKey: KEY });
    const deep = createStore(defaults, {
      persistKey: KEY,
      merge: (saved, d) => ({ ...d, ...saved, alarm: { ...d.alarm, ...saved.alarm } }),
    });
    await Promise.all([plain.hydrated(), deep.hydrated()]);
    expect(plain.get().alarm).toEqual({ hour: 6, minute: 0 });
    expect(deep.get().alarm).toEqual({ hour: 6, minute: 0, sound: 'adhan' });
  });

  test('it is not called when nothing was saved', async () => {
    const merge = jest.fn((_saved: Partial<Tasbih>, defaults: Tasbih) => defaults);
    const store = createStore(DEFAULTS, { persistKey: KEY, merge });
    await store.hydrated();
    expect(merge).not.toHaveBeenCalled();
  });

  test('if it throws, the defaults stay and hydrated() still resolves', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, {
      persistKey: KEY,
      merge: () => {
        throw new Error('cannot migrate');
      },
    });
    await expect(store.hydrated()).resolves.toBeUndefined();
    expect(store.get()).toEqual(DEFAULTS);
  });
});

describe('changes made before the saved state was read', () => {
  test('they show at once, on the defaults', () => {
    slowRead({ count: 12 });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set({ target: 100 });
    store.set((s) => ({ count: s.count + 1 }));
    expect(store.get()).toEqual({ count: 1, target: 100, history: [] });
  });

  test('a plain change is kept over the saved value; the other saved fields come in', async () => {
    const release = slowRead({ count: 12, target: 99 });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set({ target: 100 });
    release();
    await store.hydrated();
    expect(store.get()).toEqual({ count: 12, target: 100, history: [] });
  });

  test('an updater runs again on the saved state: a count goes on from the saved count', async () => {
    const release = slowRead({ count: 12 });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set((s) => ({ count: s.count + 1 }));
    expect(store.get().count).toBe(1);
    release();
    await store.hydrated();
    expect(store.get().count).toBe(13);
  });

  test('an updater that adds to a list adds to the saved list instead of replacing it', async () => {
    const release = slowRead({ history: ['yesterday', 'the day before'] });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set((s) => ({ history: ['today', ...s.history] }));
    release();
    await store.hydrated();
    expect(store.get().history).toEqual(['today', 'yesterday', 'the day before']);
  });

  test('several changes are replayed in the order they were made', async () => {
    const release = slowRead({ count: 10 });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set((s) => ({ count: s.count + 1 })); // 11
    store.set((s) => ({ count: s.count * 2 })); // 22
    store.set({ target: 50 });
    store.set((s) => ({ history: [`${s.count}/${s.target}`] }));
    release();
    await store.hydrated();
    expect(store.get()).toEqual({ count: 22, target: 50, history: ['22/50'] });
  });

  test('they are replayed on what merge returns', async () => {
    const release = slowRead({ total: 20 });
    const store = createStore(DEFAULTS, {
      persistKey: KEY,
      merge: (saved: Partial<Tasbih> & { total?: number }, defaults) => ({ ...defaults, count: saved.total ?? 0 }),
    });
    store.set((s) => ({ count: s.count + 1 }));
    release();
    await store.hydrated();
    expect(store.get().count).toBe(21);
  });

  test('with nothing saved they simply stay', async () => {
    const release = slowRead(undefined);
    const store = createStore(DEFAULTS, { persistKey: KEY });
    store.set((s) => ({ count: s.count + 1 }));
    release();
    await store.hydrated();
    expect(store.get().count).toBe(1);
  });

  test('listeners hear each early change, then the loaded state once', async () => {
    const release = slowRead({ count: 12 });
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const seen: number[] = [];
    store.subscribe(() => seen.push(store.get().count));
    store.set((s) => ({ count: s.count + 1 }));
    store.set((s) => ({ count: s.count + 1 }));
    release();
    await store.hydrated();
    expect(seen).toEqual([1, 2, 14]);
  });

  test('a change made after the read is applied once, not replayed', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    const updater = jest.fn((s: Tasbih) => ({ count: s.count + 1 }));
    store.set(updater);
    await jest.advanceTimersByTimeAsync(1_000);
    expect(updater).toHaveBeenCalledTimes(1);
    expect(store.get().count).toBe(13);
  });
});

describe('saving', () => {
  test('a change is written 250 ms later: the whole state, as JSON, under the key', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    store.set({ count: 1 });
    await jest.advanceTimersByTimeAsync(249);
    expect(setItem).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(setItem).toHaveBeenCalledTimes(1);
    expect(setItem).toHaveBeenCalledWith(KEY, JSON.stringify({ count: 1, target: 33, history: [] }));
    expect(await onDisk()).toEqual({ count: 1, target: 33, history: [] });
  });

  test('a burst of changes is one write, of the last state', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    for (let i = 0; i < 33; i++) store.set((s) => ({ count: s.count + 1 }));
    await jest.advanceTimersByTimeAsync(250);
    expect(writes()).toEqual([[KEY, { count: 33, target: 33, history: [] }]]);
  });

  test('each change restarts the wait: the write comes 250 ms after the last one', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    store.set({ count: 1 });
    await jest.advanceTimersByTimeAsync(200);
    store.set({ count: 2 });
    await jest.advanceTimersByTimeAsync(200);
    store.set({ count: 3 });
    await jest.advanceTimersByTimeAsync(249);
    expect(setItem).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(writes()).toEqual([[KEY, { count: 3, target: 33, history: [] }]]);
  });

  test('changes further apart are written each in turn', async () => {
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    store.set({ count: 1 });
    await jest.advanceTimersByTimeAsync(250);
    store.set({ count: 2 });
    await jest.advanceTimersByTimeAsync(250);
    expect(writes().map(([, state]) => state.count)).toEqual([1, 2]);
  });

  test('a store that is only read never writes: not at creation, not after loading', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    jest.clearAllMocks();
    const store = createStore(DEFAULTS, { persistKey: KEY });
    await store.hydrated();
    await jest.advanceTimersByTimeAsync(60_000);
    expect(setItem).not.toHaveBeenCalled();
    expect(jest.getTimerCount()).toBe(0);
    expect(store.get().count).toBe(12);
  });

  test('what one store saved, the next one with the same key loads (the app closed and opened again)', async () => {
    const first = createStore(DEFAULTS, { persistKey: KEY });
    await first.hydrated();
    first.set({ count: 21, history: ['today'] });
    await first.flush();

    const second = createStore(DEFAULTS, { persistKey: KEY });
    await second.hydrated();
    expect(second.get()).toEqual({ count: 21, target: 33, history: ['today'] });
  });

  describe('never the starting state over what is on disk', () => {
    test('the write waits for the read, however long it takes, and then holds the saved fields too', async () => {
      await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12, history: ['yesterday'] }));
      jest.clearAllMocks();
      const release = slowRead({ count: 12, history: ['yesterday'] });
      const store = createStore(DEFAULTS, { persistKey: KEY });
      store.set({ target: 100 });

      // The debounce is long over, the disk still has not answered: nothing may be written yet.
      await jest.advanceTimersByTimeAsync(5_000);
      expect(setItem).not.toHaveBeenCalled();
      expect(await onDisk()).toEqual({ count: 12, history: ['yesterday'] });

      release();
      await jest.advanceTimersByTimeAsync(0);
      expect(writes()).toEqual([[KEY, { count: 12, target: 100, history: ['yesterday'] }]]);
    });

    test('an early count is written as saved count + 1, not as 1', async () => {
      const release = slowRead({ count: 12 });
      const store = createStore(DEFAULTS, { persistKey: KEY });
      store.set((s) => ({ count: s.count + 1 }));
      await jest.advanceTimersByTimeAsync(250);
      release();
      await jest.advanceTimersByTimeAsync(0);
      expect(writes()).toEqual([[KEY, { count: 13, target: 33, history: [] }]]);
    });

    test('flush before the read is done waits for it as well', async () => {
      const release = slowRead({ count: 12 });
      const store = createStore(DEFAULTS, { persistKey: KEY });
      store.set({ target: 100 });
      let flushed = false;
      const flushing = store.flush().then(() => (flushed = true));
      await jest.advanceTimersByTimeAsync(1_000);
      expect(flushed).toBe(false);
      expect(setItem).not.toHaveBeenCalled();

      release();
      await flushing;
      expect(writes()).toEqual([[KEY, { count: 12, target: 100, history: [] }]]);
    });
  });

  describe('flush', () => {
    test('it writes at once and resolves when the state is on disk', async () => {
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      store.set({ count: 5 });
      expect(setItem).not.toHaveBeenCalled();
      await store.flush();
      expect(await onDisk()).toEqual({ count: 5, target: 33, history: [] });
    });

    test('the waiting write is dropped: one write, not two', async () => {
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      store.set({ count: 5 });
      await store.flush();
      expect(jest.getTimerCount()).toBe(0);
      await jest.advanceTimersByTimeAsync(1_000);
      expect(setItem).toHaveBeenCalledTimes(1);
    });

    test('a change after a flush is saved by the debounce as usual', async () => {
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      store.set({ count: 5 });
      await store.flush();
      store.set({ count: 6 });
      await jest.advanceTimersByTimeAsync(250);
      expect(writes().map(([, state]) => state.count)).toEqual([5, 6]);
    });

    test('with nothing changed it writes the state as it is', async () => {
      await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.flush();
      expect(await onDisk()).toEqual({ count: 12, target: 33, history: [] });
    });
  });

  describe('when something goes wrong', () => {
    test('a write that fails is dropped quietly, and the next change is written', async () => {
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      setItem.mockRejectedValueOnce(new Error('disk full'));
      store.set({ count: 1 });
      await expect(store.flush()).resolves.toBeUndefined();
      expect(await onDisk()).toBeNull();
      expect(store.get().count).toBe(1);

      store.set({ count: 2 });
      await jest.advanceTimersByTimeAsync(250);
      expect(await onDisk()).toEqual({ count: 2, target: 33, history: [] });
    });

    // Regression: the write used to be scheduled after the listeners ran, so a listener that threw left the
    // change in memory only.
    test('a listener that throws does not keep the change from being saved', async () => {
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      store.subscribe(() => {
        throw new Error('broken listener');
      });
      expect(() => store.set({ count: 1 })).toThrow('broken listener');
      expect(store.get().count).toBe(1);
      await jest.advanceTimersByTimeAsync(250);
      expect(await onDisk()).toEqual({ count: 1, target: 33, history: [] });
    });

    test('a listener that throws when the saved state arrives does not stop it from loading', async () => {
      await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
      const store = createStore(DEFAULTS, { persistKey: KEY });
      store.subscribe(() => {
        throw new Error('broken listener');
      });
      await expect(store.hydrated()).resolves.toBeUndefined();
      expect(store.get().count).toBe(12);
    });

    // Regression: JSON.stringify threw inside the debounced write, an error nobody could catch.
    test('a state that JSON cannot hold is not written, and neither the debounce nor flush() fails', async () => {
      const store = createStore<{ count: number; big?: bigint }>({ count: 0 }, { persistKey: KEY });
      await store.hydrated();
      store.set({ big: 1n });
      await jest.advanceTimersByTimeAsync(250);
      await expect(store.flush()).resolves.toBeUndefined();
      expect(setItem).not.toHaveBeenCalled();

      // Once the state can be written again, it is.
      store.set({ big: undefined, count: 1 });
      await store.flush();
      expect(await onDisk()).toEqual({ count: 1 });
    });

    test('unreadable JSON on disk is replaced by the next write', async () => {
      await AsyncStorage.setItem(KEY, '{"count": 12');
      const store = createStore(DEFAULTS, { persistKey: KEY });
      await store.hydrated();
      store.set({ count: 1 });
      await store.flush();
      expect(await onDisk()).toEqual({ count: 1, target: 33, history: [] });
    });
  });
});
