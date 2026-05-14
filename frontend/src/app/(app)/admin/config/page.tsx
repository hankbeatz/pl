'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { configApi } from '@/lib/api';
import toast from 'react-hot-toast';
import { Save, Settings } from 'lucide-react';

const CONFIG_META: Record<string, { label: string; description: string; unit: string; isPercent?: boolean }> = {
  hourly_wage: { label: '시급', description: '아르바이트 시급', unit: 'KRW/hr' },
  box_unit_price: { label: '물류 객단가 (BOX당)', description: '박스 단위 물류비', unit: 'KRW' },
  card_fee_rate: { label: '카드 수수료율', description: '배달 카드결제 수수료', unit: '%', isPercent: true },
  delivery_fee_rate: { label: '배달 수수료율', description: '배달 플랫폼 수수료', unit: '%', isPercent: true },
  royalty_rate: { label: '로열티율', description: '브랜드 로열티 비율', unit: '%', isPercent: true },
  advertising_rate: { label: '기본 광고율', description: '광고비 기본 비율 (매장 오버라이드 가능)', unit: '%', isPercent: true },
};

export default function ConfigPage() {
  const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});

  const { data: configs, isLoading } = useQuery({ queryKey: ['config'], queryFn: configApi.getAll });

  useEffect(() => {
    if (configs) {
      const map: Record<string, string> = {};
      configs.forEach((c: any) => {
        const meta = CONFIG_META[c.key];
        const v = Number(c.value);
        map[c.key] = meta?.isPercent ? String(v * 100) : String(v);
      });
      setValues(map);
    }
  }, [configs]);

  const mutation = useMutation({
    mutationFn: (updates: { key: string; value: number }[]) => configApi.bulkUpdate(updates),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['config'] }); toast.success('설정이 저장되었습니다.'); },
    onError: () => toast.error('저장 실패'),
  });

  const handleSave = () => {
    const updates = Object.entries(values).map(([key, val]) => {
      const meta = CONFIG_META[key];
      const numVal = parseFloat(val) || 0;
      return { key, value: meta?.isPercent ? numVal / 100 : numVal };
    });
    mutation.mutate(updates);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">시스템 설정</h1>
          <p className="text-sm text-gray-500">P&L 자동 계산에 사용되는 기준값 관리</p>
        </div>
        <button onClick={handleSave} disabled={mutation.isPending} className="btn-primary">
          <Save className="h-4 w-4" />
          {mutation.isPending ? '저장중...' : '저장'}
        </button>
      </div>

      {isLoading ? (
        <div className="py-12 text-center text-gray-400">불러오는 중...</div>
      ) : (
        <div className="card space-y-6">
          <div className="flex items-center gap-2 text-gray-500 text-sm">
            <Settings className="h-4 w-4" />
            모든 매장에 공통 적용되는 기준값입니다. 변경 시 즉시 계산에 반영됩니다.
          </div>
          <div className="divide-y">
            {Object.entries(CONFIG_META).map(([key, meta]) => (
              <div key={key} className="py-4 grid grid-cols-2 gap-4 items-center">
                <div>
                  <p className="font-medium text-gray-900 text-sm">{meta.label}</p>
                  <p className="text-xs text-gray-400">{meta.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={meta.isPercent ? '0.001' : '1'}
                    className="input text-right flex-1"
                    value={values[key] || ''}
                    onChange={(e) => setValues({ ...values, [key]: e.target.value })}
                  />
                  <span className="text-sm text-gray-400 w-12">{meta.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card bg-amber-50 border-amber-200">
        <p className="text-sm text-amber-800">
          <strong>⚠️ 주의:</strong> 기존에 저장된 P&L 계산값은 변경되지 않습니다. 새로운 계산에만 적용됩니다.
          기존 레코드를 재계산하려면 해당 레코드를 다시 저장해야 합니다.
        </p>
      </div>
    </div>
  );
}
