import { Box, Link, useTheme } from "@mui/material";
import { MONO_TEXT } from "../theme/themes.js";

export type JsonTokenType = "key" | "string" | "number" | "literal" | "plain";

export interface JsonToken {
  type: JsonTokenType;
  text: string;
}

const TOKEN =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

/** Split already-formatted JSON text into coloured tokens. Non-JSON text comes back as one plain token. */
export function tokenizeJson(text: string): JsonToken[] {
  const tokens: JsonToken[] = [];
  let last = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > last) tokens.push({ type: "plain", text: text.slice(last, index) });
    const [whole, str, colon] = match;
    if (str !== undefined) {
      tokens.push({ type: colon ? "key" : "string", text: str });
      if (colon) tokens.push({ type: "plain", text: colon });
    } else if (whole === "true" || whole === "false" || whole === "null") {
      tokens.push({ type: "literal", text: whole });
    } else {
      tokens.push({ type: "number", text: whole });
    }
    last = index + whole.length;
  }
  if (last < text.length) tokens.push({ type: "plain", text: text.slice(last) });
  return tokens;
}

const IMAGE_URL = /^https?:\/\/[^\s"]+\.(?:png|jpe?g|gif|webp|svg|avif|bmp)(?:[?#][^\s"]*)?$/i;

/** True for http(s) URLs that point at a common image file. */
export function isImageUrl(value: string): boolean {
  return IMAGE_URL.test(value);
}

/** The decoded value of a JSON string token, or null if it isn't one. */
function stringValue(token: string): string | null {
  try {
    const value: unknown = JSON.parse(token);
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function looksLikeJson(text: string): boolean {
  const t = text.trimStart();
  return t.startsWith("{") || t.startsWith("[");
}

interface JsonViewProps {
  text: string;
  maxHeight?: string;
  /** When set, image URLs in string values become links that call this. */
  onImageUrl?: ((url: string) => void) | undefined;
}

export function JsonView({ text, maxHeight = "60vh", onImageUrl }: JsonViewProps) {
  const theme = useTheme();
  const colours: Record<JsonTokenType, string> = {
    key: theme.palette.text.primary,
    string: theme.palette.text.secondary,
    number: theme.palette.text.primary,
    literal: theme.palette.text.primary,
    plain: theme.palette.text.secondary,
  };
  const tokens = looksLikeJson(text) ? tokenizeJson(text) : [{ type: "plain" as const, text }];

  return (
    <Box
      component="pre"
      sx={{
        ...MONO_TEXT,
        margin: 0,
        fontSize: "0.85rem",
        lineHeight: 1.6,
        whiteSpace: "pre-wrap",
        wordBreak: "break-word",
        padding: 2,
        maxHeight,
        overflow: "auto",
        color: theme.palette.text.secondary,
      }}
    >
      {tokens.map((token, i) => {
        const url = onImageUrl && token.type === "string" ? stringValue(token.text) : null;
        if (url && onImageUrl && isImageUrl(url)) {
          return (
            <Link
              // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional and never reorder
              key={i}
              component="button"
              type="button"
              onClick={() => onImageUrl(url)}
              title="Open in the image previewer"
              aria-label={`Preview image ${url}`}
              sx={{
                font: "inherit",
                verticalAlign: "baseline",
                textAlign: "left",
                color: colours.string,
                textDecorationColor: "currentColor",
              }}
            >
              {token.text}
            </Link>
          );
        }
        return (
          <Box
            // biome-ignore lint/suspicious/noArrayIndexKey: tokens are positional and never reorder
            key={i}
            component="span"
            sx={{
              color: colours[token.type],
              fontWeight: token.type === "key" ? 650 : undefined,
              fontStyle: token.type === "literal" ? "italic" : undefined,
            }}
          >
            {token.text}
          </Box>
        );
      })}
    </Box>
  );
}
