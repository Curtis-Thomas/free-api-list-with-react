import BuildIcon from "@mui/icons-material/Build";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionIcon from "@mui/icons-material/Description";
import MenuIcon from "@mui/icons-material/Menu";
import {
  Box,
  Button,
  Divider,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
  Typography,
  useTheme,
} from "@mui/material";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { MONO_TEXT } from "../theme/themes.js";
import { BarLeft } from "./BarLeft.js";
import { BarRight } from "./BarRight.js";

/** Fixed header height in px; the layout offsets and sticky toolbars use it. */
export const HEADER_HEIGHT = 64;

const NAV = [
  { to: "/tools", label: "Tools", icon: <BuildIcon fontSize="small" /> },
  { to: "/docs", label: "Docs", icon: <DescriptionIcon fontSize="small" /> },
];

export function Header() {
  const theme = useTheme();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  // Close the mobile menu whenever the route changes.
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger, not a value used inside
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <Box
      component="header"
      sx={{
        position: "fixed",
        top: 0,
        width: "100%",
        zIndex: theme.zIndex.appBar,
        backgroundColor: theme.palette.background.default,
        height: HEADER_HEIGHT,
      }}
    >
      <Toolbar sx={{ height: HEADER_HEIGHT, minHeight: HEADER_HEIGHT, gap: 1 }}>
        <IconButton
          aria-label="Open menu"
          aria-controls="mobile-menu"
          aria-expanded={menuOpen ? "true" : undefined}
          onClick={() => setMenuOpen(true)}
          edge="start"
          sx={{ display: { xs: "inline-flex", md: "none" }, color: theme.palette.text.primary }}
        >
          <MenuIcon />
        </IconButton>

        <Typography
          variant="h6"
          component="div"
          sx={{ ...MONO_TEXT, fontWeight: 800, letterSpacing: "-0.03em", marginRight: "auto" }}
        >
          <Link to="/" style={{ textDecoration: "none", color: theme.palette.text.primary }}>
            Free API List
          </Link>
        </Typography>

        <Stack
          component="nav"
          aria-label="Main"
          direction="row"
          spacing={0.5}
          sx={{ display: { xs: "none", sm: "flex" } }}
        >
          {NAV.map((item) => (
            <Button
              key={item.to}
              component={Link}
              to={item.to}
              startIcon={item.icon}
              aria-current={pathname.startsWith(item.to) ? "page" : undefined}
              sx={{
                color: theme.palette.text.primary,
                fontWeight: pathname.startsWith(item.to) ? 700 : 500,
              }}
            >
              {item.label}
            </Button>
          ))}
        </Stack>
      </Toolbar>

      <Drawer
        id="mobile-menu"
        anchor="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        sx={{ display: { md: "none" } }}
        slotProps={{
          paper: {
            sx: { width: 300, maxWidth: "85vw", backgroundColor: theme.palette.background.default },
          },
        }}
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            paddingX: 2,
            height: HEADER_HEIGHT,
          }}
        >
          <Typography sx={{ ...MONO_TEXT, fontWeight: 800, color: theme.palette.text.primary }}>
            Free API List
          </Typography>
          <IconButton
            aria-label="Close menu"
            onClick={() => setMenuOpen(false)}
            sx={{ color: theme.palette.text.primary }}
          >
            <CloseIcon />
          </IconButton>
        </Stack>
        <Stack component="nav" aria-label="Mobile" spacing={0.5} sx={{ paddingX: 2 }}>
          {NAV.map((item) => (
            <Button
              key={item.to}
              component={Link}
              to={item.to}
              startIcon={item.icon}
              aria-current={pathname.startsWith(item.to) ? "page" : undefined}
              sx={{ justifyContent: "flex-start", color: theme.palette.text.primary }}
            >
              {item.label}
            </Button>
          ))}
        </Stack>
        <Divider sx={{ marginTop: 1 }} />
        <BarLeft />
        <Divider />
        <BarRight />
      </Drawer>
    </Box>
  );
}
