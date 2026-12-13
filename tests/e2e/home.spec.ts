import { expect, test } from "@playwright/test";

test("renders the Phase 1 scaffold", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Incepto Scholars" }),
  ).toBeVisible();
});
