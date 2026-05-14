'use client';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '@/lib/api';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

const TYPE_COLORS: Record<string, string> = {
  submission: 'bg-blue-50 border-l-blue-500',
  approved: 'bg-green-50 border-l-green-500',
  rejected: 'bg-red-50 border-l-red-500',
  revision_requested: 'bg-yellow-50 border-l-yellow-500',
};

export default function NotificationsPage() {
  const qc = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ['notifications'],
    queryFn: notificationsApi.getAll,
  });

  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const markReadMutation = useMutation({
    mutationFn: notificationsApi.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notifications'] }),
  });

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">알림</h1>
          <p className="text-sm text-gray-500">P&L 워크플로우 알림</p>
        </div>
        <button onClick={() => markAllMutation.mutate()} className="btn-secondary text-xs">
          <CheckCheck className="h-4 w-4" /> 모두 읽음
        </button>
      </div>

      <div className="space-y-2">
        {(!notifications || notifications.length === 0) && (
          <div className="card py-12 text-center text-gray-400">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>알림이 없습니다.</p>
          </div>
        )}
        {(notifications || []).map((n: any) => (
          <div
            key={n.id}
            className={cn(
              'card border-l-4 cursor-pointer transition-opacity',
              TYPE_COLORS[n.type] || 'bg-gray-50 border-l-gray-300',
              n.isRead ? 'opacity-60' : 'opacity-100',
            )}
            onClick={() => !n.isRead && markReadMutation.mutate(n.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1">
                <p className={cn('text-sm font-semibold', n.isRead ? 'text-gray-600' : 'text-gray-900')}>
                  {n.title}
                </p>
                <p className="text-sm text-gray-600 mt-0.5">{n.message}</p>
              </div>
              <div className="text-right flex-shrink-0">
                <p className="text-xs text-gray-400">{new Date(n.createdAt).toLocaleString('ko-KR')}</p>
                {!n.isRead && <div className="w-2 h-2 bg-blue-500 rounded-full ml-auto mt-1" />}
              </div>
            </div>
            {n.pnlRecordId && (
              <Link href={`/pnl/${n.pnlRecordId}`} className="text-xs text-green-700 hover:underline mt-2 inline-block">
                레코드 보기 →
              </Link>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
