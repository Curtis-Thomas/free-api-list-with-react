import { Box } from "@mui/material";
import type { ReactNode } from "react";
import { BarLeft } from "./BarLeft.js";
import { BarRight } from "./BarRight.js";
import { Footer } from "./Footer.js";
import { HEADER_HEIGHT, Header } from "./Header.js";

const LEFT_BAR_WIDTH = 240;
const RIGHT_BAR_WIDTH = 280;

export function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Header />
      <Box
        sx={{
          width: LEFT_BAR_WIDTH,
          position: "fixed",
          top: HEADER_HEIGHT,
          bottom: 0,
          left: 0,
          overflow: "auto",
          display: { xs: "none", md: "block" },
        }}
      >
        <BarLeft />
      </Box>

      <Box
        sx={(theme) => ({
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          marginLeft: { xs: 0, md: `${LEFT_BAR_WIDTH}px` },
          marginRight: { xs: 0, md: `${RIGHT_BAR_WIDTH}px` },
          paddingTop: `${HEADER_HEIGHT}px`,
          backgroundColor: theme.palette.background.default,
        })}
      >
        <Box component="main" sx={{ flexGrow: 1, paddingX: 2, paddingBottom: 2 }}>
          {children}
        </Box>
        <Footer />
      </Box>

      <Box
        sx={{
          width: RIGHT_BAR_WIDTH,
          position: "fixed",
          top: HEADER_HEIGHT,
          bottom: 0,
          right: 0,
          overflow: "auto",
          display: { xs: "none", md: "block" },
        }}
      >
        <BarRight />
      </Box>
    </>
  );
}
