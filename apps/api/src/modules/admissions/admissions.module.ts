import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { StudentsModule } from "../students/students.module.js";
import { AdmissionsController } from "./admissions.controller.js";
import { AdmissionsRepository } from "./admissions.repository.js";
import { AdmissionsService } from "./admissions.service.js";

@Module({
  imports: [AuthModule, StudentsModule],
  controllers: [AdmissionsController],
  providers: [AdmissionsRepository, AdmissionsService],
  exports: [AdmissionsService],
})
export class AdmissionsModule {}
