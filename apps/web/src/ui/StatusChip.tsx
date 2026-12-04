import { Chip } from '@mui/material';
import { alpha, useTheme } from '@mui/material/styles';

export type StatusTone = 'open' | 'pending' | 'closed';

export interface StatusChipProps {
  tone: StatusTone;
  label: string;
}

export function StatusChip({ tone, label }: StatusChipProps) {
  const theme = useTheme();
  const color = theme.tokens.color.status[tone];
  const foreground = theme.palette.mode === 'light' ? color : theme.palette.getContrastText(color);
  const background = theme.palette.mode === 'light' ? alpha(color, 0.1) : color;
  return (
    <Chip
      size="small"
      label={label}
      sx={{ color: foreground, backgroundColor: background, fontWeight: 600, borderRadius: 1 }}
    />
  );
}
