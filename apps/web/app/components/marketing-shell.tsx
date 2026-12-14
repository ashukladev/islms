import type { ReactNode } from "react";
import { BrandFooter } from "./brand-footer";
import { BrandHeader } from "./brand-header";

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <>
      <BrandHeader />
      <main className="marketing-main">{children}</main>
      <BrandFooter />
    </>
  );
}
