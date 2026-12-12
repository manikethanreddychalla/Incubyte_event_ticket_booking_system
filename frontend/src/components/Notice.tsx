/** Inline outcome message: success is announced politely (status), errors assertively (alert). */
export function Notice({ kind, message, className = '' }: { kind: 'success' | 'error'; message: string; className?: string }) {
  return (
    <p
      role={kind === 'success' ? 'status' : 'alert'}
      className={`ah-enter rounded-lg px-3 py-2 text-sm ring-1 ${
        kind === 'success' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' : 'bg-red-50 text-red-700 ring-red-200'
      } ${className}`}
    >
      {message}
    </p>
  );
}

/** Full-width load failure with a retry button. */
export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700 ring-1 ring-red-200">
      <p>{message}</p>
      <button type="button" onClick={onRetry} className="mt-2 rounded font-semibold underline">
        Try again
      </button>
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return (
    <div role="status" className="space-y-3 text-slate-500"><p className="flex items-center gap-2">
      <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
      {label}
    </p><div aria-hidden="true" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[0,1,2].map(n => <div key={n} className="ah-skeleton h-28 rounded-xl"/>)}</div></div>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 p-10 text-center text-slate-500">{children}</div>;
}
