import {
  Injectable, BadRequestException, ForbiddenException, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Approval, ApprovalAction } from '../entities/approval.entity';
import { PnlRecord, PnlStatus } from '../entities/pnl-record.entity';
import { User, UserRole } from '../entities/user.entity';
import { UserStoreMapping } from '../entities/user-store-mapping.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '../entities/notification.entity';

@Injectable()
export class ApprovalsService {
  constructor(
    @InjectRepository(Approval) private readonly approvalRepo: Repository<Approval>,
    @InjectRepository(PnlRecord) private readonly recordRepo: Repository<PnlRecord>,
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(UserStoreMapping) private readonly mappingRepo: Repository<UserStoreMapping>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async submit(record: PnlRecord, user: User): Promise<PnlRecord> {
    if (![PnlStatus.DRAFT, PnlStatus.REVISION_REQUESTED].includes(record.status)) {
      throw new BadRequestException('Can only submit draft or revision-requested records');
    }
    if (user.role === UserRole.STORE_MANAGER && user.storeId !== record.storeId) {
      throw new ForbiddenException('Cannot submit for another store');
    }

    record.status = PnlStatus.SUBMITTED;
    record.submittedById = user.id;
    record.submittedAt = new Date();
    await this.recordRepo.save(record);

    await this.createApprovalLog(record.id, user.id, ApprovalAction.SUBMIT, null);
    await this.notifyOCs(record, user);

    return record;
  }

  async ocAction(
    record: PnlRecord,
    reviewer: User,
    action: 'approve' | 'reject',
    comment?: string,
  ): Promise<PnlRecord> {
    if (record.status !== PnlStatus.SUBMITTED && record.status !== PnlStatus.OC_REVIEW) {
      throw new BadRequestException('Record is not in OC review stage');
    }

    if (action === 'approve') {
      record.status = PnlStatus.OC_APPROVED;
      record.ocApprovedById = reviewer.id;
      record.ocApprovedAt = new Date();
      await this.recordRepo.save(record);
      await this.createApprovalLog(record.id, reviewer.id, ApprovalAction.OC_APPROVE, comment);
      await this.notifyHeads(record, reviewer, comment);
    } else {
      record.status = PnlStatus.REVISION_REQUESTED;
      await this.recordRepo.save(record);
      await this.createApprovalLog(record.id, reviewer.id, ApprovalAction.OC_REJECT, comment);
      await this.notifyStoreManager(record, reviewer, comment, NotificationType.REVISION_REQUESTED);
    }

    return record;
  }

  async headAction(
    record: PnlRecord,
    reviewer: User,
    action: 'approve' | 'reject',
    comment?: string,
  ): Promise<PnlRecord> {
    if (record.status !== PnlStatus.OC_APPROVED && record.status !== PnlStatus.HEAD_REVIEW) {
      throw new BadRequestException('Record is not in Head review stage');
    }

    if (action === 'approve') {
      record.status = PnlStatus.FINAL_APPROVED;
      record.headApprovedById = reviewer.id;
      record.headApprovedAt = new Date();
      await this.recordRepo.save(record);
      await this.createApprovalLog(record.id, reviewer.id, ApprovalAction.HEAD_APPROVE, comment);
      await this.notifyStoreManager(record, reviewer, comment, NotificationType.APPROVED);
    } else {
      record.status = PnlStatus.REVISION_REQUESTED;
      await this.recordRepo.save(record);
      await this.createApprovalLog(record.id, reviewer.id, ApprovalAction.HEAD_REJECT, comment);
      await this.notifyStoreManager(record, reviewer, comment, NotificationType.REVISION_REQUESTED);
    }

    return record;
  }

  private async createApprovalLog(
    pnlRecordId: string,
    reviewerId: string,
    action: ApprovalAction,
    comment: string,
  ): Promise<Approval> {
    const approval = this.approvalRepo.create({ pnlRecordId, reviewerId, action, comment });
    return this.approvalRepo.save(approval);
  }

  private async notifyOCs(record: PnlRecord, submitter: User) {
    const mappings = await this.mappingRepo.find({
      where: { storeId: record.storeId },
      relations: ['user'],
    });
    const ocIds = mappings.filter((m) => m.user?.role === UserRole.OC).map((m) => m.userId);
    const ocEmails = mappings.filter((m) => m.user?.role === UserRole.OC).map((m) => m.user?.email);

    await this.notificationsService.notifyWorkflowEvent({
      userIds: ocIds,
      type: NotificationType.SUBMISSION,
      storeName: record.store?.name || '',
      month: record.month,
      year: record.year,
      pnlRecordId: record.id,
      emails: ocEmails,
    });
  }

  private async notifyHeads(record: PnlRecord, reviewer: User, comment?: string) {
    const heads = await this.userRepo.find({ where: { role: UserRole.HEAD, isActive: true } });
    await this.notificationsService.notifyWorkflowEvent({
      userIds: heads.map((h) => h.id),
      type: NotificationType.SUBMISSION,
      storeName: record.store?.name || '',
      month: record.month,
      year: record.year,
      pnlRecordId: record.id,
      comment,
      emails: heads.map((h) => h.email),
    });
  }

  private async notifyStoreManager(
    record: PnlRecord,
    reviewer: User,
    comment: string,
    type: NotificationType,
  ) {
    if (!record.submittedById) return;
    const submitter = await this.userRepo.findOne({ where: { id: record.submittedById } });
    if (!submitter) return;
    await this.notificationsService.notifyWorkflowEvent({
      userIds: [submitter.id],
      type,
      storeName: record.store?.name || '',
      month: record.month,
      year: record.year,
      pnlRecordId: record.id,
      comment,
      emails: [submitter.email],
    });
  }

  async getApprovalHistory(pnlRecordId: string): Promise<Approval[]> {
    return this.approvalRepo.find({
      where: { pnlRecordId },
      relations: ['reviewer'],
      order: { createdAt: 'ASC' },
    });
  }
}
