import type { ReactNode } from 'react';
import { DuckIcon } from './DuckIcon';

/** Shared page shell. The duck lives in the header, so every page (current and future) shows it. */
export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="app">
      <header className="app-header">
        <DuckIcon size={32} />
        <h1>System Inventory</h1>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}
