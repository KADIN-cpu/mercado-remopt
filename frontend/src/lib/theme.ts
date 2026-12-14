'use client';

import { createTheme } from '@mui/material/styles';

// Paleta: papel quente + tinta escura + um único destaque (verde) para a ação principal.
export const tokens = {
  paper: '#F4EFE4',
  surface: '#FBF8F1',
  tint: ['#E7DCC6', '#DDE2D2', '#EAD8C8', '#E3DED1'],
  ink: '#1D1A15',
  muted: '#625B4F',
  line: 'rgba(29, 26, 21, 0.14)',
  /** Borda dos campos: 3,2:1 contra o fundo (WCAG pede 3:1 para identificar o campo). */
  fieldBorder: '#8C8577',
  accent: '#1E5B3A',
  accentDark: '#164A2F',
  danger: '#9E3A1F',
};

export const fonts = {
  display: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
  mono: 'var(--font-mono), ui-monospace, monospace',
};

const display = { fontFamily: fonts.display, fontWeight: 500, letterSpacing: '-0.015em' };

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.accent, dark: tokens.accentDark, contrastText: '#FFFFFF' },
    success: { main: tokens.accent },
    error: { main: tokens.danger },
    background: { default: tokens.paper, paper: tokens.surface },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
  },
  shape: { borderRadius: 4 },
  typography: {
    fontFamily: fonts.body,
    h1: { ...display, fontSize: 'clamp(3rem, 8vw, 6rem)', lineHeight: 0.95, letterSpacing: '-0.03em' },
    h2: { ...display, fontSize: 'clamp(1.75rem, 3vw, 2.25rem)', lineHeight: 1.05 },
    h3: { ...display, fontSize: '1.3rem', lineHeight: 1.2 },
    body1: { fontSize: '1rem', lineHeight: 1.6 },
    overline: { fontFamily: fonts.mono, fontSize: '0.72rem', letterSpacing: '0.12em', lineHeight: 1.6 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: 0 },
  },
  components: {
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: tokens.fieldBorder } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiAlert: { styleOverrides: { root: { borderRadius: 4 } } },
  },
});
