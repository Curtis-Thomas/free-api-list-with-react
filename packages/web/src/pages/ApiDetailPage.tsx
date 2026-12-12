import {
  Box,
  Breadcrumbs,
  Button,
  Chip,
  Divider,
  Link,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useParams } from "react-router";
import { CrudTester, type TesterRequest } from "../components/CrudTester.js";
import { ImgTester, type PreviewRequest } from "../components/ImgTester.js";
import { findApi, findCategory } from "../data/catalog.js";
import { usePageTitle } from "../lib/use-page-title.js";
import { MONO_TEXT } from "../theme/themes.js";
import { NotFoundPage } from "./NotFoundPage.js";

export function ApiDetailPage() {
  const { categoryId, apiId } = useParams<{ categoryId: string; apiId: string }>();
  const theme = useTheme();
  const [request, setRequest] = useState<TesterRequest | undefined>(undefined);
  const [preview, setPreview] = useState<PreviewRequest | undefined>(undefined);

  const api = apiId ? findApi(apiId) : undefined;
  const missing = !apiId || !categoryId || !api || api.category !== categoryId;

  usePageTitle(missing || !api ? "Not found · Free API List" : `${api.name} · Free API List`);

  if (missing) return <NotFoundPage />;
  const category = findCategory(api.category);

  return (
    <Box>
      <Breadcrumbs sx={{ color: theme.palette.text.secondary, marginBottom: 2 }}>
        <Link
          component={RouterLink}
          to="/"
          underline="hover"
          sx={{ color: theme.palette.text.secondary }}
        >
          Home
        </Link>
        {category && (
          <Link
            component={RouterLink}
            to={`/${category.id}`}
            underline="hover"
            sx={{ color: theme.palette.text.secondary }}
          >
            {category.label}
          </Link>
        )}
        <Typography sx={{ color: theme.palette.text.primary }}>{api.name}</Typography>
      </Breadcrumbs>

      <Typography variant="h4" sx={{ color: theme.palette.text.primary }}>
        {api.name}
      </Typography>

      <Stack direction="row" spacing={1} sx={{ marginTop: 1, marginBottom: 2, flexWrap: "wrap" }}>
        <Chip
          size="small"
          label={api.difficulty}
          variant="outlined"
          sx={{ color: theme.palette.text.secondary, borderColor: theme.palette.text.secondary }}
        />
        <Chip
          size="small"
          label={api.pricing}
          variant="outlined"
          sx={{ color: theme.palette.text.secondary, borderColor: theme.palette.text.secondary }}
        />
        <Chip
          size="small"
          label={`auth: ${api.auth.required ? (api.auth.type ?? "required") : "none"}`}
          variant="outlined"
          sx={{ color: theme.palette.text.secondary, borderColor: theme.palette.text.secondary }}
        />
        <Chip
          size="small"
          label={`cors: ${api.cors}`}
          variant="outlined"
          sx={{ color: theme.palette.text.secondary, borderColor: theme.palette.text.secondary }}
        />
        {api.tags.map((tag) => (
          <Chip
            key={tag}
            size="small"
            label={tag}
            variant="outlined"
            sx={{ color: theme.palette.text.secondary, borderColor: theme.palette.text.secondary }}
          />
        ))}
      </Stack>

      <Typography variant="body1" sx={{ color: theme.palette.text.secondary, marginBottom: 2 }}>
        {api.description}
      </Typography>

      <Stack
        direction="row"
        spacing={2}
        useFlexGap
        sx={{ marginBottom: 2, flexWrap: "wrap", rowGap: 1, "& a": { whiteSpace: "nowrap" } }}
      >
        <Link href={api.documentationUrl} target="_blank" rel="noopener noreferrer">
          Documentation ↗
        </Link>
        <Link
          href={api.baseUrl}
          target="_blank"
          rel="noopener noreferrer"
          sx={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis" }}
        >
          {api.baseUrl} ↗
        </Link>
      </Stack>

      <Divider sx={{ marginY: 2 }} />

      <Typography variant="h6" sx={{ color: theme.palette.text.primary, marginBottom: 1 }}>
        Endpoints
      </Typography>
      {/* Phones: stacked rows (the 4-column table is ~530px wide). Tablet and up: the table. */}
      <Box
        component="ul"
        sx={{
          display: { xs: "block", sm: "none" },
          listStyle: "none",
          padding: 0,
          margin: 0,
          marginBottom: 3,
        }}
      >
        {api.endpoints.map((endpoint) => (
          <Box
            component="li"
            key={`${endpoint.method} ${endpoint.path}`}
            sx={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              columnGap: 1.5,
              rowGap: 0.5,
              alignItems: "center",
              paddingY: 1.5,
              borderBottom: `1px solid ${theme.palette.divider}`,
            }}
          >
            <Box sx={{ ...MONO_TEXT, minWidth: 0, overflowWrap: "anywhere" }}>
              <Box
                component="span"
                sx={{ color: theme.palette.text.primary, fontWeight: 700, marginRight: 1 }}
              >
                {endpoint.method}
              </Box>
              <Box component="span" sx={{ color: theme.palette.text.secondary }}>
                {endpoint.path}
              </Box>
            </Box>
            <Button
              size="small"
              variant="outlined"
              aria-label={`Try ${endpoint.method} ${endpoint.path}`}
              onClick={() =>
                setRequest({ method: endpoint.method, path: endpoint.path, nonce: Date.now() })
              }
            >
              Try
            </Button>
            <Typography
              variant="body2"
              sx={{ gridColumn: "1 / -1", color: theme.palette.text.secondary }}
            >
              {endpoint.description}
            </Typography>
          </Box>
        ))}
      </Box>
      <Table size="small" sx={{ marginBottom: 3, display: { xs: "none", sm: "table" } }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ color: theme.palette.text.primary }}>Method</TableCell>
            <TableCell sx={{ color: theme.palette.text.primary }}>Path</TableCell>
            <TableCell sx={{ color: theme.palette.text.primary }}>Description</TableCell>
            <TableCell sx={{ color: theme.palette.text.primary }}>
              <Box
                component="span"
                sx={{
                  position: "absolute",
                  width: "1px",
                  height: "1px",
                  overflow: "hidden",
                  clip: "rect(0 0 0 0)",
                }}
              >
                Actions
              </Box>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {api.endpoints.map((endpoint) => (
            <TableRow key={`${endpoint.method} ${endpoint.path}`}>
              <TableCell sx={{ ...MONO_TEXT, color: theme.palette.text.primary, fontWeight: 700 }}>
                {endpoint.method}
              </TableCell>
              <TableCell sx={{ ...MONO_TEXT, color: theme.palette.text.secondary }}>
                {endpoint.path}
              </TableCell>
              <TableCell sx={{ color: theme.palette.text.secondary }}>
                {endpoint.description}
              </TableCell>
              <TableCell align="right">
                <Button
                  size="small"
                  variant="outlined"
                  aria-label={`Try ${endpoint.method} ${endpoint.path}`}
                  onClick={() =>
                    setRequest({ method: endpoint.method, path: endpoint.path, nonce: Date.now() })
                  }
                >
                  Try
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      <Typography variant="h6" sx={{ color: theme.palette.text.primary, marginBottom: 1 }}>
        Test the API
      </Typography>
      <CrudTester
        key={api.id}
        baseUrl={api.baseUrl}
        defaultPath={api.endpoints[0]?.path ?? ""}
        defaultUseProxy={api.cors === "no"}
        request={request}
        onPreviewImage={(url) => setPreview({ url, nonce: Date.now() })}
      />
      {preview && (
        <>
          <Typography variant="h6" sx={{ color: theme.palette.text.primary, marginTop: 3 }}>
            Image previewer
          </Typography>
          <ImgTester key={api.id} request={preview} />
        </>
      )}
    </Box>
  );
}
