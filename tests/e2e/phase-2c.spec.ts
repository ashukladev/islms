import { expect, test } from "@playwright/test";

test("redirects unauthenticated visitors on Phase 2C routes to login", async ({
  page,
}) => {
  for (const route of [
    "/admin/sessions",
    "/admin/sessions/meet-links",
    "/admin/calendar",
    "/admin/mentors",
    "/admin/mentor",
  ]) {
    await page.goto(route);
    await expect(page).toHaveURL(/\/login$/);
  }
});
