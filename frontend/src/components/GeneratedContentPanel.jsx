import { useState, useEffect } from 'react'
import { Box, Typography, Button, CircularProgress, TextField, Stack } from '@mui/material'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import RefreshIcon from '@mui/icons-material/Refresh'
import { apiRequest } from '../api.js'

function GeneratedContentPanel({ selectedDocument, mode, label, requiresLanguage }) {
  const [targetLanguage, setTargetLanguage] = useState('Spanish')
  const [content, setContent] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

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
      // 404 just means nothing generated yet for this mode/language — not a real error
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
    <Box sx={{ flex: 1, overflowY: 'auto', p: 4 }}>
      <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 4 }}>
        {requiresLanguage && (
          <TextField
            label="Target language"
            size="small"
            value={targetLanguage}
            onChange={(e) => setTargetLanguage(e.target.value)}
            sx={{ width: 200 }}
          />
        )}
        <Button
          variant="contained"
          color="primary"
          startIcon={
            generating ? (
              <CircularProgress size={16} color="inherit" />
            ) : content ? (
              <RefreshIcon />
            ) : (
              <AutoAwesomeIcon />
            )
          }
          onClick={handleGenerate}
          disabled={generating || loading}
        >
          {generating ? 'Generating...' : content ? `Regenerate ${label}` : `Generate ${label}`}
        </Button>
      </Stack>

      {loading && (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress size={24} />
        </Box>
      )}

      {!loading && error && (
        <Typography color="error" variant="body2" sx={{ mb: 2 }}>
          {error}
        </Typography>
      )}

      {!loading && !content && !error && (
        <Typography color="text.secondary">
          No {label.toLowerCase()} generated yet for this document
          {requiresLanguage ? ` in ${targetLanguage}` : ''}. Click the button above to generate one.
        </Typography>
      )}

      {!loading && content && (
        <Box>
          {content.generated_at && (
            <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 2 }}>
              Generated {new Date(content.generated_at).toLocaleString()}
            </Typography>
          )}
          <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
            {content.result}
          </Typography>
        </Box>
      )}
    </Box>
  )
}

export default GeneratedContentPanel