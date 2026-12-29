import { expect, test } from "@playwright/test";

test("public browsing, theme switcher and Discord-only sign-in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Banki Brunch/);
  await expect(
    page.getByRole("heading", { name: "Good questions start good conversations." }),
  ).toBeVisible();

  const menuButton = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await menuButton.click();
  await expect(menuButton).toHaveAttribute("aria-expanded", "true");

  const menu = page.locator("#site-menu");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("link", { name: "Sign in", exact: true })).toBeVisible();
  await expect(menu.getByRole("link", { name: "Profile", exact: true })).toHaveCount(0);

  const toggle = menu.getByRole("button", { name: /switch to light theme|switch to dark theme/i });
  await expect(toggle).toBeVisible();
  const before = await page.evaluate(() => document.documentElement.classList.contains("dark"));
  // Retry only while unchanged so a click before hydration does not flake or double-toggle.
  await expect(async () => {
    const current = await page.evaluate(() => document.documentElement.classList.contains("dark"));
    if (current === before) await toggle.click();
    expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(!before);
  }).toPass();

  // Theme toggle keeps the menu open; Escape closes it and returns focus.
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  await expect(menuButton).toBeFocused();

  // Clicking outside also closes the menu.
  await menuButton.click();
  await expect(menu).toBeVisible();
  await page.getByRole("heading", { name: "Good questions start good conversations." }).click();
  await expect(menu).toHaveCount(0);

  await page.goto("/tags");
  await expect(page.getByRole("heading", { name: /Tags/i })).toBeVisible();
  await page.goto("/tags/cloudflare");
  await expect(page.getByRole("heading", { name: /Cloudflare/i })).toBeVisible();

  await page.goto("/login");
  await expect(page.getByRole("button", { name: /Continue with Discord/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /Create an account/i })).toHaveCount(0);

  let authorizeUrl = "";
  await page.route("https://discord.com/**", async (route) => {
    authorizeUrl = route.request().url();
    await route.fulfill({ status: 200, contentType: "text/html", body: "<h1>Discord authorize</h1>" });
  });
  await page.getByRole("button", { name: /Continue with Discord/i }).click();
  await expect(page.getByRole("heading", { name: "Discord authorize" })).toBeVisible();
  expect(authorizeUrl).toContain("https://discord.com/api/oauth2/authorize");
  expect(authorizeUrl).toContain("prompt=consent");
  expect(authorizeUrl).toContain("callback%2Fdiscord");

  await page.goto("/this-page-does-not-exist");
  await expect(page.getByText("Page not found").first()).toBeVisible();
});

test.describe("signed in as E2E Alice", () => {
  test.use({ storageState: "test-results/e2e-alice.json" });

  test("ask, answer, vote, mark solved and view profile", async ({ page, browser }) => {
    const title = `How do I test D1 migrations locally? ${Date.now()}`;
    await page.goto("/questions/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Details").fill("I want a repeatable way to verify migrations before deploying my Worker.");
    await page.getByLabel("Tags").fill("cloudflare, drizzle");
    await page.getByRole("button", { name: "Publish question" }).click();

    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const questionUrl = page.url();

    const bobContext = await browser.newContext({ storageState: "test-results/e2e-bob.json" });
    const bob = await bobContext.newPage();
    await bob.goto(questionUrl);
    const answerBody = "Run wrangler d1 migrations apply --local before starting the dev server.";
    await bob.getByLabel("Your answer").fill(answerBody);
    await bob.getByRole("button", { name: "Post Answer" }).click();
    await expect(bob.getByText(answerBody)).toBeVisible();
    const answerCard = bob.locator("article").filter({ hasText: answerBody });
    await answerCard.getByRole("button", { name: "Upvote" }).click();
    await expect(answerCard.getByRole("button", { name: "Upvote" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await page.reload();
    await expect(page.getByText(answerBody)).toBeVisible();
    await page.getByRole("button", { name: "Mark as solved" }).click();
    await expect(page.getByText("Accepted answer")).toBeVisible();
    await expect(page.getByText("Solved", { exact: true }).first()).toBeVisible();

    await page.goto("/profile");
    await expect(page.getByRole("heading", { name: "E2E Alice" })).toBeVisible();
    await expect(page.getByRole("link", { name: title })).toBeVisible();

    await bobContext.close();
  });

  test("burger menu links to profile and shows account controls", async ({ page }) => {
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "Menu", exact: true });
    await menuButton.click();

    const menu = page.locator("#site-menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByText("E2E Alice")).toBeVisible();
    await expect(menu.getByRole("link", { name: "Sign in", exact: true })).toHaveCount(0);
    await expect(menu.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
    await expect(
      menu.getByRole("button", { name: /switch to light theme|switch to dark theme/i }),
    ).toBeVisible();

    await menu.getByRole("link", { name: "Profile", exact: true }).click();
    await expect(page).toHaveURL(/\/profile$/);
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "E2E Alice" })).toBeVisible();
  });

  test("Brunch Room syncs questions and hints over WebSockets", async ({ page, browser }) => {
    const wsPromise = page.waitForEvent("websocket", {
      predicate: (ws) => ws.url().includes("/api/brunch-room/ws"),
    });

    await page.goto("/brunch-room");
    await expect(page.getByRole("heading", { name: "Sunday Brunch Room" })).toBeVisible();
    const ws = await wsPromise;
    await expect(page.getByText("Live", { exact: true })).toBeVisible();
    expect(ws.url()).toContain("/api/brunch-room/ws");

    // Second participant: never reloads; relies on WebSocket invalidation pushes.
    const bobContext = await browser.newContext({ storageState: "test-results/e2e-bob.json" });
    const bob = await bobContext.newPage();
    await bob.goto("/brunch-room");
    await expect(bob.getByText("Live", { exact: true })).toBeVisible();

    const question = `What helps you debug a D1 query? ${Date.now()}`;
    await page.getByLabel("Your question").fill(question);
    await page.getByRole("button", { name: "Send question" }).click();
    await expect(page.getByText(question).first()).toBeVisible();
    await expect(bob.getByText(question).first()).toBeVisible();
    await expect(page.getByText(/In the room \([1-9]\d*\)/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Hints/ })).toBeVisible();

    // Mock only the AI endpoint (with query string) so E2E never calls external Cloudflare AI.
    const generatedHint = "Try logging the query bindings before calling run().";
    let sentQuestionId = false;
    await page.route(/\/api\/room-hint/, async (route) => {
      sentQuestionId = (route.request().postData() ?? "").includes("roomQuestionId");
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ hint: generatedHint }),
      });
    });
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(page.getByLabel("Add a hint")).toHaveValue(generatedHint);
    expect(sentQuestionId).toBe(true);
    await page.getByRole("button", { name: "Add hint" }).click();
    await expect(page.getByText(generatedHint).first()).toBeVisible();
    await expect(bob.getByText(generatedHint).first()).toBeVisible();

    await bobContext.close();
  });

  test("delete dialog supports cancel, Escape and confirm for answers and questions", async ({
    page,
    browser,
  }) => {
    const title = `Dialog deletion test ${Date.now()}`;
    await page.goto("/questions/new");
    await page.getByLabel("Title").fill(title);
    await page.getByLabel("Details").fill("Verify styled delete dialogs without native confirm().");
    await page.getByRole("button", { name: "Publish question" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const questionUrl = page.url();

    const bobContext = await browser.newContext({ storageState: "test-results/e2e-bob.json" });
    const bob = await bobContext.newPage();
    const answerBody = `Temporary answer ${Date.now()}`;
    await bob.goto(questionUrl);
    await bob.getByLabel("Your answer").fill(answerBody);
    await bob.getByRole("button", { name: "Post Answer" }).click();
    await expect(bob.getByText(answerBody)).toBeVisible();

    const answerCard = bob.locator("article").filter({ hasText: answerBody });
    const answerDelete = answerCard.getByRole("button", { name: "Delete", exact: true });
    await answerDelete.click();

    const answerDialog = bob.getByRole("dialog", { name: "Delete this answer?" });
    await expect(answerDialog).toBeVisible();
    await expect(answerDialog.getByRole("button", { name: "Cancel" })).toBeFocused();

    await answerDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(answerDialog).not.toBeVisible();
    await expect(bob.getByText(answerBody)).toBeVisible();
    await expect(answerDelete).toBeFocused();

    await answerDelete.click();
    await expect(answerDialog).toBeVisible();
    await bob.keyboard.press("Escape");
    await expect(answerDialog).not.toBeVisible();
    await expect(bob.getByText(answerBody)).toBeVisible();

    await answerDelete.click();
    await answerDialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(answerDialog).not.toBeVisible();
    await expect(bob.getByText(answerBody)).toHaveCount(0);
    await expect(bob.getByText("No answers yet")).toBeVisible();
    await bobContext.close();

    // Question owner cancels once, then confirms deletion and lands on home.
    const questionDelete = page
      .locator("article")
      .first()
      .getByRole("button", { name: "Delete", exact: true });
    await questionDelete.click();
    const questionDialog = page.getByRole("dialog", { name: "Delete this question?" });
    await expect(questionDialog).toBeVisible();
    await questionDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(questionDialog).not.toBeVisible();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();

    await questionDelete.click();
    await questionDialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect(page).toHaveURL(`${new URL(questionUrl).origin}/`);
    await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
  });
});
