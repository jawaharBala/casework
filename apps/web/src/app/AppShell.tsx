import FolderOpenOutlinedIcon from '@mui/icons-material/FolderOpenOutlined';
import KeyboardOutlinedIcon from '@mui/icons-material/KeyboardOutlined';
import { AppBar, Box, Chip, Container, IconButton, Link, Toolbar, Tooltip, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, Outlet } from 'react-router';
import { useLockClient } from '../lib/locks';
import { ShortcutHelpDialog, useShortcut } from '../lib/shortcuts';

export function AppShell() {
  const [helpOpen, setHelpOpen] = useState(false);
  const { user } = useLockClient();
  useShortcut({ id: 'app.help', combo: 'shift+?', description: 'Show keyboard shortcuts', group: 'App' }, () => setHelpOpen(true));

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box
        component="a"
        href="#main"
        sx={{
          position: 'absolute',
          left: -9999,
          '&:focus': { left: 16, top: 8, zIndex: 2000, bgcolor: 'background.paper', p: 1, borderRadius: 1 },
        }}
      >
        Skip to content
      </Box>
      <AppBar position="sticky" color="default" elevation={0} sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Toolbar>
          <FolderOpenOutlinedIcon color="primary" sx={{ mr: 1 }} aria-hidden />
          <Link component={RouterLink} to="/cases" underline="none" color="text.primary" sx={{ flexGrow: 1 }}>
            <Typography component="span" variant="h3">
              casework
            </Typography>
          </Link>
          <Chip size="small" variant="outlined" label={`Signed in as ${user}`} sx={{ mr: 1 }} />
          <Tooltip title="Keyboard shortcuts (?)">
            <IconButton aria-label="Show keyboard shortcuts" onClick={() => setHelpOpen(true)}>
              <KeyboardOutlinedIcon />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
      <Container component="main" id="main" tabIndex={-1} maxWidth="lg" sx={{ py: 4, flexGrow: 1, outline: 'none' }}>
        <Outlet />
      </Container>
      <ShortcutHelpDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </Box>
  );
}
