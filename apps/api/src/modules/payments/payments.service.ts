import type {
  PaymentListItemDto,
  PaymentsOverviewResponse,
  Principal,
  RecordPaymentRequest,
} from "@incepto/contracts";
import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { PaymentsRepository } from "./payments.repository.js";

@Injectable()
export class PaymentsService implements OnModuleInit {
  constructor(
    @Inject(PaymentsRepository) private readonly repository: PaymentsRepository,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(PgBossService) private readonly pgBoss: PgBossService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pgBoss.registerCron(
      "payments_overdue_check",
      "0 1 * * *",
      async () => {
        await this.markOverduePayments();
      },
    );
  }

  listOverview(): Promise<PaymentsOverviewResponse> {
    return this.repository.listOverview();
  }

  async recordPayment(
    id: string,
    input: RecordPaymentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<PaymentListItemDto> {
    const updated = await this.repository.recordPayment(id, input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: input.waive ? "payment.waived" : "payment.recorded",
      targetType: "payment_record",
      targetId: id,
      metadata: {
        studentId: updated.studentId,
        amountPaid: updated.amountPaid,
        status: updated.status,
        invoiceNo: updated.invoiceNo,
      },
    });
    return updated;
  }

  markOverduePayments(now = new Date()): Promise<number> {
    return this.repository.markOverduePayments(now);
  }
}
