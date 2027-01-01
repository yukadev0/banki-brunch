import { expect, test, type Page } from "@playwright/test";
import { E2E_ALICE, runD1, runWrangler } from "./helpers";

function queryD1Rows<T>(sql: string): T[] {
  const out = runWrangler([
    "d1",
    "execute",
    "banki-brunch-db",
    "--local",
    "--json",
    "--command",
    sql,
  ]);
  const start = out.indexOf("[");
  if (start === -1) return [];
  const parsed = JSON.parse(out.slice(start)) as Array<{ results?: T[] }>;
  return parsed[0]?.results ?? [];
}

function roomWs(page: Page) {
  return page.waitForEvent("websocket", {
    predicate: (ws) => ws.url().includes("/api/brunch-room/ws"),
  });
}

/** Counts non-navigation GET requests to the route (revalidator / fetcher.load, incl. .data). */
function trackLoaderHits(page: Page): string[] {
  const hits: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET" || request.isNavigationRequest()) return;
    const url = new URL(request.url());
    if (url.pathname === "/brunch-room" || url.pathname === "/brunch-room.data") {
      hits.push(`${url.pathname}${url.search}`);
    }
  });
  return hits;
}

test("public browsing, theme switcher and Discord-only sign-in", async ({ page, request }) => {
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

  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()["content-type"]).toContain("application/xml");
  expect(await sitemap.text()).toContain("<urlset");

  await page.goto("/profile");
  await expect(page.getByText("Page not found").first()).toBeVisible();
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
    // Tags are searched and picked from existing tags only — no free-text tag input.
    const tagInput = page.getByRole("combobox", { name: /Tags/ });
    await expect(page.locator('input[name="tags"][type="text"]')).toHaveCount(0);
    await tagInput.fill("cloud");
    await page.getByRole("option", { name: "cloudflare", exact: true }).click();
    await tagInput.fill("driz");
    await page.getByRole("option", { name: "drizzle", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Publish question" }).click();

    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const questionUrl = page.url();
    const detailArticle = page.locator("article").first();
    await expect(detailArticle.locator('a[href="/?tag=cloudflare"]')).toBeVisible();
    await expect(detailArticle.locator('a[href="/?tag=drizzle"]')).toBeVisible();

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

    await page.goto(`/users/${E2E_ALICE}`);
    await expect(page.getByRole("heading", { name: "E2E Alice" })).toBeVisible();
    await expect(
      page.getByText(`${E2E_ALICE}@discord.placeholder.invalid`),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    await expect(page.getByRole("link", { name: title })).toBeVisible();

    await bob.goto(`/users/${E2E_ALICE}`);
    await expect(bob.getByRole("heading", { name: "E2E Alice" })).toBeVisible();
    await expect(bob.getByRole("link", { name: title })).toBeVisible();
    await expect(
      bob.getByText(`${E2E_ALICE}@discord.placeholder.invalid`),
    ).toHaveCount(0);
    await expect(bob.getByRole("button", { name: "Sign out" })).toHaveCount(0);

    await bobContext.close();
  });

  test("tag combobox picks only existing tags with keyboard, chip removal, 5-tag cap and server checks", async ({
    page,
  }) => {
    await page.goto("/questions/new");
    const tagInput = page.getByRole("combobox", { name: /Tags/ });
    const hiddenTagInputs = page.locator('input[type="hidden"][name="tags"]');
    await expect(page.locator('input[name="tags"][type="text"]')).toHaveCount(0);
    await expect(tagInput).toBeVisible();

    // Keyboard navigation: ArrowDown + Enter selects an existing suggestion, Backspace removes it.
    await tagInput.click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await tagInput.press("ArrowDown");
    await tagInput.press("Enter");
    await expect(hiddenTagInputs).toHaveCount(1);
    await tagInput.press("Backspace");
    await expect(hiddenTagInputs).toHaveCount(0);

    // Typing a non-existent tag and pressing Enter neither creates a chip nor submits the form.
    await tagInput.fill("totally-not-a-tag-xyz");
    await expect(page.getByText(/No existing tags match/)).toBeVisible();
    await tagInput.press("Enter");
    await expect(page).toHaveURL(/\/questions\/new$/);
    await expect(hiddenTagInputs).toHaveCount(0);

    // Select 5 tags via typeahead; the input locks at the 5-tag cap.
    const fiveTags = ["cloudflare", "drizzle", "typescript", "css", "react"];
    for (const name of fiveTags) {
      await tagInput.fill(name);
      await page.getByRole("option", { name, exact: true }).click();
    }
    await expect(hiddenTagInputs).toHaveCount(5);
    await expect(tagInput).toBeDisabled();
    await expect(tagInput).toHaveAttribute("placeholder", "Maximum 5 tags selected");

    // Removing chips via their × button re-enables the input.
    for (const name of ["css", "typescript", "react"]) {
      await page.getByRole("button", { name: `Remove ${name} tag` }).click();
    }
    await expect(hiddenTagInputs).toHaveCount(2);
    await expect(tagInput).toBeEnabled();

    const title = `Tag picker question ${Date.now()}`;
    const body = "Verifying that questions can only use tags chosen from the existing list.";

    // Validation error on another field keeps the selected tag chips intact.
    await page.getByLabel("Title").fill("short");
    await page.getByLabel("Details").fill(body);
    await page.getByRole("button", { name: "Publish question" }).click();
    await expect(page.getByRole("alert").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove cloudflare tag" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove drizzle tag" })).toBeVisible();

    // Publish with two tags.
    await page.getByLabel("Title").fill(title);
    await page.getByRole("button", { name: "Publish question" }).click();
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    const questionUrl = page.url();
    const detailArticle = page.locator("article").first();
    await expect(detailArticle.locator('a[href="/?tag=cloudflare"]')).toBeVisible();
    await expect(detailArticle.locator('a[href="/?tag=drizzle"]')).toBeVisible();

    // Edit page pre-selects current tags as chips and updates them from the dropdown.
    await page.goto(`${questionUrl}/edit`);
    await expect(page.getByRole("button", { name: "Remove cloudflare tag" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Remove drizzle tag" })).toBeVisible();
    await page.getByRole("button", { name: "Remove drizzle tag" }).click();
    await page.getByRole("combobox", { name: /Tags/ }).fill("reac");
    await page.getByRole("option", { name: "react", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(questionUrl);
    const editedArticle = page.locator("article").first();
    await expect(editedArticle.locator('a[href="/?tag=cloudflare"]')).toBeVisible();
    await expect(editedArticle.locator('a[href="/?tag=react"]')).toBeVisible();
    await expect(editedArticle.locator('a[href="/?tag=drizzle"]')).toHaveCount(0);

    // Forged POST bypassing the UI cannot attach a non-existent tag or create a tag row.
    const forgedTitle = `Forged tag attempt ${Date.now()}`;
    const form = new FormData();
    form.append("title", forgedTitle);
    form.append("body", "Trying to inject a brand new tag via a direct POST request.");
    form.append("tags", "cloudflare");
    form.append("tags", "forged-junk-tag-xyz");
    const response = await page.request.post("/questions/new", { form });
    expect(new URL(response.url()).pathname).toBe("/questions/new");
    expect(await response.text()).toContain("Only existing tags can be selected.");

    // Forged POST with more than 5 tags is also rejected by the server.
    const sixForm = new FormData();
    sixForm.append("title", `Too many tags attempt ${Date.now()}`);
    sixForm.append("body", "Trying to attach six tags via a direct POST request.");
    for (const slug of ["cloudflare", "drizzle", "react", "typescript", "css", "career"]) {
      sixForm.append("tags", slug);
    }
    const sixResponse = await page.request.post("/questions/new", { form: sixForm });
    expect(new URL(sixResponse.url()).pathname).toBe("/questions/new");
    expect(await sixResponse.text()).toContain("Select up to 5 tags.");

    await page.goto("/tags");
    await expect(page.getByText("forged-junk-tag-xyz")).toHaveCount(0);
    await page.goto("/");
    await expect(page.getByText(forgedTitle)).toHaveCount(0);
  });

  test("only admins can delete tags, and <Permission>/useUser react to role changes", async ({
    page,
    browser,
  }) => {
    const stamp = Date.now();
    const tagId = `tag-e2e-del-${stamp}`;
    const tagName = `e2e-del-${stamp}`;
    const questionId = `q-e2e-tag-del-${stamp}`;
    const questionTitle = `Temp question for tag cascade ${stamp}`;

    runD1(`
      INSERT INTO question (id, author_id, title, body)
      VALUES ('${questionId}', '${E2E_ALICE}', '${questionTitle}', 'Body for verifying tag deletion never deletes questions.');
      INSERT INTO tag (id, name, slug, description)
      VALUES ('${tagId}', '${tagName}', '${tagName}', 'Temporary tag for admin deletion test');
      INSERT INTO question_tag (question_id, tag_id) VALUES ('${questionId}', '${tagId}');
    `);

    try {
      // Regular user: tag link is visible, Delete buttons are hidden by <Permission>.
      await page.goto("/tags");
      await expect(page.locator(`a[href="/tags/${tagName}"]`).first()).toBeVisible();
      await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);

      // Forged POST as a non-admin user is rejected with 403 by the server.
      const userPost = await page.request.post("/tags", {
        form: { intent: "delete-tag", tagId },
      });
      expect(userPost.status()).toBe(403);

      // Guest POST (explicitly no cookies) is rejected with 401.
      const guestContext = await browser.newContext({
        storageState: { cookies: [], origins: [] },
      });
      const guestPost = await guestContext.request.post("/tags", {
        form: { intent: "delete-tag", tagId },
      });
      expect(guestPost.status()).toBe(401);
      await guestContext.close();

      // Non-owner user does not see question edit controls; owner does.
      await page.goto(`/questions/${questionId}`);
      await expect(page.getByRole("link", { name: "Edit", exact: true })).toBeVisible();
      const bobContext = await browser.newContext({
        storageState: "test-results/e2e-bob.json",
      });
      const bob = await bobContext.newPage();
      await bob.goto(`/questions/${questionId}`);
      await expect(bob.getByRole("link", { name: "Edit", exact: true })).toHaveCount(0);
      await bobContext.close();

      // Promote Alice to admin in D1; useUser() reads fresh role via root loader.
      runD1(`UPDATE user SET role = 'admin' WHERE id = '${E2E_ALICE}';`);
      await page.goto("/tags");
      await expect(page.getByRole("button", { name: "Delete", exact: true }).first()).toBeVisible();

      const tagLink = page.locator(`a[href="/tags/${tagName}"]`).first();
      const deleteTrigger = tagLink
        .locator("..")
        .getByRole("button", { name: "Delete", exact: true });
      await deleteTrigger.click();
      const dialog = page.getByRole("dialog", { name: `Delete #${tagName}?` });
      await expect(dialog).toBeVisible();

      // Cancel keeps the tag.
      await dialog.getByRole("button", { name: "Cancel" }).click();
      await expect(dialog).not.toBeVisible();
      await expect(tagLink).toBeVisible();

      // Confirm deletes the tag and its question_tag links, not the question.
      await deleteTrigger.click();
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Delete", exact: true }).click();

      await expect(page.locator(`a[href="/tags/${tagName}"]`)).toHaveCount(0);
      expect(queryD1Rows(`SELECT id FROM tag WHERE id = '${tagId}'`)).toHaveLength(0);
      expect(queryD1Rows(`SELECT tag_id FROM question_tag WHERE tag_id = '${tagId}'`)).toHaveLength(0);
      expect(queryD1Rows(`SELECT id FROM question WHERE id = '${questionId}'`)).toHaveLength(1);

      await page.goto(`/questions/${questionId}`);
      await expect(page.getByRole("heading", { name: questionTitle })).toBeVisible();
      await expect(page.locator(`a[href*="tag=${tagName}"]`)).toHaveCount(0);

      // Back to regular user: admin tag controls disappear again.
      runD1(`UPDATE user SET role = 'user' WHERE id = '${E2E_ALICE}';`);
      await page.goto("/tags");
      await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
    } finally {
      runD1(`
        UPDATE user SET role = 'user' WHERE id = '${E2E_ALICE}';
        DELETE FROM question_tag WHERE question_id = '${questionId}' OR tag_id = '${tagId}';
        DELETE FROM question WHERE id = '${questionId}';
        DELETE FROM tag WHERE id = '${tagId}';
      `);
    }
  });

  test("only admins can create tags from the tags page, and created tags can be used", async ({
    page,
    browser,
  }) => {
    const stamp = Date.now();
    const tagName = `e2e-newtag-${stamp}`;
    const slug = tagName;
    const description = `E2E created tag ${stamp}`;
    const questionTitle = `Question using created tag ${stamp}`;

    try {
      // Regular user: no create form, forged POST rejected with 403.
      await page.goto("/tags");
      await expect(
        page.getByRole("heading", { name: "New tag" }),
      ).toHaveCount(0);
      const userPost = await page.request.post("/tags", {
        form: { intent: "create-tag", name: tagName, description },
      });
      expect(userPost.status()).toBe(403);

      // Guest: no create form, forged POST rejected with 401.
      const guestContext = await browser.newContext({
        storageState: { cookies: [], origins: [] },
      });
      const guestPage = await guestContext.newPage();
      await guestPage.goto("/tags");
      await expect(
        guestPage.getByRole("heading", { name: "New tag" }),
      ).toHaveCount(0);
      const guestPost = await guestContext.request.post("/tags", {
        form: { intent: "create-tag", name: tagName },
      });
      expect(guestPost.status()).toBe(401);
      await guestContext.close();

      // Promote Alice to admin: create form appears and validates input.
      runD1(`UPDATE user SET role = 'admin' WHERE id = '${E2E_ALICE}';`);
      await page.goto("/tags");
      await expect(
        page.getByRole("heading", { name: "New tag" }),
      ).toBeVisible();

      await page.getByLabel("Name", { exact: true }).fill("+++");
      await page.getByRole("button", { name: "Create tag", exact: true }).click();
      await expect(
        page.getByText("Tag name must include letters or numbers (a-z, 0-9)."),
      ).toBeVisible();
      expect(queryD1Rows(`SELECT id FROM tag WHERE slug = '${slug}'`)).toHaveLength(0);

      // Valid submission creates the tag and resets the form.
      await page.getByLabel("Name", { exact: true }).fill(tagName);
      await page.locator("#tag-description").fill(description);
      await page.getByRole("button", { name: "Create tag", exact: true }).click();

      await expect(page).toHaveURL(/\/tags$/);
      await expect(page.locator("#tag-name")).toHaveValue("");
      const createdLink = page.locator(`a[href="/tags/${slug}"]`).first();
      await expect(createdLink).toBeVisible();
      expect(queryD1Rows(`SELECT id FROM tag WHERE slug = '${slug}'`)).toHaveLength(1);

      // Duplicate submission returns 400 inline error without inserting again.
      const dupResponse = await page.request.post("/tags", {
        form: { intent: "create-tag", name: tagName },
      });
      expect(dupResponse.status()).toBe(400);
      expect(await dupResponse.text()).toContain("This tag already exists.");
      await page.getByLabel("Name", { exact: true }).fill(tagName);
      await page.getByRole("button", { name: "Create tag", exact: true }).click();
      await expect(page.getByText("This tag already exists.")).toBeVisible();
      expect(queryD1Rows(`SELECT id FROM tag WHERE slug = '${slug}'`)).toHaveLength(1);

      // Tag detail page works and TagPicker offers the newly created tag.
      await createdLink.click();
      await expect(page).toHaveURL(new RegExp(`/tags/${slug}$`));
      await expect(page.getByRole("heading", { level: 1 })).toContainText(tagName);
      await expect(page.getByText(description)).toBeVisible();

      await page.goto("/questions/new");
      const tagInput = page.getByRole("combobox", { name: /Tags/ });
      await page.getByLabel("Title").fill(questionTitle);
      await page
        .getByLabel("Details")
        .fill("Verifying a newly created tag can be attached to a real question.");
      await tagInput.fill(tagName);
      await page.getByRole("option", { name: tagName, exact: true }).click();
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Publish question" }).click();
      await expect(
        page.getByRole("heading", { name: questionTitle }),
      ).toBeVisible();
    } finally {
      runD1(`
        UPDATE user SET role = 'user' WHERE id = '${E2E_ALICE}';
        DELETE FROM question_tag WHERE tag_id IN (SELECT id FROM tag WHERE slug = '${slug}');
        DELETE FROM question WHERE title = '${questionTitle}';
        DELETE FROM tag WHERE slug = '${slug}';
      `);
    }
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
    await expect(page).toHaveURL(new RegExp(`/users/${E2E_ALICE}$`));
    await expect(menu).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "E2E Alice" })).toBeVisible();
  });

  test("ephemeral Brunch Room lives in DO and syncs purely over WebSockets with presenters", async ({
    page,
    browser,
  }) => {
    const aliceLoaderHits = trackLoaderHits(page);
    const aliceWs = roomWs(page);
    await page.goto("/brunch-room");
    await aliceWs;
    await expect(page.getByText("Live", { exact: true })).toBeVisible();

    // Deterministic clean start even if a previous local run left a room open.
    if (!(await page.getByRole("heading", { name: "The Brunch Room is not open yet" }).isVisible())) {
      const take = page.getByRole("button", { name: "Take presenter" });
      if (await take.isVisible().catch(() => false)) {
        await take.click();
      }
      const close = page.getByRole("button", { name: "Close room" });
      await expect(close).toBeVisible({ timeout: 25_000 });
      await close.click();
    }
    await expect(page.getByRole("heading", { name: "The Brunch Room is not open yet" })).toBeVisible();

    // Second signed-in user (Bob) and a third anonymous guest.
    const bobContext = await browser.newContext({ storageState: "test-results/e2e-bob.json" });
    const bob = await bobContext.newPage();
    const bobLoaderHits = trackLoaderHits(bob);
    const bobWs = roomWs(bob);
    await bob.goto("/brunch-room");
    await bobWs;
    await expect(bob.getByText("Live", { exact: true })).toBeVisible();

    // Explicit empty storageState: Playwright's browser fixture otherwise inherits
    // the describe block's test.use({ storageState }) into browser.newContext().
    const guestContext = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    await guestContext.clearCookies();
    const guest = await guestContext.newPage();
    const guestLoaderHits = trackLoaderHits(guest);
    const guestWs = roomWs(guest);
    await guest.goto("/brunch-room");
    await guestWs;
    await expect(guest.getByText("Live", { exact: true })).toBeVisible();

    // Bob (not a host!) opens the room; presenter seat starts vacant.
    await bob.getByRole("button", { name: "Open Brunch Room" }).click();
    await expect(page.getByText("Room open", { exact: true })).toBeVisible();
    await expect(bob.getByText("Room open", { exact: true })).toBeVisible();
    await expect(guest.getByText("Room open", { exact: true })).toBeVisible();

    // Opener gets no special close button and nobody is forced to present.
    await expect(page.getByRole("button", { name: "Take presenter" })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Take presenter" })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Close room" })).toHaveCount(0);
    await expect(guest.getByRole("button", { name: "Take presenter" })).toHaveCount(0);
    await expect(guest.getByLabel("Your question")).toHaveCount(0);

    // Alice claims presenter; Bob sees the seat occupied and Presenter badge appears.
    await page.getByRole("button", { name: "Take presenter" }).click();
    const participantsOn = (p: Page) => p.locator('section[aria-labelledby="participants"]');
    await expect(page.getByText("Led by E2E Alice", { exact: true })).toBeVisible();
    await expect(bob.getByText("Led by E2E Alice", { exact: true })).toBeVisible();
    await expect(participantsOn(page).getByText("Presenter", { exact: true })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Take presenter" })).toHaveCount(0);

    // Questions sync to presenter, other user and guest over WS only.
    const question1 = `First live question ${Date.now()}`;
    const question2 = `Queued live question ${Date.now() + 1}`;
    const tableOn = (p: Page) => p.locator('section[aria-labelledby="on-the-table"]');
    const queueOn = (p: Page) => p.locator('section[aria-labelledby="queue-heading"]');

    await bob.getByLabel("Your question").fill(question1);
    await bob.getByRole("button", { name: "Send question" }).click();
    await expect(tableOn(page).getByText(question1)).toBeVisible();
    await expect(tableOn(guest).getByText(question1)).toBeVisible();

    await bob.getByLabel("Your question").fill(question2);
    await bob.getByRole("button", { name: "Send question" }).click();
    await expect(queueOn(page).getByText(question2)).toBeVisible();
    await expect(queueOn(guest).getByText(question2)).toBeVisible();

    // Only presenter sees question management and hint controls.
    await expect(queueOn(page).getByRole("button", { name: "Put on table" })).toBeVisible();
    await expect(queueOn(bob).getByRole("button", { name: "Put on table" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Mark answered" })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Mark answered" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add hint" })).toBeVisible();
    await expect(bob.getByRole("button", { name: "Add hint" })).toHaveCount(0);
    await expect(guest.getByRole("button", { name: "Add hint" })).toHaveCount(0);
    await expect(bob.getByText("Only the presenter can give hints.", { exact: true })).toBeVisible();

    // Promoting question2 demotes question1 back to queue (for everyone over WS).
    await queueOn(page).getByRole("button", { name: "Put on table" }).click();
    await expect(tableOn(page).getByText(question2)).toBeVisible();
    await expect(tableOn(bob).getByText(question2)).toBeVisible();
    await expect(tableOn(guest).getByText(question2)).toBeVisible();
    await expect(queueOn(guest).getByText(question1)).toBeVisible();

    // AI hint generate passes question + hints, Add hint pushes over WS.
    const generatedHint = "Inspect the socket attachment before broadcasting state.";
    let aiPayload: { question?: string; existingHints?: string[] } | null = null;
    await page.route(/\/api\/room-hint/, async (route) => {
      aiPayload = JSON.parse(route.request().postData() ?? "{}") as {
        question?: string;
        existingHints?: string[];
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ hint: generatedHint }),
      });
    });
    await page.getByRole("button", { name: "Generate" }).click();
    await expect(page.getByLabel("Add a hint")).toHaveValue(generatedHint);
    expect(aiPayload).toMatchObject({ question: question2, existingHints: [] });
    await page.getByRole("button", { name: "Add hint" }).click();
    await expect(page.getByText(generatedHint)).toBeVisible();
    await expect(bob.getByText(generatedHint)).toBeVisible();
    await expect(guest.getByText(generatedHint)).toBeVisible();

    // Step down clears seat without closing room; hint form closes too while hints remain visible.
    await page.getByRole("button", { name: "Step down" }).click();
    await expect(page.getByText("No presenter leading right now.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add hint" })).toHaveCount(0);
    await expect(bob.getByText("Room open", { exact: true })).toBeVisible();
    await expect(bob.getByText(generatedHint)).toBeVisible();

    await bob.getByRole("button", { name: "Take presenter" }).click();
    await expect(page.getByText("Led by E2E Bob", { exact: true })).toBeVisible();

    // Brief socket drop (page reload within 15s grace) must NOT lose presenter or questions.
    await bob.reload();
    await expect(bob.getByText("Live", { exact: true })).toBeVisible();
    await expect(page.getByText("Led by E2E Bob", { exact: true })).toBeVisible();

    // Closing ALL of Bob's sockets starts the 15s grace timer; after expiry the
    // seat frees up while the room and its questions stay open.
    await bobContext.close();
    await expect(page.getByText("Led by E2E Bob", { exact: true })).toBeVisible();
    await expect(page.getByText("No presenter leading right now.", { exact: true })).toBeVisible({
      timeout: 25_000,
    });
    await expect(page.getByText("Room open", { exact: true })).toBeVisible();
    await expect(tableOn(page).getByText(question2)).toBeVisible();

    // Alice claims and closes the room -> everyone (even guest) sees closed state over WS.
    await page.getByRole("button", { name: "Take presenter" }).click();
    await expect(page.getByRole("button", { name: "Close room" })).toBeVisible();
    await page.getByRole("button", { name: "Close room" }).click();
    await expect(page.getByRole("heading", { name: "The Brunch Room is not open yet" })).toBeVisible();
    await expect(guest.getByRole("heading", { name: "The Brunch Room is not open yet" })).toBeVisible();

    // Reopening starts from a completely clean slate (pocket note was wiped).
    await page.getByRole("button", { name: "Open Brunch Room" }).click();
    await expect(page.getByText("Room open", { exact: true })).toBeVisible();
    await expect(page.getByText(question1)).toHaveCount(0);
    await expect(page.getByText(question2)).toHaveCount(0);
    await expect(page.getByText(generatedHint)).toHaveCount(0);
    await expect(queueOn(page).getByText("Queue (0)", { exact: true })).toBeVisible();

    // Leave room closed for subsequent local runs.
    await page.getByRole("button", { name: "Take presenter" }).click();
    await page.getByRole("button", { name: "Close room" }).click();
    await expect(page.getByRole("heading", { name: "The Brunch Room is not open yet" })).toBeVisible();

    // None of the live updates above triggered a single HTTP loader/revalidator request.
    expect(aliceLoaderHits).toEqual([]);
    expect(bobLoaderHits).toEqual([]);
    expect(guestLoaderHits).toEqual([]);

    await guestContext.close();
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
