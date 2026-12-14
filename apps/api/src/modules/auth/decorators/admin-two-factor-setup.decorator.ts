import { SetMetadata } from "@nestjs/common";

export const ADMIN_TWO_FACTOR_SETUP_KEY = "adminTwoFactorSetup";
export const AdminTwoFactorSetup = () =>
  SetMetadata(ADMIN_TWO_FACTOR_SETUP_KEY, true);
