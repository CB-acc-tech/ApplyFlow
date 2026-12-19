export function StatCard({ label, value, helper, icon: Icon, iconTone = 'bg-indigo-50 text-indigo-600' }) {
  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card transition-colors hover:border-slate-300">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-ink-secondary">{label}</p>
        {Icon ? (
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconTone}`}>
            <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-2">
        <p className="text-3xl font-semibold tracking-tight text-ink tabular-nums">{value}</p>
        {helper ? <span className="text-xs text-ink-secondary">{helper}</span> : null}
      </div>
    </div>
  );
}
