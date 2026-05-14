'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, pnlApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { formatKRW, formatPct, MONTHS_EN, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils';
import KpiCard from '@/components/ui/KpiCard';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { TrendingUp, DollarSign, Percent, ShoppingBag } from 'lucide-react';
import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';

const COLORS = ['#e63946', '#f4a261', '#2a9d8f', '#264653', '#e9c46a', '#a8dadc', '#457b9d', '#1d3557'];

export default function StoreDashboard() {
  const { user } = useAuthStore();
  const [year, setYear] = useState(new Date().getFullYear());

  const kpis = useQuery({ queryKey: ['kpis', year], queryFn: () => dashboardApi.getKpis({ yearFrom: year, yearTo: year }) });
  const trend = useQuery({ queryKey: ['trend', year], queryFn: () => dashboardApi.getMonthlyTrend(year) });
  const cost = useQuery({ queryKey: ['cost', year], queryFn: () => dashboardApi.getCostBreakdown(year, user?.storeId) });
  const records = useQuery({ queryKey: ['pnl', year], queryFn: () => pnlApi.getAll({ year }) });

  const trendData = (trend.data || []).map((d: any) => ({
    ...d,
    name: MONTHS_EN[d.month - 1],
  }));

  const costPieData = cost.data
    ? [
        { name: '원재료', value: cost.data.rawMaterial },
        { name: '인건비', value: cost.data.labor },
        { name: '임대료', value: cost.data.rent },
        { name: '배달비', value: cost.data.delivery },
        { name: '수도광열비', value: cost.data.utility },
        { name: '로열티', value: cost.data.royalty },
        { name: '광고비', value: cost.data.advertising },
        { name: '기타', value: cost.data.other },
      ].filter((d) => d.value > 0)
    : [];

  const stackedData = trendData.map((d: any) => ({
    name: d.name,
    'Dine-in': Math.round(d.sales_di),
    '배달': Math.round(d.sales_dv),
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">매장 대시보드</h1>
          <p className="text-sm text-gray-500 mt-0.5">내 매장 실적 현황</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={year}
            onChange={(e) => setYear(parseInt(e.target.value))}
            className="input w-28"
          >
            {[2024, 2025, 2026].map((y) => (
              <option key={y} value={y}>{y}년</option>
            ))}
          </select>
          <Link href="/pnl/new" className="btn-primary">
            + P&L 입력
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="총 매출" icon={<DollarSign className="h-5 w-5" />}
          value={formatKRW(kpis.data?.totalSales || 0)}
          loading={kpis.isLoading} color="blue"
        />
        <KpiCard
          title="총 직접비" icon={<ShoppingBag className="h-5 w-5" />}
          value={formatKRW(kpis.data?.totalCost || 0)}
          loading={kpis.isLoading} color="orange"
        />
        <KpiCard
          title="EBITDA" icon={<TrendingUp className="h-5 w-5" />}
          value={formatKRW(kpis.data?.totalEbitda || 0)}
          loading={kpis.isLoading}
          color={(kpis.data?.totalEbitda || 0) >= 0 ? 'green' : 'red'}
        />
        <KpiCard
          title="평균 마진" icon={<Percent className="h-5 w-5" />}
          value={`${(kpis.data?.avgMargin || 0).toFixed(1)}%`}
          loading={kpis.isLoading}
          color={(kpis.data?.avgMargin || 0) >= 0 ? 'green' : 'red'}
        />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Monthly Sales Trend */}
        <div className="card">
          <h3 className="section-title"><TrendingUp className="h-4 w-4 text-green-600" />월별 매출 추이</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Line type="monotone" dataKey="sales" name="매출" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="ebitda" name="EBITDA" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} strokeDasharray="4 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Cost Breakdown Pie */}
        <div className="card">
          <h3 className="section-title">비용 구조</h3>
          {costPieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={costPieData} cx="50%" cy="50%" outerRadius={90}
                  dataKey="value" nameKey="name" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {costPieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: any) => formatKRW(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-60 flex items-center justify-center text-gray-400 text-sm">데이터 없음</div>
          )}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EBITDA Bar */}
        <div className="card">
          <h3 className="section-title">월별 EBITDA</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Bar dataKey="ebitda" name="EBITDA" fill="#16a34a" radius={[3, 3, 0, 0]}>
                {trendData.map((d: any, i: number) => (
                  <Cell key={i} fill={d.ebitda >= 0 ? '#16a34a' : '#ef4444'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* DI vs DV Stacked */}
        <div className="card">
          <h3 className="section-title">Dine-in vs 배달 매출</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={stackedData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000000).toFixed(0)}M`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v: any) => formatKRW(v)} />
              <Legend />
              <Bar dataKey="Dine-in" stackId="a" fill="#2a9d8f" radius={[0, 0, 0, 0]} />
              <Bar dataKey="배달" stackId="a" fill="#e76f51" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* P&L History Table */}
      <div className="card p-0 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-900">P&L 이력</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="table-header">
                <th className="table-cell text-left">기간</th>
                <th className="table-cell text-right">매출</th>
                <th className="table-cell text-right">직접비</th>
                <th className="table-cell text-right">EBITDA</th>
                <th className="table-cell text-right">마진</th>
                <th className="table-cell text-left">상태</th>
                <th className="table-cell"></th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {(records.data || []).map((r: any) => (
                <tr key={r.id} className="hover:bg-gray-50">
                  <td className="table-cell font-medium">{r.year}년 {r.month}월</td>
                  <td className="table-cell text-right">{formatKRW(r.calculations?.sales)}</td>
                  <td className="table-cell text-right">{formatKRW(r.calculations?.totalDirectCost)}</td>
                  <td className={`table-cell text-right font-semibold ${(r.calculations?.ebitda || 0) >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                    {formatKRW(r.calculations?.ebitda)}
                  </td>
                  <td className="table-cell text-right">{formatPct(r.calculations?.ebitdaRate)}</td>
                  <td className="table-cell"><StatusBadge status={r.status} /></td>
                  <td className="table-cell">
                    <Link href={`/pnl/${r.id}`} className="text-green-700 hover:underline text-xs">보기</Link>
                  </td>
                </tr>
              ))}
              {(!records.data || records.data.length === 0) && (
                <tr><td colSpan={7} className="table-cell text-center text-gray-400 py-8">데이터 없음</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
