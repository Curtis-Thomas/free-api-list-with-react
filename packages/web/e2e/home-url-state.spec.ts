import { expect, test } from "./fixtures";

test.describe("home search and filters in the URL", () => {
  test("a filtered URL restores the search and filters on load", async ({ page }) => {
    await page.goto("./?q=dog&difficulty=beginner&category=animals");
    await expect(page.getByRole("searchbox", { name: "Search APIs" })).toHaveValue("dog");
    await expect(page.getByRole("combobox", { name: "Difficulty" })).toHaveText("beginner");
    await expect(page.getByRole("combobox", { name: "Category" })).toHaveText("Animals");
    await expect(page.getByRole("link", { name: /Dog API/ })).toBeVisible();
  });

  test("changing the filters updates the URL and defaults stay out of it", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("searchbox", { name: "Search APIs" }).fill("dog");
    await expect(page).toHaveURL(/[?&]q=dog(&|$)/);
    await page.getByRole("combobox", { name: "Difficulty" }).click();
    await page.getByRole("option", { name: "beginner" }).click();
    await expect(page).toHaveURL(/difficulty=beginner/);
    await page.getByRole("searchbox", { name: "Search APIs" }).fill("");
    await page.getByRole("combobox", { name: "Difficulty" }).click();
    await page.getByRole("option", { name: "all" }).click();
    await expect(page).toHaveURL(/^[^?]*\/?$/);
  });

  test("Back after opening an API restores the filtered list", async ({ page }) => {
    await page.goto("./");
    await page.getByRole("searchbox", { name: "Search APIs" }).fill("dog");
    await page.getByRole("combobox", { name: "Difficulty" }).click();
    await page.getByRole("option", { name: "beginner" }).click();
    await page.getByRole("link", { name: /Dog API/ }).click();
    await expect(page).toHaveURL(/animals\/dog-api$/);
    await page.goBack();
    await expect(page).toHaveURL(/[?&]q=dog(&|$)/);
    await expect(page.getByRole("searchbox", { name: "Search APIs" })).toHaveValue("dog");
    await expect(page.getByRole("combobox", { name: "Difficulty" })).toHaveText("beginner");
    await expect(page.getByRole("link", { name: /Dog API/ })).toBeVisible();
  });
});
