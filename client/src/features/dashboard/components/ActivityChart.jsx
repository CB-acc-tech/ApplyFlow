import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-elevated">
      <p className="font-medium text-ink">{item.rangeLabel}</p>
      <p className="mt-0.5 text-ink-secondary">
        <span className="font-semibold text-primary">{item.count}</span>{' '}
        {item.count === 1 ? 'application' : 'applications'} submitted
      </p>
    </div>
  );
}

export function ActivityChart({ data = [] }) {
  const hasActivity = data.some((item) => item.count > 0);

  return (
    <div className="rounded-xl border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-ink">Application Activity</h2>
          <p className="text-xs text-ink-secondary">Weekly submissions over the last 6 weeks</p>
        </div>
      </div>

      {hasActivity ? (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: '#64748B', fontSize: 12 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#F1F5F9' }} />
              <Bar dataKey="count" fill="#4F46E5" radius={[6, 6, 0, 0]} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-line bg-slate-50/60 px-4 text-center">
          <p className="text-sm text-ink-secondary">
            Submit applications with an applied date to see your weekly momentum chart.
          </p>
        </div>
      )}
    </div>
  );
}
