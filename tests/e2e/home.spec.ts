import { expect, test } from "@playwright/test";

test("renders Pen homepage and design tokens", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", {
      name: "Incepto Scholars — Executive DBA and PhD Mentoring",
    }),
  ).toBeAttached();
  await expect(
    page.getByRole("link", {
      name: /Doctor of Business Administration \(DBA\)/,
    }),
  ).toHaveAttribute("href", "/programmes/compare?track=dba");
  await expect(
    page.getByRole("link", { name: /Doctor of Philosophy \(PhD\)/ }),
  ).toHaveAttribute("href", "/programmes/compare?track=phd");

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

test("protects 2FA routes and renders QR setup or challenge verification", async ({
  page,
}) => {
  await page.goto("/setup-2fa");
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/verify-2fa");
  await expect(page).toHaveURL(/\/login$/);

  await page.goto("/login");
  await page.getByRole("tab", { name: "Mentor" }).click();
  await expect(
    page.getByRole("heading", { name: "Mentor Login" }),
  ).toBeVisible();
  await page.getByLabel("Sign in as Administrator").check();
  await expect(page.getByLabel("Mentor Email Address")).toHaveValue(
    "admin@incepto.local",
  );
  await page
    .getByRole("textbox", { name: "Password (min 12 characters)" })
    .fill("InceptoDemo123!");
  await page.getByRole("button", { name: "Sign In" }).click();

  await page.waitForURL(/\/(setup-2fa|verify-2fa|admin)$/);
  const url = page.url();

  if (url.endsWith("/setup-2fa")) {
    await expect(
      page.getByRole("heading", { name: "Set up two-factor authentication" }),
    ).toBeVisible();
    await page
      .getByRole("textbox", { name: "Administrator password" })
      .fill("InceptoDemo123!");
    await page.getByRole("button", { name: "Continue to QR setup" }).click();

    await expect(
      page.getByRole("img", { name: /Authenticator QR code/i }),
    ).toBeVisible();
    await page.getByText(/Can't scan the QR code/i).click();
    await expect(page.getByText(/Setup key \(Base32\)/i)).toBeVisible();

    const backupCodes = page.locator(".backup-code-item");
    await expect(backupCodes).toHaveCount(10);

    await page.getByLabel(/6-digit authenticator code/i).fill("123456");
    await page.getByRole("button", { name: "Verify and activate 2FA" }).click();
    await expect(page.locator(".form-error")).toContainText(
      /saved your backup recovery codes/i,
    );
  } else if (url.endsWith("/verify-2fa")) {
    await expect(
      page.getByRole("heading", { name: "Two-factor verification" }),
    ).toBeVisible();
    await expect(
      page.getByRole("tab", { name: "Authenticator app" }),
    ).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Recovery code" }).click();
    await expect(page.getByLabel(/Backup recovery code/i)).toBeVisible();
  }

  for (const viewport of [
    { width: 375, height: 812 },
    { width: 1440, height: 900 },
  ]) {
    await page.setViewportSize(viewport);
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  }
});
