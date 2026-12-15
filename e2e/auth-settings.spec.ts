import { expect, test } from "@playwright/test";

test("HTML password setup opens and closes inline in security settings", async ({
  page,
}) => {
  await page.goto("/e2e/fixtures/auth-settings.html?platform=html");
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Security", exact: true }).click();
  const security = page.getByRole("dialog", { name: "Security", exact: true });
  const password = security.getByRole("button", { name: /^Password:/ });
  const field = security.getByLabel("New password", { exact: true });
  await password.press("Enter");
  await expect(field).toBeVisible();
  await password.press("Enter");
  await expect(field).toBeHidden();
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
  await account.getByRole("combobox", { name: "Editing" }).click();
  await expect(account.getByRole("listbox")).toBeVisible();
  await expect(positioner).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("HTML organization projects expand in place with mouse and keyboard", async ({
  page,
}) => {
  await page.goto(
    "/e2e/fixtures/auth-settings.html?platform=html&component=organization",
  );
  const trigger = page.getByRole("button", { name: /example studio/i });
  await trigger.click();
  const menu = page.getByRole("menu");
  const view = menu.getByRole("menuitem", {
    name: /used by .* projects\. view/i,
  });
  const projects = menu.getByRole("list");
  await expect(view).toHaveAttribute("aria-expanded", "false");
  await expect(projects).toBeHidden();

  await view.click();
  await expect(view).toHaveAttribute("aria-expanded", "true");
  await expect(projects.getByRole("listitem")).toHaveCount(2);
  await expect(projects).toBeVisible();
  await view.press("Enter");
  await expect(view).toHaveAttribute("aria-expanded", "false");
  await expect(projects).toBeHidden();

  await view.press("Space");
  await expect(projects).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press("ArrowDown");
  await expect(view).toHaveAttribute("aria-expanded", "false");
});

test("React account menu opens a project-owned admin table", async ({
  page,
}) => {
  await page.goto(
    "/e2e/fixtures/auth-settings.html?platform=react&customizeAdmin",
  );
  await page.getByRole("button", { name: "Open user menu" }).click();
  await page.getByRole("menuitem", { name: "Audit", exact: true }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Audit activity" })
      .getByRole("table", { name: "Audit entries" }),
  ).toBeVisible();
});

for (const platform of ["react", "html"]) {
  test(`${platform}: switches between sample organizations`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&component=organization`,
    );
    await page.getByRole("button", { name: /example studio/i }).click();
    await page.getByRole("menuitem", { name: /northstar design/i }).click();
    const trigger = page.getByRole("button", { name: /northstar design/i });
    await trigger.click();
    await expect(
      page.getByRole("menuitem", { name: /example studio/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("menuitem", { name: /fieldwork research/i }),
    ).toBeVisible();
  });

  test(`${platform}: Projects is hidden until selected in the admin column picker`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&customizeAdmin`,
    );
    for (const [name, title] of [
      ["People", "Manage people"],
      ["Groups", "Manage groups"],
    ]) {
      await page.getByRole("button", { name: "Open user menu" }).click();
      await page.getByRole("menuitem", { name, exact: true }).click();
      const dialog = page.getByRole("dialog", { name: title, exact: true });
      await expect(dialog.getByRole("columnheader").first()).toBeVisible();
      await expect(dialog.locator(".preview-admin-table")).toBeVisible();
      if (platform === "react") {
        await expect(
          dialog.locator(".preview-admin-table-header"),
        ).toBeVisible();
      }
      const projects = dialog.getByRole("columnheader", { name: "Projects" });
      await expect(projects).toHaveCount(0);
      await dialog
        .getByRole("menuitem", { name: "Columns", exact: true })
        .click();
      await page.getByRole("menuitemcheckbox", { name: "Projects" }).click();
      await expect(projects).toBeVisible();
      await page.keyboard.press("Escape");
      if (await dialog.isVisible()) await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
    }
  });

  test(`${platform}: impersonates a user without an organization`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&customizeAdmin`,
    );
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("menuitem", { name: "People", exact: true }).click();
    const row = page.getByRole("row", { name: /John Doe/ });
    await row.getByRole("button", { name: /actions/i }).click();
    const path = "/api/auth/admin/impersonate-user";
    await page.route(path, (route) => route.fulfill({ status: 400, json: {} }));
    await page.evaluate(() =>
      window.dispatchEvent(new Event("capture-auth-write")),
    );
    const [request] = await Promise.all([
      page.waitForRequest(
        (request) => new URL(request.url()).pathname === path,
        { timeout: 5000 },
      ),
      page
        .getByRole("menuitem", {
          name: "Impersonate [as volunteer]",
          exact: true,
        })
        .click(),
    ]);
    expect(request.postDataJSON()).toEqual({ userId: "demo-john-doe" });
  });

  test(`${platform}: offers separate volunteer and organization impersonation actions`, async ({
    page,
  }) => {
    await page.goto(
      `/e2e/fixtures/auth-settings.html?platform=${platform}&customizeAdmin`,
    );
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("menuitem", { name: "Groups", exact: true }).click();
    const row = page.getByRole("row", { name: /Example Studio/ });
    await row.getByRole("button", { name: /^Members/ }).click();
    await page.getByRole("menuitem", { name: /Jane Doe/ }).press("ArrowRight");
    await expect(
      page.getByRole("menuitem", {
        name: "Impersonate [as volunteer]",
        exact: true,
      }),
    ).toBeVisible();
    const path = "/api/auth/organization/impersonate-user";
    await page.route(path, (route) => route.fulfill({ status: 400, json: {} }));
    await page.evaluate(() =>
      window.dispatchEvent(new Event("capture-auth-write")),
    );
    const [request] = await Promise.all([
      page.waitForRequest(
        (request) => new URL(request.url()).pathname === path,
        { timeout: 5000 },
      ),
      page
        .getByRole("menuitem", {
          name: "Impersonate (as organization)",
          exact: true,
        })
        .click(),
    ]);
    expect(request.postDataJSON()).toEqual({
      organizationId: "demo-studio",
      actorUserId: "demo-john-doe",
      targetUserId: "demo-jane-doe",
    });
  });

  for (const organization of [false, true]) {
    const profile = organization ? "organization" : "account";
    test(`${platform}: ${profile} saves edited phones and preserves untouched phones`, async ({
      page,
    }) => {
      await page.goto(
        `/e2e/fixtures/auth-settings.html?platform=${platform}&component=${profile}`,
      );
      await page
        .getByRole("button", {
          name: organization ? /example studio/i : "Open user menu",
        })
        .click();
      await page
        .getByRole("menuitem", {
          name: organization ? "Manage organization" : "Account",
          exact: true,
        })
        .click();
      const dialog = page.getByRole("dialog");
      const phones = dialog.getByRole("textbox", {
        name: "Phone",
        exact: true,
      });
      await phones.first().focus();
      await dialog.getByRole("button", { name: "Add phone" }).click();
      await phones.last().fill("+44 20 7946 0958 ext. 123");
      await expect(
        dialog.getByRole("combobox", { name: "Phone country" }).last(),
      ).toContainText("+44");
      await expect(
        dialog.getByRole("textbox", { name: "Extension", exact: true }).last(),
      ).toHaveValue("123");
      await dialog
        .getByRole("textbox", { name: "Label", exact: true })
        .last()
        .fill("London");
      const path = organization
        ? "/api/auth/organization/update"
        : "/api/auth/update-user";
      await page.route(path, (route) =>
        route.fulfill({
          status: 400,
          json: { message: "Changes captured by the test." },
        }),
      );
      await page.evaluate(() =>
        window.dispatchEvent(new Event("capture-auth-write")),
      );
      const [request] = await Promise.all([
        page.waitForRequest(
          (request) => new URL(request.url()).pathname === path,
          {
            timeout: 5000,
          },
        ),
        dialog
          .getByRole("button", {
            name: organization ? "Save" : "Submit",
            exact: true,
          })
          .click(),
      ]);
      const payload = request.postDataJSON();
      expect(organization ? payload.data : payload).toMatchObject({
        metadata: {
          phones: [
            { number: "(416) 555-0123", extension: "42" },
            { number: "+442079460958", extension: "123" },
          ],
        },
      });
    });
  }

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
