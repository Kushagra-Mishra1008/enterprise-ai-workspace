import { Box, Typography, IconButton, Stack } from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import ZoomInIcon from '@mui/icons-material/ZoomIn'
import PrintIcon from '@mui/icons-material/Print'
import DownloadIcon from '@mui/icons-material/Download'

function PdfViewer() {
  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Header: page nav + tools */}
      <Box
        sx={{
          px: 3,
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <IconButton size="small">
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <Typography variant="overline">1 of 42</Typography>
          <IconButton size="small">
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Stack>

        <Stack direction="row" spacing={1}>
          <IconButton size="small">
            <ZoomInIcon fontSize="small" />
          </IconButton>
          <IconButton size="small">
            <PrintIcon fontSize="small" />
          </IconButton>
          <IconButton size="small">
            <DownloadIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Box>

      {/* Page canvas */}
      <Box sx={{ flex: 1, overflowY: 'auto', bgcolor: 'background.default', p: 4 }}>
        <Box
          sx={{
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 1,
            p: 4,
            minHeight: '100%',
          }}
        >
          <Typography variant="overline" color="text.secondary">
            STRATUM CONFIDENTIAL // Q3-2024
          </Typography>
          <Typography variant="h1" sx={{ fontSize: '28px', lineHeight: '36px', mt: 2, mb: 3 }}>
            Quarterly Financial & Strategic Performance
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Document preview will render here once PDF rendering is wired up.
          </Typography>
        </Box>
      </Box>

    </Box>
  )
}

export default PdfViewer