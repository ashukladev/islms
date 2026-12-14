import { Module } from "@nestjs/common";
import { AchievementsModule } from "./modules/achievements/achievements.module.js";
import { AdmissionsModule } from "./modules/admissions/admissions.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CohortsModule } from "./modules/cohorts/cohorts.module.js";
import { DocumentsModule } from "./modules/documents/documents.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { PgBossModule } from "./modules/pg-boss/pg-boss.module.js";
import { ProgrammesModule } from "./modules/programmes/programmes.module.js";
import { ScholarVaultModule } from "./modules/scholar-vault/scholar-vault.module.js";
import { SessionsModule } from "./modules/sessions/sessions.module.js";
import { StudentsModule } from "./modules/students/students.module.js";

@Module({
  imports: [
    HealthModule,
    AuthModule,
    PgBossModule,
    ProgrammesModule,
    CohortsModule,
    StudentsModule,
    AdmissionsModule,
    SessionsModule,
    AchievementsModule,
    DocumentsModule,
    ScholarVaultModule,
  ],
})
export class AppModule {}
