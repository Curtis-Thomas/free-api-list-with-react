import { fireEvent, render, screen } from "@testing-library/react";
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

describe("HomePage empty state", () => {
  it("shows a message and both actions when nothing matches", () => {
    renderHome();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search APIs" }), {
      target: { value: "zzqx" },
    });
    expect(screen.getByText("No APIs match your search.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Suggest an API" })).toBeInTheDocument();
  });

  it("hides the empty state when results exist", () => {
    renderHome();
    expect(screen.queryByText("No APIs match your search.")).not.toBeInTheDocument();
  });

  it("Clear filters restores every API", () => {
    renderHome();
    fireEvent.change(screen.getByRole("searchbox", { name: "Search APIs" }), {
      target: { value: "zzqx" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(
      screen.getByText(new RegExp(`Showing ${APIS.length} of ${APIS.length} APIs`)),
    ).toBeInTheDocument();
    expect(screen.queryByText("No APIs match your search.")).not.toBeInTheDocument();
  });
});
