import { expect, test } from "./fixtures";

const STUB_URL = "https://stub-api.example.test/v1/items";

test("CRUD tester renders a stubbed GET response", async ({ page }) => {
  await page.route(STUB_URL, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ items: [{ id: 1, name: "stubbed-item" }] }),
    }),
  );

  await page.goto("books/abibliadigital");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("button", { name: "Fetch" }).click();

  await expect(page.getByText(/200 .*application\/json/)).toBeVisible();
  await expect(page.getByText('"name": "stubbed-item"')).toBeVisible();
});

test("CRUD tester sends a stubbed POST body", async ({ page }) => {
  let received: string | null = null;
  await page.route(STUB_URL, (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "POST",
          "access-control-allow-headers": "content-type",
        },
      });
    }
    received = request.postData();
    return route.fulfill({
      status: 201,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ created: true }),
    });
  });

  await page.goto("books/abibliadigital");
  await page.getByRole("combobox", { name: "Method" }).click();
  await page.getByRole("option", { name: "POST" }).click();
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("textbox", { name: "Body (JSON)" }).fill('{"name":"x"}');
  await page.getByRole("button", { name: "Fetch" }).click();

  await expect(page.getByText('"created": true')).toBeVisible();
  expect(received).toBe('{"name":"x"}');
});

test("CRUD tester shows an error when the request fails", async ({ page }) => {
  await page.route(STUB_URL, (route) => route.abort("failed"));

  await page.goto("books/abibliadigital");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("button", { name: "Fetch" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
});
