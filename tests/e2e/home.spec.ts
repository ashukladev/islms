import { expect, test } from "@playwright/test";

test("renders Pen homepage and design tokens", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Your doctorate. Done right." }),
  ).toBeVisible();

  const styles = await page.evaluate(() => {
    const body = getComputedStyle(document.body);
    const h1 = document.querySelector("h1");
    const approachCard = document.querySelector(".card-top-gold");
    return {
      backgroundColor: body.backgroundColor,
      bodyFont: body.fontFamily,
      headingFont: h1 ? getComputedStyle(h1).fontFamily : "",
      cardTopWidth: approachCard
        ? getComputedStyle(approachCard).borderTopWidth
        : "",
      cardTopColor: approachCard
        ? getComputedStyle(approachCard).borderTopColor
        : "",
    };
  });
  expect(styles.backgroundColor).toBe("rgb(250, 250, 248)");
  expect(styles.bodyFont.toLowerCase()).toContain("inter");
  expect(styles.headingFont.toLowerCase()).toContain("playfair");
  expect(styles.cardTopWidth).toBe("4px");
  expect(styles.cardTopColor).toBe("rgb(201, 168, 76)");
});

test("has no horizontal overflow at mobile and desktop widths", async ({
  page,
}) => {
  for (const route of ["/", "/login"]) {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(route);
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    }
  }
});

test("renders all 6 marketing routes and Screen A1 login", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Login" })).toBeVisible();
  await expect(header.getByRole("link", { name: "Apply Now →" })).toBeVisible();

  const routeHeadings: Array<[string, string | RegExp]> = [
    ["/", "Your doctorate. Done right."],
    ["/about", "We Exist Because Someone Should Have Done This Sooner."],
    ["/programmes/is-climb", "IS Climb"],
    ["/programmes/compare", "Find the programme that fits your journey."],
    ["/how-it-works", /From First Enquiry to Doctoral Candidacy/],
    ["/contact", "Speak Directly with an Academic Mentor."],
    ["/login", "Incepto Scholars Admin Panel"],
  ];

  for (const [route, heading] of routeHeadings) {
    const response = await page.goto(route);
    expect(response?.ok()).toBe(true);
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
  }

  await expect(page.getByRole("tab", { name: "Student" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Mentor" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Admin" })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Student Login" }),
  ).toBeVisible();
  await expect(page.getByLabel("Student Email Address")).toHaveValue(
    "student@incepto.local",
  );

  await page.getByRole("tab", { name: "Mentor" }).click();
  await expect(
    page.getByRole("heading", { name: "Mentor Login" }),
  ).toBeVisible();
  await expect(page.getByLabel("Mentor Email Address")).toHaveValue(
    "mentor@incepto.local",
  );
  const adminCheckbox = page.getByLabel("Sign in as Administrator");
  await expect(adminCheckbox).toBeVisible();
  await adminCheckbox.check();
  await expect(page.getByLabel("Mentor Email Address")).toHaveValue(
    "admin@incepto.local",
  );
});
