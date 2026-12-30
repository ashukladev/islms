import {
  createHash,
  randomBytes,
  randomInt,
  timingSafeEqual,
} from "node:crypto";
import type {
  RequestLeadOtpRequest,
  RequestLeadOtpResponse,
  SubmitLeadPart1Request,
  SubmitLeadPart1Response,
  SubmitLeadPart2Request,
  SubmitLeadPart2Response,
  VerifyLeadEmailResponse,
  VerifyLeadGoogleRequest,
  VerifyLeadOtpRequest,
} from "@incepto/contracts";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  type OnModuleInit,
  UnauthorizedException,
} from "@nestjs/common";
import {
  TURNSTILE_PORT,
  type TurnstilePort,
} from "../../auth/ports/turnstile.port.js";
import { PgBossService } from "../../pg-boss/pg-boss.service.js";
import {
  GOOGLE_ID_TOKEN_PORT,
  type GoogleIdTokenPort,
} from "../ports/google-id-token.port.js";
import {
  GOOGLE_SHEETS_PORT,
  type GoogleSheetsPort,
} from "../ports/google-sheets.port.js";
import {
  LEAD_EMAIL_PORT,
  type LeadEmailPort,
} from "../ports/lead-email.port.js";
import { LeadsRepository } from "../repositories/leads.repository.js";
import type { LeadsTokenService } from "./leads-token.service.js";

export const LEAD_SHEET_SYNC_QUEUE = "leads.sync-google-sheet";
export const LEADS_TOKEN_SERVICE = Symbol("LEADS_TOKEN_SERVICE");
export const LEADS_DEV_OTP_BYPASS = Symbol("LEADS_DEV_OTP_BYPASS");

const OTP_TTL_MINUTES = 10;
const OTP_TTL_SECONDS = OTP_TTL_MINUTES * 60;

function hashOtpCode(code: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

function constantTimeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

@Injectable()
export class LeadsService implements OnModuleInit {
  private readonly logger = new Logger(LeadsService.name);

  constructor(
    @Inject(LeadsRepository)
    private readonly repository: LeadsRepository,
    @Inject(TURNSTILE_PORT)
    private readonly turnstile: TurnstilePort,
    @Inject(GOOGLE_ID_TOKEN_PORT)
    private readonly googleTokens: GoogleIdTokenPort,
    @Inject(LEAD_EMAIL_PORT)
    private readonly leadEmail: LeadEmailPort,
    @Inject(GOOGLE_SHEETS_PORT)
    private readonly googleSheets: GoogleSheetsPort,
    @Inject(LEADS_TOKEN_SERVICE)
    private readonly tokenService: LeadsTokenService,
    @Inject(PgBossService)
    private readonly pgBoss: PgBossService,
    @Inject(LEADS_DEV_OTP_BYPASS)
    private readonly devOtpBypass: boolean,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pgBoss.registerWorker<{ inquiryId: string }>(
      LEAD_SHEET_SYNC_QUEUE,
      async (data) => {
        if (data?.inquiryId) {
          await this.syncInquiryToSheet(data.inquiryId);
        }
      },
    );
  }

  async requestOtp(
    input: RequestLeadOtpRequest,
    remoteIp?: string,
  ): Promise<RequestLeadOtpResponse> {
    if (input.websiteHoneypot && input.websiteHoneypot.length > 0) {
      throw new ForbiddenException("Request rejected.");
    }
    const ok = await this.turnstile.verify(input.turnstileToken, remoteIp);
    if (!ok) {
      throw new ForbiddenException("Bot verification failed.");
    }

    const email = input.email.trim().toLowerCase();
    const code = String(randomInt(100000, 1000000));
    const codeSalt = randomBytes(16).toString("hex");
    const codeHash = hashOtpCode(code, codeSalt);
    const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

    await this.repository.createOtp({
      email,
      codeHash,
      codeSalt,
      expiresAt,
      ipAddress: remoteIp,
    });

    const delivery = await this.leadEmail.sendOtp({
      email,
      code,
      expiresInMinutes: OTP_TTL_MINUTES,
    });

    return {
      sent: true,
      expiresInSeconds: OTP_TTL_SECONDS,
      deliveryMode: delivery.deliveryMode,
    };
  }

  async verifyOtp(
    input: VerifyLeadOtpRequest,
  ): Promise<VerifyLeadEmailResponse> {
    const email = input.email.trim().toLowerCase();
    const activeOtp = await this.repository.findLatestActiveOtp(email);
    if (!activeOtp) {
      throw new UnauthorizedException(
        "Verification code has expired or was not found. Please request a new code.",
      );
    }
    if (activeOtp.attempts >= activeOtp.maxAttempts) {
      throw new UnauthorizedException(
        "Too many invalid attempts. Please request a new verification code.",
      );
    }

    const allowDevBypass =
      this.devOtpBypass &&
      process.env.NODE_ENV !== "production" &&
      input.code === "000000";

    const candidateHash = hashOtpCode(input.code, activeOtp.codeSalt);
    const matched =
      allowDevBypass || constantTimeHexEqual(candidateHash, activeOtp.codeHash);

    if (!matched) {
      await this.repository.incrementOtpAttempts(activeOtp.id);
      throw new UnauthorizedException(
        "Incorrect verification code. Please check your email and try again.",
      );
    }

    await this.repository.consumeOtp(activeOtp.id);
    const prefill = await this.repository.findLatestPrefillByEmail(email);
    const verificationToken = this.tokenService.issueVerificationToken({
      email,
      verifiedVia: "otp",
    });

    return {
      verified: true,
      email,
      verifiedVia: "otp",
      prefill,
      verificationToken,
    };
  }

  async verifyGoogle(
    input: VerifyLeadGoogleRequest,
    remoteIp?: string,
  ): Promise<VerifyLeadEmailResponse> {
    if (input.websiteHoneypot && input.websiteHoneypot.length > 0) {
      throw new ForbiddenException("Request rejected.");
    }
    const ok = await this.turnstile.verify(input.turnstileToken, remoteIp);
    if (!ok) {
      throw new ForbiddenException("Bot verification failed.");
    }

    const identity = await this.googleTokens.verify(input.idToken);
    const prior = await this.repository.findLatestPrefillByEmail(
      identity.email,
    );
    const verificationToken = this.tokenService.issueVerificationToken({
      email: identity.email,
      verifiedVia: "google",
    });

    return {
      verified: true,
      email: identity.email,
      verifiedVia: "google",
      prefill: {
        fullName: identity.fullName ?? prior.fullName,
        phone: prior.phone,
      },
      verificationToken,
    };
  }

  async submitPart1(
    input: SubmitLeadPart1Request,
  ): Promise<SubmitLeadPart1Response> {
    if (input.websiteHoneypot && input.websiteHoneypot.length > 0) {
      throw new ForbiddenException("Request rejected.");
    }
    const verified = this.tokenService.verifyVerificationToken(
      input.verificationToken,
    );
    if (!verified) {
      throw new UnauthorizedException(
        "Email verification session has expired. Please verify your email again.",
      );
    }

    const record = await this.repository.createInquiryPart1({
      email: verified.email,
      emailVerifiedVia: verified.verifiedVia,
      fullName: input.fullName,
      phone: input.phone,
      phdJourney: input.phdJourney,
      researchEnergizer: input.researchEnergizer,
      doctoralPull: input.doctoralPull,
      fieldOfInterest: input.fieldOfInterest,
      fieldOfInterestOther: input.fieldOfInterestOther,
    });

    await this.scheduleSheetSync(record.id);

    const leadToken = this.tokenService.issueLeadToken({
      inquiryId: record.id,
      email: record.email,
    });

    return {
      inquiryId: record.id,
      leadToken,
      submittedAt: record.createdAt.toISOString(),
      part2Completed: record.part2Completed,
    };
  }

  async submitPart2(
    inquiryId: string,
    input: SubmitLeadPart2Request,
  ): Promise<SubmitLeadPart2Response> {
    const owner = this.tokenService.verifyLeadToken(input.leadToken, inquiryId);
    if (!owner) {
      throw new ForbiddenException(
        "Invalid or expired enquiry session. Please submit Part 1 again.",
      );
    }

    const updated = await this.repository.updateInquiryPart2({
      id: inquiryId,
      email: owner.email,
      priorActions: input.priorActions,
      planProblemReaction: input.planProblemReaction,
      consistentEffortDriver: input.consistentEffortDriver,
      academicPerformance: input.academicPerformance,
      professionalSituation: input.professionalSituation,
      fundingPlan: input.fundingPlan,
      startTimeline: input.startTimeline,
      mentoringFit: input.mentoringFit,
      discoveryCallInterest: input.discoveryCallInterest,
      referralSource: input.referralSource,
    });

    if (!updated) {
      throw new NotFoundException("Enquiry not found.");
    }

    await this.scheduleSheetSync(updated.id);

    return {
      inquiryId: updated.id,
      part2Completed: true,
      updatedAt: updated.updatedAt.toISOString(),
    };
  }

  async syncInquiryToSheet(inquiryId: string): Promise<void> {
    await this.repository.withInquirySyncLock(inquiryId, async (inquiry) => {
      try {
        const result = await this.googleSheets.upsertLeadRow(inquiry);
        return {
          status: result.status,
          rowNumber: result.rowNumber,
          error: null,
        };
      } catch (error) {
        const message =
          error instanceof Error ? error.message.slice(0, 300) : String(error);
        this.logger.warn(
          `Google Sheets sync failed for inquiry ${inquiryId}: ${message}`,
        );
        return {
          status: "failed",
          rowNumber: inquiry.sheetRowNumber,
          error: message,
        };
      }
    });
  }

  private async scheduleSheetSync(inquiryId: string): Promise<void> {
    if (!inquiryId) {
      throw new BadRequestException("Missing inquiry ID.");
    }
    const enqueued = await this.pgBoss.enqueue(
      LEAD_SHEET_SYNC_QUEUE,
      { inquiryId },
      {
        singletonKey: inquiryId,
        retryLimit: 5,
        retryDelay: 30,
        retryBackoff: true,
      },
    );
    if (!enqueued) {
      await this.syncInquiryToSheet(inquiryId);
    }
  }
}
