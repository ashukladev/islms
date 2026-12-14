import {
  NotificationRecipientPreviewRequestSchema,
  SendManualNotificationRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { NotificationsService } from "./notifications.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("notifications")
export class NotificationsController {
  constructor(
    @Inject(NotificationsService)
    private readonly service: NotificationsService,
  ) {}

  @Get()
  @Roles("admin", "mentor", "student")
  listNotifications(@Req() request: AuthenticatedRequest) {
    return this.service.listForPrincipal(requirePrincipal(request));
  }

  @Post(":id/read")
  @Roles("admin", "mentor", "student")
  markRead(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.markRead(id, requirePrincipal(request));
  }

  @Post("preview")
  @Roles("admin")
  previewRecipients(@Body() body: unknown) {
    const parsed = NotificationRecipientPreviewRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.previewRecipients(parsed.data);
  }

  @Post("manual")
  @Roles("admin")
  sendManual(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = SendManualNotificationRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.sendManual(parsed.data, requirePrincipal(request));
  }
}
