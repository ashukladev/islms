import type {
  AchievementsOverviewResponse,
  AchievementTriggerEvent,
  Principal,
} from "@incepto/contracts";
import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { AchievementsRepository } from "./achievements.repository.js";

@Injectable()
export class AchievementsService implements OnModuleInit {
  constructor(
    @Inject(AchievementsRepository)
    private readonly repository: AchievementsRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    if (process.env.NODE_ENV === "test") {
      return;
    }
    try {
      await this.repository.ensureSeeded();
    } catch {
      // Seed will retry lazily if DB is not ready during bootstrap
    }
  }

  awardByTrigger(
    studentId: string,
    triggerEvent: AchievementTriggerEvent,
    triggeredBy: string,
  ): Promise<void> {
    return this.repository.awardByTrigger(studentId, triggerEvent, triggeredBy);
  }

  listOverview(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<AchievementsOverviewResponse> {
    return this.repository.listOverview(principal, studentId);
  }
}
