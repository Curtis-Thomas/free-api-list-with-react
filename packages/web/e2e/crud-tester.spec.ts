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
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("200 OK", { exact: true })).toBeVisible();
  await expect(page.getByText(/ms · .* · application\/json/)).toBeVisible();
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
  await page.getByRole("tab", { name: "Body" }).click();
  await page.getByRole("textbox", { name: "Body (JSON)" }).fill('{"name":"x"}');
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText('"created": true')).toBeVisible();
  expect(received).toBe('{"name":"x"}');
});

test("CRUD tester shows an error when the request fails", async ({ page }) => {
  await page.route(STUB_URL, (route) => route.abort("failed"));

  await page.goto("books/abibliadigital");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByRole("alert")).toBeVisible();
});

const CORS_OK = { "access-control-allow-origin": "*" };

test("params and headers are sent with the request", async ({ page }) => {
  // qa 2026-12-06 #11
  let seen: { url: string; key: string | undefined } | null = null;
  await page.route("https://stub-api.example.test/**", (route) => {
    const request = route.request();
    if (request.method() === "OPTIONS") {
      return route.fulfill({
        status: 204,
        headers: { ...CORS_OK, "access-control-allow-headers": "x-api-key" },
      });
    }
    seen = { url: request.url(), key: request.headers()["x-api-key"] };
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: CORS_OK,
      body: "{}",
    });
  });

  await page.goto("tools");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/search");
  await page.getByRole("button", { name: "Add parameter" }).click();
  await page.getByRole("textbox", { name: "parameter 1 name" }).fill("q");
  await page.getByRole("textbox", { name: "parameter 1 value" }).fill("a b");
  await page.getByRole("tab", { name: /Headers/ }).click();
  await page.getByRole("button", { name: "Add header" }).click();
  await page.getByRole("textbox", { name: "header 1 name" }).fill("X-Api-Key");
  await page.getByRole("textbox", { name: "header 1 value" }).fill("secret-123");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("200 OK", { exact: true })).toBeVisible();
  expect(seen).toEqual({ url: "https://stub-api.example.test/search?q=a%20b", key: "secret-123" });
});

test("history restores a request without storing header values", async ({ page }) => {
  // qa 2026-12-06 #13
  await page.route("https://stub-api.example.test/**", (route) =>
    route.request().method() === "OPTIONS"
      ? route.fulfill({
          status: 204,
          headers: { ...CORS_OK, "access-control-allow-headers": "x-api-key" },
        })
      : route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: CORS_OK,
          body: "{}",
        }),
  );

  await page.goto("tools");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("tab", { name: /Headers/ }).click();
  await page.getByRole("button", { name: "Add header" }).click();
  await page.getByRole("textbox", { name: "header 1 name" }).fill("X-Api-Key");
  await page.getByRole("textbox", { name: "header 1 value" }).fill("secret-123");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("200 OK", { exact: true })).toBeVisible();

  const stored = await page.evaluate(() => localStorage.getItem("request-history"));
  expect(stored).toContain("X-Api-Key");
  expect(stored).not.toContain("secret-123");

  await page.reload();
  await page.getByRole("button", { name: /History \(1\)/ }).click();
  await page.getByRole("menuitem", { name: /stub-api\.example\.test\/v1\/items/ }).click();
  await expect(page.getByRole("textbox", { name: "Endpoint" })).toHaveValue("/v1/items");
  await page.getByRole("tab", { name: /Headers/ }).click();
  await expect(page.getByRole("textbox", { name: "header 1 name" })).toHaveValue("X-Api-Key");
  await expect(page.getByRole("textbox", { name: "header 1 value" })).toHaveValue("");
});

test("a blocked request explains CORS", async ({ page }) => {
  // qa 2026-12-06 #11
  await page.route(STUB_URL, (route) => route.abort("failed"));
  await page.goto("tools");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("alert")).toContainText("CORS");
});

test("Try loads an endpoint into the tester", async ({ page }) => {
  // qa 2026-12-06 #11
  await page.goto("animals/dog-ceo");
  await page.getByRole("button", { name: "Try GET /breeds/image/random" }).click();
  await expect(page.getByRole("textbox", { name: "Endpoint" })).toHaveValue("/breeds/image/random");
});

test("an image URL in a response opens the image previewer", async ({ page }) => {
  // qa 2026-12-06 #13
  const image = "https://images.stub.example.test/dog.png";
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64",
  );
  await page.route(STUB_URL, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: CORS_OK,
      body: JSON.stringify({ message: image }),
    }),
  );
  await page.route(image, (route) =>
    route.fulfill({ status: 200, contentType: "image/png", body: png }),
  );

  await page.goto("tools");
  await page.getByRole("textbox", { name: "Base URL" }).fill("https://stub-api.example.test");
  await page.getByRole("textbox", { name: "Endpoint" }).fill("/v1/items");
  await page.getByRole("button", { name: "Send" }).click();
  await page.getByRole("button", { name: `Preview image ${image}` }).click();

  await expect(page.getByRole("textbox", { name: "Image URL" })).toHaveValue(image);
  await expect(page.getByText("1 × 1 px", { exact: false })).toBeVisible();
});
