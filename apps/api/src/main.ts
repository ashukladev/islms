import "reflect-metadata";
import { parseApiEnv } from "@incepto/config/env";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";

async function bootstrap() {
  const { API_PORT } = parseApiEnv(process.env);
  const app = await NestFactory.create(AppModule);
  await app.listen(API_PORT);
}

void bootstrap();
