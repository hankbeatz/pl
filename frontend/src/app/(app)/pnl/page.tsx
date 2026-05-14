'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { pnlApi, storesApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import PnlTable from '@/components/pnl/PnlTable';
import type { PnlStatus } from '@/types';
import Link from 'next/link';
import { Plus, Filter } from 'lucide-react';

const STATUSES: { value: PnlStatus | ''; label: string }[] = [
  { value: '', label: '전체 상태' },
  { value: 'draft', label: '초안' },
  { value: 'submitted', label: '제출됨' },
  { value: 'oc_approved', label: 'OC 승인' },
  { value: 'final_approved', label: '최종 승인' },
  { value: 'revision_requested', label: '수정 요청' },
];

export default function PnlListPage() {
  const { user } = useAuthStore();
  const [storeId, setStoreId] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [month, setMonth] = useState('');
  const [status, setStatus] = useState<PnlStatus | ''>('');

  const stores = useQuery({ queryKey: ['stores'], queryFn: storesApi.getMyStores });
  const records = useQuery({
    queryKey: ['pnl', storeId, year, month, status],
    queryFn: () => pnlApi.getAll({
      storeId: storeId || undefined,
      year: year || undefined,
      month: month || undefined,
      status: status || undefined,
    }),
  });

  const showStore = user?.role !== 'store_manager';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">P&L 관리</h1>
          <p className="text-sm text-gray-500">월별 P&L 데이터 조회 및 관리</p>
        </div>
        {(user?.role === 'store_manager' || user?.role === 'admin') && (
          <Link href="/pnl/new" className="btn-primary">
            <Plus className="h-4 w-4" />
            새 P&L 입력
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="h-4 w-4 text-gray-400" />
          {showStore && (
            <select value={storeId} onChange={(e) => setStoreId(e.target.value)} className="input w-36">
              <option value="">전체 매장</option>
              {(stores.data || []).map((s: any) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
          <select value={year} onChange={(e) => setYear(e.target.value)} className="input w-28">
            <option value="">전체 연도</option>
            {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}년</option>)}
          </select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} className="input w-24">
            <option value="">전체 월</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i+1} value={i+1}>{i+1}월</option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as PnlStatus)} className="input w-36">
            {STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {records.isLoading ? (
          <div className="py-12 text-center text-gray-400">불러오는 중...</div>
        ) : (
          <PnlTable records={records.data || []} showStore={showStore} />
        )}
      </div>
    </div>
  );
}
