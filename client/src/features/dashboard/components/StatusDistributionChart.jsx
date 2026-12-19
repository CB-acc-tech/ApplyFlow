import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import {
  APPLICATION_STATUSES,
  STATUS_META,
} from '@applyflow/shared/constants/application.js';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-elevated">
      <p className="font-medium text-ink">{item.name}</p>
      <p className="mt-0.5 text-ink-secondary">
        <span className="font-semibold text-ink">{item.value}</span> ({item.percent}%)
      </p>
    </div>
  );
}

export function StatusDistributionChart({ statusCounts = {}, total = 0 }) {
  const chartData = APPLICATION_STATUSES.map((status) => {
    const value = statusCounts[status] || 0;
    return {
      status,
      name: STATUS_META[status].label,
      value,
      color: STATUS_META[status].color,
      percent: total > 0 ? Math.round((value / total) * 100) : 0,
    };
  }).filter((item) => item.value > 0);

  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <div className="mb-4">
        <h2 className="text-base font-semibold text-ink">Status Breakdown</h2>
        <p className="text-xs text-ink-secondary">Distribution across pipeline stages</p>
      </div>

      {total > 0 ? (
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-52 w-52 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={82}
                  paddingAngle={2}
                  stroke="none"
                >
                  {chartData.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-2xl font-semibold text-ink tabular-nums">{total}</span>
              <span className="text-[11px] font-medium text-ink-secondary">Total</span>
            </div>
          </div>

          <ul className="w-full flex-1 space-y-2.5">
            {APPLICATION_STATUSES.map((status) => {
              const count = statusCounts[status] || 0;
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const meta = STATUS_META[status];
              return (
                <li key={status} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2 text-ink">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    {meta.label}
                  </span>
                  <span className="tabular-nums text-xs text-ink-secondary">
                    <span className="font-semibold text-ink">{count}</span> · {pct}%
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <div className="flex h-52 items-center justify-center rounded-lg border border-dashed border-line bg-slate-50/60 px-4 text-center">
          <p className="text-sm text-ink-secondary">No applications yet to chart.</p>
        </div>
      )}
    </div>
  );
}
