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
  private readonly pendingWorkers: Array<{
    name: string;
    handler: (data: unknown) => Promise<void>;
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

      for (const worker of this.pendingWorkers) {
        await this.attachWorker(boss, worker.name, worker.handler);
      }
      this.pendingWorkers.length = 0;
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

  async registerWorker<T>(
    name: string,
    handler: (data: T) => Promise<void>,
  ): Promise<void> {
    const wrapped = (data: unknown) => handler(data as T);
    if (!this.boss) {
      this.pendingWorkers.push({ name, handler: wrapped });
      return;
    }
    await this.attachWorker(this.boss, name, wrapped);
  }

  async enqueue<T extends object>(
    name: string,
    data: T,
    options?: {
      singletonKey?: string;
      retryLimit?: number;
      retryDelay?: number;
      retryBackoff?: boolean;
    },
  ): Promise<boolean> {
    if (!this.boss) {
      return false;
    }
    await this.boss.send(name, data, options);
    return true;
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

  private async attachWorker(
    boss: PgBoss,
    name: string,
    handler: (data: unknown) => Promise<void>,
  ): Promise<void> {
    await boss.createQueue(name);
    await boss.work<unknown>(name, async (jobs) => {
      for (const job of jobs) {
        await handler(job.data);
      }
    });
  }
}
