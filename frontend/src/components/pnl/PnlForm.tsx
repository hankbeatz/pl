'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { pnlApi, storesApi } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { formatKRW, formatPct, canEdit, canSubmit } from '@/lib/utils';
import toast from 'react-hot-toast';
import type { PnlRecord } from '@/types';
import StatusBadge from '@/components/ui/StatusBadge';
import { Save, Send, ChevronDown, ChevronRight } from 'lucide-react';

type Section = 'sales' | 'rawMaterial' | 'logistics' | 'labor' | 'rent' | 'delivery' | 'utilities' | 'other';

const daysInMonth = (year: number, month: number) => new Date(year, month, 0).getDate();

export default function PnlForm({ record }: { record?: PnlRecord }) {
  const { user } = useAuthStore();
  const qc = useQueryClient();
  const [openSections, setOpenSections] = useState<Set<Section>>(new Set(['sales']));

  const isEditMode = !record || canEdit(record.status);
  const recordInputs = record?.inputs;
  const calc = record?.calculations;

  const { register, watch, handleSubmit, reset } = useForm({
    defaultValues: {
      storeId: record?.storeId || user?.storeId || '',
      year: record?.year || new Date().getFullYear(),
      month: record?.month || new Date().getMonth() + 1,
      inputs: {
        tc_di: recordInputs?.tc_di ?? 0,
        ac_di: recordInputs?.ac_di ?? 0,
        tc_dv: recordInputs?.tc_dv ?? 0,
        ac_dv: recordInputs?.ac_dv ?? 0,
        wd: recordInputs?.wd ?? daysInMonth(record?.year || new Date().getFullYear(), record?.month || new Date().getMonth() + 1),
        rawMaterialCostRate: recordInputs?.rawMaterialCostRate ?? 0,
        rawMaterialVarianceRate: recordInputs?.rawMaterialVarianceRate ?? 0,
        rawMaterialWasteRate: recordInputs?.rawMaterialWasteRate ?? 0,
        rawMaterialOilRate: recordInputs?.rawMaterialOilRate ?? 0,
        boxCount: recordInputs?.boxCount ?? 0,
        managerHours: recordInputs?.managerHours ?? 0,
        assistantManagerCount: recordInputs?.assistantManagerCount ?? 0,
        assistantManagerHours: recordInputs?.assistantManagerHours ?? 0,
        assistantManagerSupportHours: recordInputs?.assistantManagerSupportHours ?? 0,
        tmCount: recordInputs?.tmCount ?? 0,
        tmHours: recordInputs?.tmHours ?? 0,
        tmSupportHours: recordInputs?.tmSupportHours ?? 0,
        rentLease: recordInputs?.rentLease ?? 0,
        rentManagement: recordInputs?.rentManagement ?? 0,
        deliveryFlatFeePerOrder: recordInputs?.deliveryFlatFeePerOrder ?? 0,
        utilityElectricity: recordInputs?.utilityElectricity ?? 0,
        utilityGas: recordInputs?.utilityGas ?? 0,
        utilityWater: recordInputs?.utilityWater ?? 0,
        advertisingRate: recordInputs?.advertisingRate ?? 0,
        otherExpenses1: recordInputs?.otherExpenses1 ?? 0,
        otherExpenses1Label: recordInputs?.otherExpenses1Label ?? '',
        otherExpenses2: recordInputs?.otherExpenses2 ?? 0,
        otherExpenses2Label: recordInputs?.otherExpenses2Label ?? '',
        otherExpenses3: recordInputs?.otherExpenses3 ?? 0,
        otherExpenses3Label: recordInputs?.otherExpenses3Label ?? '',
        notes: recordInputs?.notes ?? '',
      },
    },
  });

  const stores = useQuery({ queryKey: ['stores'], queryFn: storesApi.getMyStores });

  const saveMutation = useMutation({
    mutationFn: (data: any) => pnlApi.saveDraft(data),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['pnl'] });
      toast.success('저장되었습니다.');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || '저장 실패'),
  });

  const submitMutation = useMutation({
    mutationFn: (id: string) => pnlApi.submit(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['pnl'] });
      toast.success('제출되었습니다!');
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || '제출 실패'),
  });

  const toggleSection = (s: Section) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.has(s) ? next.delete(s) : next.add(s);
      return next;
    });
  };

  const onSave = handleSubmit((data) => saveMutation.mutate(data));

  const SectionHeader = ({ id, label, badge }: { id: Section; label: string; badge?: string }) => (
    <button
      type="button"
      onClick={() => toggleSection(id)}
      className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
    >
      <div className="flex items-center gap-2">
        {openSections.has(id) ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
        <span className="font-semibold text-gray-800 text-sm">{label}</span>
        {badge && <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{badge}</span>}
      </div>
    </button>
  );

  const InputRow = ({ label, name, type = 'number', step = 'any', disabled = false }: any) => (
    <div className="grid grid-cols-2 gap-4 items-center py-2 border-b last:border-0">
      <label className="text-sm text-gray-600">{label}</label>
      <input
        type={type}
        step={step}
        className={`input text-right ${disabled ? 'bg-gray-50 text-gray-500' : ''}`}
        disabled={disabled || !isEditMode}
        {...register(name, { valueAsNumber: type === 'number' })}
      />
    </div>
  );

  const CalcRow = ({ label, value, isRate = false, highlight = false }: any) => (
    <div className={`grid grid-cols-2 gap-4 items-center py-2 border-b last:border-0 ${highlight ? 'bg-green-50' : ''}`}>
      <span className="text-sm text-gray-500 italic">{label} (계산값)</span>
      <span className={`text-right text-sm font-semibold ${highlight ? 'text-green-700' : 'text-gray-700'}`}>
        {isRate ? formatPct(value) : formatKRW(value)}
      </span>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {record && <StatusBadge status={record.status} />}
          {record && <span className="text-sm text-gray-500">v{record.version}</span>}
        </div>
        {isEditMode && (
          <div className="flex gap-2">
            <button type="button" onClick={onSave} disabled={saveMutation.isPending} className="btn-secondary">
              <Save className="h-4 w-4" />
              {saveMutation.isPending ? '저장중...' : '임시저장'}
            </button>
            {record && canSubmit(record.status) && (
              <button
                type="button"
                onClick={() => submitMutation.mutate(record.id)}
                disabled={submitMutation.isPending}
                className="btn-primary"
              >
                <Send className="h-4 w-4" />
                {submitMutation.isPending ? '제출중...' : '제출'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Store / Period */}
      {!record && (
        <div className="card">
          <h3 className="section-title">기본 정보</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="label">매장</label>
              <select className="input" {...register('storeId')}>
                <option value="">매장 선택</option>
                {(stores.data || []).map((s: any) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">연도</label>
              <input type="number" className="input" {...register('year', { valueAsNumber: true })} />
            </div>
            <div>
              <label className="label">월</label>
              <select className="input" {...register('month', { valueAsNumber: true })}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i+1} value={i+1}>{i+1}월</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Sales Section */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="sales" label="A. 매출 드라이버" />
        {openSections.has('sales') && (
          <div className="p-4 space-y-1">
            <InputRow label="T/C DI (홀 거래건수/일)" name="inputs.tc_di" />
            <InputRow label="A/C DI (홀 객단가)" name="inputs.ac_di" />
            <InputRow label="T/C DV (배달 거래건수/일)" name="inputs.tc_dv" />
            <InputRow label="A/C DV (배달 객단가)" name="inputs.ac_dv" />
            <InputRow label="WD (영업일수)" name="inputs.wd" step="1" />
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="ADS DI" value={calc.ads_di} />
                <CalcRow label="ADS DV" value={calc.ads_dv} />
                <CalcRow label="ADS (합계)" value={calc.ads} />
                <CalcRow label="매출 (SALES)" value={calc.sales} highlight />
                <CalcRow label="배달 매출 (SALES_DV)" value={calc.sales_dv} />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Raw Material */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="rawMaterial" label="B-1. 원재료비" badge={calc ? formatPct(calc.rawMaterialRate) : ''} />
        {openSections.has('rawMaterial') && (
          <div className="p-4 space-y-1">
            <InputRow label="원가율 (%)" name="inputs.rawMaterialCostRate" step="0.001" />
            <InputRow label="편차율 (%)" name="inputs.rawMaterialVarianceRate" step="0.001" />
            <InputRow label="폐기율 (%)" name="inputs.rawMaterialWasteRate" step="0.001" />
            <InputRow label="폐유율 (%)" name="inputs.rawMaterialOilRate" step="0.001" />
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="원재료율" value={calc.rawMaterialRate} isRate />
                <CalcRow label="원재료비" value={calc.rawMaterialCost} highlight />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Logistics */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="logistics" label="B-2. 물류비" badge={calc ? formatKRW(calc.logisticsCost) : ''} />
        {openSections.has('logistics') && (
          <div className="p-4 space-y-1">
            <InputRow label="BOX 수" name="inputs.boxCount" step="1" />
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="물류비" value={calc.logisticsCost} highlight />
                <CalcRow label="물류율" value={calc.logisticsRate} isRate />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Labor */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="labor" label="B-3. 인건비" badge={calc ? formatKRW(calc.laborCost) : ''} />
        {openSections.has('labor') && (
          <div className="p-4 space-y-1">
            <InputRow label="점장 시간 (hrs)" name="inputs.managerHours" />
            <InputRow label="매니저 수" name="inputs.assistantManagerCount" step="1" />
            <InputRow label="매니저 정규시간 (hrs)" name="inputs.assistantManagerHours" />
            <InputRow label="매니저 지원시간 (hrs)" name="inputs.assistantManagerSupportHours" />
            <InputRow label="TM 수" name="inputs.tmCount" step="1" />
            <InputRow label="TM 정규시간 (hrs)" name="inputs.tmHours" />
            <InputRow label="TM 지원시간 (hrs)" name="inputs.tmSupportHours" />
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="총 근무시간" value={calc.totalWorkHours} />
                <CalcRow label="인건비" value={calc.laborCost} highlight />
                <CalcRow label="인건비율" value={calc.laborRate} isRate />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rent */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="rent" label="B-4. 임대료" badge={calc ? formatKRW(calc.rentCost) : ''} />
        {openSections.has('rent') && (
          <div className="p-4 space-y-1">
            <InputRow label="임차료 (KRW)" name="inputs.rentLease" step="1" />
            <InputRow label="관리비 (KRW)" name="inputs.rentManagement" step="1" />
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="매장임대료" value={calc.rentCost} highlight />
                <CalcRow label="임대율" value={calc.rentRate} isRate />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delivery */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="delivery" label="B-5. 배달비" badge={calc ? formatKRW(calc.totalDeliveryCost) : ''} />
        {openSections.has('delivery') && (
          <div className="p-4 space-y-1">
            <InputRow label="배달비 (주문당 고정, KRW)" name="inputs.deliveryFlatFeePerOrder" step="1" />
            <p className="text-xs text-gray-400 mt-1">※ 카드수수료율, 배달수수료율은 시스템 설정값 적용</p>
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="카드수수료" value={calc.cardFee} />
                <CalcRow label="배달수수료" value={calc.deliveryCommission} />
                <CalcRow label="고정배달비" value={calc.deliveryFixedCost} />
                <CalcRow label="총 배달비" value={calc.totalDeliveryCost} highlight />
                <CalcRow label="배달율" value={calc.deliveryRate} isRate />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Utilities */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="utilities" label="B-6. 수도광열비 / 로열티 / 광고비" badge={calc ? formatKRW((calc.utilityCost || 0) + (calc.royaltyCost || 0) + (calc.advertisingCost || 0)) : ''} />
        {openSections.has('utilities') && (
          <div className="p-4 space-y-1">
            <InputRow label="전기 (KRW)" name="inputs.utilityElectricity" step="1" />
            <InputRow label="가스 (KRW)" name="inputs.utilityGas" step="1" />
            <InputRow label="수도 (KRW)" name="inputs.utilityWater" step="1" />
            <InputRow label="광고율 (%)" name="inputs.advertisingRate" step="0.001" />
            <p className="text-xs text-gray-400 mt-1">※ 로열티율은 시스템 설정값 적용</p>
            {calc && (
              <div className="mt-4 pt-4 border-t space-y-1">
                <CalcRow label="수도광열비" value={calc.utilityCost} highlight />
                <CalcRow label="수광율" value={calc.utilityRate} isRate />
                <CalcRow label="로열티" value={calc.royaltyCost} highlight />
                <CalcRow label="로율" value={calc.royaltyRate} isRate />
                <CalcRow label="광고비" value={calc.advertisingCost} highlight />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Other */}
      <div className="card p-0 overflow-hidden">
        <SectionHeader id="other" label="B-7. 기타비용" badge={calc ? formatKRW(calc.otherCost) : ''} />
        {openSections.has('other') && (
          <div className="p-4 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="grid grid-cols-3 gap-2">
                <input className="input col-span-1 text-sm" placeholder={`항목명 ${n}`}
                  disabled={!isEditMode}
                  {...register(`inputs.otherExpenses${n}Label` as any)}
                />
                <input type="number" step="1" className="input col-span-2 text-right"
                  disabled={!isEditMode}
                  {...register(`inputs.otherExpenses${n}` as any, { valueAsNumber: true })}
                />
              </div>
            ))}
            <div>
              <label className="label mt-2">비고</label>
              <textarea className="input" rows={2} disabled={!isEditMode} {...register('inputs.notes')} />
            </div>
            {calc && (
              <div className="mt-2 pt-4 border-t space-y-1">
                <CalcRow label="기타비용" value={calc.otherCost} highlight />
                <CalcRow label="기타율" value={calc.otherRate} isRate />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Summary */}
      {calc && (
        <div className="card bg-gradient-to-br from-green-900 to-green-700 text-white">
          <h3 className="font-bold text-lg mb-4">최종 요약</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-green-200">총 매출</p>
              <p className="text-xl font-bold">{formatKRW(calc.sales)}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="text-xs text-green-200">B.직접비</p>
              <p className="text-xl font-bold">{formatKRW(calc.totalDirectCost)}</p>
            </div>
            <div className={`rounded-lg p-3 ${Number(calc.ebitda) >= 0 ? 'bg-green-500/30' : 'bg-red-500/30'}`}>
              <p className="text-xs text-green-200">EBITDA</p>
              <p className="text-xl font-bold">{formatKRW(calc.ebitda)}</p>
            </div>
            <div className={`rounded-lg p-3 ${Number(calc.ebitdaRate) >= 0 ? 'bg-green-500/30' : 'bg-red-500/30'}`}>
              <p className="text-xs text-green-200">이익률</p>
              <p className="text-xl font-bold">{formatPct(calc.ebitdaRate)}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
