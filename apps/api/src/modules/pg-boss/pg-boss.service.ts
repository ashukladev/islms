import { parseApiEnv } from "@incepto/config/env";
import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { PgBoss } from "pg-boss";

@Injectable()
export class PgBossService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PgBossService.name);
  private boss: PgBoss | null = null;
  private readonly pendingCrons: Array<{
    name: string;
    cron: string;
    handler: () => Promise<void>;
  }> = [];

  async onModuleInit(): Promise<void> {
    if (
      process.env.NODE_ENV === "test" ||
      process.env.SKIP_PG_BOSS === "true"
    ) {
      return;
    }

    let databaseUrl: string;
    try {
      databaseUrl = parseApiEnv(process.env).DATABASE_URL;
    } catch {
      this.logger.warn("DATABASE_URL not configured; skipping pg-boss start.");
      return;
    }

    try {
      const boss = new PgBoss(databaseUrl);
      boss.on("error", (error: unknown) => {
        this.logger.error(
          `pg-boss error: ${error instanceof Error ? error.message : String(error)}`,
        );
      });
      await boss.start();
      this.boss = boss;

      for (const job of this.pendingCrons) {
        await this.attachCron(boss, job.name, job.cron, job.handler);
      }
      this.pendingCrons.length = 0;
    } catch (error) {
      this.logger.warn(
        `pg-boss failed to start: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.boss) {
      await this.boss.stop();
      this.boss = null;
    }
  }

  async registerCron(
    name: string,
    cron: string,
    handler: () => Promise<void>,
  ): Promise<void> {
    if (!this.boss) {
      this.pendingCrons.push({ name, cron, handler });
      return;
    }
    await this.attachCron(this.boss, name, cron, handler);
  }

  isRunning(): boolean {
    return this.boss !== null;
  }

  private async attachCron(
    boss: PgBoss,
    name: string,
    cron: string,
    handler: () => Promise<void>,
  ): Promise<void> {
    await boss.createQueue(name);
    await boss.schedule(name, cron);
    await boss.work(name, async () => {
      await handler();
    });
  }
}
