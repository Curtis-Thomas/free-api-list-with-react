import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ApiCard } from "../components/ApiCard.js";
import { APIS } from "../data/catalog.js";
import { ThemeProvider } from "../theme/ThemeContext.js";
import { NotFoundPage } from "./NotFoundPage.js";

function renderHomeCard() {
  const api = APIS[0];
  if (!api) throw new Error("catalog is empty");
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <ApiCard api={api} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

function renderNotFound() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("heading levels", () => {
  it("uses h2 for API card names", () => {
    renderHomeCard();
    const api = APIS[0];
    if (!api) throw new Error("catalog is empty");
    expect(screen.getByRole("heading", { level: 2, name: api.name })).toBeInTheDocument();
  });

  it("uses h1 for the not-found heading", () => {
    renderNotFound();
    expect(screen.getByRole("heading", { level: 1, name: "Not found" })).toBeInTheDocument();
  });
});
