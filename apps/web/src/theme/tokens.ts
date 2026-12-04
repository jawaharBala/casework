export const tokens = {
  color: {
    brand: { main: '#1f5fa8', dark: '#164578', light: '#e8f0fa', contrast: '#ffffff' },
    neutral: {
      0: '#ffffff',
      50: '#f6f7f9',
      100: '#eceff3',
      300: '#c4ccd6',
      500: '#6b7684',
      700: '#3a4350',
      900: '#151a21',
    },
    status: {
      open: '#1f7a4d',
      pending: '#8a5a00',
      closed: '#4f5b69',
    },
    feedback: {
      error: '#b3261e',
      warning: '#8a5a00',
      success: '#1f7a4d',
      info: '#1f5fa8',
    },
    dirty: '#fff4d6',
    dirtyDark: '#3d3317',
  },
  space: { unit: 8 },
  radius: { sm: 4, md: 8 },
  font: {
    family: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    mono: 'ui-monospace, "Cascadia Code", Consolas, monospace',
  },
  layout: { navWidth: 232, contentMaxWidth: 1200 },
} as const;

export type Tokens = typeof tokens;
