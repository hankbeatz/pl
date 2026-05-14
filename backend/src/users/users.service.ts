import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User, UserRole } from '../entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly repo: Repository<User>,
  ) {}

  async findAll(): Promise<User[]> {
    return this.repo.find({ order: { name: 'ASC' } });
  }

  async findByRole(role: UserRole): Promise<User[]> {
    return this.repo.find({ where: { role, isActive: true } });
  }

  async findById(id: string): Promise<User> {
    const user = await this.repo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async create(data: {
    email: string;
    password: string;
    name: string;
    role: UserRole;
    storeId?: string;
  }): Promise<User> {
    const passwordHash = await bcrypt.hash(data.password, 12);
    const user = this.repo.create({ ...data, passwordHash });
    return this.repo.save(user);
  }

  async update(id: string, data: Partial<User> & { password?: string }): Promise<User> {
    const user = await this.findById(id);
    if (data.password) {
      (data as any).passwordHash = await bcrypt.hash(data.password, 12);
      delete data.password;
    }
    Object.assign(user, data);
    return this.repo.save(user);
  }

  async deactivate(id: string): Promise<void> {
    const user = await this.findById(id);
    user.isActive = false;
    await this.repo.save(user);
  }
}
