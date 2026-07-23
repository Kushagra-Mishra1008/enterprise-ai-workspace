import { useState, useEffect } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import 'react-pdf/dist/Page/AnnotationLayer.css'
import 'react-pdf/dist/Page/TextLayer.css'
import { Box, Typography, IconButton, CircularProgress } from '@mui/material'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import ZoomInIcon from '@mui/icons-material/ZoomIn'
import ZoomOutIcon from '@mui/icons-material/ZoomOut'
import { apiRequestBlob } from '../api.js'

pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`

function PdfViewer({ selectedDocument }) {
  const [fileUrl, setFileUrl] = useState(null)
  const [numPages, setNumPages] = useState(null)
  const [pageNumber, setPageNumber] = useState(1)
  const [scale, setScale] = useState(1.1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let objectUrl = null

    async function loadFile() {
      setLoading(true)
      setError('')
      setNumPages(null)
      setPageNumber(1)

      try {
        const blob = await apiRequestBlob(
          `/documents/${encodeURIComponent(selectedDocument.filename)}/file`
        )
        objectUrl = URL.createObjectURL(blob)
        setFileUrl(objectUrl)
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadFile()

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [selectedDocument?.filename])

  function handlePrev() {
    setPageNumber((p) => Math.max(1, p - 1))
  }

  function handleNext() {
    setPageNumber((p) => Math.min(numPages || 1, p + 1))
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          px: 3,
          py: 2,
          borderBottom: '1px solid',
          borderColor: 'divider',
        }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton size="small" onClick={handlePrev} disabled={pageNumber <= 1}>
            <ChevronLeftIcon fontSize="small" />
          </IconButton>
          <Typography variant="overline" color="text.secondary">
            {numPages ? `Page ${pageNumber} of ${numPages}` : '—'}
          </Typography>
          <IconButton size="small" onClick={handleNext} disabled={!numPages || pageNumber >= numPages}>
            <ChevronRightIcon fontSize="small" />
          </IconButton>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconButton size="small" onClick={() => setScale((s) => Math.max(0.5, s - 0.1))}>
            <ZoomOutIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" onClick={() => setScale((s) => Math.min(2.5, s + 0.1))}>
            <ZoomInIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          display: 'flex',
          justifyContent: 'center',
          bgcolor: 'background.default',
          py: 4,
        }}
      >
        {loading && <CircularProgress size={24} sx={{ mt: 4 }} />}

        {!loading && error && (
          <Typography color="error" variant="body2" sx={{ mt: 4 }}>
            {error}
          </Typography>
        )}

        {!loading && !error && fileUrl && (
          <Box
            sx={{
              bgcolor: 'background.paper',
              border: '1px solid',
              borderColor: 'divider',
              boxShadow: 'none',
              height: 'fit-content',
            }}
          >
            <Document
              file={fileUrl}
              onLoadSuccess={({ numPages }) => setNumPages(numPages)}
              onLoadError={(err) => setError(err.message)}
              loading={<CircularProgress size={24} sx={{ m: 4 }} />}
            >
              <Page pageNumber={pageNumber} scale={scale} />
            </Document>
          </Box>
        )}
      </Box>
    </Box>
  )
}

export default PdfViewer