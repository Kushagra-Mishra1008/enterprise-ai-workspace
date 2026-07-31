import { useState, useEffect } from 'react'
import {
  Box, Typography, TextField, IconButton, Chip, Avatar, CircularProgress,
  Switch, FormControlLabel, Tooltip, Dialog, DialogTitle, DialogContent,
  DialogContentText, DialogActions, Button,
} from '@mui/material'
import SendIcon from '@mui/icons-material/Send'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import DeleteSweepIcon from '@mui/icons-material/DeleteSweep'
import { apiRequest } from '../api.js'

function ChatPanel({ selectedDocument }) {
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(false)
  const [error, setError] = useState('')
  const [useQueryRewrite, setUseQueryRewrite] = useState(false)
  const [clearDialogOpen, setClearDialogOpen] = useState(false)
  const [clearing, setClearing] = useState(false)

  useEffect(() => {
    setMessages([])
    setQuestion('')
    setError('')

    if (!selectedDocument) return

    async function loadHistory() {
      setLoadingHistory(true)
      try {
        const data = await apiRequest(`/chat/${encodeURIComponent(selectedDocument.filename)}/history`)
        const loaded = (data.messages || []).map((m) => ({
          id: m.id,
          role: m.role,
          text: m.content,
          citation: m.citation,
          rewrittenQuery: m.rewritten_query,
        }))
        setMessages(loaded)
      } catch (err) {
        // No history yet is expected for a document with no chat — not an error worth surfacing
      } finally {
        setLoadingHistory(false)
      }
    }

    loadHistory()
  }, [selectedDocument?.id])

  async function handleSend(e) {
    e.preventDefault()
    if (!question.trim() || !selectedDocument || asking) return

    const userMessage = { id: Date.now(), role: 'user', text: question }
    setMessages((prev) => [...prev, userMessage])
    setQuestion('')
    setAsking(true)
    setError('')

    try {
      const data = await apiRequest('/chat/ask', {
        method: 'POST',
        body: JSON.stringify({
          filename: selectedDocument.filename,
          question: userMessage.text,
          use_query_rewrite: useQueryRewrite,
        }),
      })

      const sourcePages = (data.source_pages || []).filter((p) => p !== '?')
      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        text: data.answer,
        citation: sourcePages.length ? `Page ${sourcePages.join(', ')}` : null,
        rewrittenQuery: data.rewritten_query || null,
      }
      setMessages((prev) => [...prev, aiMessage])
    } catch (err) {
      setError(err.message)
    } finally {
      setAsking(false)
    }
  }

  async function confirmClearChat() {
    if (!selectedDocument) return

    setClearing(true)
    try {
      await apiRequest(`/chat/${encodeURIComponent(selectedDocument.filename)}/history`, {
        method: 'DELETE',
      })
      setMessages([])
      setClearDialogOpen(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setClearing(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Header */}
      <Box sx={{ px: 4, py: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Avatar sx={{ bgcolor: 'primary.dark', width: 32, height: 32, borderRadius: '8px' }}>
              <SmartToyIcon sx={{ fontSize: 18, color: 'primary.main' }} />
            </Avatar>
            <Typography variant="h2" sx={{ fontSize: '16px' }}>
              AI Assistant
            </Typography>
          </Box>

          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Tooltip title="Rephrases your question with alternate wording before searching, which can improve results when your words don't exactly match the document's">
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={useQueryRewrite}
                    onChange={(e) => setUseQueryRewrite(e.target.checked)}
                  />
                }
                label={
                  <Typography variant="body2" color="text.secondary">
                    Smart query rewriting
                  </Typography>
                }
                sx={{ mr: 0 }}
              />
            </Tooltip>

            <Tooltip title="Clear chat history for this document">
              <span>
                <IconButton
                  size="small"
                  onClick={() => setClearDialogOpen(true)}
                  disabled={!selectedDocument || messages.length === 0}
                >
                  <DeleteSweepIcon fontSize="small" />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>
        {selectedDocument && (
          <Typography
            variant="overline"
            sx={{ display: 'block', mt: 1, color: 'primary.light', textTransform: 'none', letterSpacing: 0 }}
          >
            Chatting about: {selectedDocument.filename}
          </Typography>
        )}
      </Box>

      {/* Message list */}
      <Box sx={{ flex: 1, overflowY: 'auto', px: 4, py: 4, display: 'flex', flexDirection: 'column', gap: 3 }}>
        {!selectedDocument && (
          <Typography variant="body2" color="text.secondary">
            Select a document from the sidebar to start chatting.
          </Typography>
        )}

        {selectedDocument && loadingHistory && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={20} />
          </Box>
        )}

        {selectedDocument && !loadingHistory && messages.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Ask a question about "{selectedDocument.filename}" to get started.
          </Typography>
        )}

        {!loadingHistory && messages.map((msg) => (
          <Box
            key={msg.id}
            sx={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '75%',
            }}
          >
            <Typography
              variant="overline"
              sx={{ display: 'block', mb: 1, color: 'text.secondary', textAlign: msg.role === 'user' ? 'right' : 'left' }}
            >
              {msg.role === 'user' ? 'YOU' : 'AI ASSISTANT'}
            </Typography>
            <Box
              sx={(theme) => msg.role === 'user' ? {
                background: 'linear-gradient(135deg, #2d5a43 0%, #1e3d2d 100%)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '16px 4px 16px 16px',
                color: theme.palette.text.primary,
                px: 3,
                py: 2,
              } : {
                ...theme.glass,
                borderRadius: '4px 16px 16px 16px',
                color: theme.palette.text.primary,
                px: 3,
                py: 2,
              }}
            >
              <Typography variant="body1">{msg.text}</Typography>

              {msg.rewrittenQuery && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', mt: 1.5, fontStyle: 'italic' }}
                >
                  Searched as: "{msg.rewrittenQuery}"
                </Typography>
              )}

              {msg.citation && (
                <Chip
                  label={msg.citation}
                  size="small"
                  sx={(theme) => ({
                    mt: 2,
                    fontFamily: 'monospace',
                    fontSize: '11px',
                    fontWeight: 700,
                    bgcolor: 'primary.dark',
                    color: theme.palette.tones.onPrimaryContainer,
                    border: '1px solid',
                    borderColor: 'primary.main',
                  })}
                />
              )}
            </Box>
          </Box>
        ))}

        {asking && (
          <Box sx={{ alignSelf: 'flex-start' }}>
            <CircularProgress size={20} />
          </Box>
        )}

        {error && (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        )}
      </Box>

      {/* Input area */}
      <Box
        component="form"
        onSubmit={handleSend}
        sx={{ px: 4, py: 3, borderTop: '1px solid', borderColor: 'divider' }}
      >
        <Box sx={(theme) => ({ ...theme.glass, borderRadius: '12px', position: 'relative', display: 'flex', alignItems: 'center' })}>
          <TextField
            fullWidth
            variant="standard"
            placeholder={selectedDocument ? 'Ask a question about this document...' : 'Select a document first...'}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={!selectedDocument || asking}
            slotProps={{ input: { disableUnderline: true } }}
            sx={{ '& .MuiInputBase-root': { px: 3, py: 2, pr: 7 } }}
          />
          <IconButton
            type="submit"
            disabled={!selectedDocument || asking || !question.trim()}
            sx={(theme) => ({
              position: 'absolute',
              right: 8,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 36,
              height: 36,
              color: '#fff',
              ...theme.gradients.primaryButton,
              '&:hover': { ...theme.gradients.primaryButton, filter: 'brightness(1.1)' },
              '&.Mui-disabled': {
                background: theme.palette.tones.surfaceContainerHigh,
                color: theme.palette.text.secondary,
              },
            })}
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

      {/* Clear chat confirmation */}
      <Dialog
        open={clearDialogOpen}
        onClose={() => setClearDialogOpen(false)}
        slotProps={{
          paper: {
            sx: (theme) => ({
              bgcolor: theme.palette.tones.surfaceContainerLow,
              backgroundImage: 'none',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: '16px',
            }),
          },
        }}
      >
        <DialogTitle>Clear chat history?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            This will permanently delete the conversation for "{selectedDocument?.filename}". This action can't be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setClearDialogOpen(false)} disabled={clearing}>Cancel</Button>
          <Button onClick={confirmClearChat} color="error" variant="contained" disabled={clearing}>
            {clearing ? 'Clearing...' : 'Clear'}
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  )
}

export default ChatPanel