'use client';

import { createTheme } from '@mui/material/styles';

// Visual de loja online: fundo cinza-claro, cartões brancos, cabeçalho verde-escuro
// e um único verde de destaque para as ações de compra.
export const tokens = {
  page: '#EEF1EF',
  surface: '#FFFFFF',
  header: '#0E3B2E',
  headerDark: '#0A2C22',
  ink: '#18201C',
  muted: '#5A645E',
  line: '#D8DEDA',
  /** Borda dos campos: 3,3:1 ou mais em todos os fundos (WCAG pede 3:1 para identificar o campo). */
  fieldBorder: '#7D8781',
  accent: '#17803D',
  accentDark: '#11662F',
  warning: '#A85A06',
  danger: '#B42318',
  imageBg: '#F5F7F5',
};

export const fonts = {
  logo: 'var(--font-display), Georgia, serif',
  body: 'var(--font-body), system-ui, sans-serif',
};

export const theme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: tokens.accent, dark: tokens.accentDark, contrastText: '#FFFFFF' },
    success: { main: tokens.accent },
    warning: { main: tokens.warning },
    error: { main: tokens.danger },
    background: { default: tokens.page, paper: tokens.surface },
    text: { primary: tokens.ink, secondary: tokens.muted },
    divider: tokens.line,
  },
  shape: { borderRadius: 8 },
  typography: {
    fontFamily: fonts.body,
    h1: { fontSize: '1.6rem', fontWeight: 700, lineHeight: 1.2 },
    h2: { fontSize: '1.25rem', fontWeight: 700, lineHeight: 1.25 },
    h3: { fontSize: '1rem', fontWeight: 600, lineHeight: 1.35 },
    body1: { fontSize: '0.95rem', lineHeight: 1.5 },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiOutlinedInput: { styleOverrides: { notchedOutline: { borderColor: tokens.fieldBorder } } },
    MuiButton: {
      defaultProps: { disableElevation: true },
      styleOverrides: { root: { borderRadius: 999 } },
    },
    MuiPaper: { defaultProps: { elevation: 0 } },
    MuiTextField: { defaultProps: { size: 'small' } },
  },
});
