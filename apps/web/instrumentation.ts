import { parseWebEnv } from "@incepto/config/env";

export function register() {
  parseWebEnv(process.env);
}
