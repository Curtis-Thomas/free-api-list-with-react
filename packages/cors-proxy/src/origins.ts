/**
 * Browser origins allowed to use the proxy. Keep this list small: the proxy
 * would otherwise be a public open relay for any website.
 */
export const ALLOWED_ORIGINS: readonly string[] = [
  "https://curtis-thomas.github.io", // GitHub Pages deployment
  "http://localhost:5173", // vite dev
  "http://localhost:4173", // vite preview
];

export function isAllowedOrigin(origin: string | null): origin is string {
  return origin !== null && ALLOWED_ORIGINS.includes(origin);
}
