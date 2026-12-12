import type { Difficulty } from "@free-api-list/catalog";
import {
  Box,
  Button,
  Chip,
  Grid,
  Link,
  MenuItem,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import { useMemo, useState } from "react";
import { Link as RouterLink } from "react-router";
import { ApiCard } from "../components/ApiCard.js";
import { APIS, categoriesWithApis } from "../data/catalog.js";
import { HEADER_HEIGHT } from "../layout/Header.js";

const DIFFICULTIES: Array<Difficulty | "all"> = ["all", "beginner", "intermediate", "advanced"];

export function HomePage() {
  const theme = useTheme();
  const [search, setSearch] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty | "all">("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return APIS.filter((api) => {
      if (difficulty !== "all" && api.difficulty !== difficulty) return false;
      if (categoryFilter !== "all" && api.category !== categoryFilter) return false;
      if (q.length === 0) return true;
      return (
        api.name.toLowerCase().includes(q) ||
        api.description.toLowerCase().includes(q) ||
        api.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [search, difficulty, categoryFilter]);

  const categories = categoriesWithApis();

  return (
    <Box>
      {/* The wordmark in the header is the visible title; this keeps a page heading for screen readers. */}
      <Typography
        variant="h1"
        sx={{
          position: "absolute",
          width: "1px",
          height: "1px",
          overflow: "hidden",
          clip: "rect(0 0 0 0)",
          whiteSpace: "nowrap",
        }}
      >
        Free API List
      </Typography>
      <Typography variant="body1" sx={{ color: theme.palette.text.secondary, paddingTop: 2 }}>
        A community-maintained catalog of free public APIs with an in-browser test harness.
      </Typography>

      <Box
        sx={{
          // Phones: search on its own row, filters side by side, and nothing pinned
          // (a pinned stack would eat a quarter of the screen). Pinned from tablet up.
          display: "grid",
          gridTemplateColumns: {
            xs: "1fr 1fr",
            sm: "minmax(220px, 1.4fr) minmax(150px, 1fr) minmax(170px, 1fr)",
          },
          maxWidth: { sm: 760 },
          gap: 2,
          position: { xs: "static", sm: "sticky" },
          top: HEADER_HEIGHT,
          zIndex: 1,
          backgroundColor: theme.palette.background.default,
          paddingY: 2,
          marginBottom: 1,
        }}
      >
        <TextField
          label="Search APIs"
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          size="small"
          sx={{ gridColumn: { xs: "1 / -1", sm: "auto" } }}
        />
        <TextField
          label="Difficulty"
          select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as Difficulty | "all")}
          size="small"
        >
          {DIFFICULTIES.map((d) => (
            <MenuItem key={d} value={d}>
              {d}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          label="Category"
          select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          size="small"
        >
          <MenuItem value="all">all</MenuItem>
          {categories.map(({ category }) => (
            <MenuItem key={category.id} value={category.id}>
              {category.label}
            </MenuItem>
          ))}
        </TextField>
      </Box>

      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        component="nav"
        aria-label="Categories"
        sx={{
          // Phones: one swipeable row instead of ~7 wrapped rows above the results.
          flexWrap: { xs: "nowrap", sm: "wrap" },
          overflowX: { xs: "auto", sm: "visible" },
          marginX: { xs: -2, sm: 0 },
          paddingX: { xs: 2, sm: 0 },
          paddingBottom: { xs: 1, sm: 0 },
          marginBottom: 1.5,
          scrollbarWidth: { xs: "none", sm: "auto" },
          "& > *": { flexShrink: 0 },
        }}
      >
        {categories.map(({ category, count }) => (
          <Chip
            key={category.id}
            label={`${category.label} (${count})`}
            component={RouterLink}
            to={`/${category.id}`}
            clickable
            variant="outlined"
            sx={{ color: theme.palette.text.primary }}
          />
        ))}
      </Stack>

      <Typography variant="caption" sx={{ color: theme.palette.text.secondary }}>
        Showing {filtered.length} of {APIS.length} APIs
      </Typography>

      {filtered.length === 0 && (
        <Stack spacing={1.5} sx={{ marginTop: 2 }}>
          <Typography variant="body1" sx={{ color: theme.palette.text.secondary }}>
            No APIs match your search.
          </Typography>
          <Stack direction="row" spacing={1.5} useFlexGap sx={{ alignItems: "center" }}>
            <Button
              size="small"
              variant="outlined"
              onClick={() => {
                setSearch("");
                setDifficulty("all");
                setCategoryFilter("all");
              }}
            >
              Clear filters
            </Button>
            <Link
              href="https://github.com/Curtis-Thomas/free-api-list/issues/new?template=add-api.yml"
              target="_blank"
              rel="noopener noreferrer"
            >
              Suggest an API
            </Link>
          </Stack>
        </Stack>
      )}

      <Grid container spacing={2} sx={{ marginTop: 1 }}>
        {filtered.map((api) => (
          <Grid key={api.id} size={{ xs: 12, sm: 6 }}>
            <ApiCard api={api} />
          </Grid>
        ))}
      </Grid>
    </Box>
  );
}
