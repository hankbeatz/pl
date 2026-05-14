import { cn } from '@/lib/utils';

interface KpiCardProps {
  title: string;
  value: string;
  icon?: React.ReactNode;
  loading?: boolean;
  color?: 'blue' | 'green' | 'red' | 'orange' | 'purple';
  subtitle?: string;
  change?: { value: number; label: string };
}

const colorMap = {
  blue: 'bg-blue-50 text-blue-600',
  green: 'bg-green-50 text-green-600',
  red: 'bg-red-50 text-red-600',
  orange: 'bg-orange-50 text-orange-600',
  purple: 'bg-purple-50 text-purple-600',
};

export default function KpiCard({ title, value, icon, loading, color = 'blue', subtitle, change }: KpiCardProps) {
  return (
    <div className="kpi-card">
      <div className="flex items-start justify-between">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{title}</p>
        {icon && (
          <div className={cn('p-2 rounded-lg', colorMap[color])}>
            {icon}
          </div>
        )}
      </div>
      {loading ? (
        <div className="h-7 w-24 bg-gray-100 rounded animate-pulse mt-2" />
      ) : (
        <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
      )}
      {subtitle && <p className="text-xs text-gray-400">{subtitle}</p>}
      {change && (
        <p className={cn('text-xs font-medium', change.value >= 0 ? 'text-green-600' : 'text-red-600')}>
          {change.value >= 0 ? '▲' : '▼'} {Math.abs(change.value).toFixed(1)}% {change.label}
        </p>
      )}
    </div>
  );
}
