import { copyFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

function spaFallback404(): Plugin {
  let outDir = "dist";
  return {
    name: "spa-fallback-404",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const index = resolve(outDir, "index.html");
      if (existsSync(index)) copyFileSync(index, resolve(outDir, "404.html"));
    },
  };
}

function generateSitemapAndRobots(): Plugin {
  return {
    name: "generate-sitemap-robots",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const outDirResolve = outDir;

      const catalogRoot = resolve(process.cwd(), "packages/catalog");
      const apisDir = resolve(catalogRoot, "apis");

      const apiFiles = require("node:fs")
        .readdirSync(apisDir)
        .filter((f) => f.endsWith(".json"));

      const apiEntries: Array<{ id: string; category: string }> = [];
      for (const file of apiFiles) {
        const mod = require(resolve(apisDir, file));
        apiEntries.push({ id: mod.id, category: mod.category });
      }

      const categoriesPath = resolve(catalogRoot, "categories.json");
      const categoriesRaw = require("node:fs").readFileSync(categoriesPath, "utf-8");
      const categories = JSON.parse(categoriesRaw);

      function writeFile(path: string, content: string) {
        const fullPath = resolve(outDirResolve, path);
        require("node:fs").writeFileSync(fullPath, content, "utf-8");
      }

      // Generate sitemap.xml
      const urlEntries: string[] = [
        '  <url>',
        '    <loc>https://curtis-thomas.github.io/free-api-list/</loc>',
        "  </url>",
      ];

      // Homepage
      urlEntries.push(
        '  <url>',
        '    <loc>https://curtis-thomas.github.io/free-api-list/tools</loc>',
        "  </url>"
      );
      // /docs
      urlEntries.push(
        '  <url>',
        '    <loc>https://curtis-thomas.github.io/free-api-list/docs</loc>',
        "  </url>"
      );

      // Category pages
      for (const category of categories) {
        urlEntries.push(
          '  <url>',
          `    <loc>https://curtis-thomas.github.io/free-api-list/${category.id}</loc>`,
          "  </url>"
        );
      }

      // API detail pages
      for (const api of apiEntries) {
        urlEntries.push(
          '  <url>',
          `    <loc>https://curtis-thomas.github.io/free-api-list/${api.category}/${api.id}</loc>`,
          "  </url>"
        );
      }

      writeFile(
        "sitemap.xml",
        "<?xml version=\"1.0\" encoding=\"UTF-8`?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n" +
          urlEntries.join("\n") +
          "\n</urlset>"
      );

      // Generate robots.txt
      writeFile(
        "robots.txt",
        "User-agent: *\nAllow: /\nSitemap: https://curtis-thomas.github.io/free-api-list/sitemap.xml\n"
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), spaFallback404(), generateSitemapAndRobots()],
    base: env.VITE_BASE_PATH ?? "/",
    build: {
      target: "es2022",
      sourcemap: true,
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./src/test/setup.ts"],
      globals: true,
      exclude: ["**/node_modules/**", "**/dist/**", "e2e/**"],
    };
});
