import {
  Alert,
  Box,
  Link,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import { useEffect, useState } from "react";

const REPO_URL = "https://github.com/Curtis-Thomas/free-api-list-with-react";
const DOCS_URL = `${REPO_URL}/tree/main/docs`;

const DOC_LINKS: { label: string; path: string }[] = [
  {
    label: "Your first catalog contribution (tutorial)",
    path: "tutorials/first-catalog-contribution.md",
  },
  { label: "Add an API to the catalog", path: "how-to/add-an-api.md" },
  { label: "Catalog schema reference", path: "reference/catalog-schema.md" },
  { label: "MCP tools reference", path: "reference/mcp-tools.md" },
  { label: "Architecture", path: "explanation/architecture.md" },
];

interface Contributor {
  id: number;
  login: string;
  html_url: string;
  contributions: number;
  avatar_url: string;
}

export function DocsPage() {
  const theme = useTheme();
  const [contributors, setContributors] = useState<Contributor[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch(
      "https://api.github.com/repos/curtis-thomas/free-api-list-with-react/contributors?per_page=100",
      { signal: controller.signal },
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`GitHub returned ${res.status} ${res.statusText}`);
        return (await res.json()) as Contributor[];
      })
      .then((data) => {
        setContributors(data.sort((a, b) => b.contributions - a.contributions));
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        // An aborted fetch (unmount, or StrictMode's double effect) must not end the
        // loading state, or an empty table flashes before the real request finishes.
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  return (
    <Box>
      <Typography variant="h4" sx={{ color: theme.palette.text.primary, marginBottom: 2 }}>
        Documentation
      </Typography>
      <Typography variant="body1" sx={{ color: theme.palette.text.secondary, marginBottom: 2 }}>
        The project's documentation lives in the{" "}
        <Link href={DOCS_URL} target="_blank" rel="noopener noreferrer">
          docs folder on GitHub
        </Link>
        : tutorials, how-to guides, reference and explanation. To contribute, start with{" "}
        <Link
          href={`${REPO_URL}/blob/main/CONTRIBUTING.md`}
          target="_blank"
          rel="noopener noreferrer"
        >
          CONTRIBUTING.md
        </Link>
        .
      </Typography>
      <Box
        component="ul"
        sx={{ color: theme.palette.text.secondary, marginTop: 0, marginBottom: 3 }}
      >
        {DOC_LINKS.map((doc) => (
          <li key={doc.path}>
            <Link
              href={`${REPO_URL}/blob/main/docs/${doc.path}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              {doc.label}
            </Link>
          </li>
        ))}
      </Box>

      <Typography variant="h5" sx={{ color: theme.palette.text.primary, marginBottom: 2 }}>
        Contributors
      </Typography>

      {loading && (
        <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
          Loading contributors…
        </Typography>
      )}
      {error && (
        <Alert severity="warning" sx={{ marginY: 2 }}>
          Could not load contributors: {error}
        </Alert>
      )}

      {!loading && !error && contributors.length === 0 && (
        <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
          GitHub didn't return any contributors.
        </Typography>
      )}

      {!loading && !error && contributors.length > 0 && (
        <TableContainer
          component={Paper}
          variant="outlined"
          sx={{ backgroundColor: "transparent", borderRadius: "10px" }}
        >
          <Table>
            <TableHead>
              <TableRow>
                <TableCell sx={{ color: theme.palette.text.primary }}>Contributor</TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>Commits</TableCell>
                <TableCell sx={{ color: theme.palette.text.primary }}>Profile</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {contributors.map((c) => (
                <TableRow key={c.id}>
                  <TableCell sx={{ color: theme.palette.text.secondary }}>{c.login}</TableCell>
                  <TableCell sx={{ color: theme.palette.text.secondary }}>
                    {c.contributions}
                  </TableCell>
                  <TableCell>
                    <Link href={c.html_url} target="_blank" rel="noopener noreferrer">
                      GitHub
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </Box>
  );
}
