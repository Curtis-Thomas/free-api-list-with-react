import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
  Alert,
  alpha,
  Box,
  Button,
  Link,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import { type FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { MONO_TEXT } from "../theme/themes.js";

interface Loaded {
  width: number;
  height: number;
  durationMs: number;
}

/** Load a URL into the previewer from elsewhere; change `nonce` to re-apply the same URL. */
export interface PreviewRequest {
  url: string;
  nonce: number;
}

export function ImgTester({
  defaultUrl = "",
  request,
}: {
  defaultUrl?: string;
  request?: PreviewRequest | undefined;
}) {
  const theme = useTheme();
  const ink = theme.palette.text.primary;
  const [url, setUrl] = useState(defaultUrl);
  const [shown, setShown] = useState("");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef(0);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const show = useCallback((target: string) => {
    setError(null);
    setLoaded(null);
    startedAt.current = performance.now();
    // Force a reload even when the same URL is shown again.
    setShown((current) =>
      target === current ? `${target}${target.includes("?") ? "&" : "?"}_=${Date.now()}` : target,
    );
  }, []);

  const load = (event: FormEvent) => {
    event.preventDefault();
    const target = url.trim();
    if (target) show(target);
  };

  useEffect(() => {
    if (!request) return;
    setUrl(request.url);
    show(request.url);
    rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [request, show]);

  // Checkerboard so transparent PNG/SVG areas are visible on every theme.
  const check = alpha(ink, 0.08);
  const checkerboard = `conic-gradient(${check} 25%, transparent 0 50%, ${check} 0 75%, transparent 0) 0 0 / 16px 16px`;

  return (
    <Box
      ref={rootRef}
      sx={{
        scrollMarginTop: 80,
        marginY: 2,
        padding: 2,
        color: ink,
        border: `1px solid ${alpha(ink, 0.16)}`,
        borderRadius: "10px",
        backgroundColor: alpha(ink, 0.03),
      }}
    >
      <Stack component="form" onSubmit={load} direction={{ xs: "column", sm: "row" }} spacing={1}>
        <TextField
          label="Image URL"
          size="small"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://images.dog.ceo/breeds/hound-afghan/n02088094_1003.jpg"
          fullWidth
          sx={{ "& input": MONO_TEXT }}
        />
        <Button
          type="submit"
          variant="contained"
          disableElevation
          disabled={!url.trim()}
          sx={{
            minWidth: 96,
            backgroundColor: ink,
            color: theme.palette.background.default,
            "&:hover": { backgroundColor: alpha(ink, 0.85) },
          }}
        >
          Load
        </Button>
      </Stack>
      <Typography variant="body2" sx={{ color: theme.palette.text.secondary, marginTop: 1 }}>
        Images load straight into the page, so they work even when the API blocks cross-origin
        calls.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ marginTop: 2 }}>
          {error}
        </Alert>
      )}

      {shown && !error && (
        <Box sx={{ marginTop: 2 }}>
          <Box
            sx={{
              display: "inline-block",
              maxWidth: "100%",
              padding: 1,
              borderRadius: 2,
              background: checkerboard,
              border: `1px solid ${alpha(ink, 0.12)}`,
            }}
          >
            <Box
              component="img"
              src={shown}
              alt={`Preview of ${url}`}
              onLoad={(e) => {
                const img = e.currentTarget;
                setLoaded({
                  width: img.naturalWidth,
                  height: img.naturalHeight,
                  durationMs: Math.round(performance.now() - startedAt.current),
                });
              }}
              onError={() =>
                setError(
                  "This URL didn't return an image the browser can show. Check that it points to an image file (PNG, JPEG, GIF, WebP or SVG), not a JSON response.",
                )
              }
              sx={{ display: "block", maxWidth: "100%", maxHeight: "60vh" }}
            />
          </Box>
          {loaded && (
            <Stack direction="row" spacing={2} sx={{ alignItems: "center", marginTop: 1 }}>
              <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                {loaded.width} × {loaded.height} px · {loaded.durationMs} ms
              </Typography>
              <Link
                href={shown}
                target="_blank"
                rel="noopener noreferrer"
                variant="body2"
                sx={{ display: "inline-flex", alignItems: "center", gap: 0.5 }}
              >
                Open original <OpenInNewIcon sx={{ fontSize: 14 }} />
              </Link>
            </Stack>
          )}
        </Box>
      )}
    </Box>
  );
}
