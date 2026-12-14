import {
  DOCUMENT_SIZE_LIMITS,
  UpdateDocumentVisibilitySchema,
  UploadDocumentMetadataSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import {
  DocumentsService,
  type UploadedDocumentFile,
} from "./documents.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("documents")
export class DocumentsController {
  constructor(
    @Inject(DocumentsService) private readonly service: DocumentsService,
  ) {}

  @Get()
  @Roles("admin", "mentor", "student")
  listDocuments(
    @Req() request: AuthenticatedRequest,
    @Query("studentId") studentId?: string,
  ) {
    return this.service.listActiveDocuments(
      requirePrincipal(request),
      studentId,
    );
  }

  @Get("recycle-bin")
  @Roles("admin")
  listRecycleBin(@Req() request: AuthenticatedRequest) {
    return this.service.listRecycleBin(requirePrincipal(request));
  }

  @Post("upload")
  @Roles("admin", "mentor")
  @UseInterceptors(
    FileInterceptor("file", {
      limits: { fileSize: DOCUMENT_SIZE_LIMITS.overallMaxBytes },
    }),
  )
  uploadDocument(
    @UploadedFile() file: UploadedDocumentFile | undefined,
    @Body() body: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    const normalized = {
      studentId: body.studentId,
      sessionId:
        typeof body.sessionId === "string" && body.sessionId.trim().length > 0
          ? body.sessionId.trim()
          : null,
      visibleToStudent:
        body.visibleToStudent === undefined
          ? true
          : body.visibleToStudent === true || body.visibleToStudent === "true",
    };

    const parsed = UploadDocumentMetadataSchema.safeParse(normalized);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    return this.service.uploadDocument(
      file,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Get(":id/download")
  @Roles("admin", "mentor", "student")
  async downloadDocument(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true })
    response: { setHeader(name: string, value: string): void },
  ): Promise<StreamableFile> {
    const { meta, stream } = await this.service.openDownloadStream(
      id,
      requirePrincipal(request),
    );
    response.setHeader("Content-Type", meta.mimeType);
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="${meta.fileName.replace(/"/g, "_")}"`,
    );
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Cache-Control", "private, no-store");
    return new StreamableFile(stream);
  }

  @Patch(":id/visibility")
  @Roles("admin", "mentor")
  updateVisibility(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateDocumentVisibilitySchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.updateVisibility(
      id,
      parsed.data.visibleToStudent,
      requirePrincipal(request),
    );
  }

  @Delete(":id")
  @Roles("admin", "mentor")
  softDelete(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.softDelete(id, requirePrincipal(request));
  }

  @Post(":id/restore")
  @Roles("admin")
  restore(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.restore(id, requirePrincipal(request));
  }

  @Delete(":id/hard")
  @Roles("admin")
  hardDelete(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.hardDelete(id, requirePrincipal(request));
  }
}
