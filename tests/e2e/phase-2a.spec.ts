import { expect, test } from "@playwright/test";

test("redirects unauthenticated visitors on Phase 2A admin routes to login", async ({
  page,
}) => {
  for (const route of ["/admin/programmes", "/admin/cohorts"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
