import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as nodemailer from 'nodemailer';
import { Notification, NotificationType } from '../entities/notification.entity';
import { ConfigService } from '@nestjs/config';

export interface CreateNotificationDto {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  pnlRecordId?: string;
  storeName?: string;
  month?: number;
  year?: number;
  email?: string;
}

@Injectable()
export class NotificationsService {
  private transporter: nodemailer.Transporter;

  constructor(
    @InjectRepository(Notification) private readonly repo: Repository<Notification>,
    private readonly cfg: ConfigService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: cfg.get('SMTP_HOST'),
      port: +cfg.get('SMTP_PORT', 587),
      secure: false,
      auth: {
        user: cfg.get('SMTP_USER'),
        pass: cfg.get('SMTP_PASS'),
      },
    });
  }

  async create(dto: CreateNotificationDto): Promise<Notification> {
    const notif = this.repo.create({
      userId: dto.userId,
      type: dto.type,
      title: dto.title,
      message: dto.message,
      pnlRecordId: dto.pnlRecordId,
      storeName: dto.storeName,
      month: dto.month,
      year: dto.year,
    });
    const saved = await this.repo.save(notif);

    if (dto.email && this.cfg.get('SMTP_USER')) {
      this.sendEmail(dto.email, dto.title, dto.message).catch(() => {});
    }

    return saved;
  }

  async getForUser(userId: string): Promise<Notification[]> {
    return this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: 50,
    });
  }

  async getUnreadCount(userId: string): Promise<number> {
    return this.repo.count({ where: { userId, isRead: false } });
  }

  async markRead(id: string, userId: string): Promise<void> {
    await this.repo.update({ id, userId }, { isRead: true });
  }

  async markAllRead(userId: string): Promise<void> {
    await this.repo.update({ userId, isRead: false }, { isRead: true });
  }

  private async sendEmail(to: string, subject: string, text: string): Promise<void> {
    const from = this.cfg.get('SMTP_USER');
    if (!from) return;
    await this.transporter.sendMail({ from, to, subject, text });
  }

  async notifyWorkflowEvent(params: {
    userIds: string[];
    type: NotificationType;
    storeName: string;
    month: number;
    year: number;
    pnlRecordId: string;
    comment?: string;
    emails?: string[];
  }) {
    const titleMap: Record<NotificationType, string> = {
      [NotificationType.SUBMISSION]: `New P&L Submission — ${params.storeName}`,
      [NotificationType.APPROVED]: `P&L Approved — ${params.storeName}`,
      [NotificationType.REJECTED]: `P&L Rejected — ${params.storeName}`,
      [NotificationType.REVISION_REQUESTED]: `Revision Requested — ${params.storeName}`,
    };

    const monthStr = `${params.year}/${String(params.month).padStart(2, '0')}`;
    const baseMsg = `Store: ${params.storeName} | Period: ${monthStr}`;
    const msg = params.comment
      ? `${baseMsg}\nComment: ${params.comment}`
      : baseMsg;

    await Promise.all(
      params.userIds.map((userId, i) =>
        this.create({
          userId,
          type: params.type,
          title: titleMap[params.type],
          message: msg,
          pnlRecordId: params.pnlRecordId,
          storeName: params.storeName,
          month: params.month,
          year: params.year,
          email: params.emails?.[i],
        }),
      ),
    );
  }
}
