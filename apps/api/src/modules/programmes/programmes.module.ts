import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ProgrammesController } from "./programmes.controller.js";
import { ProgrammesRepository } from "./programmes.repository.js";
import { ProgrammesService } from "./programmes.service.js";

@Module({
  imports: [AuthModule],
  controllers: [ProgrammesController],
  providers: [ProgrammesRepository, ProgrammesService],
  exports: [ProgrammesService],
})
export class ProgrammesModule {}
