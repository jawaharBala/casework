import { Dialog, DialogContent, DialogTitle, Table, TableBody, TableCell, TableRow } from '@mui/material';
import { formatCombo } from './registry';
import { useShortcutList } from './use-shortcut';

export interface ShortcutHelpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function ShortcutHelpDialog({ open, onClose }: ShortcutHelpDialogProps) {
  const shortcuts = useShortcutList();
  const rows = shortcuts
    .filter((shortcut) => shortcut.enabled !== false)
    .map((shortcut) => ({ id: shortcut.id, keys: formatCombo(shortcut.combo), description: shortcut.description }));
  return (
    <Dialog open={open} onClose={onClose} aria-labelledby="shortcut-help-title" fullWidth maxWidth="xs">
      <DialogTitle id="shortcut-help-title">Keyboard shortcuts</DialogTitle>
      <DialogContent>
        <Table size="small" aria-label="Available keyboard shortcuts">
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                <TableCell component="th" scope="row" sx={{ fontFamily: 'monospace', whiteSpace: 'nowrap' }}>
                  {row.keys}
                </TableCell>
                <TableCell>{row.description}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DialogContent>
    </Dialog>
  );
}
