const styles = {
  CONFIRMED: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200',
} as const;

const labels = { CONFIRMED: 'Confirmed', CANCELLED: 'Cancelled' } as const;

export function StatusBadge({ status }: { status: keyof typeof styles }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${styles[status]}`}>{labels[status]}</span>;
}
