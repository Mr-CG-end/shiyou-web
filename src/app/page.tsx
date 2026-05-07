import { LogIn } from 'lucide-react';
import Link from 'next/link';
import { appCopy } from '@/content/copy';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-orange-600">{appCopy.homePage.eyebrow}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-normal text-zinc-950">
            {appCopy.homePage.title}
          </h1>
        </div>
        <Link
          className="inline-flex items-center gap-1.5 rounded-md bg-zinc-950 px-4 py-2 text-sm font-medium text-white"
          href="/login"
        >
          <LogIn aria-hidden="true" className="size-4" strokeWidth={2} />
          {appCopy.homePage.loginLink}
        </Link>
      </header>

      <section className="mt-10 space-y-4">
        {appCopy.homePage.featureItems.map((item) => (
          <div key={item} className="rounded-lg border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-base font-medium text-zinc-900">{item}</p>
          </div>
        ))}
      </section>

      <section className="mt-auto rounded-lg bg-orange-50 p-4 text-sm leading-6 text-zinc-700">
        {appCopy.homePage.scopeNote}
      </section>
    </main>
  );
}
