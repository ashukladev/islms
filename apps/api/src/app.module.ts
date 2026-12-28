import { Module } from "@nestjs/common";
import { AchievementsModule } from "./modules/achievements/achievements.module.js";
import { AdminUsersModule } from "./modules/admin-users/admin-users.module.js";
import { AdmissionsModule } from "./modules/admissions/admissions.module.js";
import { AssessmentsModule } from "./modules/assessments/assessments.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CohortsModule } from "./modules/cohorts/cohorts.module.js";
import { DashboardModule } from "./modules/dashboard/dashboard.module.js";
import { DocumentsModule } from "./modules/documents/documents.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { LeadsModule } from "./modules/leads/leads.module.js";
import { NotificationsModule } from "./modules/notifications/notifications.module.js";
import { PaymentsModule } from "./modules/payments/payments.module.js";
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
    LeadsModule,
    ProgrammesModule,
    CohortsModule,
    StudentsModule,
    AdmissionsModule,
    SessionsModule,
    AchievementsModule,
    DocumentsModule,
    ScholarVaultModule,
    PaymentsModule,
    NotificationsModule,
    AssessmentsModule,
    DashboardModule,
    AuditModule,
    AdminUsersModule,
  ],
})
export class AppModule {}
