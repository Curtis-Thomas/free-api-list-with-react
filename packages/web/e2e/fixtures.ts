import { test as base, expect } from "@playwright/test";

/**
 * Every test gets a network guard: any request that is not to localhost is
 * aborted and recorded, and the test fails if one was attempted. Tests that
 * need an external API stub it explicitly with `page.route` (registered after
 * this guard, so it takes precedence).
 */
export const test = base.extend<{ networkGuard: string[] }>({
  networkGuard: [
    async ({ page }, use) => {
      const blocked: string[] = [];
      await page.route("**/*", (route) => {
        const { hostname } = new URL(route.request().url());
        if (hostname === "localhost" || hostname === "127.0.0.1") return route.fallback();
        blocked.push(`${route.request().method()} ${route.request().url()}`);
        return route.abort("blockedbyclient");
      });
      await use(blocked);
      expect(blocked, "unexpected external network requests").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
