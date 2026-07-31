import { useState } from 'react'
import {
  Box, Typography, TextField, Button, CircularProgress,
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

  const steps = result
    ? [
        { label: 'Summary (English)', text: result.summary },
        { label: `Translated Summary (${result.target_language})`, text: result.translated_summary },
        { label: `SOP (${result.target_language})`, text: result.sop },
      ]
    : []

  return (
    <Box sx={{ flex: 1, overflowY: 'auto', px: 4, py: 4 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
        <AutoAwesomeIcon sx={{ color: 'primary.main', fontSize: 20 }} />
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
          sx={(theme) => ({
            width: 240,
            '& .MuiOutlinedInput-root': {
              bgcolor: theme.palette.tones.surfaceContainerLowest,
              borderRadius: '8px',
            },
          })}
        />
        <Button
          onClick={handleRun}
          disabled={running || !targetLanguage.trim()}
          startIcon={running ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <AutoAwesomeIcon />}
          sx={(theme) => ({
            ...theme.gradients.primaryButton,
            color: '#fff',
            borderRadius: 1,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: '13px',
            px: 3,
            '&:hover': { ...theme.gradients.primaryButton, filter: 'brightness(1.1)' },
          })}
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
          {steps.map((step, i) => (
            <Box
              key={step.label}
              sx={(theme) => ({ ...theme.glass, borderRadius: '16px', p: 3, position: 'relative' })}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                <Box
                  sx={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    bgcolor: 'primary.dark',
                    color: 'primary.main',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {i + 1}
                </Box>
                <Typography variant="overline" sx={{ color: 'primary.light', textTransform: 'none', letterSpacing: 0, fontWeight: 700 }}>
                  {step.label}
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                {step.text}
              </Typography>
            </Box>
          ))}
        </Box>
      )}
    </Box>
  )
}

export default WorkflowTab