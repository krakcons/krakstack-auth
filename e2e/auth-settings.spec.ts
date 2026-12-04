import { expect, test } from "@playwright/test";

test("HTML password setup returns to the security overview", async ({
  page,
}) => {
  await page.goto("/e2e/fixtures/auth-settings.html?platform=html");
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Security", exact: true }).click();
  const security = page.getByRole("dialog", { name: "Security", exact: true });
  await security.getByRole("button", { name: "Set up", exact: true }).click();
  const setup = page.getByRole("dialog", { name: "Set password", exact: true });
  await setup.getByRole("button", { name: "Back", exact: true }).press("Enter");
  await expect(
    security.getByRole("button", { name: "Set up", exact: true }),
  ).toBeVisible();
});

test("HTML menus and selects keep their native popover wrappers transparent in dark mode", async ({
  page,
}) => {
  await page.goto("/e2e/fixtures/auth-settings.html?platform=html");
  await page
    .locator("html")
    .evaluate((element) => element.classList.add("dark"));
  const positioner = page.locator(
    'div[popover="manual"][role="presentation"][data-side][data-open]:popover-open',
  );
  await page.getByRole("button", { name: "Open user menu" }).click();
  await expect(positioner).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.getByRole("menuitem", { name: "Account", exact: true }).click();
  const account = page.getByRole("dialog", { name: "Account", exact: true });
  await account.getByRole("combobox").click();
  await expect(account.getByRole("listbox")).toBeVisible();
  await expect(positioner).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

for (const platform of ["react", "html"]) {
  test(`${platform}: opens the invite form separately from the member table`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&component=organization`,
    );
    await page.getByRole("button", { name: /example studio/i }).click();
    await page.getByRole("menuitem", { name: "Members", exact: true }).click();
    const dialog = page.getByRole("dialog");
    const invite = dialog.getByRole("button", {
      name: "Invite a member",
      exact: true,
    });
    await invite.click();
    await expect(
      dialog.getByRole("textbox", { name: "Email", exact: true }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Back", exact: true }).click();
    await expect(invite).toBeVisible();
    await expect(
      dialog.getByRole("textbox", { name: "Email", exact: true }),
    ).toBeHidden();
  });
  test(`${platform}: opens the account editor from the menu with the keyboard`, async ({
    page,
  }) => {
    await page.goto(`/e2e/fixtures/auth-settings.html?platform=${platform}`);
    const trigger = page.getByRole("button", { name: "Open user menu" });
    await trigger.focus();
    await trigger.press("ArrowDown");
    const account = page.getByRole("menuitem", {
      name: "Account",
      exact: true,
    });
    await expect(account).toBeVisible();
    await account.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Account", exact: true });
    await expect(
      dialog.getByRole("textbox", { name: "Name", exact: true }),
    ).toHaveValue("John Doe");
    const name = dialog.getByRole("textbox", { name: "Name", exact: true });
    await name.fill("Alex Doe");
    await dialog.getByRole("button", { name: "Submit", exact: true }).click();
    await expect(dialog.getByRole("alert")).toContainText(
      "This action is not available in the preview.",
    );
    await expect(name).toHaveValue("Alex Doe");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${platform}: exposes the organization editor to the owner`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&component=organization`,
    );
    const trigger = page.getByRole("button", { name: /example studio/i });
    await trigger.click();
    await page
      .getByRole("menuitem", { name: "Manage organization", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test(`${platform}: opens the personal API-key form from account settings`, async ({
    page,
  }) => {
    await page.goto(`/e2e/fixtures/auth-settings.html?platform=${platform}`);
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("menuitem", { name: "API keys", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "API keys", exact: true });
    await expect(
      dialog.getByRole("heading", { name: "API keys", exact: true }),
    ).toHaveCount(1);
    await dialog
      .getByRole("button", { name: "Create API key", exact: true })
      .click();
    await expect(
      page
        .getByRole("dialog", { name: "Create API key", exact: true })
        .getByRole("textbox", { name: "Key name" }),
    ).toBeVisible();
  });
}
