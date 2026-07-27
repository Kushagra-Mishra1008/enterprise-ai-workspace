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
import ActivityLog from './components/ActivityLog.jsx'
import WorkflowTab from './components/WorkflowTab.jsx'

const TABS = ['Chat', 'Summary', 'Translate', 'SOP', 'Workflow', 'Source']

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(!!getToken())
  const [selectedDocument, setSelectedDocument] = useState(null)
  const [activeTab, setActiveTab] = useState('Chat')
  const [searchQuery, setSearchQuery] = useState('')
  const [activityLogOpen, setActivityLogOpen] = useState(false)

  useEffect(() => {
    setIsLoggedIn(!!getToken())
  }, [])

  useEffect(() => {
    setActiveTab('Chat')
  }, [selectedDocument?.id])

  function handleLogout() {
    setIsLoggedIn(false)
    setSelectedDocument(null)
    setActiveTab('Chat')
    setSearchQuery('')
  }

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

    return (
      <>
        <Box sx={{ display: activeTab === 'Chat' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <ChatPanel selectedDocument={selectedDocument} />
        </Box>
        <Box sx={{ display: activeTab === 'Summary' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <SummaryTab selectedDocument={selectedDocument} />
        </Box>
        <Box sx={{ display: activeTab === 'Translate' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <TranslateTab selectedDocument={selectedDocument} />
        </Box>
        <Box sx={{ display: activeTab === 'SOP' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <SopTab selectedDocument={selectedDocument} />
        </Box>
        <Box sx={{ display: activeTab === 'Workflow' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <WorkflowTab selectedDocument={selectedDocument} />
        </Box>
        <Box sx={{ display: activeTab === 'Source' ? 'flex' : 'none', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <PdfViewer selectedDocument={selectedDocument} />
        </Box>
      </>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <TopBar
        onLogout={handleLogout}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenActivityLog={() => setActivityLogOpen(true)}
      />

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
            searchQuery={searchQuery}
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

      <ActivityLog open={activityLogOpen} onClose={() => setActivityLogOpen(false)} />
    </Box>
  )
}

export default App