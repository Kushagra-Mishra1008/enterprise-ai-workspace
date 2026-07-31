import { useState, useEffect } from 'react'
import {
  Dialog, DialogTitle, DialogContent, DialogActions, Button,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Typography, Box, CircularProgress, Chip,
} from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CancelIcon from '@mui/icons-material/Cancel'
import { apiRequest } from '../api.js'

function ActivityLog({ open, onClose }) {
  const [activity, setActivity] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return

    async function loadActivity() {
      setLoading(true)
      setError('')
      try {
        const data = await apiRequest('/auth/activity')
        setActivity(data.activity || [])
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    loadActivity()
  }, [open])

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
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
      <DialogTitle sx={{ fontFamily: 'Inter, sans-serif', fontWeight: 700 }}>Login activity</DialogTitle>
      <DialogContent>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {!loading && error && (
          <Typography variant="body2" color="error">
            {error}
          </Typography>
        )}

        {!loading && !error && activity.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No login activity recorded yet.
          </Typography>
        )}

        {!loading && !error && activity.length > 0 && (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'primary.light', fontWeight: 700, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', borderColor: 'divider' }}>Status</TableCell>
                  <TableCell sx={{ color: 'primary.light', fontWeight: 700, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', borderColor: 'divider' }}>Date & time</TableCell>
                  <TableCell sx={{ color: 'primary.light', fontWeight: 700, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', borderColor: 'divider' }}>IP address</TableCell>
                  <TableCell sx={{ color: 'primary.light', fontWeight: 700, fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', borderColor: 'divider' }}>Device / browser</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {activity.map((log) => (
                  <TableRow key={log.id} sx={{ '&:hover': { bgcolor: (theme) => theme.palette.tones.surfaceContainer } }}>
                    <TableCell sx={{ borderColor: 'divider' }}>
                      {log.success ? (
                        <Chip
                          icon={<CheckCircleIcon fontSize="small" />}
                          label="Success"
                          size="small"
                          color="success"
                          variant="outlined"
                        />
                      ) : (
                        <Chip
                          icon={<CancelIcon fontSize="small" />}
                          label="Failed"
                          size="small"
                          color="error"
                          variant="outlined"
                        />
                      )}
                    </TableCell>
                    <TableCell sx={{ borderColor: 'divider' }}>
                      {log.attempted_at ? new Date(log.attempted_at).toLocaleString() : '—'}
                    </TableCell>
                    <TableCell sx={{ borderColor: 'divider' }}>{log.ip_address || '—'}</TableCell>
                    <TableCell
                      sx={{
                        maxWidth: 240,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        borderColor: 'divider',
                      }}
                    >
                      {log.user_agent || '—'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Close</Button>
      </DialogActions>
    </Dialog>
  )
}

export default ActivityLog