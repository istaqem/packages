/**
 * The hooks beyond a plain selector (src/react.ts): useStore with the whole state, with an equality function and
 * on a derived value, and useHydrated. Rendered with React DOM into a jsdom document, as in use-store-test.tsx;
 * any React warning (console.error) fails the test.
 */
import { JSDOM } from 'jsdom';
import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import {
  createDerived,
  createStore,
  createTestStore,
  shallowEqual,
  useHydrated,
  useStore,
  type Readable,
  type Store,
  type StoreStorage,
} from '../src';

interface Tasbih {
  count: number;
  target: number;
  history: string[];
}
const DEFAULTS: Tasbih = { count: 0, target: 33, history: [] };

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

/** Shows the whole value of a store or a derived value, and counts its renders. */
function Whole<T>(props: { store: Readable<T>; onRender?: () => void }) {
  props.onRender?.();
  return <span>{JSON.stringify(useStore(props.store))}</span>;
}

/** Shows a slice compared with `equal`, and counts its renders. */
function Slice<T, R>(props: { store: Readable<T>; select: (s: T) => R; equal?: (a: R, b: R) => boolean; onRender?: (slice: R) => void }) {
  const slice = useStore(props.store, props.select, props.equal);
  props.onRender?.(slice);
  return <span>{JSON.stringify(slice)}</span>;
}

/** Shows whether a store has loaded. */
function Ready<T>(props: { store: Store<T>; onRender?: () => void }) {
  props.onRender?.();
  return <span>{useHydrated(props.store) ? 'ready' : 'loading'}</span>;
}

let errors: jest.SpiedFunction<typeof console.error>;

beforeEach(() => {
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  const logged = errors.mock.calls.map((call) => String(call[0]));
  errors.mockRestore();
  expect(logged).toEqual([]);
});

describe('useStore without a selector', () => {
  test('it gives the whole state, and re-renders on every change that makes a new state', () => {
    const store = createStore(DEFAULTS);
    const onRender = jest.fn();
    const view = render(<Whole store={store} onRender={onRender} />);
    expect(view.text()).toBe('{"count":0,"target":33,"history":[]}');
    const first = onRender.mock.calls.length;
    act(() => store.set({ count: 1 }));
    expect(view.text()).toBe('{"count":1,"target":33,"history":[]}');
    expect(onRender.mock.calls.length).toBeGreaterThan(first);
  });

  test('on a server it gives the defaults', () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 41 });
    expect(renderToString(<Whole store={store} />)).toBe('<span>{&quot;count&quot;:0,&quot;target&quot;:33,&quot;history&quot;:[]}</span>');
  });
});

describe('useStore with an equality function', () => {
  const pair = (s: Tasbih) => [s.count, s.target];

  test('a selector that builds a new array renders, and re-renders only when the array’s items change', () => {
    const store = createStore(DEFAULTS);
    const onRender = jest.fn();
    const view = render(<Slice store={store} select={pair} equal={shallowEqual} onRender={onRender} />);
    expect(view.text()).toBe('[0,33]');
    const first = onRender.mock.calls.length;

    act(() => store.set({ history: ['a'] }));
    act(() => store.set({ count: 0 }));
    expect(onRender).toHaveBeenCalledTimes(first);

    act(() => store.set({ count: 1 }));
    expect(view.text()).toBe('[1,33]');
    expect(onRender.mock.calls.length).toBeGreaterThan(first);
  });

  test('an equal slice is the same object as the one before, across renders', () => {
    const store = createStore(DEFAULTS);
    const slices: number[][] = [];
    const onRender = (slice: number[]) => slices.push(slice);
    const view = render(<Slice store={store} select={pair} equal={shallowEqual} onRender={onRender} />);
    view.rerender(<Slice store={store} select={pair} equal={shallowEqual} onRender={onRender} />);
    act(() => store.set({ history: ['a'] }));
    view.rerender(<Slice store={store} select={pair} equal={shallowEqual} onRender={onRender} />);
    expect(slices.length).toBeGreaterThan(1);
    expect(new Set(slices).size).toBe(1);
  });

  test('a selector written inline works too', () => {
    const store = createStore(DEFAULTS);
    const view = render(<Slice store={store} select={(s) => ({ left: s.target - s.count })} equal={shallowEqual} />);
    expect(view.text()).toBe('{"left":33}');
    act(() => store.set({ count: 3 }));
    expect(view.text()).toBe('{"left":30}');
    view.rerender(<Slice store={store} select={(s) => ({ left: s.target - s.count })} equal={shallowEqual} />);
    expect(view.text()).toBe('{"left":30}');
  });

  test('an equality of one’s own decides what counts as a change', () => {
    const store = createStore(DEFAULTS);
    const sameTen = (a: number, b: number) => Math.floor(a / 10) === Math.floor(b / 10);
    const view = render(<Slice store={store} select={(s: Tasbih) => s.count} equal={sameTen} />);
    act(() => store.set({ count: 9 }));
    expect(view.text()).toBe('0');
    act(() => store.set({ count: 10 }));
    expect(view.text()).toBe('10');
  });

  test('on a server the slice comes from the defaults', () => {
    const store = createStore(DEFAULTS);
    store.set({ count: 41 });
    expect(renderToString(<Slice store={store} select={pair} equal={shallowEqual} />)).toBe('<span>[0,33]</span>');
  });

  test('a selector still sees what it reads outside the store, on the next render', () => {
    const store = createStore(DEFAULTS);
    const outside = { step: 1 };
    const select = (s: Tasbih) => s.count * outside.step;
    const view = render(<Slice store={store} select={select} />);
    act(() => store.set({ count: 2 }));
    expect(view.text()).toBe('2');
    outside.step = 10;
    view.rerender(<Slice store={store} select={select} />);
    expect(view.text()).toBe('20');
  });
});

describe('useStore on a derived value', () => {
  test('the component follows the value, and re-renders only when it changes', () => {
    const cart = createStore({ gold: 85, note: '' });
    const prices = createStore({ gold: 100 });
    const total = createDerived([cart, prices], (c, p) => c.gold * p.gold);
    const onRender = jest.fn();
    const view = render(<Whole store={total} onRender={onRender} />);
    expect(view.text()).toBe('8500');
    const first = onRender.mock.calls.length;
    act(() => cart.set({ note: 'x' }));
    expect(onRender).toHaveBeenCalledTimes(first);
    act(() => prices.set({ gold: 110 }));
    expect(view.text()).toBe('9350');
  });

  test('a selector picks out of it, and unmounting stops listening to the sources', () => {
    const cart = createStore({ gold: 85 });
    const subscribe = jest.spyOn(cart, 'subscribe');
    const summary = createDerived([cart], (c) => ({ grams: c.gold, due: c.gold >= 85 }));
    const view = render(<Slice store={summary} select={(s) => s.due} />);
    expect(view.text()).toBe('true');
    act(() => cart.set({ gold: 10 }));
    expect(view.text()).toBe('false');
    expect(subscribe).toHaveBeenCalledTimes(1);
    view.unmount();
    // Nobody listens any more, so the derived value let go of its source: a new listener makes it subscribe again.
    summary.subscribe(() => {})();
    expect(subscribe).toHaveBeenCalledTimes(2);
  });

  test('on a server it gives the value worked out from the defaults', () => {
    const cart = createStore({ gold: 85 });
    const total = createDerived([cart], (c) => c.gold * 2);
    cart.set({ gold: 1 });
    expect(renderToString(<Whole store={total} />)).toBe('<span>170</span>');
  });
});

describe('useHydrated', () => {
  /** A storage whose read waits until `release` is called. */
  function slowStorage(saved: unknown) {
    let release = () => {};
    const storage: StoreStorage = {
      getItem: () =>
        new Promise<string | null>((resolve) => {
          release = () => resolve(saved === undefined ? null : JSON.stringify(saved));
        }),
      setItem: () => {},
    };
    return { storage, release: () => release() };
  }

  test('a store in memory is ready at once', () => {
    expect(render(<Ready store={createStore(DEFAULTS)} />).text()).toBe('ready');
  });

  test('a saved store is loading until its saved state has been read, then ready', async () => {
    const { storage, release } = slowStorage({ count: 7 });
    const store = createStore(DEFAULTS, { persistKey: 'k', storage });
    const view = render(
      <>
        <Ready store={store} />
        <Slice store={store} select={(s) => s.count} />
      </>,
    );
    expect(view.text()).toBe('loading0');
    await act(async () => release());
    expect(view.text()).toBe('ready7');
  });

  test('it turns ready when there was nothing saved, without the store telling its listeners', async () => {
    const { storage, release } = slowStorage(undefined);
    const store = createStore(DEFAULTS, { persistKey: 'k', storage });
    const heard = jest.fn();
    store.subscribe(heard);
    const view = render(<Ready store={store} />);
    expect(view.text()).toBe('loading');
    await act(async () => release());
    expect(view.text()).toBe('ready');
    expect(heard).not.toHaveBeenCalled();
  });

  test('a component mounted after loading is ready from its first render', async () => {
    const { store } = createTestStore(DEFAULTS, { saved: { count: 7 } });
    await store.hydrated();
    const onRender = jest.fn();
    const view = render(<Ready store={store} onRender={onRender} />);
    expect(view.text()).toBe('ready');
    expect(onRender).toHaveBeenCalledTimes(1);
  });

  test('a component unmounted before the load ends is left alone', async () => {
    const { storage, release } = slowStorage({ count: 7 });
    const store = createStore(DEFAULTS, { persistKey: 'k', storage });
    const onRender = jest.fn();
    const view = render(<Ready store={store} onRender={onRender} />);
    view.unmount();
    const renders = onRender.mock.calls.length;
    await act(async () => release());
    expect(onRender).toHaveBeenCalledTimes(renders);
    expect(store.isHydrated()).toBe(true);
  });

  test('on a server it is false, also for a store in memory', () => {
    expect(renderToString(<Ready store={createStore(DEFAULTS)} />)).toBe('<span>loading</span>');
  });

  test('given another store, it follows that one', async () => {
    const { storage, release } = slowStorage({ count: 7 });
    const saved = createStore(DEFAULTS, { persistKey: 'k', storage });
    const view = render(<Ready store={saved} />);
    expect(view.text()).toBe('loading');
    view.rerender(<Ready store={createStore(DEFAULTS)} />);
    expect(view.text()).toBe('ready');
    await act(async () => release());
    expect(view.text()).toBe('ready');
  });
});
