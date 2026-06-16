'use client';

import { appCopy } from '@/content/copy';

export default function GlobalError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-CN">
      <body className="bg-zinc-50 antialiased">
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6">
          <div className="flex w-full flex-col items-center rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-zinc-100">
            <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-50">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-8 w-8 text-red-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>

            <h1 className="mb-2 text-xl font-semibold text-zinc-900">
              {appCopy.globalError.title}
            </h1>

            <p className="mb-6 text-sm leading-relaxed text-zinc-500">
              {appCopy.globalError.description}
            </p>

            {props.error.digest ? (
              <div className="mb-6 w-full rounded-lg bg-zinc-50 p-3 text-left">
                <p className="font-mono text-xs break-all text-zinc-500">
                  {appCopy.globalError.digestLabel}: {props.error.digest}
                </p>
              </div>
            ) : null}

            <button
              className="w-full rounded-xl bg-zinc-900 px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-800 active:bg-zinc-950"
              type="button"
              onClick={props.reset}
            >
              {appCopy.globalError.reloadButton}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
