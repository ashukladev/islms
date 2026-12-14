import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { StudentsController } from "./students.controller.js";
import { StudentsRepository } from "./students.repository.js";
import { StudentsService } from "./students.service.js";

@Module({
  imports: [AuthModule],
  controllers: [StudentsController],
  providers: [StudentsRepository, StudentsService],
  exports: [StudentsService],
})
export class StudentsModule {}
