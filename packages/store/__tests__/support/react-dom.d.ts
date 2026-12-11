/**
 * The two React DOM entry points the tests render with, typed by hand: React DOM is installed here (the web
 * build uses it) but its type package is not, and these few lines do not justify a dependency.
 */
declare module 'react-dom/client' {
  import type { ReactNode } from 'react';

  export interface Root {
    render(children: ReactNode): void;
    unmount(): void;
  }
  export function createRoot(container: Element): Root;
}

declare module 'react-dom/server' {
  import type { ReactNode } from 'react';

  export function renderToString(children: ReactNode): string;
}
