import type { ApiEntry } from "@free-api-list/catalog";
import {
  Card,
  CardActionArea,
  CardContent,
  Chip,
  Stack,
  Typography,
  useTheme,
} from "@mui/material";
import { Link as RouterLink } from "react-router";

export function ApiCard({ api }: { api: ApiEntry }) {
  const theme = useTheme();
  return (
    <Card sx={{ height: "100%", color: theme.palette.text.primary }}>
      <CardActionArea
        component={RouterLink}
        to={`/${api.category}/${api.id}`}
        sx={{ height: "100%", padding: 0 }}
      >
        <CardContent>
          <Stack
            direction="row"
            spacing={1}
            useFlexGap
            sx={{
              alignItems: "center",
              flexWrap: "wrap",
              rowGap: 0.5,
              marginBottom: 1,
            }}
          >
            <Typography variant="h6" component="h3" sx={{ color: theme.palette.text.primary }}>
              {api.name}
            </Typography>
            <Chip
              size="small"
              label={api.difficulty}
              variant="outlined"
              sx={{ color: theme.palette.text.secondary }}
            />
            {api.auth.required && (
              <Chip
                size="small"
                label="auth required"
                variant="outlined"
                sx={{ color: theme.palette.text.secondary }}
              />
            )}
          </Stack>
          <Typography variant="body2" sx={{ color: theme.palette.text.secondary }}>
            {api.description}
          </Typography>
        </CardContent>
      </CardActionArea>
    </Card>
  );
}
