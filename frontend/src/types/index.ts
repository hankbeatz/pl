export type UserRole = 'store_manager' | 'oc' | 'head' | 'admin';

export type PnlStatus =
  | 'draft'
  | 'submitted'
  | 'oc_review'
  | 'oc_approved'
  | 'head_review'
  | 'final_approved'
  | 'revision_requested';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  storeId?: string;
}

export interface Store {
  id: string;
  code: string;
  name: string;
  address?: string;
  region?: string;
  isActive: boolean;
}

export interface SystemConfig {
  id: string;
  key: string;
  value: number;
  description?: string;
  unit?: string;
}

export interface PnlInputs {
  id: string;
  recordId: string;
  tc_di: number;
  ac_di: number;
  tc_dv: number;
  ac_dv: number;
  wd: number;
  rawMaterialCostRate: number;
  rawMaterialVarianceRate: number;
  rawMaterialWasteRate: number;
  rawMaterialOilRate: number;
  boxCount: number;
  managerHours: number;
  assistantManagerCount: number;
  assistantManagerHours: number;
  assistantManagerSupportHours: number;
  tmCount: number;
  tmHours: number;
  tmSupportHours: number;
  rentLease: number;
  rentManagement: number;
  deliveryFlatFeePerOrder: number;
  utilityElectricity: number;
  utilityGas: number;
  utilityWater: number;
  advertisingRate: number;
  otherExpenses1: number;
  otherExpenses2: number;
  otherExpenses3: number;
  otherExpenses1Label?: string;
  otherExpenses2Label?: string;
  otherExpenses3Label?: string;
  notes?: string;
}

export interface PnlCalculations {
  id: string;
  recordId: string;
  ads_di: number;
  ads_dv: number;
  ads: number;
  sales: number;
  sales_dv: number;
  rawMaterialRate: number;
  rawMaterialCost: number;
  logisticsCost: number;
  logisticsRate: number;
  totalWorkHours: number;
  laborCost: number;
  laborRate: number;
  rentCost: number;
  rentRate: number;
  cardFee: number;
  deliveryCommission: number;
  deliveryFixedCost: number;
  totalDeliveryCost: number;
  deliveryRate: number;
  utilityCost: number;
  utilityRate: number;
  royaltyCost: number;
  royaltyRate: number;
  advertisingCost: number;
  advertisingRate: number;
  otherCost: number;
  otherRate: number;
  totalDirectCost: number;
  ebitda: number;
  ebitdaRate: number;
}

export interface PnlRecord {
  id: string;
  storeId: string;
  store: Store;
  year: number;
  month: number;
  status: PnlStatus;
  version: number;
  submittedAt?: string;
  ocApprovedAt?: string;
  headApprovedAt?: string;
  inputs?: PnlInputs;
  calculations?: PnlCalculations;
  createdAt: string;
  updatedAt: string;
}

export interface Approval {
  id: string;
  pnlRecordId: string;
  reviewerId: string;
  reviewer: User;
  action: string;
  comment?: string;
  createdAt: string;
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  storeName?: string;
  month?: number;
  year?: number;
  createdAt: string;
}

export interface DashboardKpis {
  totalSales: number;
  totalCost: number;
  totalEbitda: number;
  avgMargin: number;
  storeCount: number;
}

export interface MonthlyTrend {
  month: number;
  sales: number;
  ebitda: number;
  sales_di: number;
  sales_dv: number;
}

export interface StoreComparison {
  name: string;
  sales: number;
  ebitda: number;
  margin: number;
}

export interface CostBreakdown {
  rawMaterial: number;
  logistics: number;
  labor: number;
  rent: number;
  delivery: number;
  utility: number;
  royalty: number;
  advertising: number;
  other: number;
}
