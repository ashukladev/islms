import type { Principal } from "@incepto/contracts";
import { ForbiddenException } from "@nestjs/common";

export function assertCanManageDocument(
  principal: Pick<Principal, "id" | "role">,
  hasMentorAccess: boolean,
): void {
  if (principal.role === "admin") {
    return;
  }
  if (principal.role === "mentor" && hasMentorAccess) {
    return;
  }
  throw new ForbiddenException(
    "You do not have permission to manage documents for this student.",
  );
}

export function assertAdminOnlyRecycleBin(
  principal: Pick<Principal, "id" | "role">,
): void {
  if (principal.role !== "admin") {
    throw new ForbiddenException(
      "Only administrators can access the document Recycle Bin.",
    );
  }
}
