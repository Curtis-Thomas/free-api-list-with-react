import { alpha, Box, List, ListItemButton, Typography, useTheme } from "@mui/material";
import { useId } from "react";
import { Link as RouterLink, useLocation } from "react-router";
import { categoriesWithApis } from "../data/catalog.js";

const VISUALLY_HIDDEN = {
  position: "absolute",
  // strings on purpose: in `sx`, a bare 1 means 100%
  width: "1px",
  height: "1px",
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
} as const;

export function BarLeft() {
  const theme = useTheme();
  const { pathname } = useLocation();
  const entries = categoriesWithApis();
  const headingId = useId();
  const currentCategory = pathname.split("/")[1] ?? "";

  return (
    <Box sx={{ padding: 2, color: theme.palette.text.primary }}>
      <Typography id={headingId} variant="overline" component="p">
        Categories
      </Typography>
      <List dense disablePadding aria-labelledby={headingId}>
        {entries.map(({ category, count }) => {
          const selected = category.id === currentCategory;
          return (
            <ListItemButton
              key={category.id}
              component={RouterLink}
              to={`/${category.id}`}
              selected={selected}
              aria-current={selected ? "page" : undefined}
              sx={{
                justifyContent: "space-between",
                gap: 1,
                paddingY: 0.75,
                color: theme.palette.text.primary,
                "&.Mui-selected, &.Mui-selected:hover": {
                  backgroundColor: alpha(theme.palette.text.primary, 0.14),
                  boxShadow: `inset 3px 0 0 ${theme.palette.text.primary}`,
                },
              }}
            >
              <Typography
                variant="body2"
                component="span"
                sx={{ fontWeight: selected ? 650 : 450 }}
              >
                {category.label}
              </Typography>
              <Typography
                variant="body2"
                component="span"
                sx={{ color: theme.palette.text.secondary, fontVariantNumeric: "tabular-nums" }}
              >
                {count}
                <Box component="span" sx={VISUALLY_HIDDEN}>
                  {count === 1 ? " API" : " APIs"}
                </Box>
              </Typography>
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
