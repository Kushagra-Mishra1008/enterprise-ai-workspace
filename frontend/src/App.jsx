import { useState, useEffect } from 'react'
import { Box, Typography } from '@mui/material'
import { getToken } from './api.js'
import LoginScreen from './components/LoginScreen.jsx'
import TopBar from './components/TopBar.jsx'
import DocumentSidebar from './components/DocumentSidebar.jsx'
import WorkspaceTabs from './components/WorkspaceTabs.jsx'
import ChatPanel from './components/ChatPanel.jsx'
import SummaryTab from './components/SummaryTab.jsx'
import TranslateTab from './components/TranslateTab.jsx'
import SopTab from './components/SopTab.jsx'
import PdfViewer from './components/PdfViewer.jsx'

const TABS = ['Chat', 'Summary', 'Translate', 'SOP', 'Source']

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken())
  const [selectedDocument, setSelectedDocument] = useState(null)
  const [activeTab, setActiveTab] = useState('Chat')

  useEffect(() => {
    setIsLoggedIn(!!getToken())
  }, [])

  // Reset back to the Chat tab whenever the selected document changes
  useEffect(() => {
    setActiveTab('Chat')
  }, [selectedDocument?.id])

  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />
  }

  function renderTabContent() {
    if (!selectedDocument) {
      return (
        <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Typography color="text.secondary">
            Select a document from the sidebar to get started.
          </Typography>
        </Box>
      )
    }

    switch (activeTab) {
      case 'Chat':
        return <ChatPanel selectedDocument={selectedDocument} />
      case 'Summary':
        return <SummaryTab selectedDocument={selectedDocument} />
      case 'Translate':
        return <TranslateTab selectedDocument={selectedDocument} />
      case 'SOP':
        return <SopTab selectedDocument={selectedDocument} />
      case 'Source':
        return <PdfViewer selectedDocument={selectedDocument} />
      default:
        return null
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar onLogout={() => setIsLoggedIn(false)} />

      <Box sx={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        <Box
          sx={{
            width: 256,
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

        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <WorkspaceTabs
            tabs={TABS}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            disabled={!selectedDocument}
          />
          {renderTabContent()}
        </Box>
      </Box>
    </Box>
  )
}

export default App