import {
  RequestLeadOtpRequestSchema,
  SubmitLeadPart1RequestSchema,
  SubmitLeadPart2RequestSchema,
  VerifyLeadGoogleRequestSchema,
  VerifyLeadOtpRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../../auth/auth.types.js";
import { Public } from "../../auth/decorators/public.decorator.js";
import { forwardedIp, SKIP_NON_LEAD_THROTTLE } from "../../auth/rate-limit.js";
import { LeadsService } from "../services/leads.service.js";

function clientIp(request: AuthenticatedRequest): string | undefined {
  const parsed = Number(process.env.AUTH_TRUST_PROXY_HOPS);
  const hops = Number.isInteger(parsed) && parsed >= 0 ? parsed : 1;
  const ip = forwardedIp(request, hops);
  return ip === "unknown" ? undefined : ip;
}

@Public()
@SkipThrottle(SKIP_NON_LEAD_THROTTLE)
@Throttle({ leadIp: {}, leadEmail: {} })
@Controller("leads")
export class LeadsController {
  constructor(@Inject(LeadsService) private readonly service: LeadsService) {}

  @Post("otp/request")
  requestOtp(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = RequestLeadOtpRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.requestOtp(parsed.data, clientIp(request));
  }

  @Post("otp/verify")
  verifyOtp(@Body() body: unknown) {
    const parsed = VerifyLeadOtpRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.verifyOtp(parsed.data);
  }

  @Post("verify-google")
  verifyGoogle(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = VerifyLeadGoogleRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.verifyGoogle(parsed.data, clientIp(request));
  }

  @Post("part1")
  submitPart1(@Body() body: unknown) {
    const parsed = SubmitLeadPart1RequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.submitPart1(parsed.data);
  }

  @Patch(":id/part2")
  submitPart2(@Param("id", ParseUUIDPipe) id: string, @Body() body: unknown) {
    const parsed = SubmitLeadPart2RequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.submitPart2(id, parsed.data);
  }
}
