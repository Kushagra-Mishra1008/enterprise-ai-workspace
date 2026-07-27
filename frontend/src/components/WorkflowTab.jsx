import { useState } from 'react'
import {
  Box, Typography, TextField, Button, CircularProgress, Paper, Divider,
} from '@mui/material'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import { apiRequest } from '../api.js'

function WorkflowTab({ selectedDocument }) {
  const [targetLanguage, setTargetLanguage] = useState('Spanish')
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function handleRun() {
    if (!targetLanguage.trim() || running) return

    setRunning(true)
    setError('')
    setResult(null)

    try {
      const data = await apiRequest(`/documents/${encodeURIComponent(selectedDocument.filename)}/workflow`, {
        method: 'POST',
        body: JSON.stringify({ target_language: targetLanguage.trim() }),
      })
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setRunning(false)
    }
  }

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 4, py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
        <AutoAwesomeIcon color="primary" fontSize="small" />
        <Typography variant="h2" sx={{ fontSize: '16px' }}>
          Summarize → Translate → SOP
        </Typography>
      </Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Runs all three steps in one chained pipeline: summarizes the document, translates that summary
        into the language below, then formats the translation into a Standard Operating Procedure.
      </Typography>

      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', mb: 4 }}>
        <TextField
          label="Target language"
          size="small"
          value={targetLanguage}
          onChange={(e) => setTargetLanguage(e.target.value)}
          disabled={running}
          sx={{ width: 240 }}
        />
        <Button
          variant="contained"
          onClick={handleRun}
          disabled={running || !targetLanguage.trim()}
          startIcon={running ? <CircularProgress size={16} color="inherit" /> : <AutoAwesomeIcon />}
          sx={{ borderRadius: 1 }}
        >
          {running ? 'Running (this takes a bit)...' : 'Run Workflow'}
        </Button>
      </Box>

      {error && (
        <Typography variant="body2" color="error" sx={{ mb: 3 }}>
          {error}
        </Typography>
      )}

      {result && (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
          <Paper variant="outlined" sx={{ p: 3, borderRadius: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Step 1 — Summary (English)
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {result.summary}
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 3, borderRadius: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Step 2 — Translated Summary ({result.target_language})
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {result.translated_summary}
            </Typography>
          </Paper>

          <Paper variant="outlined" sx={{ p: 3, borderRadius: 1 }}>
            <Typography variant="overline" color="text.secondary">
              Step 3 — SOP ({result.target_language})
            </Typography>
            <Divider sx={{ my: 1.5 }} />
            <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
              {result.sop}
            </Typography>
          </Paper>
        </Box>
      )}
    </Box>
  )
}

export default WorkflowTab