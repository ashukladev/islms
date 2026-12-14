import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { ScholarVaultController } from "./scholar-vault.controller.js";
import { ScholarVaultRepository } from "./scholar-vault.repository.js";
import { ScholarVaultService } from "./scholar-vault.service.js";

@Module({
  imports: [AuthModule],
  controllers: [ScholarVaultController],
  providers: [ScholarVaultRepository, ScholarVaultService],
  exports: [ScholarVaultService],
})
export class ScholarVaultModule {}
