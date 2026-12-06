import { Box, Typography, useTheme } from "@mui/material";
import { useState } from "react";
import { CrudTester } from "../components/CrudTester.js";
import { ImgTester, type PreviewRequest } from "../components/ImgTester.js";

export function ToolsPage() {
  const theme = useTheme();
  const [preview, setPreview] = useState<PreviewRequest | undefined>(undefined);
  return (
    <Box sx={{ paddingTop: 2 }}>
      <Typography variant="h4" component="h1" sx={{ color: theme.palette.text.primary }}>
        Tools
      </Typography>
      <Typography
        variant="body1"
        sx={{
          color: theme.palette.text.secondary,
          marginTop: 1,
          marginBottom: 3,
          maxWidth: "70ch",
        }}
      >
        Try any API from your browser. No catalog entry needed: paste a URL, add parameters or
        headers, and send.
      </Typography>

      <Typography variant="h5" component="h2" sx={{ color: theme.palette.text.primary }}>
        Request tester
      </Typography>
      <CrudTester onPreviewImage={(url) => setPreview({ url, nonce: Date.now() })} />

      <Typography
        variant="h5"
        component="h2"
        sx={{ color: theme.palette.text.primary, marginTop: 4 }}
      >
        Image previewer
      </Typography>
      <ImgTester request={preview} />
    </Box>
  );
}
