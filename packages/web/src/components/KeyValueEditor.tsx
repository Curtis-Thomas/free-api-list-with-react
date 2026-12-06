import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import { Box, Button, IconButton, Stack, TextField, Tooltip } from "@mui/material";
import type { KeyValue } from "../lib/fetch-api.js";
import { MONO_TEXT } from "../theme/themes.js";

interface KeyValueEditorProps {
  /** Singular noun for labels, e.g. "parameter" or "header". */
  noun: string;
  rows: KeyValue[];
  onChange: (rows: KeyValue[]) => void;
  keyPlaceholder: string;
  valuePlaceholder: string;
}

export function KeyValueEditor({
  noun,
  rows,
  onChange,
  keyPlaceholder,
  valuePlaceholder,
}: KeyValueEditorProps) {
  const update = (index: number, patch: Partial<KeyValue>) =>
    onChange(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)));

  return (
    <Box>
      <Stack spacing={1}>
        {rows.map((row, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: rows have no stable id; order only changes by removal
          <Stack key={index} direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <TextField
              size="small"
              placeholder={keyPlaceholder}
              value={row.key}
              onChange={(e) => update(index, { key: e.target.value })}
              slotProps={{ htmlInput: { "aria-label": `${noun} ${index + 1} name` } }}
              sx={{ flex: 2, "& input": MONO_TEXT }}
            />
            <TextField
              size="small"
              placeholder={valuePlaceholder}
              value={row.value}
              onChange={(e) => update(index, { value: e.target.value })}
              slotProps={{ htmlInput: { "aria-label": `${noun} ${index + 1} value` } }}
              sx={{ flex: 3, "& input": MONO_TEXT }}
            />
            <Tooltip title={`Remove ${noun}`}>
              <IconButton
                size="small"
                aria-label={`Remove ${noun} ${index + 1}`}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>
        ))}
      </Stack>
      <Button
        size="small"
        startIcon={<AddIcon />}
        onClick={() => onChange([...rows, { key: "", value: "" }])}
        sx={{ marginTop: rows.length > 0 ? 1 : 0 }}
      >
        Add {noun}
      </Button>
    </Box>
  );
}
