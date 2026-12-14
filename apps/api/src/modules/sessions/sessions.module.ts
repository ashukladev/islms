import { Module } from "@nestjs/common";
import { AchievementsModule } from "../achievements/achievements.module.js";
import { AuthModule } from "../auth/auth.module.js";
import { SessionsController } from "./sessions.controller.js";
import { SessionsRepository } from "./sessions.repository.js";
import { SessionsService } from "./sessions.service.js";

@Module({
  imports: [AuthModule, AchievementsModule],
  controllers: [SessionsController],
  providers: [SessionsRepository, SessionsService],
  exports: [SessionsService],
})
export class SessionsModule {}
