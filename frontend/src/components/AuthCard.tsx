import type { ReactNode } from 'react';

/** Centered card used by the login and register pages. */
export function AuthCard({ title, children, footer }: { title: string; children: ReactNode; footer: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="grid w-full max-w-5xl gap-6 md:grid-cols-2 md:items-stretch">
      <div className="ah-auth-art max-md:hidden" aria-hidden="true"><span className="ah-brand">AFTERHOURS.</span><div className="bg-slate-50 p-5"><p className="ah-kicker">Your next experience</p><p className="mt-2 text-4xl font-bold">Beyond the ordinary.</p></div></div>
      <div className="flex flex-col justify-center rounded-lg bg-white p-8 ring-1 ring-slate-200">
        <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-indigo-600">AFTERHOURS.</p>
        <h1 className="mb-6 text-2xl font-bold">{title}</h1>
        {children}
        <p className="mt-6 text-center text-sm text-slate-600">{footer}</p>
      </div>
      </div>
    </main>
  );
}

export function FormAlert({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
      {message}
    </p>
  );
}

export function SubmitButton({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={busy}
      className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}
