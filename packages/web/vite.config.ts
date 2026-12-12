import { copyFileSync, existsSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { loadCatalog } from "@free-api-list/catalog/load";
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
  let outDir = "dist";
  return {
    name: "generate-sitemap-robots",
    apply: "build",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const { apis, categories } = loadCatalog();

      function writeFile(path: string, content: string) {
        writeFileSync(resolve(outDir, path), content, "utf-8");
      }

      const urlEntries: string[] = [
        "  <url>",
        "    <loc>https://curtis-thomas.github.io/free-api-list/</loc>",
        "  </url>",
        "  <url>",
        "    <loc>https://curtis-thomas.github.io/free-api-list/tools</loc>",
        "  </url>",
        "  <url>",
        "    <loc>https://curtis-thomas.github.io/free-api-list/docs</loc>",
        "  </url>",
      ];

      for (const category of categories) {
        urlEntries.push(
          "  <url>",
          `    <loc>https://curtis-thomas.github.io/free-api-list/${category.id}</loc>`,
          "  </url>",
        );
      }

      for (const api of apis) {
        urlEntries.push(
          "  <url>",
          `    <loc>https://curtis-thomas.github.io/free-api-list/${api.category}/${api.id}</loc>`,
          "  </url>",
        );
      }

      writeFile(
        "sitemap.xml",
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          urlEntries.join("\n") +
          "\n</urlset>\n",
      );

      writeFile(
        "robots.txt",
        "User-agent: *\nAllow: /\nSitemap: https://curtis-thomas.github.io/free-api-list/sitemap.xml\n",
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
    },
  };
});
