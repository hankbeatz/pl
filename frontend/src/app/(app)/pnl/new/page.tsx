'use client';

import PnlForm from '@/components/pnl/PnlForm';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';

export default function NewPnlPage() {
  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <div className="flex items-center gap-2">
        <Link href="/pnl" className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" />
          P&L 목록
        </Link>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-gray-900">새 P&L 입력</h1>
        <p className="text-sm text-gray-500">월별 P&L 데이터를 입력하세요. 계산값은 자동 반영됩니다.</p>
      </div>
      <PnlForm />
    </div>
  );
}
