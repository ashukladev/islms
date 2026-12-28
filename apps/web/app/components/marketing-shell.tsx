import type { ReactNode } from "react";
import { BrandFooter } from "./brand-footer";
import { BrandHeader } from "./brand-header";
import { CallbackWidgetProvider } from "./callback-widget-context";

export function MarketingShell({ children }: { children: ReactNode }) {
  return (
    <CallbackWidgetProvider>
      <BrandHeader />
      <main className="marketing-main">{children}</main>
      <BrandFooter />
    </CallbackWidgetProvider>
  );
}
