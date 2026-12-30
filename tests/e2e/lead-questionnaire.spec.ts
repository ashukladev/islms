import { expect, test } from "@playwright/test";

test("renders compact navy-themed lead carousel between trust badges and Our Approach", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  const section = page.locator("#lead-questionnaire");
  await expect(section).toBeVisible();

  const orderAndStyles = await page.evaluate(() => {
    const badges = Array.from(document.querySelectorAll("section")).find((s) =>
      s.textContent?.includes("Structured 7-Phase PhD Journey Framework"),
    );
    const carousel = document.querySelector("#lead-questionnaire");
    const approach = Array.from(document.querySelectorAll("section")).find(
      (s) => s.textContent?.includes("OUR APPROACH"),
    );
    const card = document.querySelector(".lead-carousel-card");
    const rect = card?.getBoundingClientRect();
    const cardStyle = card ? getComputedStyle(card) : null;
    return {
      isAfterBadges:
        badges && carousel
          ? Boolean(
              badges.compareDocumentPosition(carousel) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
          : false,
      isBeforeApproach:
        carousel && approach
          ? Boolean(
              carousel.compareDocumentPosition(approach) &
                Node.DOCUMENT_POSITION_FOLLOWING,
            )
          : false,
      cardHeight: rect?.height ?? 0,
      borderColor: cardStyle?.borderTopColor ?? "",
    };
  });

  expect(orderAndStyles.isAfterBadges).toBe(true);
  expect(orderAndStyles.isBeforeApproach).toBe(true);
  expect(orderAndStyles.cardHeight).toBeLessThanOrEqual(520);
  expect(orderAndStyles.borderColor).toBe("rgb(27, 42, 74)");

  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "1",
  );

  // Mobile overflow check
  await page.setViewportSize({ width: 375, height: 812 });
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("completes OTP verification, Part 1, and optional Part 2 with verbatim payloads", async ({
  page,
}) => {
  let part1Body: Record<string, unknown> | null = null;
  let part2Body: Record<string, unknown> | null = null;

  await page.route("**/api/app/leads/otp/request", async (route) => {
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        sent: true,
        expiresInSeconds: 600,
        deliveryMode: "dev_console",
      }),
    });
  });

  await page.route("**/api/app/leads/otp/verify", async (route) => {
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        verified: true,
        email: "asha@example.com",
        verifiedVia: "otp",
        prefill: { fullName: "Asha Prefilled", phone: null },
        verificationToken: "verify-tok-e2e",
      }),
    });
  });

  await page.route("**/api/app/leads/part1", async (route) => {
    part1Body = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        inquiryId: "11111111-1111-4111-8111-111111111111",
        leadToken: "lead-tok-e2e",
        submittedAt: "2026-12-28T13:30:00.000Z",
        part2Completed: false,
      }),
    });
  });

  await page.route(
    "**/api/app/leads/11111111-1111-4111-8111-111111111111/part2",
    async (route) => {
      part2Body = route.request().postDataJSON() as Record<string, unknown>;
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          inquiryId: "11111111-1111-4111-8111-111111111111",
          part2Completed: true,
          updatedAt: "2026-12-28T13:35:00.000Z",
        }),
      });
    },
  );

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  // Slide 1: Verify email via OTP
  await page.getByLabel("Email address *").fill("asha@example.com");
  await page.getByRole("button", { name: "Send Code" }).click();
  await page.getByLabel("6-digit verification code *").fill("123456");
  await page.getByRole("button", { name: "Verify & Continue →" }).click();

  // Slide 2: Part 1 (verify navy dropdown styles & prefilled editable name)
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "2",
  );
  const nameInput = page.getByLabel("Full Name *");
  await expect(nameInput).toHaveValue("Asha Prefilled");
  await nameInput.fill("Asha Nair");

  const selectStyles = await page
    .locator(".lead-carousel-select")
    .first()
    .evaluate((el) => {
      const style = getComputedStyle(el);
      return { bg: style.backgroundColor, color: style.color };
    });
  expect(selectStyles.bg).toBe("rgb(27, 42, 74)");
  expect(selectStyles.color).toBe("rgb(250, 250, 248)");

  // Invalid phone rejected client-side
  await page.getByLabel("Phone/Whatsapp (10 digits) *").fill("12345");
  await page.getByRole("button", { name: "Continue to Part 2 →" }).click();
  await expect(
    page.locator('#lead-questionnaire [role="alert"]'),
  ).toContainText("10-digit");

  // Fill valid normalized phone, Q4, Q7 Other, consent
  await page.getByLabel("Phone/Whatsapp (10 digits) *").fill("+91 98765 43210");
  await page
    .getByLabel("Where are you in your PHD journey right now ?")
    .selectOption("Shortlisting");
  await page
    .getByLabel("Which field is your interest in?")
    .selectOption("Other");
  await page
    .getByLabel("Specify your field of interest")
    .fill("Behavioural Economics");

  // Consent required
  await page.getByRole("button", { name: "Continue to Part 2 →" }).click();
  await expect(
    page.locator('#lead-questionnaire [role="alert"]'),
  ).toContainText("consent");

  await page
    .getByLabel("I agree that Incepto Scholars may contact me about my enquiry")
    .check();
  await page.getByRole("button", { name: "Continue to Part 2 →" }).click();

  // Slide 3: Part 2A with Q8 multi-select navy dropdown
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "3",
  );
  await page
    .getByRole("button", {
      name: "Have you already done any of these on your own? (tick all that apply)",
    })
    .click();
  await page.getByLabel("Drafted a research idea or proposal outline").check();
  await page.getByLabel("Started reading in my area of interest").check();
  await page.getByRole("button", { name: "Done", exact: true }).click();
  await page.getByRole("button", { name: "Next: Final 5 Questions →" }).click();

  // Slide 4: Part 2B (verify Q16 & Q17 required)
  await expect(page.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    "4",
  );
  await page.getByRole("button", { name: "Complete & Update Enquiry" }).click();
  await expect(
    page.locator('#lead-questionnaire [role="alert"]'),
  ).toContainText("discovery call");

  await page
    .getByLabel("Do you want to book a free discovery call as 1-1 session? *")
    .selectOption("Yes, Definitely");
  await page
    .getByLabel("How did you hear about Incepto Scholars? *")
    .selectOption("Linkedin");
  await page.getByRole("button", { name: "Complete & Update Enquiry" }).click();

  // Confirmation shown
  await expect(
    page.getByRole("heading", { name: "Thank you, Asha Nair!" }),
  ).toBeVisible();

  expect(part1Body).toMatchObject({
    fullName: "Asha Nair",
    phone: "9876543210",
    phdJourney: "Shortlisting",
    fieldOfInterest: "Other",
    fieldOfInterestOther: "Behavioural Economics",
    consentAccepted: true,
  });
  expect(part2Body).toMatchObject({
    priorActions: [
      "Drafted a research idea or proposal outline",
      "Started reading in my area of interest",
    ],
    discoveryCallInterest: "Yes, Definitely",
    referralSource: "Linkedin",
  });
});
