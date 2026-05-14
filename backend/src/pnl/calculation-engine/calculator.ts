export interface PnlInputData {
  // Sales Drivers
  tc_di: number;
  ac_di: number;
  tc_dv: number;
  ac_dv: number;
  wd: number;

  // Raw Materials
  rawMaterialCostRate: number;
  rawMaterialVarianceRate: number;
  rawMaterialWasteRate: number;
  rawMaterialOilRate: number;

  // Logistics
  boxCount: number;
  boxUnitPrice: number; // from system config: 객 단가

  // Labor
  managerHours: number;
  assistantManagerCount: number;
  assistantManagerHours: number;
  assistantManagerSupportHours: number;
  tmCount: number;
  tmHours: number;
  tmSupportHours: number;
  hourlyWage: number; // from system config: 시급

  // Rent
  rentLease: number;
  rentManagement: number;

  // Delivery
  deliveryFlatFeePerOrder: number;
  cardFeeRate: number;     // from system config
  deliveryFeeRate: number; // from system config

  // Utilities
  utilityElectricity: number;
  utilityGas: number;
  utilityWater: number;

  // Royalty
  royaltyRate: number; // from system config

  // Advertising
  advertisingRate: number;

  // Other
  otherExpenses1: number;
  otherExpenses2: number;
  otherExpenses3: number;
}

export interface PnlCalculationResult {
  // Sales
  ads_di: number;
  ads_dv: number;
  ads: number;
  sales: number;
  sales_dv: number;

  // Raw Materials
  rawMaterialRate: number;
  rawMaterialCost: number;

  // Logistics
  logisticsCost: number;
  logisticsRate: number;

  // Labor
  totalWorkHours: number;
  laborCost: number;
  laborRate: number;

  // Rent
  rentCost: number;
  rentRate: number;

  // Delivery
  cardFee: number;
  deliveryCommission: number;
  deliveryFixedCost: number;
  totalDeliveryCost: number;
  deliveryRate: number;

  // Utilities
  utilityCost: number;
  utilityRate: number;

  // Royalty
  royaltyCost: number;
  royaltyRate: number;

  // Advertising
  advertisingCost: number;
  advertisingRate: number;

  // Other
  otherCost: number;
  otherRate: number;

  // Totals
  totalDirectCost: number;
  ebitda: number;
  ebitdaRate: number;
}

function r2(n: number): number {
  if (!isFinite(n) || isNaN(n)) return 0;
  return Math.round(n * 100) / 100;
}

function r4(n: number): number {
  if (!isFinite(n) || isNaN(n)) return 0;
  return Math.round(n * 10000) / 10000;
}

function safeDiv(numerator: number, denominator: number): number {
  if (!denominator || denominator === 0) return 0;
  return numerator / denominator;
}

export function calculatePnL(input: PnlInputData): PnlCalculationResult {
  // ── 1. Sales ──────────────────────────────────────────
  const ads_di = r4(input.tc_di * input.ac_di);
  const ads_dv = r4(input.tc_dv * input.ac_dv);
  const ads = r4(ads_di + ads_dv);
  const sales = r2(ads * input.wd);
  const sales_dv = r2(input.tc_dv * input.ac_dv * input.wd);

  // ── 2-1. 원재료 ───────────────────────────────────────
  const rawMaterialRate = r4(
    input.rawMaterialCostRate +
    input.rawMaterialVarianceRate +
    input.rawMaterialWasteRate +
    input.rawMaterialOilRate,
  );
  const rawMaterialCost = r2(sales * rawMaterialRate);

  // ── 2-2. 물류비 ───────────────────────────────────────
  const logisticsCost = r2(input.boxCount * input.boxUnitPrice);
  const logisticsRate = r4(safeDiv(logisticsCost, sales));

  // ── 2-3. 인건비 ───────────────────────────────────────
  const totalWorkHours = r4(
    input.managerHours +
    input.assistantManagerCount * (input.assistantManagerHours + input.assistantManagerSupportHours) +
    input.tmCount * (input.tmHours + input.tmSupportHours),
  );
  const laborCost = r2(totalWorkHours * input.hourlyWage);
  const laborRate = r4(safeDiv(laborCost, sales));

  // ── 2-4. 임대료 ───────────────────────────────────────
  const rentCost = r2(input.rentLease + input.rentManagement);
  const rentRate = r4(safeDiv(rentCost, sales));

  // ── 2-5. 배달비 ───────────────────────────────────────
  const cardFee = r2(sales_dv * input.cardFeeRate);
  const deliveryCommission = r2(sales_dv * input.deliveryFeeRate);
  const deliveryFixedCost = r2(input.tc_dv * input.wd * input.deliveryFlatFeePerOrder);
  const totalDeliveryCost = r2(cardFee + deliveryCommission + deliveryFixedCost);
  const deliveryRate = r4(safeDiv(totalDeliveryCost, sales));

  // ── 2-6. 수도광열비 ────────────────────────────────────
  const utilityCost = r2(
    input.utilityElectricity + input.utilityGas + input.utilityWater,
  );
  const utilityRate = r4(safeDiv(utilityCost, sales));

  // ── 2-7. 로열티 ────────────────────────────────────────
  const royaltyCost = r2(sales * input.royaltyRate);
  const royaltyRate = r4(input.royaltyRate);

  // ── 2-8. 광고비 ────────────────────────────────────────
  const advertisingCost = r2(sales * input.advertisingRate);
  const advertisingRate = r4(input.advertisingRate);

  // ── 2-9. 기타 ──────────────────────────────────────────
  const otherCost = r2(
    input.otherExpenses1 + input.otherExpenses2 + input.otherExpenses3,
  );
  const otherRate = r4(safeDiv(otherCost, sales));

  // ── B. 직접비 합계 ─────────────────────────────────────
  const totalDirectCost = r2(
    rawMaterialCost +
    logisticsCost +
    laborCost +
    rentCost +
    totalDeliveryCost +
    utilityCost +
    royaltyCost +
    advertisingCost +
    otherCost,
  );

  // ── EBITDA ─────────────────────────────────────────────
  const ebitda = r2(sales - totalDirectCost);
  const ebitdaRate = r4(safeDiv(ebitda, sales));

  return {
    ads_di, ads_dv, ads, sales, sales_dv,
    rawMaterialRate, rawMaterialCost,
    logisticsCost, logisticsRate,
    totalWorkHours, laborCost, laborRate,
    rentCost, rentRate,
    cardFee, deliveryCommission, deliveryFixedCost, totalDeliveryCost, deliveryRate,
    utilityCost, utilityRate,
    royaltyCost, royaltyRate,
    advertisingCost, advertisingRate,
    otherCost, otherRate,
    totalDirectCost, ebitda, ebitdaRate,
  };
}
