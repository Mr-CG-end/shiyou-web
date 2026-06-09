import type { ReactNode } from 'react';
import { AuthBackground } from './AuthBackground';

export function AuthPageShell(props: { children: ReactNode }) {
  return (
    <main className="relative min-h-dvh bg-sy-bg-card">
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col">
        <AuthBackground />
        {props.children}
      </div>
    </main>
  );
}
