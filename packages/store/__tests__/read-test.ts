/**
 * Reading a store outside React: watch (src/watch.ts), createDerived (src/derived.ts) and shallowEqual
 * (src/equality.ts), and the test helper createTestStore (src/testing.ts).
 */
import { createDerived, createStore, createTestStore, shallowEqual, watch } from '../src';

describe('shallowEqual', () => {
  test('the same value, and the special numbers, are equal', () => {
    const list = [1];
    expect(shallowEqual(list, list)).toBe(true);
    expect(shallowEqual(1, 1)).toBe(true);
    expect(shallowEqual('a', 'a')).toBe(true);
    expect(shallowEqual(NaN, NaN)).toBe(true);
    expect(shallowEqual(null, null)).toBe(true);
    expect(shallowEqual(undefined, undefined)).toBe(true);
  });

  test('two arrays with the same items, in the same order', () => {
    expect(shallowEqual([1, 2], [1, 2])).toBe(true);
    expect(shallowEqual([], [])).toBe(true);
    expect(shallowEqual([1, 2], [2, 1])).toBe(false);
    expect(shallowEqual([1, 2], [1, 2, 3])).toBe(false);
    expect(shallowEqual([1, 2, 3], [1, 2])).toBe(false);
  });

  test('two plain objects with the same fields', () => {
    expect(shallowEqual({ count: 1, target: 33 }, { count: 1, target: 33 })).toBe(true);
    expect(shallowEqual({ count: 1, target: 33 }, { target: 33, count: 1 })).toBe(true);
    expect(shallowEqual({}, {})).toBe(true);
    expect(shallowEqual(Object.create(null), {})).toBe(true);
    expect(shallowEqual({ count: 1 }, { count: 2 })).toBe(false);
    expect(shallowEqual({ count: 1 }, { count: 1, target: 33 })).toBe(false);
    expect(shallowEqual({ count: 1, target: 33 }, { count: 1 })).toBe(false);
    // The same number of fields, under other names.
    expect(shallowEqual({ a: undefined }, { b: undefined })).toBe(false);
  });

  test('it looks one level deep only', () => {
    const inner = [1];
    expect(shallowEqual({ list: inner }, { list: inner })).toBe(true);
    expect(shallowEqual({ list: [1] }, { list: [1] })).toBe(false);
    expect(shallowEqual([[1]], [[1]])).toBe(false);
  });

  test('values of different kinds are never equal', () => {
    expect(shallowEqual(1, '1')).toBe(false);
    expect(shallowEqual(0, -0)).toBe(false);
    expect(shallowEqual(null, {})).toBe(false);
    expect(shallowEqual({}, null)).toBe(false);
    expect(shallowEqual(undefined, {})).toBe(false);
    expect(shallowEqual({}, 'a')).toBe(false);
    expect(shallowEqual([], {})).toBe(false);
    expect(shallowEqual({}, [])).toBe(false);
  });

  test('Dates, Maps and Sets are compared by identity', () => {
    const date = new Date(0);
    expect(shallowEqual(date, date)).toBe(true);
    expect(shallowEqual(new Date(0), new Date(0))).toBe(false);
    expect(shallowEqual(new Map(), new Map())).toBe(false);
    expect(shallowEqual(new Set([1]), new Set([1]))).toBe(false);
    expect(shallowEqual({}, new Date(0))).toBe(false);
  });
});

describe('watch', () => {
  const DEFAULTS = { page: 1, reminderHour: 20, reminderMinute: 0 };

  test('the listener is called when the selected value changes, with the new value and the one before', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    watch(store, (s) => s.reminderHour, heard);
    store.set({ reminderHour: 21 });
    store.set({ reminderHour: 22 });
    expect(heard.mock.calls).toEqual([
      [21, 20],
      [22, 21],
    ]);
  });

  test('it is not called at the start, for another field, or for the same value set again', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    watch(store, (s) => s.reminderHour, heard);
    store.set({ page: 2 });
    store.set({ reminderHour: 20 });
    store.set({});
    expect(heard).not.toHaveBeenCalled();
  });

  test('the function it returns stops it', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    const stop = watch(store, (s) => s.page, heard);
    store.set({ page: 2 });
    stop();
    store.set({ page: 3 });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('several fields as one string', () => {
    const store = createStore(DEFAULTS);
    const heard = jest.fn();
    watch(store, (s) => `${s.reminderHour}|${s.reminderMinute}`, heard);
    store.set({ page: 2 });
    store.set({ reminderMinute: 30 });
    expect(heard.mock.calls).toEqual([['20|30', '20|0']]);
  });

  test('a selector that builds an array fires on every set, unless equal says how to compare', () => {
    const store = createStore(DEFAULTS);
    const [always, whenChanged] = [jest.fn(), jest.fn()];
    watch(store, (s) => [s.reminderHour, s.reminderMinute], always);
    watch(store, (s) => [s.reminderHour, s.reminderMinute], whenChanged, { equal: shallowEqual });
    store.set({ page: 2 });
    expect(always).toHaveBeenCalledTimes(1);
    expect(whenChanged).not.toHaveBeenCalled();
    store.set({ reminderMinute: 30 });
    expect(whenChanged.mock.calls).toEqual([
      [
        [20, 30],
        [20, 0],
      ],
    ]);
  });

  test('watching a saved store before it has loaded: the saved state arriving counts as a change', async () => {
    const early = createTestStore(DEFAULTS, { saved: { reminderHour: 5 } });
    const heardEarly = jest.fn();
    watch(early.store, (s) => s.reminderHour, heardEarly);
    await early.store.hydrated();
    expect(heardEarly.mock.calls).toEqual([[5, 20]]);

    const late = createTestStore(DEFAULTS, { saved: { reminderHour: 5 } });
    await late.store.hydrated();
    const heardLate = jest.fn();
    watch(late.store, (s) => s.reminderHour, heardLate);
    expect(heardLate).not.toHaveBeenCalled();
  });

  test('it watches a derived value too', () => {
    const store = createStore(DEFAULTS);
    const late = createDerived([store], (s) => s.reminderHour >= 21);
    const heard = jest.fn();
    watch(late, (isLate) => isLate, heard);
    store.set({ reminderHour: 20 });
    store.set({ reminderHour: 22 });
    store.set({ reminderHour: 23 });
    expect(heard.mock.calls).toEqual([[true, false]]);
  });

  test('the example in its documentation', () => {
    const lines: string[] = [];
    const khatma = createStore({ page: 1, reminderHour: 20 });
    const stop = watch(
      khatma,
      (s) => s.reminderHour,
      (hour, before) => lines.push(`reminder moved from ${before} to ${hour}`),
    );
    khatma.set({ page: 2 });
    khatma.set({ reminderHour: 21 });
    stop();
    expect(lines).toEqual(['reminder moved from 20 to 21']);
  });
});

describe('createDerived', () => {
  const makeStores = () => ({
    cart: createStore({ gold: 85, silver: 0, note: '' }),
    prices: createStore({ gold: 100, silver: 1 }),
  });
  type Stores = ReturnType<typeof makeStores>;
  const total = ({ cart, prices }: Stores, compute = jest.fn()) =>
    createDerived([cart, prices], (c, p) => {
      compute();
      return c.gold * p.gold + c.silver * p.silver;
    });

  test('the value is worked out from the stores, and follows them', () => {
    const stores = makeStores();
    const sum = total(stores);
    expect(sum.get()).toBe(8500);
    stores.prices.set({ gold: 110 });
    expect(sum.get()).toBe(9350);
    stores.cart.set({ silver: 600 });
    expect(sum.get()).toBe(9950);
  });

  test('its defaults are worked out from the stores’ defaults, whatever they hold by then', () => {
    const stores = makeStores();
    stores.prices.set({ gold: 110 });
    const sum = total(stores);
    expect(sum.defaults).toBe(8500);
    expect(sum.get()).toBe(9350);
  });

  test('compute runs once per change of a source, however often the value is read', () => {
    const stores = makeStores();
    const compute = jest.fn();
    const sum = total(stores, compute);
    compute.mockClear(); // the one for the defaults
    sum.get();
    sum.get();
    sum.get();
    expect(compute).toHaveBeenCalledTimes(1);
    stores.cart.set({ gold: 90 });
    sum.get();
    sum.get();
    expect(compute).toHaveBeenCalledTimes(2);
  });

  test('nothing is computed while nobody reads or listens', () => {
    const stores = makeStores();
    const compute = jest.fn();
    total(stores, compute);
    compute.mockClear();
    stores.cart.set({ gold: 1 });
    stores.cart.set({ gold: 2 });
    expect(compute).not.toHaveBeenCalled();
  });

  test('listeners are told when the value changes, and only then', () => {
    const stores = makeStores();
    const sum = total(stores);
    const heard = jest.fn();
    sum.subscribe(heard);
    stores.cart.set({ note: 'for Ramadan' });
    stores.cart.set({ gold: 85 });
    expect(heard).not.toHaveBeenCalled();
    stores.cart.set({ gold: 90 });
    expect(heard).toHaveBeenCalledTimes(1);
    stores.prices.set({ gold: 120 });
    expect(heard).toHaveBeenCalledTimes(2);
    expect(sum.get()).toBe(10800);
  });

  test('a listener is told even if somebody read the new value first', () => {
    const stores = makeStores();
    const sum = total(stores);
    // Subscribed to the source before the derived value is, so it runs first on a change.
    const seen: number[] = [];
    stores.cart.subscribe(() => seen.push(sum.get()));
    const heard = jest.fn();
    sum.subscribe(heard);
    stores.cart.set({ gold: 90 });
    expect(seen).toEqual([9000]);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('a listener that joins later hears the changes from then on', () => {
    const stores = makeStores();
    const sum = total(stores);
    const [first, second] = [jest.fn(), jest.fn()];
    sum.subscribe(first);
    stores.cart.set({ gold: 90 });
    sum.subscribe(second);
    stores.cart.set({ gold: 95 });
    expect(first).toHaveBeenCalledTimes(2);
    expect(second).toHaveBeenCalledTimes(1);
  });

  test('the sources are listened to only while somebody listens, and stopping twice is harmless', () => {
    const stores = makeStores();
    const subscribe = jest.spyOn(stores.cart, 'subscribe');
    const compute = jest.fn();
    const sum = total(stores, compute);
    expect(subscribe).not.toHaveBeenCalled();
    const stopA = sum.subscribe(() => {});
    const stopB = sum.subscribe(() => {});
    expect(subscribe).toHaveBeenCalledTimes(1);
    stopA();
    compute.mockClear();
    stores.cart.set({ gold: 1 });
    expect(compute).toHaveBeenCalledTimes(1); // still followed for B
    stopB();
    stopB();
    compute.mockClear();
    stores.cart.set({ gold: 2 });
    expect(compute).not.toHaveBeenCalled();
    // Listening again starts from the value of that moment.
    const heard = jest.fn();
    sum.subscribe(heard);
    expect(subscribe).toHaveBeenCalledTimes(2);
    stores.cart.set({ gold: 2 });
    expect(heard).not.toHaveBeenCalled();
    stores.cart.set({ gold: 3 });
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('a computed array is a new one each time, unless equal says how to compare', () => {
    const { cart } = makeStores();
    const plain = createDerived([cart], (c) => [c.gold, c.silver]);
    const kept = createDerived([cart], (c) => [c.gold, c.silver], { equal: shallowEqual });
    const [plainHeard, keptHeard] = [jest.fn(), jest.fn()];
    plain.subscribe(plainHeard);
    kept.subscribe(keptHeard);
    const [plainBefore, keptBefore] = [plain.get(), kept.get()];
    cart.set({ note: 'x' });
    expect(plain.get()).not.toBe(plainBefore);
    expect(plainHeard).toHaveBeenCalledTimes(1);
    expect(kept.get()).toBe(keptBefore);
    expect(keptHeard).not.toHaveBeenCalled();
    cart.set({ silver: 600 });
    expect(kept.get()).toEqual([85, 600]);
    expect(keptHeard).toHaveBeenCalledTimes(1);
  });

  test('with equal, a first value equal to the defaults is the defaults object itself', () => {
    const { cart } = makeStores();
    const kept = createDerived([cart], (c) => [c.gold], { equal: shallowEqual });
    expect(kept.get()).toBe(kept.defaults);
  });

  test('a derived value can be worked out from another one', () => {
    const stores = makeStores();
    const sum = total(stores);
    const due = createDerived([sum], (value) => value * 0.025);
    const heard = jest.fn();
    due.subscribe(heard);
    expect(due.get()).toBe(212.5);
    stores.prices.set({ gold: 200 });
    expect(due.get()).toBe(425);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  test('a batch on a source is one telling', () => {
    const stores = makeStores();
    const sum = total(stores);
    const heard = jest.fn();
    sum.subscribe(heard);
    stores.cart.batch(() => {
      stores.cart.set({ gold: 1 });
      stores.cart.set({ gold: 2 });
    });
    expect(heard).toHaveBeenCalledTimes(1);
    expect(sum.get()).toBe(200);
  });

  test('with no sources it is a constant', () => {
    const constant = createDerived([], () => 7);
    const stop = constant.subscribe(() => {});
    expect(constant.get()).toBe(7);
    expect(constant.defaults).toBe(7);
    stop();
  });
});

describe('createTestStore', () => {
  const DEFAULTS = { count: 0, target: 33 };

  test('nothing saved: the store holds its defaults, and the disk is empty until the store writes', async () => {
    const { store, storage, key, saved } = createTestStore(DEFAULTS);
    expect(key).toBe('test');
    await store.hydrated();
    expect(store.get()).toBe(DEFAULTS);
    expect(storage.getItem(key)).toBeNull();
    store.set({ count: 1 });
    expect(await saved()).toEqual({ count: 1, target: 33 });
    expect(storage.keys()).toEqual(['test']);
  });

  test('saved() writes first, so it gives what the store saves, also when nothing was changed', async () => {
    const { saved } = createTestStore(DEFAULTS);
    expect(await saved()).toEqual({ count: 0, target: 33 });
  });

  test('a state that JSON cannot hold is not written: saved() gives undefined', async () => {
    const { store, saved } = createTestStore<{ big: unknown }>({ big: 0 });
    store.set({ big: BigInt(1) });
    expect(await saved()).toBeUndefined();
  });

  test('what is given as saved is loaded like a real save', async () => {
    const { store, saved } = createTestStore(DEFAULTS, { saved: { count: 7 } });
    expect(store.get().count).toBe(0);
    await store.hydrated();
    expect(store.get()).toEqual({ count: 7, target: 33 });
    store.set({ count: 8 });
    expect(await saved()).toEqual({ count: 8, target: 33 });
  });

  test('it takes the options of createStore: its own key, merge, version and migrate, persist', async () => {
    const { store, storage, key, saved } = createTestStore(DEFAULTS, {
      persistKey: 'tasbih.v2',
      saved: { total: 5 },
      version: 2,
      migrate: (old) => ({ count: old.total as number }),
      merge: (fields, defaults) => ({ ...defaults, ...fields, target: 99 }),
      persist: ['count'],
    });
    expect(key).toBe('tasbih.v2');
    await store.hydrated();
    expect(store.get()).toEqual({ count: 5, target: 99 });
    store.set({ count: 6 });
    expect(await saved()).toEqual({ count: 6, __version: 2 });
    expect(storage.getItem('tasbih.v2')).toBe('{"count":6,"__version":2}');
  });

  test('a second store on the same storage loads what the first one wrote', async () => {
    const first = createTestStore(DEFAULTS);
    first.store.set({ count: 12 });
    await first.saved();
    const reopened = createStore(DEFAULTS, { persistKey: first.key, storage: first.storage });
    await reopened.hydrated();
    expect(reopened.get()).toEqual({ count: 12, target: 33 });
  });
});
