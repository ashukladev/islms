import { Module } from "@nestjs/common";
import { AchievementsModule } from "../achievements/achievements.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { NotificationsModule } from "../notifications/notifications.module.js";
import { PgBossModule } from "../pg-boss/pg-boss.module.js";
import { DocumentsController } from "./documents.controller.js";
import { DocumentsRepository } from "./documents.repository.js";
import { DocumentsService } from "./documents.service.js";
import { LocalDiskStorageAdapter } from "./storage/local-disk-storage.adapter.js";
import { STORAGE_PORT } from "./storage/storage.port.js";

@Module({
  imports: [AuthModule, PgBossModule, AchievementsModule, NotificationsModule],
  controllers: [DocumentsController],
  providers: [
    DocumentsRepository,
    DocumentsService,
    {
      provide: STORAGE_PORT,
      useClass: LocalDiskStorageAdapter,
    },
  ],
  exports: [DocumentsService, STORAGE_PORT],
})
export class DocumentsModule {}
