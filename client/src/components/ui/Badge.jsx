import {
  STATUS_META,
  WORK_MODE_LABELS,
} from '@applyflow/shared/constants/application.js';

export function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${className}`}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.WISHLIST;
  return (
    <Badge className={`${meta.bgClass} ${meta.textClass} ${meta.borderClass}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} aria-hidden="true" />
      {meta.label}
    </Badge>
  );
}

export function WorkModeBadge({ workMode }) {
  const label = WORK_MODE_LABELS[workMode] || workMode;
  return (
    <Badge className="bg-slate-50 text-slate-600 border-slate-200">{label}</Badge>
  );
}
