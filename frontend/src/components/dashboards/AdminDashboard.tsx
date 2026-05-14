'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboardApi, pnlApi, exportApi } from '@/lib/api';
import { formatKRW, MONTHS_EN } from '@/lib/utils';
import KpiCard from '@/components/ui/KpiCard';
import PnlTable from '@/components/pnl/PnlTable';
import {
  PieChart, Pie, Cell, BarChart, Bar, FunnelChart, Funnel, LabelList,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { Users, Store, FileText, CheckCircle, Download } from 'lucide-react';
import toast from 'react-hot-toast';

const STATUS_COLORS_MAP: Record<string, string> = {
  draft: '#9ca3af',
  submitted: '#3b82f6',
  oc_review: '#f59e0b',
  oc_approved: '#14b8a6',
  head_review: '#8b5cf6',
  final_approved: '#22c55e',
  revision_requested: '#ef4444',
};

const STATUS_LABELS_MAP: Record<string, string> = {
  draft: '초안', submitted: '제출', oc_review: 'OC검토', oc_approved: 'OC승인',
  head_review: '헤드검토', final_approved: '최종승인', revision_requested: '수정요청',
};

export default function AdminDashboard() {
  const [year, setYear] = useState(new Date().getFullYear());
  const [exporting, setExporting] = useState(false);

  const adminStats = useQuery({ queryKey: ['admin-stats'], queryFn: dashboardApi.getAdminStats });
  const records = useQuery({ queryKey: ['records', year], queryFn: () => pnlApi.getAll({ year }) });

  const statusPieData = (adminStats.data?.statusCounts || []).map((s: any) => ({
    name: STATUS_LABELS_MAP[s.status] || s.status,
    value: parseInt(s.count),
    color: STATUS_COLORS_MAP[s.status] || '#9ca3af',
  }));

  const monthlyActivityData = [...(adminStats.data?.monthlyActivity || [])]
    .reverse()
    .map((d: any) => ({
      name: `${d.year}/${String(d.month).padStart(2, '0')}`,
      submissions: parseInt(d.count),
    }));

  const funnelData = [
    { name: '제출됨', value: adminStats.data?.totalSubmissions || 0 },
    { name: '승인됨', value: Math.round((adminStats.data?.totalSubmissions || 0) * (adminStats.data?.approvalRate || 0) / 100) },
  ];

  const handleExport = async () => {
    setExporting(true);
    try {
      await exportApi.exportExcel({ yearFrom: year, yearTo: year });
      toast.success('엑셀 다운로드 완료');
    } catch {
      toast.error('다운로드 실패');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">시스템 관리 대시보드</h1>
          <p className="text-sm text-gray-500">전체 시스템 현황 및 데이터 관리</p>
        </div>
        <div className="flex gap-2">
          <select value={year} onChange={(e) => setYear(parseInt(e.target.value))} className="input w-28">
            {[2024, 2025, 2026].map((y) => <option key={y} value={y}>{y}년</option>)}
          </select>
          <button onClick={handleExport} disabled={exporting} className="btn-secondary">
            <Download className="h-4 w-4" />
            {exporting ? '다운로드중...' : '엑셀 내보내기'}
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title="총 매장" icon={<Store className="h-5 w-5" />} value={String(adminStats.data?.totalStores || 0)} loading={adminStats.isLoading} color="blue" />
        <KpiCard title="총 사용자" icon={<Users className="h-5 w-5" />} value={String(adminStats.data?.totalUsers || 0)} loading={adminStats.isLoading} color="purple" />
        <KpiCard title="총 제출" icon={<FileText className="h-5 w-5" />} value={String(adminStats.data?.totalSubmissions || 0)} loading={adminStats.isLoading} color="orange" />
        <KpiCard title="승인율" icon={<CheckCircle className="h-5 w-5" />} value={`${adminStats.data?.approvalRate || 0}%`} loading={adminStats.isLoading} color="green" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Breakdown */}
        <div className="card">
          <h3 className="section-title">상태별 제출 현황</h3>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusPieData} cx="50%" cy="50%" outerRadius={90} dataKey="value"
                label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false}
              >
                {statusPieData.map((d: any, i: number) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Monthly Activity */}
        <div className="card">
          <h3 className="section-title">월별 제출 현황</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={monthlyActivityData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="name" tick={{ fontSize: 10 }} angle={-30} textAnchor="end" height={40} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="submissions" name="제출 수" fill="#16a34a" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* P&L Table */}
      <div className="card p-0 overflow-hidden">
        <div className="px-6 py-4 border-b">
          <h3 className="font-semibold text-gray-900">전체 P&L 데이터</h3>
        </div>
        <PnlTable records={records.data || []} showStore showApprovalActions={false} />
      </div>
    </div>
  );
}
