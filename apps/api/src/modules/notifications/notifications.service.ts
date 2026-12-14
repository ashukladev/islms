import type {
  NotificationRecipientPreviewRequest,
  NotificationRecipientPreviewResponse,
  NotificationsListResponse,
  NotificationType,
  Principal,
  SendManualNotificationRequest,
} from "@incepto/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { NotificationsRepository } from "./notifications.repository.js";

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NotificationsRepository)
    private readonly repository: NotificationsRepository,
    @Inject(AuditService)
    private readonly audit: AuditService,
  ) {}

  listForPrincipal(
    principal: Pick<Principal, "id" | "role">,
  ): Promise<NotificationsListResponse> {
    return this.repository.listForPrincipal(principal);
  }

  markRead(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; readAt: string }> {
    return this.repository.markRead(id, principal);
  }

  previewRecipients(
    input: NotificationRecipientPreviewRequest,
  ): Promise<NotificationRecipientPreviewResponse> {
    return this.repository.previewRecipients(input);
  }

  async sendManual(
    input: SendManualNotificationRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ sentCount: number }> {
    const sentCount = await this.repository.sendManual(input);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "notification.manual_sent",
      targetType: "notification",
      metadata: {
        target: input.target,
        sentCount,
        title: input.title,
      },
    });
    return { sentCount };
  }

  emitNotification(input: {
    studentId: string | null;
    userId?: string | null;
    adminOnly: boolean;
    type: NotificationType;
    title: string;
    body: string;
    actionUrl?: string | null;
  }): Promise<void> {
    return this.repository.emitNotification(input);
  }
}
