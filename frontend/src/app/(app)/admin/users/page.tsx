'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { usersApi } from '@/lib/api';
import toast from 'react-hot-toast';
import type { UserRole } from '@/types';
import { Plus, Edit2, Trash2 } from 'lucide-react';

const ROLE_LABELS: Record<UserRole, string> = {
  store_manager: '매장 관리자',
  oc: '운영 코디',
  head: '운영 총괄',
  admin: '시스템 관리자',
};

function UserModal({ user, onClose }: { user?: any; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    email: user?.email || '',
    name: user?.name || '',
    password: '',
    role: user?.role || 'store_manager',
    storeId: user?.storeId || '',
  });

  const mutation = useMutation({
    mutationFn: () =>
      user
        ? usersApi.update(user.id, { name: form.name, role: form.role as UserRole, storeId: form.storeId || undefined, ...(form.password ? { password: form.password } : {}) })
        : usersApi.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success(user ? '수정됨' : '생성됨'); onClose(); },
    onError: (err: any) => toast.error(err?.response?.data?.message || '오류'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-4">{user ? '사용자 편집' : '사용자 추가'}</h2>
        <div className="space-y-3">
          <div>
            <label className="label">이름</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          {!user && (
            <div>
              <label className="label">이메일</label>
              <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
          )}
          <div>
            <label className="label">비밀번호 {user && '(변경시만 입력)'}</label>
            <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>
          <div>
            <label className="label">역할</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
              {Object.entries(ROLE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="btn-secondary">취소</button>
          <button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="btn-primary">
            {mutation.isPending ? '저장중...' : '저장'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UsersPage() {
  const [showModal, setShowModal] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const qc = useQueryClient();

  const { data: users, isLoading } = useQuery({ queryKey: ['users'], queryFn: usersApi.getAll });

  const deleteMutation = useMutation({
    mutationFn: usersApi.deactivate,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); toast.success('비활성화됨'); },
    onError: () => toast.error('오류'),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">사용자 관리</h1>
          <p className="text-sm text-gray-500">시스템 사용자 계정 관리</p>
        </div>
        <button onClick={() => { setEditUser(null); setShowModal(true); }} className="btn-primary">
          <Plus className="h-4 w-4" />
          사용자 추가
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="table-cell text-left">이름</th>
              <th className="table-cell text-left">이메일</th>
              <th className="table-cell text-left">역할</th>
              <th className="table-cell text-left">상태</th>
              <th className="table-cell text-left">가입일</th>
              <th className="table-cell"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {isLoading ? (
              <tr><td colSpan={6} className="table-cell text-center py-8 text-gray-400">불러오는 중...</td></tr>
            ) : (users || []).map((u: any) => (
              <tr key={u.id} className="hover:bg-gray-50">
                <td className="table-cell font-medium">{u.name}</td>
                <td className="table-cell text-gray-500">{u.email}</td>
                <td className="table-cell">
                  <span className="badge bg-blue-50 text-blue-700">{ROLE_LABELS[u.role as UserRole]}</span>
                </td>
                <td className="table-cell">
                  <span className={`badge ${u.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {u.isActive ? '활성' : '비활성'}
                  </span>
                </td>
                <td className="table-cell text-gray-400 text-xs">
                  {new Date(u.createdAt).toLocaleDateString('ko-KR')}
                </td>
                <td className="table-cell">
                  <div className="flex gap-2">
                    <button onClick={() => { setEditUser(u); setShowModal(true); }} className="p-1 hover:bg-gray-100 rounded">
                      <Edit2 className="h-3.5 w-3.5 text-gray-500" />
                    </button>
                    <button onClick={() => { if (confirm('비활성화하시겠습니까?')) deleteMutation.mutate(u.id); }} className="p-1 hover:bg-red-50 rounded">
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <UserModal user={editUser} onClose={() => setShowModal(false)} />
      )}
    </div>
  );
}
