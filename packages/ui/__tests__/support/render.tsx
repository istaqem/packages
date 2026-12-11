/**
 * Renders the package's components for the tests, with the test renderer the React Native preset of Jest ships
 * (`test-renderer`): the tree is made of the host views (`View`, `Text`) with their props, which is what the
 * components are answerable for. Any React warning (console.error) fails the test.
 */
import { act, type ReactElement } from 'react';
import { StyleSheet, type TextStyle, type ViewStyle } from 'react-native';
import { createRoot, type Root, type TestInstance, type TestNode } from 'test-renderer';

const roots: Root[] = [];
let errors: jest.SpiedFunction<typeof console.error>;

// The phone's colour scheme is what the tests say it is. React Native loads the hook when it is first used, so
// this is in place by then. (Jest only lets a mock read variables whose names start with "mock".)
let mockScheme: 'light' | 'dark' | null = 'light';
jest.mock('react-native/Libraries/Utilities/useColorScheme', () => ({ __esModule: true, default: () => mockScheme }));

beforeEach(() => {
  errors = jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  for (const root of roots.splice(0)) act(() => root.unmount());
  mockScheme = 'light';
  const logged = errors.mock.calls.map((call) => String(call[0]));
  errors.mockRestore();
  expect(logged).toEqual([]);
});

/** Sets the phone's colour scheme for the rest of the test: what `useColorScheme` answers on the next render (light until then). */
export function setColorScheme(value: 'light' | 'dark' | null) {
  mockScheme = value;
}

/** The text an element shows, nested texts included. */
export function textOf(node: TestNode): string {
  return typeof node === 'string' ? node : node.children.map(textOf).join('');
}

/** The nth child of an element, which the test knows to be an element and not a string. */
export function childOf(instance: TestInstance, index: number): TestInstance {
  return instance.children[index] as TestInstance;
}

/** An element's style as one object. */
export function styleOf(instance: TestInstance): ViewStyle & TextStyle {
  return StyleSheet.flatten(instance.props.style) ?? {};
}

/** Presses a button (a `Pressable`), as a tap does. */
export function press(instance: TestInstance) {
  act(() => instance.props.onClick({ stopPropagation: () => {}, nativeEvent: {} }));
}

/** Renders an element and gives back what to look at. */
export function render(element: ReactElement) {
  const root = createRoot();
  roots.push(root);
  act(() => root.render(element));
  const all = (match: (instance: TestInstance) => boolean) => root.container.queryAll(match);
  return {
    /** The outermost host element. */
    top: () => root.container.children[0] as TestInstance,
    all,
    /** Every `Text`, outermost first. */
    texts: () => all((instance) => instance.type === 'Text'),
    /** The first `Text` that shows exactly these words. */
    text: (words: string) => {
      const found = all((instance) => instance.type === 'Text' && textOf(instance) === words)[0];
      if (!found)
        throw new Error(
          `No text "${words}" among: ${all((i) => i.type === 'Text')
            .map(textOf)
            .join(' | ')}`,
        );
      return found;
    },
    /** Elements by their role. */
    role: (role: string) => all((instance) => instance.props.role === role),
    /** Everything on screen, as words. */
    words: () => textOf(root.container),
    rerender: (next: ReactElement) => act(() => root.render(next)),
    unmount: () => {
      roots.splice(roots.indexOf(root), 1);
      act(() => root.unmount());
    },
  };
}
