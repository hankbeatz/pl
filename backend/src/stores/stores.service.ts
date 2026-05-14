import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Store } from '../entities/store.entity';
import { UserStoreMapping } from '../entities/user-store-mapping.entity';
import { User, UserRole } from '../entities/user.entity';

@Injectable()
export class StoresService {
  constructor(
    @InjectRepository(Store) private readonly storeRepo: Repository<Store>,
    @InjectRepository(UserStoreMapping) private readonly mappingRepo: Repository<UserStoreMapping>,
  ) {}

  async findAll(): Promise<Store[]> {
    return this.storeRepo.find({ where: { isActive: true }, order: { name: 'ASC' } });
  }

  async findById(id: string): Promise<Store> {
    const store = await this.storeRepo.findOne({ where: { id } });
    if (!store) throw new NotFoundException('Store not found');
    return store;
  }

  async create(data: Partial<Store>): Promise<Store> {
    const store = this.storeRepo.create(data);
    return this.storeRepo.save(store);
  }

  async update(id: string, data: Partial<Store>): Promise<Store> {
    const store = await this.findById(id);
    Object.assign(store, data);
    return this.storeRepo.save(store);
  }

  async delete(id: string): Promise<void> {
    const store = await this.findById(id);
    store.isActive = false;
    await this.storeRepo.save(store);
  }

  async getStoresForUser(user: User): Promise<Store[]> {
    if (user.role === UserRole.ADMIN || user.role === UserRole.HEAD) {
      return this.findAll();
    }
    if (user.role === UserRole.STORE_MANAGER) {
      if (!user.storeId) return [];
      const store = await this.storeRepo.findOne({ where: { id: user.storeId, isActive: true } });
      return store ? [store] : [];
    }
    // OC — get assigned stores
    const mappings = await this.mappingRepo.find({
      where: { userId: user.id },
      relations: ['store'],
    });
    return mappings.map((m) => m.store).filter((s) => s.isActive);
  }

  async getStoreIdsForUser(user: User): Promise<string[]> {
    const stores = await this.getStoresForUser(user);
    return stores.map((s) => s.id);
  }

  async assignOcToStore(ocUserId: string, storeId: string): Promise<UserStoreMapping> {
    const existing = await this.mappingRepo.findOne({
      where: { userId: ocUserId, storeId },
    });
    if (existing) return existing;
    const mapping = this.mappingRepo.create({ userId: ocUserId, storeId });
    return this.mappingRepo.save(mapping);
  }

  async removeOcFromStore(ocUserId: string, storeId: string): Promise<void> {
    await this.mappingRepo.delete({ userId: ocUserId, storeId });
  }

  async getOcAssignments(ocUserId: string): Promise<UserStoreMapping[]> {
    return this.mappingRepo.find({
      where: { userId: ocUserId },
      relations: ['store'],
    });
  }

  async canUserAccessStore(user: User, storeId: string): Promise<boolean> {
    if (user.role === UserRole.ADMIN || user.role === UserRole.HEAD) return true;
    if (user.role === UserRole.STORE_MANAGER) return user.storeId === storeId;
    const mapping = await this.mappingRepo.findOne({
      where: { userId: user.id, storeId },
    });
    return !!mapping;
  }

  async assertUserCanAccessStore(user: User, storeId: string): Promise<void> {
    const allowed = await this.canUserAccessStore(user, storeId);
    if (!allowed) throw new ForbiddenException('Access denied to this store');
  }
}
