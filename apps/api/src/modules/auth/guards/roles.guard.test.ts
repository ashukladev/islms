import { ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ExecutionContextHost } from "@nestjs/core/helpers/execution-context-host";
import { describe, expect, it } from "vitest";
import { AdminTwoFactorSetup } from "../decorators/admin-two-factor-setup.decorator.js";
import { Roles } from "../decorators/roles.decorator.js";
import { RolesGuard } from "./roles.guard.js";

class TestController {
  @Roles("admin")
  regularAdmin() {}

  @Roles("admin")
  @AdminTwoFactorSetup()
  adminSetup() {}
}

describe("RolesGuard", () => {
  const guard = new RolesGuard(new Reflector());

  it("allows the narrow admin setup route before TOTP verification", () => {
    const context = new ExecutionContextHost(
      [
        {
          authPrincipal: {
            id: "admin-1",
            role: "admin",
            twoFactorEnabled: false,
            suspended: false,
            emailVerified: true,
          },
        },
      ],
      TestController,
      TestController.prototype.adminSetup,
    );

    expect(guard.canActivate(context)).toBe(true);
  });

  it("denies an unverified admin from regular admin resources", () => {
    const context = new ExecutionContextHost(
      [
        {
          authPrincipal: {
            id: "admin-1",
            role: "admin",
            twoFactorEnabled: false,
            suspended: false,
            emailVerified: true,
          },
        },
      ],
      TestController,
      TestController.prototype.regularAdmin,
    );

    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it("denies student and mentor cross-role access", () => {
    for (const role of ["student", "mentor"] as const) {
      const context = new ExecutionContextHost(
        [
          {
            authPrincipal: {
              id: `${role}-1`,
              role,
              twoFactorEnabled: false,
              suspended: false,
              emailVerified: true,
            },
          },
        ],
        TestController,
        TestController.prototype.regularAdmin,
      );

      expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
    }
  });
});
