import { expect, test } from "@playwright/test";

test.describe("Ananya floating callback widget", () => {
  test("appears on marketing routes and is excluded from login", async ({
    page,
  }) => {
    for (const route of ["/", "/contact"]) {
      await page.goto(route);
      await expect(
        page.getByRole("button", {
          name: /Ananya — Would you like a call back/,
        }),
      ).toBeVisible();
    }

    await page.goto("/login");
    await expect(page.getByRole("button", { name: /Ananya/i })).toHaveCount(0);
  });

  test("elongates on desktop hover and opens bottom-right chat window with full flow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    const launcher = page.getByRole("button", {
      name: "Ananya — Would you like a call back?",
    });
    await expect(launcher).toBeVisible();

    const restingBox = await launcher.boundingBox();
    expect(restingBox).not.toBeNull();
    if (!restingBox) {
      return;
    }

    await launcher.hover();
    await expect(page.getByText("Would you like a call back?")).toBeVisible();
    // Wait briefly for CSS pill expansion transition to finish.
    await expect
      .poll(async () => (await launcher.boundingBox())?.width ?? 0)
      .toBeGreaterThan(restingBox.width + 100);

    await launcher.click();

    const dialog = page.getByRole("dialog", { name: "Ananya" });
    await expect(dialog).toBeVisible();

    // Verify bottom-right anchor with explicit X and Y margins (not centered).
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    if (!dialogBox) {
      return;
    }
    const rightMargin = 1440 - (dialogBox.x + dialogBox.width);
    const bottomMargin = 900 - (dialogBox.y + dialogBox.height);
    expect(rightMargin).toBeGreaterThanOrEqual(16);
    expect(rightMargin).toBeLessThanOrEqual(48);
    expect(bottomMargin).toBeGreaterThanOrEqual(60);
    expect(bottomMargin).toBeLessThanOrEqual(140);
    const dialogCenterX = dialogBox.x + dialogBox.width / 2;
    expect(dialogCenterX).toBeGreaterThan(1000);

    // Submitting empty fields triggers inline validation errors.
    await dialog.getByRole("button", { name: "Confirm Call Back" }).click();
    await expect(
      dialog.getByText("Please enter your full name."),
    ).toBeVisible();
    await expect(
      dialog.getByText("Please enter a valid email address."),
    ).toBeVisible();
    await expect(
      dialog.getByText("Please select a preferred date."),
    ).toBeVisible();
    await expect(
      dialog.getByText("Please choose an available time slot."),
    ).toBeVisible();

    // Open calendar dropdown and verify weekends are disabled.
    await dialog.locator("#ananya-date-trigger").click();
    const calendar = dialog.locator("#ananya-calendar-dropdown");
    await expect(calendar).toBeVisible();

    const weekendDay = calendar.locator(
      'button[data-date-key][aria-label^="Sat"], button[data-date-key][aria-label^="Sun"]',
    );
    const weekendCount = await weekendDay.count();
    expect(weekendCount).toBeGreaterThan(0);
    for (let i = 0; i < Math.min(weekendCount, 3); i += 1) {
      await expect(weekendDay.nth(i)).toBeDisabled();
    }

    // Select the first available weekday in the current calendar view.
    let selectableDay = calendar
      .locator(".ananya-calendar-day--selectable")
      .first();
    if ((await selectableDay.count()) === 0) {
      await calendar.getByRole("button", { name: "Next month" }).click();
      selectableDay = calendar
        .locator(".ananya-calendar-day--selectable")
        .first();
    }
    const chosenDateKey = await selectableDay.getAttribute("data-date-key");
    expect(chosenDateKey).toBeTruthy();
    await selectableDay.click();
    await expect(calendar).toHaveCount(0);

    // Verify available slots are highlighted and unavailable slots are crossed out.
    const availableSlots = dialog.locator(
      'button[data-slot-status="available"]',
    );
    const unavailableSlots = dialog.locator(
      'button[data-slot-status="unavailable"]',
    );
    expect(await availableSlots.count()).toBeGreaterThan(0);
    expect(await unavailableSlots.count()).toBeGreaterThan(0);

    const firstUnavailable = unavailableSlots.first();
    await expect(firstUnavailable).toBeDisabled();
    const unavailableDecoration = await firstUnavailable.evaluate(
      (el) => getComputedStyle(el).textDecorationLine,
    );
    expect(unavailableDecoration).toContain("line-through");

    const chosenSlotLabel = (
      await availableSlots.first().textContent()
    )?.trim();
    expect(chosenSlotLabel).toBeTruthy();
    await availableSlots.first().click();

    await dialog.getByLabel(/Full Name/).fill("Priya Nair");
    await dialog.getByLabel(/Email Address/).fill("priya.nair@example.com");
    await dialog
      .getByLabel(/Message/)
      .fill("Interested in Executive DBA mentoring.");
    await dialog.getByRole("button", { name: "Confirm Call Back" }).click();

    // Production-clean confirmation bubble summarizes submitted details.
    await expect(dialog.getByText("Call back scheduled")).toBeVisible();
    await expect(dialog).toContainText("Priya Nair");
    await expect(dialog).toContainText("priya.nair@example.com");
    await expect(dialog).toContainText(chosenSlotLabel ?? "");
    await expect(dialog).toContainText(
      "Interested in Executive DBA mentoring.",
    );

    // Booking another slot shows the previously booked slot crossed out.
    await dialog.getByRole("button", { name: "Book another slot" }).click();
    await dialog.locator("#ananya-date-trigger").click();
    const sameDayButton = dialog.locator(
      `button[data-date-key="${chosenDateKey}"]`,
    );
    if ((await sameDayButton.count()) === 0) {
      await dialog
        .locator("#ananya-calendar-dropdown")
        .getByRole("button", { name: "Next month" })
        .click();
    }
    await dialog.locator(`button[data-date-key="${chosenDateKey}"]`).click();

    const lockedSlot = dialog.getByRole("button", {
      name: chosenSlotLabel ?? "",
      exact: true,
    });
    await expect(lockedSlot).toBeDisabled();
    await expect(lockedSlot).toHaveAttribute("data-slot-status", "unavailable");

    // Escape closes the widget.
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
  });

  test("has no horizontal overflow on mobile and desktop with widget open or closed", async ({
    page,
  }) => {
    for (const viewport of [
      { width: 375, height: 812 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto("/");

      const overflowClosed = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflowClosed).toBeLessThanOrEqual(0);

      await page
        .getByRole("button", { name: "Ananya — Would you like a call back?" })
        .click();
      await expect(page.getByRole("dialog", { name: "Ananya" })).toBeVisible();

      const overflowOpen = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflowOpen).toBeLessThanOrEqual(0);

      await page.keyboard.press("Escape");
    }
  });
});
