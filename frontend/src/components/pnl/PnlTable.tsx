'use client';

import Link from 'next/link';
import { formatKRW, formatPct } from '@/lib/utils';
import StatusBadge from '@/components/ui/StatusBadge';
import type { PnlRecord } from '@/types';

interface PnlTableProps {
  records: PnlRecord[];
  showStore?: boolean;
  showApprovalActions?: boolean;
}

export default function PnlTable({ records, showStore = false }: PnlTableProps) {
  if (!records.length) {
    return (
      <div className="py-12 text-center text-gray-400 text-sm">
        P&L 데이터가 없습니다.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="table-header">
            {showStore && <th className="table-cell text-left">매장</th>}
            <th className="table-cell text-left">기간</th>
            <th className="table-cell text-right">매출</th>
            <th className="table-cell text-right">직접비</th>
            <th className="table-cell text-right">EBITDA</th>
            <th className="table-cell text-right">마진%</th>
            <th className="table-cell text-right">DI매출</th>
            <th className="table-cell text-right">DV매출</th>
            <th className="table-cell text-left">상태</th>
            <th className="table-cell text-left">제출일</th>
            <th className="table-cell"></th>
          </tr>
        </thead>
        <tbody className="divide-y">
          {records.map((r) => (
            <tr key={r.id} className="hover:bg-gray-50 transition-colors">
              {showStore && (
                <td className="table-cell font-medium text-gray-900">{r.store?.name}</td>
              )}
              <td className="table-cell font-medium">{r.year}년 {r.month}월</td>
              <td className="table-cell text-right tabular-nums">{formatKRW(r.calculations?.sales)}</td>
              <td className="table-cell text-right tabular-nums">{formatKRW(r.calculations?.totalDirectCost)}</td>
              <td className={`table-cell text-right tabular-nums font-semibold ${
                (r.calculations?.ebitda || 0) >= 0 ? 'text-green-700' : 'text-red-600'
              }`}>
                {formatKRW(r.calculations?.ebitda)}
              </td>
              <td className="table-cell text-right tabular-nums">{formatPct(r.calculations?.ebitdaRate)}</td>
              <td className="table-cell text-right tabular-nums text-gray-500">
                {formatKRW((r.calculations?.sales || 0) - (r.calculations?.sales_dv || 0))}
              </td>
              <td className="table-cell text-right tabular-nums text-gray-500">
                {formatKRW(r.calculations?.sales_dv)}
              </td>
              <td className="table-cell"><StatusBadge status={r.status} /></td>
              <td className="table-cell text-gray-400 text-xs">
                {r.submittedAt ? new Date(r.submittedAt).toLocaleDateString('ko-KR') : '—'}
              </td>
              <td className="table-cell">
                <Link
                  href={`/pnl/${r.id}`}
                  className="text-xs font-medium text-green-700 hover:underline"
                >
                  {r.status === 'draft' || r.status === 'revision_requested' ? '편집' : '보기'}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
