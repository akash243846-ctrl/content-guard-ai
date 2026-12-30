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
import { StatusBadge } from './StatusBadge';

export type ChartVariant = 'area' | 'bar' | 'donut';

interface AnalyticsChartProps {
  title: string;
  subtitle?: string;
  variant: ChartVariant;
  data: Array<Record<string, unknown>>;
  isDemoData?: boolean;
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
  isDemoData = false,
  headerAction,
  height = 280,
  dataKeys = [],
  xAxisKey = 'label',
  pieNameKey = 'name',
  pieValueKey = 'value',
  emptyTitle = 'No moderation telemetry available',
  emptyDescription = 'Switch to DEMO DATA or connect your live backend to populate charts.',
}: AnalyticsChartProps) {
  return (
    <GlassCard padding="md" className="flex flex-col">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-[#0F172A] sm:text-base">
              {title}
            </h3>
            {isDemoData && <StatusBadge status="DEMO DATA" size="sm" />}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#64748B]">{subtitle}</p>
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
                  stroke="#E2E8F0"
                  vertical={false}
                />
                <XAxis
                  dataKey={xAxisKey}
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
                    color: '#0F172A',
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
                  stroke="#E2E8F0"
                  vertical={false}
                />
                <XAxis
                  dataKey={xAxisKey}
                  tick={{ fill: '#64748B', fontSize: 11 }}
                  axisLine={{ stroke: '#E2E8F0' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748B', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(37, 99, 235, 0.05)' }}
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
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
                        ['#2563EB', '#7C3AED', '#06B6D4', '#16A34A'][idx % 4]
                      }
                      stroke="#FFFFFF"
                      strokeWidth={2}
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#E2E8F0',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.1)',
                    fontSize: '12px',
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
