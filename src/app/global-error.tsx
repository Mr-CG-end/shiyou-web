'use client';

import { appCopy } from '@/content/copy';

export default function GlobalError(props: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="zh-CN">
      <body>
        <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-2xl font-semibold text-zinc-950">{appCopy.globalError.title}</h1>
          <p className="text-sm leading-6 text-zinc-600">{appCopy.globalError.description}</p>
          {props.error.digest ? (
            <p className="text-xs text-zinc-400">
              {appCopy.globalError.digestLabel}：{props.error.digest}
            </p>
          ) : null}
          <button
            className="rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white"
            type="button"
            onClick={props.reset}
          >
            {appCopy.globalError.reloadButton}
          </button>
        </main>
      </body>
    </html>
  );
}
