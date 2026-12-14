import { Module } from "@nestjs/common";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CohortsModule } from "./modules/cohorts/cohorts.module.js";
import { HealthModule } from "./modules/health/health.module.js";
import { PgBossModule } from "./modules/pg-boss/pg-boss.module.js";
import { ProgrammesModule } from "./modules/programmes/programmes.module.js";
import { StudentsModule } from "./modules/students/students.module.js";

@Module({
  imports: [
    HealthModule,
    AuthModule,
    PgBossModule,
    ProgrammesModule,
    CohortsModule,
    StudentsModule,
  ],
})
export class AppModule {}
