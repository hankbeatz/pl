import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { PnlStatus } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatKRW(value: number | string): string {
  const n = Number(value);
  if (isNaN(n)) return '₩0';
  return `₩${Math.round(n).toLocaleString('ko-KR')}`;
}

export function formatPct(value: number | string): string {
  const n = Number(value);
  if (isNaN(n)) return '0.00%';
  return `${(n * 100).toFixed(2)}%`;
}

export function formatNumber(value: number | string): string {
  const n = Number(value);
  if (isNaN(n)) return '0';
  return n.toLocaleString('ko-KR');
}

export const MONTHS_KO = [
  '1월', '2월', '3월', '4월', '5월', '6월',
  '7월', '8월', '9월', '10월', '11월', '12월',
];

export const MONTHS_EN = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const STATUS_LABELS: Record<PnlStatus, string> = {
  draft: '초안',
  submitted: '제출됨',
  oc_review: 'OC 검토중',
  oc_approved: 'OC 승인',
  head_review: '헤드 검토중',
  final_approved: '최종 승인',
  revision_requested: '수정 요청',
};

export const STATUS_COLORS: Record<PnlStatus, string> = {
  draft: 'bg-gray-100 text-gray-700',
  submitted: 'bg-blue-100 text-blue-700',
  oc_review: 'bg-yellow-100 text-yellow-700',
  oc_approved: 'bg-teal-100 text-teal-700',
  head_review: 'bg-purple-100 text-purple-700',
  final_approved: 'bg-green-100 text-green-700',
  revision_requested: 'bg-red-100 text-red-700',
};

export function canEdit(status: PnlStatus): boolean {
  return status === 'draft' || status === 'revision_requested';
}

export function canSubmit(status: PnlStatus): boolean {
  return status === 'draft' || status === 'revision_requested';
}

export function canOcReview(status: PnlStatus): boolean {
  return status === 'submitted' || status === 'oc_review';
}

export function canHeadReview(status: PnlStatus): boolean {
  return status === 'oc_approved' || status === 'head_review';
}
