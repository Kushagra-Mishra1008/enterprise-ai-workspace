import { useState, useEffect, useRef } from 'react'
import {
  Box, Typography, Button, Card, CardActionArea, Stack, CircularProgress, IconButton,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions,
} from '@mui/material'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import DescriptionIcon from '@mui/icons-material/Description'
import DeleteIcon from '@mui/icons-material/Delete'
import { apiRequest } from '../api.js'

function DocumentSidebar({ selectedDocument, onSelectDocument }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingFilename, setDeletingFilename] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null) // doc pending confirmation
  const [error, setError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    loadDocuments()
  }, [])

  async function loadDocuments() {
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/documents/list')
      setDocuments(data.documents || [])
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  function handleUploadClick() {
    fileInputRef.current?.click()
  }

  async function handleFileSelected(e) {
    const file = e.target.files[0]
    if (!file) return

    setUploading(true)
    setError('')

    const formData = new FormData()
    formData.append('file', file)

    try {
      await apiRequest('/documents/upload', {
        method: 'POST',
        body: formData,
      })
      await loadDocuments()
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  function handleDeleteClick(e, doc) {
    e.stopPropagation() // don't trigger card selection
    setDeleteTarget(doc)
  }

  function closeDeleteDialog() {
    setDeleteTarget(null)
  }

  async function confirmDelete() {
    const doc = deleteTarget
    if (!doc) return

    setDeletingFilename(doc.filename)
    setError('')
    setDeleteTarget(null) // close dialog immediately, spinner shows on the card

    try {
      await apiRequest(`/documents/${encodeURIComponent(doc.filename)}`, {
        method: 'DELETE',
      })

      if (selectedDocument?.id === doc.id) {
        onSelectDocument(null)
      }

      await loadDocuments()
    } catch (err) {
      setError(err.message)
    } finally {
      setDeletingFilename(null)
    }
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* Header block */}
      <Box sx={{ p: 4, borderBottom: '1px solid', borderColor: 'divider' }}>
        <Typography variant="h2" sx={{ fontSize: '18px' }}>
          Enterprise
        </Typography>
        <Typography variant="overline" color="text.secondary">
          Document Intelligence
        </Typography>
      </Box>

      {/* Upload button */}
      <Box sx={{ p: 4 }}>
        <input
          type="file"
          accept="application/pdf"
          ref={fileInputRef}
          onChange={handleFileSelected}
          style={{ display: 'none' }}
        />
        <Button
          fullWidth
          variant="contained"
          color="primary"
          startIcon={uploading ? <CircularProgress size={16} color="inherit" /> : <UploadFileIcon />}
          onClick={handleUploadClick}
          disabled={uploading}
          sx={{ borderRadius: 1 }}
        >
          {uploading ? 'Uploading...' : 'Upload Document'}
        </Button>
      </Box>

      {/* Document card list */}
      <Stack spacing={2} sx={{ px: 4, pb: 4, overflowY: 'auto' }}>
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

        {!loading && !error && documents.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            No documents uploaded yet.
          </Typography>
        )}

        {!loading && documents.map((doc) => {
          const isSelected = selectedDocument?.id === doc.id
          const isDeleting = deletingFilename === doc.filename
          return (
            <Card
              key={doc.id}
              variant="outlined"
              sx={{
                borderRadius: 1,
                borderColor: isSelected ? 'info.main' : 'divider',
                borderWidth: isSelected ? 2 : 1,
                bgcolor: isSelected ? 'background.default' : 'background.paper',
                position: 'relative',
              }}
            >
              <CardActionArea
                onClick={() => onSelectDocument(doc)}
                sx={{ p: 3, display: 'flex', alignItems: 'flex-start', gap: 2, pr: 6 }}
              >
                <DescriptionIcon fontSize="small" color="action" sx={{ mt: 0.5 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="body1"
                    sx={{
                      fontWeight: 500,
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {doc.filename}
                  </Typography>
                  <Typography variant="overline" color="text.secondary">
                    {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : ''}
                  </Typography>
                </Box>
              </CardActionArea>

              <IconButton
                size="small"
                onClick={(e) => handleDeleteClick(e, doc)}
                disabled={isDeleting}
                sx={{ position: 'absolute', top: 8, right: 8 }}
                aria-label={`Delete ${doc.filename}`}
              >
                {isDeleting ? <CircularProgress size={16} /> : <DeleteIcon fontSize="small" />}
              </IconButton>
            </Card>
          )
        })}
      </Stack>

      {/* Delete confirmation dialog */}
      <Dialog open={!!deleteTarget} onClose={closeDeleteDialog}>
        <DialogTitle>Delete document?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Are you sure you want to delete <strong>{deleteTarget?.filename}</strong>? This action can't be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={closeDeleteDialog}>Cancel</Button>
          <Button onClick={confirmDelete} color="error" variant="contained">
            Delete
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  )
}

export default DocumentSidebar