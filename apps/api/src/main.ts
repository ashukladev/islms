import "reflect-metadata";
import { parseApiEnv } from "@incepto/config/env";
import { NestFactory } from "@nestjs/core";
import { toNodeHandler } from "better-auth/node";
import { AppModule } from "./app.module.js";
import { BETTER_AUTH } from "./modules/auth/guards/auth.guard.js";
import { runStartupBootstrap } from "./startup-bootstrap.js";

async function bootstrap() {
  const env = parseApiEnv(process.env);
  if (process.env.SKIP_STARTUP_BOOTSTRAP !== "1") {
    await runStartupBootstrap(env);
  }
  const app = await NestFactory.create(AppModule);
  const auth = app.get(BETTER_AUTH);
  app.use("/api/auth", toNodeHandler(auth));
  await app.listen(env.API_PORT);
}

void bootstrap();
