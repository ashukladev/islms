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
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Login" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Apply Now →" })).toBeVisible();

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
    page.getByRole("heading", { name: "Incepto Scholars Portal" }),
  ).toBeVisible();
  await expect(page.getByRole("tab", { name: "Admin" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Student" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Mentor" })).toBeVisible();
  await expect(page.getByLabel("Admin Email Address")).toHaveValue(
    "admin@incepto.local",
  );

  await page.getByRole("tab", { name: "Student" }).click();
  await expect(
    page.getByRole("heading", { name: "Student Login" }),
  ).toBeVisible();
  await expect(page.getByLabel("Student Email Address")).toHaveValue(
    "student@incepto.local",
  );
});
