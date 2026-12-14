import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { AssessmentsController } from "./assessments.controller.js";
import { AssessmentsRepository } from "./assessments.repository.js";
import { AssessmentsService } from "./assessments.service.js";

@Module({
  imports: [AuthModule],
  controllers: [AssessmentsController],
  providers: [AssessmentsRepository, AssessmentsService],
  exports: [AssessmentsService],
})
export class AssessmentsModule {}
