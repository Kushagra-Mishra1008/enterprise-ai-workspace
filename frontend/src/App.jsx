import { useState, useEffect } from 'react'
import { Box, AppBar, Toolbar, Typography } from '@mui/material'
import { getToken } from './api.js'
import LoginScreen from './components/LoginScreen.jsx'
import DocumentSidebar from './components/DocumentSidebar.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import PdfViewer from './components/PdfViewer.jsx'

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken())
  const [selectedDocument, setSelectedDocument] = useState(null)

  useEffect(() => {
    setIsLoggedIn(!!getToken())
  }, [])

  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>

      {/* Top nav bar */}
      <AppBar
        position="static"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: '1px solid', borderColor: 'divider' }}
      >
        <Toolbar>
          <Typography variant="h2" sx={{ fontSize: '20px' }}>
            Enterprise AI Workspace
          </Typography>
        </Toolbar>
      </AppBar>

      {/* 3-pane workspace */}
      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>

        {/* Left: document sidebar */}
        <Box
          sx={{
            width: 280,
            flexShrink: 0,
            borderRight: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          }}
        >
          <DocumentSidebar
            selectedDocument={selectedDocument}
            onSelectDocument={setSelectedDocument}
          />
        </Box>

        {/* Center: chat */}
        <Box sx={{ flex: 1, overflow: 'hidden' }}>
          <ChatPanel selectedDocument={selectedDocument} />
        </Box>

        {/* Right: PDF viewer */}
        <Box
          sx={{
            width: '35%',
            flexShrink: 0,
            borderLeft: '1px solid',
            borderColor: 'divider',
            overflow: 'hidden',
          }}
        >
          <PdfViewer selectedDocument={selectedDocument} />
        </Box>

      </Box>
    </Box>
  )
}

export default App