# Testing your stores

A store is plain JavaScript, so most tests need nothing special. This guide shows the three cases: code that
uses a store, a store's loading and migrating, and a component.

## Code that reads and changes a store

Create the store in the test and call your functions. No storage is involved without a `persistKey`:

```ts
import { createStore } from '@istaqem/store';

test('reaching the target restarts the count', () => {
  const store = createStore({ count: 32, target: 33, rounds: 0 });
  const tap = () => store.set((s) => (s.count + 1 >= s.target ? { count: 0, rounds: s.rounds + 1 } : { count: s.count + 1 }));
  tap();
  expect(store.get()).toEqual({ count: 0, target: 33, rounds: 1 });
});
```

If the store is created at the top of a module, write the module so that the test can start clean: export a
function that calls `store.reset()`, or build the store in a `create…` function of your own and call it per
test.

## Loading, merging and migrating

`createTestStore` makes a saved store over a memory storage. `saved` is what is on disk when the store is
created, as an older release would have left it:

```ts
import { createTestStore } from '@istaqem/store';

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
```

- `await store.hydrated()` before looking at the loaded state: the store loads like a real one, and holds its
  defaults until then.
- `await saved()` writes the state now and gives what is on disk, parsed. There is no timer to advance.
- Keep the options (`merge`, `migrate`, `version`, `persist`) in a constant that both the app's store and the
  test use, so the test runs the real ones.

To act out the app being closed and opened again, create a second store on the same storage:

```ts
import { createStore, createTestStore } from '@istaqem/store';

test('the count is still there after a restart', async () => {
  const first = createTestStore({ count: 0 });
  first.store.set({ count: 12 });
  await first.saved();

  const reopened = createStore({ count: 0 }, { persistKey: first.key, storage: first.storage });
  await reopened.hydrated();
  expect(reopened.get().count).toBe(12);
});
```

## A storage that misbehaves

A storage is two functions, so a failing one is easy to write. The store never throws because of it:

```ts
import { createStore, type StoreStorage } from '@istaqem/store';

test('a disk that cannot be read leaves the defaults', async () => {
  const broken: StoreStorage = {
    getItem: () => Promise.reject(new Error('disk')),
    setItem: () => {},
  };
  const store = createStore({ count: 0 }, { persistKey: 'k', storage: broken });
  await store.hydrated();
  expect(store.get()).toEqual({ count: 0 });
});
```

## Components

Render the component with your usual test renderer and change the store inside `act`:

```tsx
import { act, render, screen } from '@testing-library/react-native';

test('the count on screen follows the store', () => {
  render(<Count />);
  act(() => counter.set({ count: 5 }));
  expect(screen.getByText('5')).toBeTruthy();
});
```

## With the AsyncStorage mock

Stores that take no `storage` use AsyncStorage. Under Jest, its official mock works:

```js
// jest.setup.js
jest.mock('@react-native-async-storage/async-storage', () => require('@react-native-async-storage/async-storage/jest/async-storage-mock'));
```

A module-level store then reads from the mock when its module is first imported. Call `await store.hydrated()`
in the test before relying on what it holds, and `await store.flush()` before reading the mock.
