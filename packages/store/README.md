# @istaqem/store

The tiny store [Istaqem](https://istaqem.com) keeps its state in, for React and React Native: module state with
listeners, read through `useSyncExternalStore`, with optional saving to AsyncStorage.

- **No provider:** a store is a module-level object. Read it in a component with `useStore`, or anywhere with
  `store.get()`.
- **Selectors:** a component re-renders only when the slice it selects changes.
- **Safe saving:** with `persistKey` the store loads from AsyncStorage when created and writes back (debounced)
  on every change. It never writes its starting state over what is on disk, and changes made before loading
  finished are replayed on the saved state.

## Install

```sh
npm install @istaqem/store @react-native-async-storage/async-storage
```

React 18 or later and AsyncStorage 2 or later are peer dependencies. AsyncStorage has to be installed even if no
store is saved.

## Use

```tsx
import { createStore, useStore } from '@istaqem/store';
import { Text } from 'react-native';

const counter = createStore({ count: 0, target: 33 }, { persistKey: 'tasbih.v1' });

export const increment = () => counter.set((s) => ({ count: s.count + 1 }));
export const reset = () => counter.set({ count: 0 });

export function Count() {
  const count = useStore(counter, (s) => s.count); // re-renders when count changes, not when target does
  return <Text>{count}</Text>;
}
```

Outside React:

```ts
counter.get(); // { count: 0, target: 33 }, or what was saved once it is loaded
const stop = counter.subscribe(() => console.log(counter.get().count));
stop();

await counter.hydrated(); // the saved state has been read
await counter.flush(); // write now, without waiting for the debounce
```

## What to know

- **`set` merges one level deep.** `set({ count: 1 })` keeps `target`; a nested object is replaced whole. Each
  change makes a new state object, so never modify the one `get()` returned.
- **Select values that are in the state.** `useStore(store, (s) => s.items)` is fine, and so is a value worked
  out from it (`(s) => s.count >= s.target`). A selector that builds a new object or array on every call
  (`(s) => [s.count, s.target]`) never compares equal, and React stops with "Maximum update depth exceeded".
- **Saving.** The whole state is stored as JSON under `persistKey`, 250 ms after the last change, so it must
  survive JSON: no Dates, Maps or functions. Call `flush()` where a write must not be lost, such as when the app
  goes to the background.
- **Loading.** The store can be read and changed at once; it holds its defaults until the saved state arrives,
  then `{ ...defaults, ...saved }`, and listeners are told. A change made in between is applied again on top of
  the saved state: a function patch (`(s) => ({ count: s.count + 1 })`) runs a second time, on the saved state,
  so it counts on from the saved count. Nothing is written before the read is done.
- **Migrating.** `merge(saved, defaults)` builds the state from what an older version saved, in place of
  `{ ...defaults, ...saved }`:

  ```ts
  const settings = createStore(defaults, {
    persistKey: 'settings.v1',
    merge: (saved, defaults) => ({ ...defaults, ...saved, alarm: { ...defaults.alarm, ...saved.alarm } }),
  });
  ```

- **Errors.** `hydrated()` and `flush()` never reject. A save that cannot be read (or a `merge` that throws)
  leaves the store on its defaults; a write that fails is dropped, and the next change is written as usual.
- **Server rendering.** `useStore` renders from the store's defaults on the server.

## Licence

MIT
