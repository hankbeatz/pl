'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, pnlApi, storesApi } from '@/lib/api';
import { formatKRW, MONTHS_EN } from '@/lib/utils';
import KpiCard from '@/components/ui/KpiCard';
import PnlTable from '@/components/pnl/PnlTable';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer, Cell,
} from 'recharts';
import { AlertTriangle, TrendingUp, Store as StoreIcon, Percent } from 'lucide-react';

export default function OcDashboard() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>();

  const kpis = useQuery({ queryKey: ['kpis', year], queryFn: () => dashboardApi.getKpis({ yearFrom: year }) });
  const comparison = useQuery({
    queryKey: ['store-comparison', year, selectedMonth],
    queryFn: () => dashboardApi.getStoreComparison(year, selectedMonth),
  });
  const trend = useQuery({ queryKey: ['trend', year], queryFn: () => dashboardApi.getMonthlyTrend(year) });
  const underperforming = useQuery({ queryKey: ['underperforming', year], queryFn: () => dashboardApi.getUnderperforming(year) });
  const records = useQuery({ queryKey: ['pnl-records', year], queryFn: () => pnlApi.getAll({ year }) });

  const trendData = (trend.data || []).map((d: any) => ({ ...d, name: MONTHS_EN[d.month - 1] }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">OC 대시보드</h1>
          <p className="text-sm text-gray-500">담당 매장 현황 모니터링</p>
        </div>
        <div className="flex gap-2">
          <select value={selectedMonth ?? ''} onChange={(e) => setSelectedMonth(e.target.value ? parseInt(e.target.value) : undefined)} className="input w-24">
            <option value="">전체월</option>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i+1} value={i+1}>{i+1}월</option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input w-28">
            {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}년</option>)}
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="총 매출" icon={<TrendingUp className="h-5 w-5" />} value={formatKRW(kpis.data?.totalSales || 0)} loading={kpis.isLoading} color="blue" />
        <KpiCard title="총 이익" icon={<TrendingUp className="h-5 w-5" />} value={formatKRW(kpis.data?.totalEbitda || 0)} loading={kpis.isLoading} color="green" />
        <KpiCard title="평균 마진" icon={<Percent className="h-5 w-5" />} value={`${(kpis.data?.avgMargin || 0).toFixed(1)}%`} loading={kpis.isLoading} color="purple" />
        <KpiCard
          title="저성과 매장" icon={<AlertTriangle className="h-5 w-5" />}
          value={String(underperforming.data?.length || 0)}
          loading={underperforming.isLoading} color="red"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store Comparison */}
        <div className="card">
          <h3 className="section-title"><StoreIcon className="h-4 w-4 text-green-600" />매장별 매출 비교</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={comparison.data || []} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={60} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Bar dataKey="sales" name="매출" fill="#16a34a" radius={[0, 3, 3, 0]} />
              <Bar dataKey="ebitda" name="EBITDA" fill="#f59e0b" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Trend */}
        <div className="card">
          <h3 className="section-title">월별 매출 추이 (전체)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Line type="monotone" dataKey="sales" name="매출" stroke="#16a34a" strokeWidth={2} />
              <Line type="monotone" dataKey="ebitda" name="EBITDA" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Underperforming Stores */}
      {(underperforming.data?.length || 0) > 0 && (
        <div className="card border-l-4 border-l-red-500">
          <h3 className="section-title text-red-700"><AlertTriangle className="h-4 w-4" />저성과 매장 주의</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {(underperforming.data || []).map((s: any) => (
              <div key={s.name} className="bg-red-50 rounded-lg p-3">
                <p className="font-semibold text-gray-900">{s.name}</p>
                <p className="text-sm text-gray-600">EBITDA: <span className="font-medium text-red-600">{formatKRW(s.ebitda)}</span></p>
                <p className="text-sm text-gray-600">마진: <span className="font-medium text-red-600">{s.margin.toFixed(1)}%</span></p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* P&L Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-900">P&L 목록</h3>
        </div>
        <PnlTable records={records.data || []} showStore />
      </div>
    </div>
  );
}
