import { describe, expect, it } from "vitest";
import { isImageUrl, tokenizeJson } from "./JsonView.js";

// qa 2026-12-06 #11, #13 (JSON highlighting, image links)
describe("tokenizeJson", () => {
  it("classifies keys, strings, numbers and literals", () => {
    const tokens = tokenizeJson('{"a": "x", "b": -1.5e2, "c": true, "d": null}');
    const typed = tokens.filter((t) => t.type !== "plain").map((t) => [t.type, t.text]);
    expect(typed).toEqual([
      ["key", '"a"'],
      ["string", '"x"'],
      ["key", '"b"'],
      ["number", "-1.5e2"],
      ["key", '"c"'],
      ["literal", "true"],
      ["key", '"d"'],
      ["literal", "null"],
    ]);
  });

  it("loses no text", () => {
    const text = '{\n  "s": "with \\"quotes\\" and : colon",\n  "n": [1, 2]\n}';
    expect(
      tokenizeJson(text)
        .map((t) => t.text)
        .join(""),
    ).toBe(text);
  });
});

describe("isImageUrl", () => {
  it("accepts http(s) image URLs, with or without a query", () => {
    expect(isImageUrl("https://images.dog.ceo/breeds/hound/n1.jpg")).toBe(true);
    expect(isImageUrl("http://x.test/a.PNG?w=200")).toBe(true);
  });

  it("rejects non-images and other schemes", () => {
    expect(isImageUrl("https://dog.ceo/api/breeds")).toBe(false);
    expect(isImageUrl("javascript:alert(1)//.png")).toBe(false);
    expect(isImageUrl("ftp://x.test/a.png")).toBe(false);
  });
});
