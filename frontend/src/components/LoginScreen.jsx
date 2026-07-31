import { useState } from 'react'
import { Box, Typography, TextField, Button, Alert, Link } from '@mui/material'
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome'
import { apiRequest } from '../api.js'

function LoginScreen({ onLoginSuccess }) {
  const [isRegisterMode, setIsRegisterMode] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (isRegisterMode) {
        await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
      }

      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      localStorage.setItem('access_token', data.access_token)
      onLoginSuccess()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function toggleMode() {
    setIsRegisterMode((prev) => !prev)
    setError('')
  }

  const inputSx = (theme) => ({
    '& .MuiOutlinedInput-root': {
      bgcolor: theme.palette.tones.surfaceContainerHigh,
      borderRadius: '8px',
    },
    '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
  })

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Atmospheric background blobs, matching the Translate screen */}
      <Box sx={{ position: 'fixed', top: '20%', right: -80, width: 400, height: 400, bgcolor: 'primary.main', opacity: 0.06, filter: 'blur(120px)', borderRadius: '50%', pointerEvents: 'none' }} />
      <Box sx={{ position: 'fixed', bottom: -80, left: -80, width: 400, height: 400, bgcolor: 'secondary.main', opacity: 0.06, filter: 'blur(150px)', borderRadius: '50%', pointerEvents: 'none' }} />

      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={(theme) => ({
          ...theme.glass,
          width: 400,
          p: 6,
          borderRadius: '16px',
          position: 'relative',
          zIndex: 1,
        })}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
          <Box
            sx={(theme) => ({
              width: 36,
              height: 36,
              borderRadius: '8px',
              bgcolor: 'primary.dark',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <AutoAwesomeIcon sx={{ fontSize: 20, color: 'primary.main' }} />
          </Box>
          <Typography variant="h2">Enterprise Workspace</Typography>
        </Box>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 4 }}>
          {isRegisterMode ? 'Create an account to get started' : 'Sign in to continue'}
        </Typography>

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        <TextField
          fullWidth
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          sx={{ mb: 3, ...inputSx }}
          required
        />
        <TextField
          fullWidth
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          sx={{ mb: 1, ...inputSx }}
          required
        />
        {isRegisterMode && (
          <Typography variant="caption" color="text.secondary" sx={{ mb: 3, display: 'block' }}>
            Use at least 8 characters.
          </Typography>
        )}

        <Button
          type="submit"
          fullWidth
          disableElevation
          disabled={loading}
          sx={(theme) => ({
            ...theme.gradients.primaryButton,
            color: '#fff',
            borderRadius: 1,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: '13px',
            py: 1.3,
            mt: isRegisterMode ? 1 : 4,
            mb: 2,
            '&:hover': { ...theme.gradients.primaryButton, filter: 'brightness(1.1)' },
          })}
        >
          {loading
            ? isRegisterMode
              ? 'Creating account...'
              : 'Signing in...'
            : isRegisterMode
              ? 'Create Account'
              : 'Sign In'}
        </Button>

        <Typography variant="body2" color="text.secondary" align="center">
          {isRegisterMode ? 'Already have an account?' : "Don't have an account?"}{' '}
          <Link component="button" type="button" onClick={toggleMode} underline="hover" sx={{ color: 'primary.main' }}>
            {isRegisterMode ? 'Sign in' : 'Register'}
          </Link>
        </Typography>
      </Box>
    </Box>
  )
}

export default LoginScreen