import { expect, test } from "./fixtures";

test.describe("desktop layout", () => {
  test("search stays pinned while the list scrolls", async ({ page }) => {
    // qa 2026-12-06 #4
    await page.goto("./");
    await page.mouse.wheel(0, 3000);
    await expect(page.getByRole("searchbox", { name: "Search APIs" })).toBeInViewport();
  });

  test("footer sits at the end of the page, not over it", async ({ page }) => {
    // qa 2026-12-06 #5
    await page.goto("./");
    const footer = page.getByText(/Copyright ©/);
    await expect(footer).not.toBeInViewport();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect(footer).toBeInViewport();
  });

  test("home has no visible duplicate title", async ({ page }) => {
    // qa 2026-12-06 #1
    await page.goto("./");
    await expect(
      page.getByRole("heading", { level: 1, name: "Free API List" }),
    ).not.toBeInViewport();
  });

  test("theme select is labelled once", async ({ page }) => {
    // qa 2026-12-06 #8
    await page.goto("./");
    await expect(page.getByText("Theme", { exact: true })).toHaveCount(1);
    await expect(page.getByRole("combobox", { name: "Theme" })).toBeVisible();
  });

  test("current category is marked in the sidebar", async ({ page }) => {
    // qa 2026-12-06 #3
    await page.goto("animals");
    const sidebar = page.getByRole("list", { name: "Categories" });
    await expect(sidebar.getByRole("link", { name: /^Animals/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await expect(sidebar.getByRole("link", { name: /^Books/ })).not.toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  test("the page uses the Recursive font", async ({ page }) => {
    // qa 2026-12-06 #7
    await page.goto("./");
    const family = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
    expect(family).toContain("Recursive");
  });
});

test.describe("phone layout", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("menu opens, navigates to a category and closes", async ({ page }) => {
    // qa 2026-12-06 #15
    await page.goto("./");
    await page.getByRole("button", { name: "Open menu" }).click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: /^Books/ })
      .click();
    await expect(page).toHaveURL(/\/books$/);
    await expect(page.getByRole("button", { name: "Close menu" })).toHaveCount(0);
  });

  test("API detail page doesn't scroll sideways", async ({ page }) => {
    // qa 2026-12-06 #16
    await page.goto("animals/dog-ceo");
    await expect(page.getByRole("heading", { name: "Endpoints" })).toBeVisible();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("the first result is above the fold", async ({ page }) => {
    // qa 2026-12-06 #17
    await page.goto("./");
    await expect(page.getByRole("link", { name: /Administrative Divisions DB/ })).toBeInViewport();
  });
});
