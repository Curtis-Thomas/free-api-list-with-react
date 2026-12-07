import {
  alpha,
  createTheme,
  darken,
  getContrastRatio,
  lighten,
  type Theme,
  type ThemeOptions,
} from "@mui/material/styles";

interface ThemeBuild {
  bg: string;
  primary: string;
  textPrimary: string;
  textSecondary: string;
  accent: string;
}

function build({ bg, primary, textPrimary, textSecondary, accent }: ThemeBuild): ThemeOptions {
  return {
    palette: {
      mode: "dark",
      primary: { main: primary },
      secondary: { light: accent, main: "#00bcd4", contrastText: "#ffffff" },
      background: { default: bg, paper: bg },
      text: { primary: textPrimary, secondary: textSecondary },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            borderRadius: 0,
            padding: "8px 16px",
          },
        },
      },
    },
  };
}

export const THEME_IDS = [
  "light",
  "dark",
  "dracula",
  "cobalt",
  "gruvbox",
  "highcontrast",
  "mero",
  "onedark",
  "radical",
  "synthwave",
  "tokyonight",
] as const;
export type ThemeId = (typeof THEME_IDS)[number];

export const THEME_LABELS: Record<ThemeId, string> = {
  light: "Light",
  dark: "Dark",
  dracula: "Dracula",
  cobalt: "Cobalt",
  gruvbox: "Gruvbox",
  highcontrast: "High Contrast",
  mero: "Mero",
  onedark: "One Dark",
  radical: "Radical",
  synthwave: "Synthwave",
  tokyonight: "Tokyo Night",
};

const THEME_OPTIONS: Record<ThemeId, ThemeOptions> = {
  light: {
    palette: {
      mode: "light",
      primary: { main: "#5194F0" },
      secondary: { light: "#33c9dc", main: "#00bcd4", contrastText: "#ffffff" },
      background: { default: "#FFFEFE", paper: "#FFFEFE" },
      text: { primary: "#5194F0", secondary: "#000000" },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: { textTransform: "none", borderRadius: 0, padding: "8px 16px" },
        },
      },
    },
  },
  dark: build({
    bg: "#121212",
    primary: "#151515",
    textPrimary: "#9e9e9e",
    textSecondary: "#878787",
    accent: "#000000",
  }),
  dracula: build({
    bg: "#282A36",
    primary: "#0077ba",
    textPrimary: "#DD6387",
    textSecondary: "#ffffff",
    accent: "#6FC4E2",
  }),
  cobalt: build({
    bg: "#193549",
    primary: "#0077ba",
    textPrimary: "#C577C2",
    textSecondary: "#64CA9E",
    accent: "#096DC5",
  }),
  gruvbox: build({
    bg: "#282828",
    primary: "#0077ba",
    textPrimary: "#D8A52E",
    textSecondary: "#88B777",
    accent: "#FE8019",
  }),
  highcontrast: build({
    bg: "#000000",
    primary: "#0077ba",
    textPrimary: "#C2CC13",
    textSecondary: "#ffffff",
    accent: "#00DFDF",
  }),
  mero: build({
    bg: "#0A0F0B",
    primary: "#0077ba",
    textPrimary: "#91B302",
    textSecondary: "#62A97E",
    accent: "#8CA24E",
  }),
  onedark: build({
    bg: "#282C34",
    primary: "#0077ba",
    textPrimary: "#C6A86F",
    textSecondary: "#DF6D74",
    accent: "#8EB573",
  }),
  radical: build({
    bg: "#0D1117",
    primary: "#0077ba",
    textPrimary: "#D83B7D",
    textSecondary: "#99E5E0",
    accent: "#DCBF42",
  }),
  synthwave: build({
    bg: "#2B213A",
    primary: "#0077ba",
    textPrimary: "#C5C9D0",
    textSecondary: "#E5289E",
    accent: "#EF8539",
  }),
  tokyonight: build({
    bg: "#1A1B27",
    primary: "#0077ba",
    textPrimary: "#638FDA",
    textSecondary: "#38BDAE",
    accent: "#BF91F3",
  }),
};

/**
 * Recursive is one variable family with a sans↔mono axis, so UI text and
 * code-like text (endpoints, JSON, the wordmark) share one voice.
 */
export const FONT_FAMILY = '"Recursive Variable", system-ui, "Segoe UI", sans-serif';

/** Spread into `sx` for anything that is literally code: endpoints, JSON, headers. */
export const MONO_TEXT = {
  fontFamily: FONT_FAMILY,
  fontVariationSettings: "'MONO' 1, 'CASL' 0",
} as const;

const HEADING = { fontWeight: 760, letterSpacing: "-0.02em", fontVariationSettings: "'CASL' 0.4" };
const SUBHEADING = {
  fontWeight: 640,
  letterSpacing: "-0.01em",
  fontVariationSettings: "'CASL' 0.25",
};

/** Raised card/input surface: a step off the page background. */
function surfaceOf(bg: string, isDark: boolean): string {
  return isDark ? lighten(bg, 0.045) : darken(bg, 0.025);
}

/**
 * Shared platform layer applied on top of every colour theme: type scale,
 * shape hierarchy (cards 10 › inputs 8 › chips 6), raised surfaces and focus
 * rings, all derived from the theme's own palette so the 11 themes stay intact.
 */
function platformOptions(base: Theme): ThemeOptions {
  const { palette } = base;
  const bg = palette.background.default;
  const ink = palette.text.primary;
  const isDark = palette.mode === "dark";
  const surface = surfaceOf(bg, isDark);
  const surfaceHover = isDark ? lighten(bg, 0.075) : darken(bg, 0.045);
  const hairline = alpha(ink, 0.16);
  const thumb = alpha(ink, 0.45);

  return {
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: FONT_FAMILY,
      fontSize: 15,
      h1: HEADING,
      h2: HEADING,
      h3: HEADING,
      h4: HEADING,
      h5: SUBHEADING,
      h6: { ...SUBHEADING, fontSize: "1.15rem" },
      body1: { lineHeight: 1.6 },
      body2: { lineHeight: 1.55 },
      button: { textTransform: "none", fontWeight: 600, letterSpacing: 0 },
      overline: {
        textTransform: "none",
        letterSpacing: 0,
        fontWeight: 650,
        fontSize: "0.85rem",
        lineHeight: 2,
      },
      caption: { letterSpacing: 0 },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: { scrollbarColor: `${thumb} ${bg}` },
          body: { fontOpticalSizing: "auto" },
          "::selection": { backgroundColor: alpha(ink, 0.3) },
          ":focus-visible": { outline: `2px solid ${ink}`, outlineOffset: 2 },
          "*::-webkit-scrollbar": { width: 10, height: 10 },
          "*::-webkit-scrollbar-track": { backgroundColor: bg },
          "*::-webkit-scrollbar-thumb": {
            backgroundColor: thumb,
            borderRadius: 8,
            border: `2px solid ${bg}`,
          },
          "*::-webkit-scrollbar-thumb:hover": { backgroundColor: alpha(ink, 0.7) },
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": { transition: "none !important" },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiCard: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: {
            borderRadius: 10,
            backgroundColor: surface,
            border: `1px solid ${hairline}`,
            transition:
              "border-color 140ms ease, box-shadow 140ms ease, background-color 140ms ease",
            "&:hover, &:focus-within": {
              backgroundColor: surfaceHover,
              borderColor: alpha(ink, 0.45),
              boxShadow: `inset 3px 0 0 ${ink}`,
            },
          },
        },
      },
      MuiCardActionArea: {
        styleOverrides: { focusHighlight: { backgroundColor: "transparent" } },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 6, fontWeight: 560 },
          outlined: { borderColor: alpha(ink, 0.35) },
          sizeSmall: { height: 22, fontSize: "0.75rem" },
          clickable: {
            "&:hover": { backgroundColor: alpha(ink, 0.1), borderColor: ink },
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            backgroundColor: surface,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: alpha(ink, 0.25) },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: alpha(ink, 0.55) },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: ink,
              borderWidth: 1.5,
            },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: {
          root: { color: palette.text.secondary, "&.Mui-focused": { color: ink } },
        },
      },
      MuiPopover: {
        styleOverrides: {
          paper: { backgroundColor: surface, border: `1px solid ${hairline}`, borderRadius: 8 },
        },
      },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            borderRadius: 6,
            marginInline: 4,
            "&.Mui-selected": { backgroundColor: alpha(ink, 0.14) },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            "&:hover": { backgroundColor: alpha(ink, 0.08) },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: { borderRadius: 8, padding: "7px 16px", textTransform: "none" },
          text: {
            color: ink,
            "&:hover": { backgroundColor: alpha(ink, 0.08) },
          },
          outlined: {
            color: ink,
            borderColor: alpha(ink, 0.5),
            "&:hover": { borderColor: ink, backgroundColor: alpha(ink, 0.08) },
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: { backgroundColor: ink, color: bg, fontSize: "0.78rem", fontWeight: 560 },
        },
      },
      MuiTabs: {
        styleOverrides: { indicator: { backgroundColor: ink, height: 2 } },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 600,
            color: palette.text.secondary,
            "&.Mui-selected": { color: ink },
          },
        },
      },
      MuiLink: {
        styleOverrides: {
          root: {
            color: ink,
            textDecorationColor: alpha(ink, 0.45),
            textUnderlineOffset: "0.2em",
            "&:hover": { textDecorationColor: ink },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: { root: { borderColor: hairline } },
      },
    },
  };
}

/** WCAG AA for body text. */
const MIN_TEXT_CONTRAST = 4.5;

/**
 * Nudge `fg` away from `against` (lighter on dark themes, darker on light ones)
 * only as far as needed to reach AA. Colours that already pass come back as-is,
 * so each theme keeps its hue and only the failing shades move.
 */
function readable(fg: string, against: string, isDark: boolean): string {
  if (getContrastRatio(fg, against) >= MIN_TEXT_CONTRAST) return fg;
  for (let step = 0.02; step <= 1; step += 0.02) {
    const candidate = isDark ? lighten(fg, step) : darken(fg, step);
    if (getContrastRatio(candidate, against) >= MIN_TEXT_CONTRAST) return candidate;
  }
  return isDark ? "#ffffff" : "#000000";
}

export function getTheme(id: ThemeId): Theme {
  const options = THEME_OPTIONS[id];
  const { palette } = createTheme(options);
  const isDark = palette.mode === "dark";
  // Check against the raised card surface: it's the lowest-contrast place text sits.
  const surface = surfaceOf(palette.background.default, isDark);
  const tunedPalette = {
    ...options.palette,
    text: {
      ...options.palette?.text,
      primary: readable(palette.text.primary, surface, isDark),
      secondary: readable(palette.text.secondary, surface, isDark),
    },
  };
  const platform = platformOptions(createTheme({ ...options, palette: tunedPalette }));
  return createTheme({
    ...options,
    ...platform,
    palette: tunedPalette,
    components: { ...options.components, ...platform.components },
  });
}

export const DEFAULT_THEME: ThemeId = "onedark";

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && (THEME_IDS as readonly string[]).includes(value);
}
