'use client';

import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { storesApi, usersApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Edit2, Trash2, Link2 } from 'lucide-react';

function StoreModal({ store, onClose }: { store?: any; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState({
    code: store?.code || '',
    name: store?.name || '',
    address: store?.address || '',
    region: store?.region || '',
  });

  const mutation = useMutation({
    mutationFn: () => store ? storesApi.update(store.id, form) : storesApi.create(form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stores-all'] }); toast.success(store ? '수정됨' : '생성됨'); onClose(); },
    onError: (err: any) => toast.error(err?.response?.data?.message || '오류'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold mb-4">{store ? '매장 편집' : '매장 추가'}</h2>
        <div className="space-y-3">
          <div><label className="label">매장 코드</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} /></div>
          <div><label className="label">매장명</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">주소</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><label className="label">지역</label><input className="input" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} /></div>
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

export default function StoresPage() {
  const [showModal, setShowModal] = useState(false);
  const [editStore, setEditStore] = useState<any>(null);
  const qc = useQueryClient();

  const { data: stores } = useQuery({ queryKey: ['stores-all'], queryFn: storesApi.getAll });

  const deleteMutation = useMutation({
    mutationFn: storesApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stores-all'] }); toast.success('비활성화됨'); },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">매장 관리</h1>
          <p className="text-sm text-gray-500">매장 정보 및 OC 배정 관리</p>
        </div>
        <button onClick={() => { setEditStore(null); setShowModal(true); }} className="btn-primary">
          <Plus className="h-4 w-4" /> 매장 추가
        </button>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="table-header">
              <th className="table-cell text-left">코드</th>
              <th className="table-cell text-left">매장명</th>
              <th className="table-cell text-left">주소</th>
              <th className="table-cell text-left">지역</th>
              <th className="table-cell text-left">상태</th>
              <th className="table-cell"></th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(stores || []).map((s: any) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="table-cell font-mono text-xs text-gray-500">{s.code}</td>
                <td className="table-cell font-semibold">{s.name}</td>
                <td className="table-cell text-gray-500 text-xs">{s.address || '—'}</td>
                <td className="table-cell"><span className="badge bg-gray-100 text-gray-600">{s.region || '—'}</span></td>
                <td className="table-cell">
                  <span className={`badge ${s.isActive ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {s.isActive ? '운영중' : '비활성'}
                  </span>
                </td>
                <td className="table-cell">
                  <div className="flex gap-1">
                    <button onClick={() => { setEditStore(s); setShowModal(true); }} className="p-1 hover:bg-gray-100 rounded">
                      <Edit2 className="h-3.5 w-3.5 text-gray-500" />
                    </button>
                    <button onClick={() => { if (confirm('비활성화?')) deleteMutation.mutate(s.id); }} className="p-1 hover:bg-red-50 rounded">
                      <Trash2 className="h-3.5 w-3.5 text-red-500" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && <StoreModal store={editStore} onClose={() => setShowModal(false)} />}
    </div>
  );
}
