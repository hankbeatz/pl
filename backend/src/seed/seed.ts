import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { config } from 'dotenv';
config();

import { User, UserRole } from '../entities/user.entity';
import { Store } from '../entities/store.entity';
import { UserStoreMapping } from '../entities/user-store-mapping.entity';
import { SystemConfig } from '../entities/system-config.entity';
import { PnlRecord, PnlStatus } from '../entities/pnl-record.entity';
import { PnlInputs } from '../entities/pnl-inputs.entity';
import { PnlCalculations } from '../entities/pnl-calculations.entity';
import { Approval } from '../entities/approval.entity';
import { Notification } from '../entities/notification.entity';
import { calculatePnL } from '../pnl/calculation-engine/calculator';

const ds = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: +process.env.DB_PORT || 5432,
  username: process.env.DB_USER || 'pluser',
  password: process.env.DB_PASS || 'plpass',
  database: process.env.DB_NAME || 'pl_management',
  entities: [User, Store, UserStoreMapping, SystemConfig, PnlRecord, PnlInputs, PnlCalculations, Approval, Notification],
  synchronize: true,
});

async function seed() {
  await ds.initialize();
  console.log('🌱 Seeding database...');

  // System configs
  const configRepo = ds.getRepository(SystemConfig);
  const configs = [
    { key: 'hourly_wage', value: 9860, description: '시급 (Hourly Wage)', unit: 'KRW/hr' },
    { key: 'box_unit_price', value: 850, description: '물류 객단가 (Box Unit Price)', unit: 'KRW' },
    { key: 'card_fee_rate', value: 0.025, description: '카드수수료율 (Card Fee Rate)', unit: '%' },
    { key: 'delivery_fee_rate', value: 0.058, description: '배달수수료율 (Delivery Commission Rate)', unit: '%' },
    { key: 'royalty_rate', value: 0.05, description: '로열티율 (Royalty Rate)', unit: '%' },
    { key: 'advertising_rate', value: 0.02, description: '광고율 (Advertising Rate)', unit: '%' },
  ];
  for (const c of configs) {
    const existing = await configRepo.findOne({ where: { key: c.key } });
    if (!existing) await configRepo.save(configRepo.create(c));
  }
  console.log('✅ System configs seeded');

  // Users
  const userRepo = ds.getRepository(User);
  const hash = async (p: string) => bcrypt.hash(p, 12);

  const users: Partial<User>[] = [
    { email: 'admin@popeyes.kr', passwordHash: await hash('admin123'), name: 'System Admin', role: UserRole.ADMIN },
    { email: 'head@popeyes.kr', passwordHash: await hash('head123'), name: 'Kim Minjun (Head)', role: UserRole.HEAD },
    { email: 'oc1@popeyes.kr', passwordHash: await hash('oc123'), name: 'Lee Jihye (OC)', role: UserRole.OC },
    { email: 'oc2@popeyes.kr', passwordHash: await hash('oc123'), name: 'Park Sooyeon (OC)', role: UserRole.OC },
    { email: 'store1@popeyes.kr', passwordHash: await hash('store123'), name: 'Choi Junho (강남)', role: UserRole.STORE_MANAGER },
    { email: 'store2@popeyes.kr', passwordHash: await hash('store123'), name: 'Yoon Minji (홍대)', role: UserRole.STORE_MANAGER },
    { email: 'store3@popeyes.kr', passwordHash: await hash('store123'), name: 'Han Seojun (신촌)', role: UserRole.STORE_MANAGER },
    { email: 'store4@popeyes.kr', passwordHash: await hash('store123'), name: 'Im Naeun (부산)', role: UserRole.STORE_MANAGER },
  ];

  const savedUsers: User[] = [];
  for (const u of users) {
    let user = await userRepo.findOne({ where: { email: u.email } });
    if (!user) user = await userRepo.save(userRepo.create(u));
    savedUsers.push(user);
  }
  console.log('✅ Users seeded');

  // Stores
  const storeRepo = ds.getRepository(Store);
  const storeData = [
    { code: 'KN01', name: '강남점', address: '서울 강남구 테헤란로 123', region: '서울' },
    { code: 'HD01', name: '홍대점', address: '서울 마포구 홍익로 456', region: '서울' },
    { code: 'SC01', name: '신촌점', address: '서울 서대문구 연세로 789', region: '서울' },
    { code: 'BS01', name: '부산본점', address: '부산 해운대구 해운대로 321', region: '부산' },
  ];

  const savedStores: Store[] = [];
  for (const s of storeData) {
    let store = await storeRepo.findOne({ where: { code: s.code } });
    if (!store) store = await storeRepo.save(storeRepo.create(s));
    savedStores.push(store);
  }
  console.log('✅ Stores seeded');

  // Assign store to store managers
  const [, , , , sm1, sm2, sm3, sm4] = savedUsers;
  await userRepo.update(sm1.id, { storeId: savedStores[0].id });
  await userRepo.update(sm2.id, { storeId: savedStores[1].id });
  await userRepo.update(sm3.id, { storeId: savedStores[2].id });
  await userRepo.update(sm4.id, { storeId: savedStores[3].id });

  // OC assignments
  const mappingRepo = ds.getRepository(UserStoreMapping);
  const [, , oc1, oc2] = savedUsers;
  const ocMappings = [
    { userId: oc1.id, storeId: savedStores[0].id },
    { userId: oc1.id, storeId: savedStores[1].id },
    { userId: oc2.id, storeId: savedStores[2].id },
    { userId: oc2.id, storeId: savedStores[3].id },
  ];
  for (const m of ocMappings) {
    const existing = await mappingRepo.findOne({ where: { userId: m.userId, storeId: m.storeId } });
    if (!existing) await mappingRepo.save(mappingRepo.create(m));
  }
  console.log('✅ OC mappings seeded');

  // Sample P&L records
  const recordRepo = ds.getRepository(PnlRecord);
  const inputsRepo = ds.getRepository(PnlInputs);
  const calcRepo = ds.getRepository(PnlCalculations);

  const configMap: Record<string, number> = {
    hourly_wage: 9860,
    box_unit_price: 850,
    card_fee_rate: 0.025,
    delivery_fee_rate: 0.058,
    royalty_rate: 0.05,
    advertising_rate: 0.02,
  };

  const sampleInputs = [
    { tc_di: 120, ac_di: 18500, tc_dv: 85, ac_dv: 22000, wd: 31 },
    { tc_di: 100, ac_di: 17500, tc_dv: 70, ac_dv: 21000, wd: 28 },
    { tc_di: 135, ac_di: 19000, tc_dv: 90, ac_dv: 23000, wd: 31 },
    { tc_di: 90, ac_di: 16000, tc_dv: 60, ac_dv: 20000, wd: 30 },
  ];

  for (let si = 0; si < savedStores.length; si++) {
    const store = savedStores[si];
    const inp = sampleInputs[si];

    for (let month = 1; month <= 3; month++) {
      const existing = await recordRepo.findOne({
        where: { storeId: store.id, year: 2025, month },
      });
      if (existing) continue;

      const record = await recordRepo.save(
        recordRepo.create({
          storeId: store.id,
          year: 2025,
          month,
          status: month < 3 ? PnlStatus.FINAL_APPROVED : PnlStatus.SUBMITTED,
          submittedById: [sm1, sm2, sm3, sm4][si].id,
          submittedAt: new Date(`2025-${month + 1}-05`),
        }),
      );

      const inputs = await inputsRepo.save(
        inputsRepo.create({
          recordId: record.id,
          ...inp,
          rawMaterialCostRate: 0.28,
          rawMaterialVarianceRate: 0.02,
          rawMaterialWasteRate: 0.01,
          rawMaterialOilRate: 0.005,
          boxCount: inp.tc_di * inp.wd * 0.8,
          managerHours: 200,
          assistantManagerCount: 2,
          assistantManagerHours: 160,
          assistantManagerSupportHours: 20,
          tmCount: 8,
          tmHours: 120,
          tmSupportHours: 10,
          rentLease: 3500000,
          rentManagement: 500000,
          deliveryFlatFeePerOrder: 500,
          utilityElectricity: 800000,
          utilityGas: 300000,
          utilityWater: 100000,
          advertisingRate: 0.02,
          otherExpenses1: 200000,
          otherExpenses1Label: '소모품',
        }),
      );

      const calcInput = {
        tc_di: inp.tc_di, ac_di: inp.ac_di, tc_dv: inp.tc_dv, ac_dv: inp.ac_dv, wd: inp.wd,
        rawMaterialCostRate: 0.28, rawMaterialVarianceRate: 0.02,
        rawMaterialWasteRate: 0.01, rawMaterialOilRate: 0.005,
        boxCount: inp.tc_di * inp.wd * 0.8,
        boxUnitPrice: configMap.box_unit_price,
        managerHours: 200, assistantManagerCount: 2,
        assistantManagerHours: 160, assistantManagerSupportHours: 20,
        tmCount: 8, tmHours: 120, tmSupportHours: 10,
        hourlyWage: configMap.hourly_wage,
        rentLease: 3500000, rentManagement: 500000,
        deliveryFlatFeePerOrder: 500,
        cardFeeRate: configMap.card_fee_rate,
        deliveryFeeRate: configMap.delivery_fee_rate,
        utilityElectricity: 800000, utilityGas: 300000, utilityWater: 100000,
        royaltyRate: configMap.royalty_rate,
        advertisingRate: 0.02,
        otherExpenses1: 200000, otherExpenses2: 0, otherExpenses3: 0,
      };
      const result = calculatePnL(calcInput);
      await calcRepo.save(calcRepo.create({ recordId: record.id, ...result }));
    }
  }
  console.log('✅ Sample P&L records seeded');

  await ds.destroy();
  console.log('🎉 Seeding complete!');
  console.log('');
  console.log('Test accounts:');
  console.log('  admin@popeyes.kr / admin123  (Admin)');
  console.log('  head@popeyes.kr  / head123   (Head of Ops)');
  console.log('  oc1@popeyes.kr   / oc123     (OC - 강남/홍대)');
  console.log('  store1@popeyes.kr / store123  (Store Manager - 강남점)');
}

seed().catch((e) => { console.error(e); process.exit(1); });
