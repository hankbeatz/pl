'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { pnlApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { canOcReview, canHeadReview } from '@/lib/utils';
import PnlForm from '@/components/pnl/PnlForm';
import StatusBadge from '@/components/ui/StatusBadge';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { ChevronLeft, CheckCircle, XCircle, Clock } from 'lucide-react';

function ApprovalHistory({ recordId }: { recordId: string }) {
  const { data: approvals } = useQuery({
    queryKey: ['approvals', recordId],
    queryFn: () => pnlApi.getApprovals(recordId),
  });

  const ACTION_LABELS: Record<string, string> = {
    submit: '제출',
    oc_approve: 'OC 승인',
    oc_reject: 'OC 반려',
    head_approve: '최종 승인',
    head_reject: '최종 반려',
  };

  const ACTION_ICONS: Record<string, any> = {
    submit: <Clock className="h-4 w-4 text-blue-500" />,
    oc_approve: <CheckCircle className="h-4 w-4 text-teal-500" />,
    oc_reject: <XCircle className="h-4 w-4 text-red-500" />,
    head_approve: <CheckCircle className="h-4 w-4 text-green-600" />,
    head_reject: <XCircle className="h-4 w-4 text-red-600" />,
  };

  return (
    <div className="card">
      <h3 className="section-title">승인 이력</h3>
      {(approvals || []).length === 0 ? (
        <p className="text-sm text-gray-400">이력 없음</p>
      ) : (
        <div className="space-y-3">
          {(approvals || []).map((a: any) => (
            <div key={a.id} className="flex gap-3 items-start">
              <div className="mt-0.5">{ACTION_ICONS[a.action]}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-900">{ACTION_LABELS[a.action]}</span>
                  <span className="text-xs text-gray-400">
                    {new Date(a.createdAt).toLocaleString('ko-KR')}
                  </span>
                </div>
                <p className="text-xs text-gray-500">{a.reviewer?.name} ({a.reviewer?.email})</p>
                {a.comment && (
                  <p className="text-sm text-gray-600 mt-1 bg-gray-50 rounded p-2">{a.comment}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ActionPanel({ record, user }: any) {
  const qc = useQueryClient();
  const [comment, setComment] = useState('');
  const [showComment, setShowComment] = useState(false);
  const [pendingAction, setPendingAction] = useState<string | null>(null);

  const mutate = useMutation({
    mutationFn: async ({ action, comment }: { action: string; comment: string }) => {
      switch (action) {
        case 'oc_approve': return pnlApi.ocApprove(record.id, comment);
        case 'oc_reject': return pnlApi.ocReject(record.id, comment);
        case 'head_approve': return pnlApi.headApprove(record.id, comment);
        case 'head_reject': return pnlApi.headReject(record.id, comment);
      }
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pnl', record.id] });
      qc.invalidateQueries({ queryKey: ['approvals', record.id] });
      toast.success('처리되었습니다.');
      setComment('');
      setShowComment(false);
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || '처리 실패'),
  });

  const handleAction = (action: string) => {
    if (!comment && (action.includes('reject'))) {
      setPendingAction(action);
      setShowComment(true);
      return;
    }
    mutate.mutate({ action, comment });
    setPendingAction(null);
  };

  const isOc = user.role === 'oc' || user.role === 'admin';
  const isHead = user.role === 'head' || user.role === 'admin';
  const showOcActions = isOc && canOcReview(record.status);
  const showHeadActions = isHead && canHeadReview(record.status);

  if (!showOcActions && !showHeadActions) return null;

  return (
    <div className="card border-l-4 border-l-yellow-400">
      <h3 className="section-title">검토 / 결재</h3>
      {showComment && (
        <div className="mb-3">
          <label className="label">코멘트 (반려 이유)</label>
          <textarea
            className="input"
            rows={2}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="반려 이유를 입력하세요..."
          />
        </div>
      )}
      <div className="flex gap-2 flex-wrap">
        <textarea
          className="input w-full"
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="코멘트 (선택사항)"
        />
        {showOcActions && (
          <>
            <button onClick={() => handleAction('oc_approve')} disabled={mutate.isPending} className="btn-primary">
              <CheckCircle className="h-4 w-4" /> OC 승인
            </button>
            <button onClick={() => handleAction('oc_reject')} disabled={mutate.isPending} className="btn-danger">
              <XCircle className="h-4 w-4" /> OC 반려
            </button>
          </>
        )}
        {showHeadActions && (
          <>
            <button onClick={() => handleAction('head_approve')} disabled={mutate.isPending} className="btn-primary">
              <CheckCircle className="h-4 w-4" /> 최종 승인
            </button>
            <button onClick={() => handleAction('head_reject')} disabled={mutate.isPending} className="btn-danger">
              <XCircle className="h-4 w-4" /> 반려
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function PnlDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuthStore();

  const { data: record, isLoading } = useQuery({
    queryKey: ['pnl', id],
    queryFn: () => pnlApi.getById(id),
  });

  if (isLoading) return <div className="py-12 text-center text-gray-400">불러오는 중...</div>;
  if (!record) return <div className="py-12 text-center text-gray-400">레코드를 찾을 수 없습니다.</div>;

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <div className="flex items-center gap-2">
        <Link href="/pnl" className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
          <ChevronLeft className="h-4 w-4" />
          P&L 목록
        </Link>
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {record.store?.name} — {record.year}년 {record.month}월
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={record.status} />
            <span className="text-xs text-gray-400">v{record.version}</span>
          </div>
        </div>
      </div>

      {user && <ActionPanel record={record} user={user} />}
      <PnlForm record={record} />
      <ApprovalHistory recordId={id} />
    </div>
  );
}
