# @istaqem/store

The small state library [Istaqem](https://istaqem.com) keeps its state in, for React and React Native. A store is
a plain object made by `createStore`: it holds a state, changes it with `set`, tells its listeners, and can keep
itself on disk between runs.

- **No provider:** create a store in a module, read it in a component with `useStore`, or anywhere with
  `store.get()`.
- **Selectors:** a component re-renders only when the slice it selects changes; `shallowEqual` for slices that
  are arrays or objects.
- **Derived values:** `createDerived` works a value out from one or more stores and keeps it up to date.
- **Outside React:** `watch` calls you when one part of the state changes.
- **Saving that does not lose data:** with `persistKey` the store loads when created and writes back (debounced)
  on every change. It never writes its starting state over what is on disk, and changes made before loading
  finished are replayed on the saved state. Versions and `migrate` convert what an older release saved.
- **Any storage:** AsyncStorage, the browser's `localStorage`, memory, or two functions of your own.
- **Testable:** `createTestStore` gives a store over a memory storage, with no mock and no fake timer.

## Install

```sh
npm install @istaqem/store
```

React 18 or later is a peer dependency. To save state in a React Native app, also install
`@react-native-async-storage/async-storage` (2 or later); it is optional, and a website or a server needs nothing
else.

## Use

```tsx
import { createStore, useStore } from '@istaqem/store';
import { Text } from 'react-native';

const counter = createStore({ count: 0, target: 33 }, { persistKey: 'tasbih.v1' });

export const increment = () => counter.set((s) => ({ count: s.count + 1 }));
export const reset = () => counter.reset();

export function Count() {
  const count = useStore(counter, (s) => s.count); // re-renders when count changes, not when target does
  return <Text>{count}</Text>;
}
```

Outside React:

```ts
import { watch } from '@istaqem/store';

counter.get(); // { count: 0, target: 33 }, or what was saved once it is loaded
const stop = watch(
  counter,
  (s) => s.count,
  (count) => console.log(count),
);
stop();

await counter.hydrated(); // the saved state has been read
await counter.flush(); // write now, without waiting for the debounce
```

## What is inside

| Group   | Names                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Stores  | `createStore` → `get`, `set`, `reset`, `batch`, `subscribe`, `defaults`                                                                                                                                 |
| Loading | `store.hydrated()`, `store.isHydrated()`, `store.flush()`, `useHydrated`                                                                                                                                |
| Reading | `useStore`, `watch`, `createDerived`, `shallowEqual`                                                                                                                                                    |
| Storage | `createAsyncStorage`, `createWebStorage`, `createMemoryStorage`, `defaultStorage`                                                                                                                       |
| Testing | `createTestStore`                                                                                                                                                                                       |
| Types   | `Store`, `Readable`, `StoreOptions`, `StorePatch`, `StoreStorage`, `MemoryStorage`, `AsyncStorageLike`, `WebStorageArea`, `WatchOptions`, `DerivedOptions`, `StatesOf`, `TestStore`, `TestStoreOptions` |

The guides in [`guides/`](./guides) go further: [getting started](./guides/getting-started.md), the
[function guide](./guides/choosing-a-function.md), [saving and migrating](./guides/saving.md),
[testing your stores](./guides/testing.md) and [how the Istaqem app uses it](./guides/in-the-app.md).

## What to know

- **`set` merges one level deep.** `set({ count: 1 })` keeps `target`; a nested object is replaced whole. Each
  change makes a new state object, so never modify the one `get()` returned.
- **`reset()` puts the defaults back**, the very object the store was created with, and saves them.
- **Select values that are in the state.** `useStore(store, (s) => s.items)` is fine, and so is a value worked
  out from it (`(s) => s.count >= s.target`). A selector that builds a new object or array on every call
  (`(s) => [s.count, s.target]`) never compares equal, and React stops with "Maximum update depth exceeded":
  pass `shallowEqual` as the third argument.
- **Saving.** The state is stored as JSON under `persistKey`, 250 ms after the last change (`writeDelay`), so it
  must survive JSON: no Dates, Maps or functions. `persist: ['field']` saves some fields only. Call `flush()`
  where a write must not be lost, such as when the app goes to the background.
- **Loading.** The store can be read and changed at once; it holds its defaults until the saved state arrives,
  then `{ ...defaults, ...saved }`, and listeners are told. A change made in between is applied again on top of
  the saved state: a function patch (`(s) => ({ count: s.count + 1 })`) runs a second time, on the saved state,
  so it counts on from the saved count. Nothing is written before the read is done.
- **Migrating.** `merge(saved, defaults)` builds the state from what was saved, in place of
  `{ ...defaults, ...saved }`. With `version`, a save that carries another number first goes through
  `migrate(saved, version)`:

  ```ts
  const settings = createStore(defaults, {
    persistKey: 'settings.v1',
    version: 2,
    migrate: (saved, version) => (version < 2 ? { ...saved, language: saved.lang as string } : saved),
    merge: (saved, defaults) => ({ ...defaults, ...saved, alarm: { ...defaults.alarm, ...saved.alarm } }),
  });
  ```

- **Where it saves.** Give `storage` to choose. Left out: AsyncStorage if it is installed, else the browser's
  `localStorage`, else memory.
- **Errors.** `hydrated()` and `flush()` never reject. A save that cannot be read (or a `merge` or `migrate` that
  throws) leaves the store on its defaults; a write that fails is dropped, and the next change is written as
  usual.
- **Server rendering.** `useStore` renders from the store's defaults on the server, and `useHydrated` is `false`.

## Licence

MIT
