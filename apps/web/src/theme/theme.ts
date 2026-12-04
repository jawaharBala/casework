import { createTheme, type Theme } from '@mui/material/styles';
import { tokens } from './tokens';

declare module '@mui/material/styles' {
  interface Theme {
    tokens: typeof tokens;
  }
  interface ThemeOptions {
    tokens?: typeof tokens;
  }
}

export function buildTheme(mode: 'light' | 'dark'): Theme {
  const isLight = mode === 'light';
  return createTheme({
    tokens,
    palette: {
      mode,
      primary: isLight
        ? { main: tokens.color.brand.main, dark: tokens.color.brand.dark, contrastText: tokens.color.brand.contrast }
        : { main: '#8fb8e8', contrastText: tokens.color.neutral[900] },
      error: { main: isLight ? tokens.color.feedback.error : '#f2b8b5' },
      warning: { main: isLight ? tokens.color.feedback.warning : '#f0c674' },
      success: { main: isLight ? tokens.color.feedback.success : '#7fd1a3' },
      background: isLight
        ? { default: tokens.color.neutral[50], paper: tokens.color.neutral[0] }
        : { default: '#0f1318', paper: '#171c23' },
      text: isLight
        ? { primary: tokens.color.neutral[900], secondary: tokens.color.neutral[700] }
        : { primary: '#e8ecf1', secondary: '#aab4c0' },
      divider: isLight ? tokens.color.neutral[100] : '#2a313b',
    },
    spacing: tokens.space.unit,
    shape: { borderRadius: tokens.radius.md },
    typography: {
      fontFamily: tokens.font.family,
      h1: { fontSize: '1.75rem', fontWeight: 600 },
      h2: { fontSize: '1.25rem', fontWeight: 600 },
      h3: { fontSize: '1.0625rem', fontWeight: 600 },
      button: { textTransform: 'none', fontWeight: 600 },
    },
    components: {
      MuiButton: { defaultProps: { disableElevation: true } },
      MuiTextField: { defaultProps: { size: 'small', fullWidth: true } },
      MuiSelect: { defaultProps: { size: 'small' } },
      MuiTableCell: { styleOverrides: { head: { fontWeight: 600 } } },
      MuiPaper: { defaultProps: { variant: 'outlined' } },
    },
  });
}
