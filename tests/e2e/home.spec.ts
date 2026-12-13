import { expect, test } from "@playwright/test";

test("renders the Phase 1 scaffold", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Incepto Scholars" }),
  ).toBeVisible();
});

test("has no horizontal overflow at mobile and desktop widths", async ({
  page,
}) => {
  for (const viewport of [
    { width: 375, height: 812 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});

test("renders marketing routes and login", async ({ page }) => {
  for (const route of [
    "/",
    "/about",
    "/programmes/is-climb",
    "/programmes/compare",
    "/how-it-works",
    "/contact",
    "/login",
  ]) {
    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
  }

  await page.goto("/login");
  await expect(
    page.getByRole("heading", { name: "Welcome back" }),
  ).toBeVisible();
  await expect(page.getByText("student@incepto.local")).toBeVisible();
  await expect(page.getByText("mentor@incepto.local")).toBeVisible();
  await expect(page.getByText("admin@incepto.local")).toBeVisible();
});
