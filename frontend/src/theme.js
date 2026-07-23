import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'light',
    background: {
      default: '#F7F4EE', // warm cream page background
      paper: '#FBFAF6',   // slightly lighter card surface
    },
    text: {
      primary: '#2B2A26',   // warm charcoal
      secondary: '#6F6B5F', // muted warm gray
    },
    primary: {
      main: '#7C8B6C', // sage green accent
      contrastText: '#FBFAF6',
    },
    secondary: {
      main: '#2B2A26', // dark "inverted" button variant from the swatch
      contrastText: '#FBFAF6',
    },
    info: {
      main: '#7C8B6C', // same sage — no separate accent needed in this theme
      contrastText: '#FBFAF6',
    },
    error: {
      main: '#BA1A1A',
      contrastText: '#ffffff',
    },
    divider: '#DEDACD', // hairline border color
  },
  shape: {
    borderRadius: 6, // matches Stitch's corrected workspace screen
  },
  spacing: 4,
  typography: {
    fontFamily: 'IBM Plex Sans, sans-serif',
    h1: {
      fontFamily: 'IBM Plex Sans, sans-serif',
      fontSize: '40px',
      fontWeight: 500,
      lineHeight: '48px',
      letterSpacing: '-0.02em',
    },
    h2: {
      fontFamily: 'IBM Plex Sans, sans-serif',
      fontSize: '24px',
      fontWeight: 500,
      lineHeight: '32px',
    },
    body1: {
      fontFamily: 'IBM Plex Sans, sans-serif',
      fontSize: '16px',
      fontWeight: 400,
      lineHeight: '24px',
    },
    body2: {
      fontFamily: 'IBM Plex Sans, sans-serif',
      fontSize: '18px',
      fontWeight: 400,
      lineHeight: '28px',
    },
    overline: {
      fontFamily: 'IBM Plex Mono, monospace',
      fontSize: '11px',
      fontWeight: 400,
      lineHeight: '14px',
      letterSpacing: '0.05em',
      textTransform: 'none',
    },
  },
});

export default theme;