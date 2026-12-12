import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "../theme/ThemeContext.js";
import { KeyValueEditor } from "./KeyValueEditor.js";

function renderEditor(noun = "header") {
  const onChange = vi.fn();
  render(
    <ThemeProvider>
      <KeyValueEditor
        noun={noun}
        rows={[
          { key: "Accept", value: "text/plain" },
          { key: "X-Lang", value: "en" },
        ]}
        keyPlaceholder="Name"
        valuePlaceholder="Value"
        onChange={onChange}
      />
    </ThemeProvider>,
  );
  return onChange;
}

describe("KeyValueEditor", () => {
  it("labels each name and value using the noun and one-based row number", () => {
    renderEditor("parameter");
    expect(screen.getAllByRole("textbox")).toHaveLength(4);
    expect(screen.getByLabelText("parameter 1 name")).toHaveValue("Accept");
    expect(screen.getByLabelText("parameter 1 value")).toHaveValue("text/plain");
    expect(screen.getByLabelText("parameter 2 name")).toHaveValue("X-Lang");
    expect(screen.getByLabelText("parameter 2 value")).toHaveValue("en");
  });

  it("changes only the selected name", () => {
    const onChange = renderEditor();
    fireEvent.change(screen.getByLabelText("header 2 name"), { target: { value: "Language" } });
    expect(onChange).toHaveBeenCalledWith([
      { key: "Accept", value: "text/plain" },
      { key: "Language", value: "en" },
    ]);
  });

  it("changes only the selected value", () => {
    const onChange = renderEditor();
    fireEvent.change(screen.getByLabelText("header 1 value"), { target: { value: "text/html" } });
    expect(onChange).toHaveBeenCalledWith([
      { key: "Accept", value: "text/html" },
      { key: "X-Lang", value: "en" },
    ]);
  });

  it("removes the selected row", () => {
    const onChange = renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "Remove header 1" }));
    expect(onChange).toHaveBeenCalledWith([{ key: "X-Lang", value: "en" }]);
  });

  it("appends an empty row after the existing rows", () => {
    const onChange = renderEditor();
    fireEvent.click(screen.getByRole("button", { name: "Add header" }));
    expect(onChange).toHaveBeenCalledWith([
      { key: "Accept", value: "text/plain" },
      { key: "X-Lang", value: "en" },
      { key: "", value: "" },
    ]);
  });
});
