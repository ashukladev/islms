import { parseApiEnv } from "@incepto/config/env";
import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module.js";
import { PgBossModule } from "../pg-boss/pg-boss.module.js";
import { GoogleJwksTokenAdapter } from "./adapters/google-jwks-token.adapter.js";
import { GoogleSheetsServiceAccountAdapter } from "./adapters/google-sheets-sa.adapter.js";
import { ResendLeadEmailAdapter } from "./adapters/resend-lead-email.adapter.js";
import { LeadsController } from "./controllers/leads.controller.js";
import { GOOGLE_ID_TOKEN_PORT } from "./ports/google-id-token.port.js";
import { GOOGLE_SHEETS_PORT } from "./ports/google-sheets.port.js";
import { LEAD_EMAIL_PORT } from "./ports/lead-email.port.js";
import { LeadsRepository } from "./repositories/leads.repository.js";
import {
  LEADS_DEV_OTP_BYPASS,
  LEADS_TOKEN_SERVICE,
  LeadsService,
} from "./services/leads.service.js";
import { LeadsTokenService } from "./services/leads-token.service.js";

@Module({
  imports: [AuthModule, PgBossModule],
  controllers: [LeadsController],
  providers: [
    LeadsRepository,
    {
      provide: GOOGLE_ID_TOKEN_PORT,
      useFactory: () => {
        const env = parseApiEnv(process.env);
        return new GoogleJwksTokenAdapter(env.GOOGLE_CLIENT_ID);
      },
    },
    {
      provide: LEAD_EMAIL_PORT,
      useFactory: () => {
        const env = parseApiEnv(process.env);
        return new ResendLeadEmailAdapter(
          env.RESEND_API_KEY,
          env.LEAD_OTP_FROM_EMAIL,
        );
      },
    },
    {
      provide: GOOGLE_SHEETS_PORT,
      useFactory: () => {
        const env = parseApiEnv(process.env);
        return new GoogleSheetsServiceAccountAdapter({
          enabled: env.GOOGLE_SHEETS_SYNC_ENABLED === "1",
          spreadsheetId: env.GOOGLE_SHEETS_SPREADSHEET_ID,
          sheetName: env.GOOGLE_SHEETS_SHEET_NAME,
          serviceAccountEmail: env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
          privateKey: env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY,
        });
      },
    },
    {
      provide: LEADS_TOKEN_SERVICE,
      useFactory: () =>
        new LeadsTokenService(parseApiEnv(process.env).BETTER_AUTH_SECRET),
    },
    {
      provide: LEADS_DEV_OTP_BYPASS,
      useFactory: () =>
        parseApiEnv(process.env).LOCAL_LEAD_OTP_DEV_BYPASS === "1",
    },
    LeadsService,
  ],
  exports: [LeadsService],
})
export class LeadsModule {}
