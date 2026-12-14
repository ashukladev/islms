import { expect, test } from "@playwright/test";

test("redirects unauthenticated visitors on Phase 2D routes to login", async ({
  page,
}) => {
  for (const route of [
    "/admin/documents",
    "/admin/documents/recycle-bin",
    "/admin/achievements",
    "/admin/scholar-vault",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
