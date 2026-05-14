'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, pnlApi } from '@/lib/api';
import { formatKRW, formatPct, MONTHS_EN } from '@/lib/utils';
import KpiCard from '@/components/ui/KpiCard';
import PnlTable from '@/components/pnl/PnlTable';
import {
  AreaChart, Area, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, Building2, DollarSign, Percent, Star, AlertTriangle } from 'lucide-react';

const COST_COLORS = ['#e63946','#f4a261','#2a9d8f','#264653','#e9c46a','#a8dadc','#457b9d','#1d3557'];

export default function HeadDashboard() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [filterMonth, setFilterMonth] = useState<number | undefined>();

  const kpis = useQuery({ queryKey: ['kpis', year], queryFn: () => dashboardApi.getKpis({ yearFrom: year }) });
  const trend = useQuery({ queryKey: ['trend', year], queryFn: () => dashboardApi.getMonthlyTrend(year) });
  const comparison = useQuery({
    queryKey: ['comparison', year, filterMonth],
    queryFn: () => dashboardApi.getStoreComparison(year, filterMonth),
  });
  const costBreakdown = useQuery({ queryKey: ['cost', year], queryFn: () => dashboardApi.getCostBreakdown(year) });
  const records = useQuery({ queryKey: ['records', year], queryFn: () => pnlApi.getAll({ year }) });

  const trendData = (trend.data || []).map((d: any) => ({ ...d, name: MONTHS_EN[d.month - 1] }));
  const sortedStores = [...(comparison.data || [])].sort((a: any, b: any) => b.ebitda - a.ebitda);
  const topStore = sortedStores[0];
  const bottomStore = sortedStores[sortedStores.length - 1];

  const costPieData = costBreakdown.data
    ? [
        { name: '원재료', value: costBreakdown.data.rawMaterial },
        { name: '인건비', value: costBreakdown.data.labor },
        { name: '임대료', value: costBreakdown.data.rent },
        { name: '배달비', value: costBreakdown.data.delivery },
        { name: '수도광열비', value: costBreakdown.data.utility },
        { name: '로열티', value: costBreakdown.data.royalty },
        { name: '광고비', value: costBreakdown.data.advertising },
        { name: '기타', value: costBreakdown.data.other },
      ].filter((d) => d.value > 0)
    : [];

  const stackedTrend = trendData.map((d: any) => ({
    name: d.name,
    'Dine-in': Math.round(d.sales_di),
    '배달': Math.round(d.sales_dv),
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">운영 총괄 대시보드</h1>
          <p className="text-sm text-gray-500">전사 P&L 현황 및 전략 인사이트</p>
        </div>
        <div className="flex gap-2">
          <select value={filterMonth ?? ''} onChange={(e) => setFilterMonth(e.target.value ? parseInt(e.target.value) : undefined)} className="input w-24">
            <option value="">전체월</option>
            {Array.from({ length: 12 }, (_, i) => <option key={i+1} value={i+1}>{i+1}월</option>)}
          </select>
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input w-28">
            {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}년</option>)}
          </select>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="총 매출" icon={<DollarSign className="h-5 w-5" />} value={formatKRW(kpis.data?.totalSales || 0)} loading={kpis.isLoading} color="blue" />
        <KpiCard title="총 직접비" icon={<Building2 className="h-5 w-5" />} value={formatKRW(kpis.data?.totalCost || 0)} loading={kpis.isLoading} color="orange" />
        <KpiCard title="총 EBITDA" icon={<TrendingUp className="h-5 w-5" />} value={formatKRW(kpis.data?.totalEbitda || 0)} loading={kpis.isLoading} color="green" />
        <KpiCard title="평균 마진" icon={<Percent className="h-5 w-5" />} value={`${(kpis.data?.avgMargin || 0).toFixed(1)}%`} loading={kpis.isLoading} color="purple" />
      </div>

      {/* Insights */}
      {topStore && bottomStore && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card border-l-4 border-l-green-500">
            <div className="flex items-center gap-2 mb-1">
              <Star className="h-4 w-4 text-green-600" />
              <span className="text-sm font-semibold text-green-700">최고 성과 매장</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{topStore.name}</p>
            <p className="text-sm text-gray-600">EBITDA {formatKRW(topStore.ebitda)} · 마진 {topStore.margin.toFixed(1)}%</p>
          </div>
          <div className="card border-l-4 border-l-red-500">
            <div className="flex items-center gap-2 mb-1">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <span className="text-sm font-semibold text-red-700">최저 성과 매장</span>
            </div>
            <p className="text-lg font-bold text-gray-900">{bottomStore.name}</p>
            <p className="text-sm text-gray-600">EBITDA {formatKRW(bottomStore.ebitda)} · 마진 {bottomStore.margin.toFixed(1)}%</p>
          </div>
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h3 className="section-title">전사 월별 매출 추이</h3>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="gradSales" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#16a34a" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Area type="monotone" dataKey="sales" name="매출" stroke="#16a34a" strokeWidth={2} fill="url(#gradSales)" />
              <Line type="monotone" dataKey="ebitda" name="EBITDA" stroke="#f59e0b" strokeWidth={2} strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="section-title">비용 구조</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={costPieData} cx="50%" cy="50%" outerRadius={90} dataKey="value" nameKey="name"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
              >
                {costPieData.map((_, i) => <Cell key={i} fill={COST_COLORS[i % COST_COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v: any) => formatKRW(v)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Store Ranking */}
        <div className="card">
          <h3 className="section-title">매장 순위 (EBITDA)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={sortedStores} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={60} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Bar dataKey="ebitda" name="EBITDA" radius={[0, 3, 3, 0]}>
                {sortedStores.map((s: any, i: number) => (
                  <Cell key={i} fill={s.ebitda >= 0 ? '#16a34a' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* DI vs DV Trend */}
        <div className="card">
          <h3 className="section-title">Dine-in vs 배달 추이</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={stackedTrend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Area type="monotone" dataKey="Dine-in" stackId="1" stroke="#2a9d8f" fill="#2a9d8f" fillOpacity={0.7} />
              <Area type="monotone" dataKey="배달" stackId="1" stroke="#e76f51" fill="#e76f51" fillOpacity={0.7} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* P&L Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b flex items-center justify-between">
          <h3 className="font-semibold text-gray-900">전체 P&L 현황</h3>
        </div>
        <PnlTable records={records.data || []} showStore />
      </div>
    </div>
  );
}
