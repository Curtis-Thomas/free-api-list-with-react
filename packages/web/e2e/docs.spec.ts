import { expect, test } from "./fixtures";

const CONTRIBUTORS =
  "https://api.github.com/repos/curtis-thomas/free-api-list-with-react/contributors?per_page=100";

test("docs page lists contributors from GitHub", async ({ page }) => {
  // qa 2026-12-06 #20
  await page.route(CONTRIBUTORS, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify([
        {
          id: 1,
          login: "first-person",
          contributions: 3,
          html_url: "https://github.com/first-person",
          avatar_url: "",
        },
        {
          id: 2,
          login: "top-person",
          contributions: 9,
          html_url: "https://github.com/top-person",
          avatar_url: "",
        },
      ]),
    }),
  );
  await page.goto("docs");
  const rows = page.getByRole("row");
  await expect(rows.nth(1)).toContainText("top-person");
  await expect(rows.nth(2)).toContainText("first-person");
});

test("docs page says so when there are no contributors", async ({ page }) => {
  // qa 2026-12-06 #20
  await page.route(CONTRIBUTORS, (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "[]" }),
  );
  await page.goto("docs");
  await expect(page.getByText("GitHub didn't return any contributors.")).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});
