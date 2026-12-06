import type { HttpMethod } from "@free-api-list/catalog";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import HistoryIcon from "@mui/icons-material/History";
import TerminalIcon from "@mui/icons-material/Terminal";
import {
  Alert,
  alpha,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormControlLabel,
  InputLabel,
  ListSubheader,
  Menu,
  MenuItem,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  buildUrl,
  callApi,
  type FetchResult,
  formatBytes,
  jsonError,
  type KeyValue,
  NetworkError,
  PROXY_AVAILABLE,
  toCurl,
  tryFormatJson,
} from "../lib/fetch-api.js";
import {
  addToHistory,
  type HistoryEntry,
  headerNamesOf,
  loadHistory,
  saveHistory,
  timeAgo,
} from "../lib/history.js";
import { MONO_TEXT } from "../theme/themes.js";
import { JsonView } from "./JsonView.js";
import { KeyValueEditor } from "./KeyValueEditor.js";

const METHODS: HttpMethod[] = ["GET", "POST", "PUT", "PATCH", "DELETE"];

type Tone = "success" | "info" | "warning" | "error";

const METHOD_TONE: Record<HttpMethod, Tone> = {
  GET: "success",
  POST: "info",
  PUT: "warning",
  PATCH: "warning",
  DELETE: "error",
};

function statusTone(status: number): Tone {
  if (status < 300) return "success";
  if (status < 400) return "info";
  if (status < 500) return "warning";
  return "error";
}

/** Load a specific endpoint into the tester; change `nonce` to re-apply the same one. */
export interface TesterRequest {
  method: HttpMethod;
  path: string;
  nonce: number;
}

interface CrudTesterProps {
  baseUrl?: string;
  defaultPath?: string;
  defaultUseProxy?: boolean;
  request?: TesterRequest | undefined;
  /** When set, image URLs in JSON responses link here (e.g. to the image previewer). */
  onPreviewImage?: ((url: string) => void) | undefined;
}

type RequestTab = "params" | "headers" | "body";
type ResponseTab = "body" | "headers";

export function CrudTester({
  baseUrl = "",
  defaultPath = "",
  defaultUseProxy = false,
  request,
  onPreviewImage,
}: CrudTesterProps) {
  const theme = useTheme();
  const ink = theme.palette.text.primary;
  const [base, setBase] = useState(baseUrl);
  const [path, setPath] = useState(defaultPath);
  const [method, setMethod] = useState<HttpMethod>("GET");
  const [params, setParams] = useState<KeyValue[]>([]);
  const [headers, setHeaders] = useState<KeyValue[]>([]);
  const [body, setBody] = useState("");
  const [useProxy, setUseProxy] = useState(defaultUseProxy && PROXY_AVAILABLE);
  const [requestTab, setRequestTab] = useState<RequestTab>("params");
  const [responseTab, setResponseTab] = useState<ResponseTab>("body");
  const [result, setResult] = useState<FetchResult | null>(null);
  const [error, setError] = useState<{ message: string; hint?: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [historyAnchor, setHistoryAnchor] = useState<HTMLElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  useEffect(() => {
    if (!request) return;
    setMethod(request.method);
    setPath(request.path);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [request]);

  // Release image object URLs when the response changes or the tester unmounts.
  useEffect(() => {
    const url = result?.imageUrl;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [result]);

  const sendsBody = method !== "GET";
  const fullUrl = useMemo(() => buildUrl(base, path, params), [base, path, params]);
  const bodyError = sendsBody ? jsonError(body) : null;
  const activeParams = params.filter((p) => p.key.trim()).length;
  const activeHeaders = headers.filter((h) => h.key.trim()).length;

  const copy = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied((current) => (current === label ? null : current)), 1500);
    } catch {
      setCopied(null);
    }
  };

  const record = (status: number | null) => {
    const entry: HistoryEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      method,
      base,
      path,
      params: params.filter((p) => p.key.trim()),
      headerNames: headerNamesOf(headers),
      body: sendsBody ? body : "",
      status,
      at: Date.now(),
    };
    // Re-read first so requests made in another tab or page aren't lost.
    const next = addToHistory(loadHistory(), entry);
    saveHistory(next);
    setHistory(next);
  };

  const restore = (entry: HistoryEntry) => {
    setMethod(entry.method);
    setBase(entry.base);
    setPath(entry.path);
    setParams(entry.params);
    setHeaders(entry.headerNames.map((key) => ({ key, value: "" })));
    setBody(entry.body);
    setRequestTab(entry.headerNames.length > 0 ? "headers" : entry.body ? "body" : "params");
    setHistoryAnchor(null);
  };

  const clearHistory = () => {
    saveHistory([]);
    setHistory([]);
    setHistoryAnchor(null);
  };

  const send = async (event?: FormEvent) => {
    event?.preventDefault();
    if (loading || !base.trim()) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const response = await callApi({
        method,
        url: fullUrl,
        headers,
        useProxy,
        signal: controller.signal,
        ...(sendsBody ? { body } : {}),
      });
      setResult(response);
      setResponseTab("body");
      record(response.status);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setError({ message: "Request cancelled." });
      } else if (err instanceof NetworkError) {
        record(null);
        setError(
          useProxy
            ? {
                message: "The proxy couldn't reach this API.",
                hint: "Check the base URL and endpoint, then send again.",
              }
            : {
                message:
                  "The browser blocked this request or couldn't reach the server. Usually the API doesn't accept calls from other websites (CORS).",
                hint: PROXY_AVAILABLE
                  ? "Turn on “Route through CORS proxy” and send again."
                  : "Copy it as cURL and run it in a terminal instead.",
              },
        );
      } else {
        setError({ message: err instanceof Error ? err.message : String(err) });
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const panelSx = {
    border: `1px solid ${alpha(ink, 0.16)}`,
    borderRadius: "10px",
    backgroundColor: alpha(ink, 0.03),
  };

  return (
    <Box sx={{ marginY: 2, color: ink }}>
      <Box
        component="form"
        ref={formRef}
        onSubmit={send}
        aria-label="Request"
        sx={{ ...panelSx, padding: 2, scrollMarginTop: 80 }}
      >
        <Box
          sx={{
            display: "grid",
            gap: 1,
            // phone: one column · tablet: method|base, endpoint|send · desktop: one row
            gridTemplateColumns: { xs: "1fr", sm: "118px 1fr auto", md: "118px 3fr 2fr auto" },
            gridTemplateAreas: {
              xs: `"method" "base" "path" "send"`,
              sm: `"method base base" "path path send"`,
              md: `"method base path send"`,
            },
          }}
        >
          <FormControl size="small" sx={{ gridArea: "method" }}>
            <InputLabel id="crud-method-label">Method</InputLabel>
            <Select
              labelId="crud-method-label"
              value={method}
              label="Method"
              onChange={(e) => setMethod(e.target.value as HttpMethod)}
              sx={{ ...MONO_TEXT, fontWeight: 700, color: theme.palette[METHOD_TONE[method]].main }}
            >
              {METHODS.map((m) => (
                <MenuItem
                  key={m}
                  value={m}
                  sx={{ ...MONO_TEXT, fontWeight: 700, color: theme.palette[METHOD_TONE[m]].main }}
                >
                  {m}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Base URL"
            size="small"
            value={base}
            onChange={(e) => setBase(e.target.value)}
            placeholder="https://api.example.com"
            sx={{ gridArea: "base", "& input": MONO_TEXT }}
          />
          <TextField
            label="Endpoint"
            size="small"
            value={path}
            onChange={(e) => setPath(e.target.value)}
            placeholder="/v1/items"
            sx={{ gridArea: "path", "& input": MONO_TEXT }}
          />
          {loading ? (
            <Button
              variant="outlined"
              onClick={() => abortRef.current?.abort()}
              sx={{ gridArea: "send", minWidth: 96 }}
            >
              Cancel
            </Button>
          ) : (
            <Button
              type="submit"
              variant="contained"
              disableElevation
              disabled={!base.trim() || bodyError !== null}
              sx={{
                gridArea: "send",
                minWidth: 96,
                backgroundColor: ink,
                color: theme.palette.background.default,
                "&:hover": { backgroundColor: alpha(ink, 0.85) },
              }}
            >
              Send
            </Button>
          )}
        </Box>

        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={1}
          sx={{ alignItems: { md: "center" }, justifyContent: "space-between", marginTop: 1.5 }}
        >
          <Typography
            variant="body2"
            title={fullUrl}
            sx={{
              ...(fullUrl ? MONO_TEXT : {}),
              color: theme.palette.text.secondary,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              minWidth: 0,
            }}
          >
            {fullUrl || "Enter a base URL to build the request"}
          </Typography>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{ flexShrink: { md: 0 }, flexWrap: "wrap", rowGap: 1, alignItems: "center" }}
          >
            <Tooltip
              title={
                PROXY_AVAILABLE
                  ? "Send the request through the site's proxy, for APIs that block calls from other websites"
                  : "This build has no CORS proxy configured"
              }
            >
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={useProxy}
                    disabled={!PROXY_AVAILABLE}
                    onChange={(e) => setUseProxy(e.target.checked)}
                  />
                }
                label="Route through CORS proxy"
                slotProps={{ typography: { variant: "body2", sx: { whiteSpace: "nowrap" } } }}
              />
            </Tooltip>
            <Button
              size="small"
              variant="outlined"
              startIcon={<HistoryIcon fontSize="small" />}
              aria-haspopup="menu"
              aria-expanded={historyAnchor ? "true" : undefined}
              onClick={(e) => {
                setHistory(loadHistory());
                setHistoryAnchor(e.currentTarget);
              }}
            >
              History{history.length ? ` (${history.length})` : ""}
            </Button>
            <Button
              size="small"
              variant="outlined"
              startIcon={<TerminalIcon fontSize="small" />}
              disabled={!fullUrl}
              onClick={() =>
                copy(
                  "curl",
                  toCurl({ method, url: fullUrl, headers, ...(sendsBody ? { body } : {}) }),
                )
              }
            >
              {copied === "curl" ? "Copied" : "Copy as cURL"}
            </Button>
          </Stack>
        </Stack>

        <Menu
          anchorEl={historyAnchor}
          open={historyAnchor !== null}
          onClose={() => setHistoryAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ paper: { sx: { width: 560, maxWidth: "calc(100vw - 32px)" } } }}
        >
          <ListSubheader sx={{ lineHeight: "32px", backgroundColor: "inherit" }}>
            Recent requests (header values aren't saved)
          </ListSubheader>
          {history.length === 0 && (
            <MenuItem disabled>No requests yet. Send one and it will appear here.</MenuItem>
          )}
          {history.map((entry) => (
            <MenuItem key={entry.id} onClick={() => restore(entry)} sx={{ gap: 1.5 }}>
              <Box
                component="span"
                sx={{
                  ...MONO_TEXT,
                  fontWeight: 700,
                  minWidth: 56,
                  color: theme.palette[METHOD_TONE[entry.method]].main,
                }}
              >
                {entry.method}
              </Box>
              <Box
                component="span"
                title={buildUrl(entry.base, entry.path, entry.params)}
                sx={{
                  ...MONO_TEXT,
                  flex: 1,
                  minWidth: 0,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  fontSize: "0.85rem",
                }}
              >
                {buildUrl(entry.base, entry.path, entry.params)}
              </Box>
              <Chip
                size="small"
                label={entry.status ?? "failed"}
                color={entry.status === null ? "error" : statusTone(entry.status)}
                variant="outlined"
                sx={MONO_TEXT}
              />
              <Box
                component="span"
                sx={{
                  color: theme.palette.text.secondary,
                  fontSize: "0.8rem",
                  minWidth: 64,
                  textAlign: "right",
                }}
              >
                {timeAgo(entry.at)}
              </Box>
            </MenuItem>
          ))}
          {history.length > 0 && <Divider />}
          {history.length > 0 && <MenuItem onClick={clearHistory}>Clear history</MenuItem>}
        </Menu>

        <Tabs
          value={requestTab}
          onChange={(_, value: RequestTab) => setRequestTab(value)}
          aria-label="Request options"
          sx={{
            marginTop: 1,
            minHeight: 40,
            "& .MuiTab-root": { minHeight: 40, textTransform: "none" },
          }}
        >
          <Tab value="params" label={`Params${activeParams ? ` (${activeParams})` : ""}`} />
          <Tab value="headers" label={`Headers${activeHeaders ? ` (${activeHeaders})` : ""}`} />
          <Tab value="body" label="Body" />
        </Tabs>
        <Box role="tabpanel" sx={{ paddingTop: 1.5 }}>
          {requestTab === "params" && (
            <KeyValueEditor
              noun="parameter"
              rows={params}
              onChange={setParams}
              keyPlaceholder="name"
              valuePlaceholder="value"
            />
          )}
          {requestTab === "headers" && (
            <KeyValueEditor
              noun="header"
              rows={headers}
              onChange={setHeaders}
              keyPlaceholder="X-API-Key"
              valuePlaceholder="value"
            />
          )}
          {requestTab === "body" &&
            (sendsBody ? (
              <TextField
                label="Body (JSON)"
                value={body}
                onChange={(e) => setBody(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey))
                    formRef.current?.requestSubmit();
                }}
                fullWidth
                multiline
                minRows={5}
                error={bodyError !== null}
                helperText={bodyError ?? "Ctrl+Enter sends the request"}
                sx={{ "& textarea": MONO_TEXT }}
              />
            ) : (
              <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                GET requests don't send a body. Switch the method to POST, PUT, PATCH or DELETE to
                add one.
              </Typography>
            ))}
        </Box>
      </Box>

      <Box sx={{ ...panelSx, marginTop: 2 }} aria-live="polite">
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: "center", flexWrap: "wrap", rowGap: 1, padding: 2, paddingBottom: 0 }}
        >
          <Typography variant="h6" component="h3" sx={{ marginRight: "auto" }}>
            Response
          </Typography>
          {result && (
            <>
              <Chip
                size="small"
                label={`${result.status} ${result.statusText}`.trim()}
                color={statusTone(result.status)}
                sx={{ ...MONO_TEXT, fontWeight: 700 }}
              />
              <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
                {result.durationMs} ms · {formatBytes(result.sizeBytes)} ·{" "}
                {result.contentType ?? "no content type"}
              </Typography>
              {!result.imageUrl && (
                <Button
                  size="small"
                  startIcon={<ContentCopyIcon fontSize="small" />}
                  onClick={() => copy("body", tryFormatJson(result.body))}
                >
                  {copied === "body" ? "Copied" : "Copy"}
                </Button>
              )}
            </>
          )}
        </Stack>

        {error && (
          <Alert
            severity={error.message === "Request cancelled." ? "info" : "error"}
            sx={{ margin: 2 }}
          >
            {error.message}
            {error.hint && (
              <Box component="span" sx={{ display: "block", marginTop: 0.5, fontWeight: 600 }}>
                {error.hint}
              </Box>
            )}
          </Alert>
        )}

        {result ? (
          <>
            <Tabs
              value={responseTab}
              onChange={(_, value: ResponseTab) => setResponseTab(value)}
              aria-label="Response views"
              sx={{
                paddingX: 2,
                minHeight: 40,
                "& .MuiTab-root": { minHeight: 40, textTransform: "none" },
              }}
            >
              <Tab value="body" label="Body" />
              <Tab value="headers" label={`Headers (${result.headers.length})`} />
            </Tabs>
            <Box role="tabpanel" sx={{ borderTop: `1px solid ${alpha(ink, 0.12)}` }}>
              {responseTab === "body" &&
                (result.imageUrl ? (
                  <Box sx={{ padding: 2 }}>
                    <Box
                      component="img"
                      src={result.imageUrl}
                      alt={`Image returned by ${fullUrl}`}
                      sx={{ maxWidth: "100%", maxHeight: "60vh", borderRadius: 1 }}
                    />
                  </Box>
                ) : result.body ? (
                  <JsonView text={tryFormatJson(result.body)} onImageUrl={onPreviewImage} />
                ) : (
                  <Typography
                    variant="body2"
                    sx={{ padding: 2, color: theme.palette.text.secondary }}
                  >
                    The response has no body.
                  </Typography>
                ))}
              {responseTab === "headers" && (
                <Box
                  component="dl"
                  sx={{
                    ...MONO_TEXT,
                    margin: 0,
                    padding: 2,
                    display: "grid",
                    gridTemplateColumns: "max-content 1fr",
                    columnGap: 2,
                    rowGap: 0.5,
                    fontSize: "0.85rem",
                  }}
                >
                  {result.headers.map((h) => (
                    <Box key={h.key} sx={{ display: "contents" }}>
                      <Box component="dt" sx={{ color: ink, fontWeight: 650 }}>
                        {h.key}
                      </Box>
                      <Box
                        component="dd"
                        sx={{
                          margin: 0,
                          color: theme.palette.text.secondary,
                          wordBreak: "break-all",
                        }}
                      >
                        {h.value}
                      </Box>
                    </Box>
                  ))}
                </Box>
              )}
            </Box>
          </>
        ) : (
          !error && (
            <Typography variant="body2" sx={{ padding: 2, color: theme.palette.text.secondary }}>
              {loading ? "Waiting for the response…" : "Send a request to see the response here."}
            </Typography>
          )
        )}
      </Box>
    </Box>
  );
}
