import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    mode: 'dark',
    background: {
      default: '#121314', // "background" token
      paper: '#1b1c1d',   // "surface-container-low" — sidebar, headers, cards
    },
    text: {
      primary: '#e3e2e3',   // "on-surface"
      secondary: '#c0c9c1', // "on-surface-variant"
    },
    primary: {
      main: '#a1d1b4',        // "primary" — mint, used for accents/active text/icons
      dark: '#2d5a43',        // "primary-container" — used as active-state bg
      light: '#bceecf',       // "primary-fixed"
      contrastText: '#063824', // "on-primary"
    },
    secondary: {
      main: '#e2c383',        // "secondary" — gold
      dark: '#5b4612',        // "secondary-container"
      contrastText: '#3f2e00', // "on-secondary"
    },
    error: {
      main: '#ffb4ab',
      dark: '#93000a',
      contrastText: '#690005',
    },
    divider: '#414943', // "outline-variant"
    // Extra Material 3 tonal roles MUI's palette has no slot for.
    // Reference in components as theme.palette.tones.xxx
    tones: {
      surfaceContainerLowest: '#0d0e0f',
      surfaceContainerLow: '#1b1c1d',
      surfaceContainer: '#1f2021',
      surfaceContainerHigh: '#292a2b',
      surfaceContainerHighest: '#343536',
      surfaceDim: '#121314',
      surfaceBright: '#39393a',
      outline: '#8b938c',
      onPrimaryContainer: '#9fcfb2',
      onSecondaryContainer: '#d3b576',
    },
  },
  // Reusable style fragments — spread into sx props, e.g. sx={{ ...theme.gradients.primaryButton }}
  gradients: {
    primaryButton: {
      background: 'linear-gradient(180deg, #3a674f 0%, #2d5a43 100%)',
      boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.15)',
    },
  },
  glass: {
    background: 'rgba(255,255,255,0.03)',
    backdropFilter: 'blur(24px)',
    border: '1px solid rgba(255,255,255,0.08)',
    boxShadow: 'inset 0 1px 0 0 rgba(255,255,255,0.05)',
  },
  shape: {
    borderRadius: 8, // matches Stitch's "lg" (0.5rem) — the most common radius (cards, buttons, inputs)
  },
  spacing: 4,
  typography: {
    fontFamily: 'Inter, sans-serif',
    h1: {
      // "display-lg"
      fontSize: '32px',
      fontWeight: 700,
      lineHeight: '40px',
      letterSpacing: '-0.02em',
    },
    h2: {
      // "headline-md"
      fontSize: '24px',
      fontWeight: 600,
      lineHeight: '32px',
      letterSpacing: '-0.01em',
    },
    h3: {
      // "title-sm"
      fontSize: '18px',
      fontWeight: 600,
      lineHeight: '24px',
    },
    body1: {
      // "body-md"
      fontSize: '15px',
      fontWeight: 400,
      lineHeight: '24px',
    },
    body2: {
      // "body-sm"
      fontSize: '13px',
      fontWeight: 400,
      lineHeight: '20px',
    },
    overline: {
      // "label-caps" — used on buttons like UPLOAD DOCUMENT, GENERATE SUMMARY
      fontSize: '11px',
      fontWeight: 700,
      lineHeight: '16px',
      letterSpacing: '0.08em',
      textTransform: 'uppercase',
    },
  },
});

export default theme;