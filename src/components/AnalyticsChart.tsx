import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { EmptyState } from './EmptyState';
import { GlassCard } from './GlassCard';

export type ChartVariant = 'area' | 'bar' | 'donut';

interface AnalyticsChartProps {
  title: string;
  subtitle?: string;
  variant: ChartVariant;
  data: Array<Record<string, unknown>>;
  headerAction?: ReactNode;
  height?: number;
  dataKeys?: Array<{ key: string; name: string; color: string }>;
  xAxisKey?: string;
  pieNameKey?: string;
  pieValueKey?: string;
  emptyTitle?: string;
  emptyDescription?: string;
}

export function AnalyticsChart({
  title,
  subtitle,
  variant,
  data,
  headerAction,
  height = 280,
  dataKeys = [],
  xAxisKey = 'label',
  pieNameKey = 'name',
  pieValueKey = 'value',
  emptyTitle = 'No moderation telemetry available',
  emptyDescription = 'Scan content in the Studio to populate live charts.',
}: AnalyticsChartProps) {
  return (
    <GlassCard padding="md" className="flex flex-col">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-[#EDE3D5] sm:text-base">
            {title}
          </h3>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#C8B9A6]">{subtitle}</p>
          )}
        </div>
        {headerAction}
      </div>

      {data.length === 0 ? (
        <EmptyState
          title={emptyTitle}
          description={emptyDescription}
          icon={<BarChart3 className="h-6 w-6" />}
        />
      ) : (
        <div style={{ width: '100%', height }}>
          <ResponsiveContainer width="100%" height="100%">
            {variant === 'area' ? (
              <AreaChart
                data={data}
                margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
              >
                <defs>
                  {dataKeys.map((series) => (
                    <linearGradient
                      key={series.key}
                      id={`grad-${series.key}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor={series.color}
                        stopOpacity={0.28}
                      />
                      <stop
                        offset="95%"
                        stopColor={series.color}
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(237, 227, 213, 0.08)"
                  vertical={false}
                />
                <XAxis
                  dataKey={xAxisKey}
                  tick={{ fill: '#C8B9A6', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(237, 227, 213, 0.14)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#C8B9A6', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E1B18',
                    borderColor: 'rgba(237, 227, 213, 0.18)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                    fontSize: '12px',
                    color: '#EDE3D5',
                  }}
                />
                <Legend
                  wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
                />
                {dataKeys.map((series) => (
                  <Area
                    key={series.key}
                    type="monotone"
                    dataKey={series.key}
                    name={series.name}
                    stroke={series.color}
                    strokeWidth={2.3}
                    fillOpacity={1}
                    fill={`url(#grad-${series.key})`}
                    animationDuration={750}
                  />
                ))}
              </AreaChart>
            ) : variant === 'bar' ? (
              <BarChart
                data={data}
                margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(237, 227, 213, 0.08)"
                  vertical={false}
                />
                <XAxis
                  dataKey={xAxisKey}
                  tick={{ fill: '#C8B9A6', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(237, 227, 213, 0.14)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#C8B9A6', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(210, 170, 119, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#1E1B18',
                    borderColor: 'rgba(237, 227, 213, 0.18)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                    fontSize: '12px',
                    color: '#EDE3D5',
                  }}
                />
                {dataKeys.map((series) => (
                  <Bar
                    key={series.key}
                    dataKey={series.key}
                    name={series.name}
                    fill={series.color}
                    radius={[8, 8, 0, 0]}
                    maxBarSize={42}
                    animationDuration={750}
                  />
                ))}
              </BarChart>
            ) : (
              <PieChart>
                <Pie
                  data={data}
                  dataKey={pieValueKey}
                  nameKey={pieNameKey}
                  cx="50%"
                  cy="48%"
                  innerRadius={58}
                  outerRadius={92}
                  paddingAngle={4}
                  animationDuration={750}
                >
                  {data.map((entry, idx) => (
                    <Cell
                      key={`cell-${idx}`}
                      fill={
                        (entry.color as string) ??
                        ['#D2AA77', '#22C55E', '#EF4444', '#C8B9A6'][idx % 4]
                      }
                      stroke="#1E1B18"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1E1B18',
                    borderColor: 'rgba(237, 227, 213, 0.18)',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)',
                    fontSize: '12px',
                    color: '#EDE3D5',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </GlassCard>
  );
}
