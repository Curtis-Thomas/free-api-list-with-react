import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { APIS } from "../data/catalog.js";
import { ThemeProvider } from "../theme/ThemeContext.js";
import { HomePage } from "./HomePage.js";

function renderHome() {
  return render(
    <ThemeProvider>
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

describe("HomePage result count", () => {
  it("announces the count through a live region", () => {
    renderHome();
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent(`Showing ${APIS.length} of ${APIS.length} APIs`);
  });
});
