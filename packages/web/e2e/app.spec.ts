import { expect, test } from "./fixtures";

test.describe("catalog browsing", () => {
  test("home renders the catalog", async ({ page }) => {
    await page.goto("./");
    await expect(page.getByRole("heading", { level: 1, name: "Free API List" })).toBeVisible();
    await expect(page.getByText(/Showing \d+ of \d+ APIs/)).toBeVisible();
    await expect(page.getByRole("link", { name: /A Biblia Digital/ })).toBeVisible();
  });

  test("category chip navigates to the category page", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: /^Books \(\d+\)$/ }).click();
    await expect(page).toHaveURL(/\/free-api-list-with-react\/books$/);
    await expect(page.getByRole("heading", { level: 4, name: "Books" })).toBeVisible();
    await expect(page.getByRole("link", { name: /A Biblia Digital/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Amiibo/ })).toHaveCount(0);
  });

  test("category filter narrows the home list", async ({ page }) => {
    await page.goto("./");
    const counter = page.getByText(/Showing \d+ of \d+ APIs/);
    const before = (await counter.textContent()) ?? "";
    await page.getByRole("combobox", { name: "Category" }).click();
    await page.getByRole("option", { name: "Books" }).click();
    await expect(counter).not.toHaveText(before);
    await expect(page.getByRole("link", { name: /A Biblia Digital/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Amiibo/ })).toHaveCount(0);
  });

  test("search filters the cards", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("searchbox", { name: "Search APIs" }).fill("biblia");
    await expect(page.getByText(/Showing 1 of \d+ APIs/)).toBeVisible();
    await expect(page.getByRole("link", { name: /A Biblia Digital/ })).toBeVisible();

    await page.getByRole("searchbox", { name: "Search APIs" }).fill("zzz-no-such-api");
    await expect(page.getByText(/Showing 0 of \d+ APIs/)).toBeVisible();
  });

  test("API detail page loads via deep link", async ({ page }) => {
    await page.goto("books/abibliadigital");
    await expect(page.getByRole("heading", { level: 4, name: "A Biblia Digital" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Endpoints" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Test the API" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Base URL" })).toHaveValue(
      "https://www.abibliadigital.com.br/api",
    );
  });

  test("clicking a card opens its detail page", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("link", { name: /A Biblia Digital/ }).click();
    await expect(page).toHaveURL(/\/books\/abibliadigital$/);
    await expect(page.getByRole("heading", { level: 4, name: "A Biblia Digital" })).toBeVisible();
  });
});

test.describe("app shell", () => {
  test("theme toggle changes and persists the theme", async ({ page }) => {
    await page.goto("./");
    const themeSelect = page.getByRole("combobox", { name: "Theme" });
    await expect(themeSelect).toHaveText("One Dark");
    const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const before = await bodyBg();

    await themeSelect.click();
    await page.getByRole("option", { name: "Light" }).click();
    await expect(themeSelect).toHaveText("Light");
    await expect.poll(bodyBg).not.toBe(before);
    expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe("light");

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Theme" })).toHaveText("Light");
  });

  test("unknown URL renders the not-found page", async ({ page }) => {
    await page.goto("no/such/page/at-all");
    await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
    await page.getByRole("link", { name: "Go home" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Free API List" })).toBeVisible();
  });

  test("unknown API in a real category is not found", async ({ page }) => {
    await page.goto("books/not-a-real-api");
    await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
  });
});
