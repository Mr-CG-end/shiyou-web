import { appCopy } from '@/content/copy';

export default function AuthPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col px-5 py-8">
      <header>
        <p className="text-sm font-medium text-orange-600">{appCopy.authPage.eyebrow}</p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-950">{appCopy.authPage.title}</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">{appCopy.authPage.description}</p>
      </header>

      <section className="mt-8 space-y-3">
        {appCopy.authPage.modes.map((mode) => (
          <button
            key={mode}
            className="w-full rounded-lg border border-stone-200 bg-white px-4 py-3 text-left text-sm font-medium text-zinc-900 shadow-sm"
            type="button"
          >
            {mode}
          </button>
        ))}
      </section>

      <p className="mt-6 text-xs leading-5 text-zinc-500">{appCopy.authPage.boundaryNote}</p>
    </main>
  );
}
