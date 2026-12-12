import { render } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import { ThemeProvider } from "../theme/ThemeContext.js";
import { ApiDetailPage } from "./ApiDetailPage.js";
import { CategoryPage } from "./CategoryPage.js";
import { NotFoundPage } from "./NotFoundPage.js";

function renderAt(path: string, element: React.ReactNode) {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/:categoryId" element={<CategoryPage />} />
          <Route path="/:categoryId/:apiId" element={<ApiDetailPage />} />
          <Route path="*" element={element} />
        </Routes>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("page titles", () => {
  it("names the category page after the category", () => {
    renderAt("/animals", null);
    expect(document.title).toBe("Animals · Free API List");
  });

  it("names the API detail page after the API", () => {
    renderAt("/animals/cataas", null);
    expect(document.title).toBe("Cat as a Service (CATAAS) · Free API List");
  });

  it("uses a not-found title for unknown categories", () => {
    renderAt("/not-a-category", null);
    expect(document.title).toBe("Not found · Free API List");
  });

  it("uses a not-found title on the catch-all route", () => {
    renderAt("/a/b/c", <NotFoundPage />);
    expect(document.title).toBe("Not found · Free API List");
  });
});
