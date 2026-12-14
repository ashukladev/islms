import { expect, test } from "@playwright/test";

test("redirects unauthenticated visitors on Phase 2E routes to login", async ({
  page,
}) => {
  for (const route of [
    "/admin/payments",
    "/admin/notifications",
    "/admin/assessments",
    "/admin/audit-trail",
    "/admin/settings",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
