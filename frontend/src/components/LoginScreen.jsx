import { useState } from 'react'
import { Box, Typography, TextField, Button, Alert, Link } from '@mui/material'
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
        // Create the account first
        await apiRequest('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
      }

      // Whether we just registered or are logging in directly, get a token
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

  return (
    <Box
      sx={{
        height: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
      }}
    >
      <Box
        component="form"
        onSubmit={handleSubmit}
        sx={{
          width: 360,
          p: 6,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 1,
        }}
      >
        <Typography variant="h2" sx={{ fontSize: '20px', mb: 1 }}>
          Enterprise AI Workspace
        </Typography>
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
          sx={{ mb: 3 }}
          required
        />
        <TextField
          fullWidth
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          sx={{ mb: 1 }}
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
          variant="contained"
          color="primary"
          disabled={loading}
          sx={{ borderRadius: 1, mt: isRegisterMode ? 1 : 4, mb: 2 }}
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
          <Link component="button" type="button" onClick={toggleMode} underline="hover">
            {isRegisterMode ? 'Sign in' : 'Register'}
          </Link>
        </Typography>
      </Box>
    </Box>
  )
}

export default LoginScreen