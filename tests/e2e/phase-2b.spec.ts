import { expect, test } from "@playwright/test";

test("redirects unauthenticated visitors on Phase 2B admin routes to login", async ({
  page,
}) => {
  for (const route of ["/admin/applications", "/admin/students"]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
