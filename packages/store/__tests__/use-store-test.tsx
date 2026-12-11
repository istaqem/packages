/**
 * useStore in a React tree (src/store.ts): the slice a component reads, and when it re-renders.
 *
 * The components are rendered with React DOM into a jsdom document made here, inside the ordinary (React Native)
 * test environment: no React test renderer is installed, and the store itself does not care which renderer
 * reads it. Any React warning (console.error) fails the test.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { JSDOM } from 'jsdom';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { createStore, useStore, type Store } from '../src';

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

const roots: Root[] = [];
/** Renders into a fresh document and gives back the text on screen. */
function render(node: ReactNode) {
  const host = new JSDOM('<!doctype html><div id="root"></div>').window.document.getElementById('root')!;
  const root = createRoot(host);
  roots.push(root);
  act(() => root.render(node));
  return {
    text: () => host.textContent,
    rerender: (next: ReactNode) => act(() => root.render(next)),
    unmount: () => {
      roots.splice(roots.indexOf(root), 1);
      act(() => root.unmount());
    },
  };
}

/** Shows one slice of a store, and counts its renders. */
function Slice<T, R>(props: { store: Store<T>; select: (s: T) => R; onRender?: () => void }) {
  props.onRender?.();
  return <span>{JSON.stringify(useStore(props.store, props.select))}</span>;
}

let errors: jest.SpiedFunction<typeof console.error>;

beforeEach(async () => {
  await AsyncStorage.clear();
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  const logged = errors.mock.calls.map((call) => String(call[0]));
  errors.mockRestore();
  expect(logged).toEqual([]);
});

describe('useStore', () => {
  test('a component shows the slice it selects, and follows it', () => {
    const store = createStore(DEFAULTS);
    const view = render(<Slice store={store} select={(s) => s.count} />);
    expect(view.text()).toBe('0');
    act(() => store.set({ count: 1 }));
    expect(view.text()).toBe('1');
    act(() => store.set((s) => ({ count: s.count + 10 })));
    expect(view.text()).toBe('11');
  });

  test('it does not re-render when another field changes, or when its slice is set to the same value', () => {
    const store = createStore(DEFAULTS);
    const onRender = jest.fn();
    const view = render(<Slice store={store} select={(s) => s.count} onRender={onRender} />);
    const first = onRender.mock.calls.length;

    act(() => store.set({ target: 99 }));
    act(() => store.set({ history: ['a'] }));
    act(() => store.set({ count: 0 }));
    act(() => store.set({}));
    expect(onRender).toHaveBeenCalledTimes(first);

    act(() => store.set({ count: 1 }));
    expect(onRender.mock.calls.length).toBeGreaterThan(first);
    expect(view.text()).toBe('1');
  });

  test('of two components, only the one whose slice changed re-renders', () => {
    const store = createStore(DEFAULTS);
    const countRenders = jest.fn();
    const targetRenders = jest.fn();
    const view = render(
      <>
        <Slice store={store} select={(s) => s.count} onRender={countRenders} />
        <Slice store={store} select={(s) => s.target} onRender={targetRenders} />
      </>,
    );
    expect(view.text()).toBe('033');
    const [counts, targets] = [countRenders.mock.calls.length, targetRenders.mock.calls.length];

    act(() => store.set({ target: 99 }));
    expect(view.text()).toBe('099');
    expect(countRenders).toHaveBeenCalledTimes(counts);
    expect(targetRenders.mock.calls.length).toBeGreaterThan(targets);
  });

  test('a selector may work a value out: the component re-renders only when the result changes', () => {
    const store = createStore(DEFAULTS);
    const onRender = jest.fn();
    const view = render(<Slice store={store} select={(s) => s.count >= s.target} onRender={onRender} />);
    expect(view.text()).toBe('false');
    const first = onRender.mock.calls.length;

    act(() => store.set({ count: 10 }));
    act(() => store.set({ count: 32 }));
    expect(onRender).toHaveBeenCalledTimes(first);

    act(() => store.set({ count: 33 }));
    expect(view.text()).toBe('true');
  });

  test('an object or a list of the state can be selected as it is: it only changes when it is replaced', () => {
    const store = createStore(DEFAULTS);
    const onRender = jest.fn();
    const view = render(<Slice store={store} select={(s) => s.history} onRender={onRender} />);
    expect(view.text()).toBe('[]');
    const first = onRender.mock.calls.length;

    act(() => store.set({ count: 5 }));
    expect(onRender).toHaveBeenCalledTimes(first);

    act(() => store.set((s) => ({ history: ['today', ...s.history] })));
    expect(view.text()).toBe('["today"]');
  });

  test('a new selector on a later render reads the new slice', () => {
    const store = createStore({ ...DEFAULTS, count: 7 });
    const view = render(<Slice store={store} select={(s) => s.count} />);
    expect(view.text()).toBe('7');
    view.rerender(<Slice store={store} select={(s) => s.target} />);
    expect(view.text()).toBe('33');
    act(() => store.set({ target: 99 }));
    expect(view.text()).toBe('99');
  });

  test('two stores: a component follows the one it was given', () => {
    const a = createStore(DEFAULTS);
    const b = createStore(DEFAULTS);
    const view = render(<Slice store={a} select={(s) => s.count} />);
    act(() => b.set({ count: 5 }));
    expect(view.text()).toBe('0');
    act(() => a.set({ count: 3 }));
    expect(view.text()).toBe('3');
  });

  test('once unmounted, a component no longer listens', () => {
    const store = createStore(DEFAULTS);
    // Count the listeners the store holds, through its own subscribe.
    let listening = 0;
    const subscribe = store.subscribe;
    const counted: Store<Tasbih> = {
      ...store,
      subscribe: (listener) => {
        listening++;
        const stop = subscribe(listener);
        return () => {
          listening--;
          stop();
        };
      },
    };
    const onRender = jest.fn();
    const view = render(<Slice store={counted} select={(s) => s.count} onRender={onRender} />);
    expect(listening).toBe(1);

    view.unmount();
    expect(listening).toBe(0);
    const renders = onRender.mock.calls.length;
    store.set({ count: 1 });
    expect(onRender).toHaveBeenCalledTimes(renders);
  });

  test('a change made outside React, from a timer or a callback, reaches the screen', async () => {
    const store = createStore(DEFAULTS);
    const view = render(<Slice store={store} select={(s) => s.count} />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1));
      store.set({ count: 4 });
    });
    expect(view.text()).toBe('4');
  });
});

describe('useStore with a saved state', () => {
  test('the component shows the default first, then what was saved', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const view = render(<Slice store={store} select={(s) => s.count} />);
    expect(view.text()).toBe('0');
    await act(() => store.hydrated());
    expect(view.text()).toBe('12');
  });

  test('a tap before the saved state arrived shows at once, and counts on from the saved count after', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const view = render(<Slice store={store} select={(s) => s.count} />);
    act(() => store.set((s) => ({ count: s.count + 1 })));
    expect(view.text()).toBe('1');
    await act(() => store.hydrated());
    expect(view.text()).toBe('13');
    await act(() => store.flush());
    expect(JSON.parse((await AsyncStorage.getItem(KEY))!)).toEqual({ count: 13, target: 33, history: [] });
  });

  test('a component whose slice the saved state does not change is not rendered again', async () => {
    await AsyncStorage.setItem(KEY, JSON.stringify({ count: 12 }));
    const store = createStore(DEFAULTS, { persistKey: KEY });
    const onRender = jest.fn();
    render(<Slice store={store} select={(s) => s.target} onRender={onRender} />);
    const first = onRender.mock.calls.length;
    await act(() => store.hydrated());
    expect(onRender).toHaveBeenCalledTimes(first);
  });
});

describe('useStore on a server render', () => {
  test('the slice comes from the defaults, whatever the store holds by then', () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 41 });
    expect(renderToString(<Slice store={store} select={(s) => s.count} />)).toBe('<span>0</span>');
    expect(renderToString(<Slice store={store} select={(s) => s.target} />)).toBe('<span>33</span>');
  });
});

describe('a selector that builds a new value on every call', () => {
  test('React cannot tell that nothing changed, and gives up with an error', () => {
    const store = createStore(DEFAULTS);
    const host = new JSDOM('<!doctype html><div id="root"></div>').window.document.getElementById('root')!;
    const root = createRoot(host);
    // A fresh array each time: never equal to the one before.
    const broken = <Slice store={store} select={(s) => [s.count, s.target]} />;
    expect(() => act(() => root.render(broken))).toThrow(/Maximum update depth exceeded/);
    expect(errors.mock.calls.map((call) => String(call[0])).join('\n')).toMatch(/getSnapshot should be cached/);
    errors.mockClear();
  });
});
