import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    background: {
      default: '#f7f9fb',
      paper: '#ffffff',
    },
    text: {
      primary: '#191c1e',
      secondary: '#45464d',
    },
    primary: {
      main: '#000000',
      contrastText: '#ffffff',
    },
    secondary: {
      main: '#515f74',
      contrastText: '#ffffff',
    },
    // "Action Blue" — used sparingly for CTAs and active states
    info: {
      main: '#2563eb',
      contrastText: '#ffffff',
    },
    error: {
      main: '#ba1a1a',
      contrastText: '#ffffff',
    },
    divider: '#c6c6cd',
  },
  shape: {
    // design.md: "Soft Square" — 4px radius on buttons, inputs, cards
    borderRadius: 4,
  },
  spacing: 4, // design.md: 4px base spacing unit
  typography: {
    fontFamily: 'Inter, sans-serif',
    h1: {
      fontFamily: 'Hanken Grotesk, sans-serif',
      fontSize: '48px',
      fontWeight: 700,
      lineHeight: '56px',
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: 'Hanken Grotesk, sans-serif',
      fontSize: '24px',
      fontWeight: 600,
      lineHeight: '32px',
      letterSpacing: '-0.01em',
    },
    body1: {
      fontFamily: 'Inter, sans-serif',
      fontSize: '16px',
      fontWeight: 400,
      lineHeight: '24px',
    },
    body2: {
      fontFamily: 'Inter, sans-serif',
      fontSize: '18px',
      fontWeight: 400,
      lineHeight: '28px',
    },
    // Used for metadata, labels, AI-generated snippet tags (per design.md)
    overline: {
      fontFamily: 'JetBrains Mono, monospace',
      fontSize: '12px',
      fontWeight: 500,
      lineHeight: '16px',
      letterSpacing: '0.05em',
      textTransform: 'none',
    },
  },
});

export default theme;