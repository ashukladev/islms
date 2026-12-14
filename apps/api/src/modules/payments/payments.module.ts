import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PgBossModule } from "../pg-boss/pg-boss.module.js";
import { PaymentsController } from "./payments.controller.js";
import { PaymentsRepository } from "./payments.repository.js";
import { PaymentsService } from "./payments.service.js";

@Module({
  imports: [AuthModule, PgBossModule],
  controllers: [PaymentsController],
  providers: [PaymentsRepository, PaymentsService],
  exports: [PaymentsService],
})
export class PaymentsModule {}
