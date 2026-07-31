import { useState, useEffect } from 'react'
import { Box, Typography, Button, CircularProgress, TextField, Stack } from '@mui/material'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import RefreshIcon from '@mui/icons-material/Refresh'
import DescriptionIcon from '@mui/icons-material/Description'
import TranslateIcon from '@mui/icons-material/Translate'
import AssignmentIcon from '@mui/icons-material/Assignment'
import { apiRequest } from '../api.js'

const MODE_ICONS = {
  summarize: DescriptionIcon,
  translate: TranslateIcon,
  sop: AssignmentIcon,
}

function GeneratedContentPanel({ selectedDocument, mode, label, requiresLanguage }) {
  const [targetLanguage, setTargetLanguage] = useState('Spanish')
  const [content, setContent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  const ModeIcon = MODE_ICONS[mode] || DescriptionIcon

  useEffect(() => {
    loadCached()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedDocument?.filename, mode])

  async function loadCached() {
    setLoading(true)
    setError('')
    setContent(null)
    try {
      const query = requiresLanguage
        ? `?mode=${mode}&target_language=${encodeURIComponent(targetLanguage)}`
        : `?mode=${mode}`
      const data = await apiRequest(
        `/documents/${encodeURIComponent(selectedDocument.filename)}/generated${query}`
      )
      setContent(data)
    } catch {
      setContent(null)
    } finally {
      setLoading(false)
    }
  }

  async function handleGenerate() {
    setGenerating(true)
    setError('')
    try {
      const body = requiresLanguage ? { mode, target_language: targetLanguage } : { mode }
      const data = await apiRequest(
        `/documents/${encodeURIComponent(selectedDocument.filename)}/generate`,
        { method: 'POST', body: JSON.stringify(body) }
      )
      setContent(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', p: 4, display: 'flex', flexDirection: 'column' }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 4 }}>
        {requiresLanguage && (
          <TextField
            label="Target language"
            size="small"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            sx={(theme) => ({
              width: 200,
              '& .MuiOutlinedInput-root': {
                bgcolor: theme.palette.tones.surfaceContainerLowest,
                borderRadius: '8px',
              },
            })}
          />
        )}
        <Button
          variant="contained"
          startIcon={
            generating ? (
              <CircularProgress size={16} sx={{ color: 'white' }} />
            ) : content ? (
              <RefreshIcon />
            ) : (
              <AutoAwesomeIcon />
            )
          }
          onClick={handleGenerate}
          disabled={generating || loading}
          sx={(theme) => ({
            ...theme.gradients.primaryButton,
            color: '#fff',
            borderRadius: 1,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: '13px',
            px: 3,
            py: 1,
            '&:hover': { ...theme.gradients.primaryButton, filter: 'brightness(1.1)' },
          })}
        >
          {generating ? 'Generating...' : content ? `Regenerate ${label}` : `Generate ${label}`}
        </Button>
      </Stack>

      {!loading && error && (
        <Typography color="error" variant="body2" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      <Box
        sx={(theme) => ({
          ...theme.glass,
          flex: 1,
          borderRadius: '16px',
          display: 'flex',
          flexDirection: 'column',
        })}
      >
        {loading && (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {!loading && !content && !error && (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 6 }}>
            <Box sx={{ maxWidth: 480, textAlign: 'center' }}>
              <Box
                sx={(theme) => ({
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  bgcolor: theme.palette.tones.surfaceContainerHigh,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  mx: 'auto',
                  mb: 3,
                })}
              >
                <ModeIcon sx={{ fontSize: 32, color: 'primary.main' }} />
              </Box>
              <Typography variant="h2" sx={{ mb: 1.5 }}>
                No {label.toLowerCase()} generated yet
              </Typography>
              <Typography variant="body1" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                No {label.toLowerCase()} generated yet for this document
                {requiresLanguage ? ` in ${targetLanguage}` : ''}. Click the button above to generate one
                using Document Intelligence.
              </Typography>
            </Box>
          </Box>
        )}

        {!loading && content && (
          <Box sx={{ p: 5 }}>
            {content.generated_at && (
              <Typography variant="overline" sx={{ display: 'block', mb: 2, color: 'primary.light', textTransform: 'none' }}>
                Generated {new Date(content.generated_at).toLocaleString()}
              </Typography>
            )}
            <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
              {content.result}
            </Typography>
          </Box>
        )}
      </Box>
    </Box>
  )
}

export default GeneratedContentPanel