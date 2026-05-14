import { cn, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils';
import type { PnlStatus } from '@/types';

export default function StatusBadge({ status }: { status: PnlStatus }) {
  return (
    <span className={cn('badge', STATUS_COLORS[status] || 'bg-gray-100 text-gray-700')}>
      {STATUS_LABELS[status] || status}
    </span>
  );
}
