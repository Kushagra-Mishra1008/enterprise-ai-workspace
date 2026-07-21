import { useState } from 'react'
import { Box, Typography, TextField, IconButton, Chip, Avatar, CircularProgress } from '@mui/material'
import SendIcon from '@mui/icons-material/Send'
import SmartToyIcon from '@mui/icons-material/SmartToy'
import { apiRequest } from '../api.js'

function ChatPanel({ selectedDocument }) {
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [error, setError] = useState('')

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
        }),
      })

      const sourcePages = (data.source_pages || []).filter((p) => p !== '?')
      const aiMessage = {
        id: Date.now() + 1,
        role: 'assistant',
        text: data.answer,
        citation: sourcePages.length ? `Page ${sourcePages.join(', ')}` : null,
      }
      setMessages((prev) => [...prev, aiMessage])
    } catch (err) {
      setError(err.message)
    } finally {
      setAsking(false)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Header */}
      <Box sx={{ px: 4, py: 3, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Avatar sx={{ bgcolor: 'primary.main', width: 28, height: 28 }}>
            <SmartToyIcon sx={{ fontSize: 16 }} />
          </Avatar>
          <Typography variant="h2" sx={{ fontSize: '16px' }}>
            AI Assistant
          </Typography>
        </Box>
        {selectedDocument && (
          <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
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

        {selectedDocument && messages.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            Ask a question about "{selectedDocument.filename}" to get started.
          </Typography>
        )}

        {messages.map((msg) => (
          <Box
            key={msg.id}
            sx={{
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              maxWidth: '75%',
            }}
          >
            <Typography variant="overline" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              {msg.role === 'user' ? 'YOU' : 'AI ASSISTANT'}
            </Typography>
            <Box
              sx={{
                bgcolor: msg.role === 'user' ? 'primary.main' : 'background.paper',
                color: msg.role === 'user' ? 'primary.contrastText' : 'text.primary',
                border: msg.role === 'user' ? 'none' : '1px solid',
                borderColor: 'divider',
                borderRadius: 1,
                px: 3,
                py: 2,
              }}
            >
              <Typography variant="body1">{msg.text}</Typography>
              {msg.citation && (
                <Chip
                  label={msg.citation}
                  size="small"
                  sx={{
                    mt: 2,
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: '11px',
                    bgcolor: 'info.main',
                    color: 'info.contrastText',
                  }}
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
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            fullWidth
            size="small"
            placeholder={selectedDocument ? 'Ask a question about this document...' : 'Select a document first...'}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            disabled={!selectedDocument || asking}
            sx={{ '& .MuiOutlinedInput-root': { borderRadius: 1 } }}
          />
          <IconButton
            type="submit"
            disabled={!selectedDocument || asking || !question.trim()}
            sx={{
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              borderRadius: 1,
              '&:hover': { bgcolor: 'primary.main', opacity: 0.85 },
              '&.Mui-disabled': { bgcolor: 'action.disabledBackground' },
            }}
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </Box>
      </Box>

    </Box>
  )
}

export default ChatPanel