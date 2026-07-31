import { useState } from 'react'
import {
  Toolbar, Typography, TextField, InputAdornment, IconButton,
  Avatar, Menu, MenuItem, ListItemIcon, ListItemText, Divider,
} from '@mui/material'
import SearchIcon from '@mui/icons-material/Search'
import PersonIcon from '@mui/icons-material/Person'
import HistoryIcon from '@mui/icons-material/History'
import LogoutIcon from '@mui/icons-material/Logout'
import { clearToken } from '../api.js'

function TopBar({ onLogout, onOpenActivityLog, searchQuery, onSearchChange }) {
  const [anchorEl, setAnchorEl] = useState(null)
  const open = Boolean(anchorEl)

  function handleAvatarClick(e) {
    setAnchorEl(e.currentTarget)
  }

  function handleClose() {
    setAnchorEl(null)
  }

  function handleLogout() {
    handleClose()
    clearToken()
    onLogout()
  }

  return (
    <Toolbar
      sx={(theme) => ({
        borderBottom: '1px solid',
        borderColor: 'divider',
        ...theme.glass,
        gap: 3,
        height: 64,
      })}
    >
      <Typography variant="h2" sx={{ fontWeight: 700 }}>
        Enterprise Workspace
      </Typography>

      <TextField
        placeholder="Search documents"
        size="small"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        sx={{
          ml: 'auto',
          width: 320,
          '& .MuiOutlinedInput-root': {
            bgcolor: (theme) => theme.palette.tones.surfaceContainerHigh,
            borderRadius: '8px',
          },
          '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
        }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} />
              </InputAdornment>
            ),
          },
        }}
      />

      <IconButton onClick={handleAvatarClick} sx={{ ml: 1 }}>
        <Avatar sx={{ width: 32, height: 32, bgcolor: 'primary.dark', color: (theme) => theme.palette.tones.onPrimaryContainer, fontSize: 14 }}>
          <PersonIcon fontSize="small" />
        </Avatar>
      </IconButton>

      <Menu anchorEl={anchorEl} open={open} onClose={handleClose}>
        <MenuItem disabled sx={{ opacity: '1 !important' }}>
          <Typography variant="overline" color="text.secondary">
            Signed in
          </Typography>
        </MenuItem>
        <MenuItem onClick={handleClose}>
          <ListItemIcon>
            <PersonIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Profile</ListItemText>
        </MenuItem>
        <MenuItem onClick={() => { handleClose(); onOpenActivityLog?.() }}>
          <ListItemIcon>
            <HistoryIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText>Activity log</ListItemText>
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <LogoutIcon fontSize="small" color="error" />
          </ListItemIcon>
          <ListItemText>Log out</ListItemText>
        </MenuItem>
      </Menu>
    </Toolbar>
  )
}

export default TopBar