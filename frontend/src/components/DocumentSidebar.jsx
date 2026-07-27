import { useState, useEffect, useRef } from 'react'
import {
  Box, Typography, Button, Card, CardActionArea, Stack, CircularProgress, IconButton,
  Dialog, DialogTitle, DialogContent, DialogContentText, DialogActions, TextField,
} from '@mui/material'
import UploadFileIcon from '@mui/icons-material/UploadFile'
import DescriptionIcon from '@mui/icons-material/Description'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'
import { apiRequest } from '../api.js'

function DocumentSidebar({ selectedDocument, onSelectDocument, searchQuery = '' }) {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deletingFilename, setDeletingFilename] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [renameTarget, setRenameTarget] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [renameError, setRenameError] = useState('')
  const [renaming, setRenaming] = useState(false)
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
    e.stopPropagation()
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
    setDeleteTarget(null)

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

  function handleRenameClick(e, doc) {
    e.stopPropagation()
    setRenameTarget(doc)
    setRenameValue(doc.filename)
    setRenameError('')
  }

  function closeRenameDialog() {
    setRenameTarget(null)
    setRenameValue('')
    setRenameError('')
  }

  async function confirmRename() {
    const doc = renameTarget
    if (!doc) return

    const trimmed = renameValue.trim()
    if (!trimmed) {
      setRenameError('Filename cannot be empty.')
      return
    }
    if (!trimmed.endsWith('.pdf')) {
      setRenameError('Filename must end with .pdf')
      return
    }

    setRenaming(true)
    setRenameError('')

    try {
      const data = await apiRequest(`/documents/${encodeURIComponent(doc.filename)}/rename`, {
        method: 'PATCH',
        body: JSON.stringify({ new_filename: trimmed }),
      })

      if (selectedDocument?.id === doc.id) {
        onSelectDocument(data.document)
      }

      setRenameTarget(null)
      setRenameValue('')
      await loadDocuments()
    } catch (err) {
      setRenameError(err.message)
    } finally {
      setRenaming(false)
    }
  }

  const filteredDocuments = documents.filter((doc) =>
    doc.filename.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )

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

        {!loading && !error && filteredDocuments.length === 0 && (
          <Typography variant="body2" color="text.secondary">
            {searchQuery ? 'No documents match your search.' : 'No documents uploaded yet.'}
          </Typography>
        )}

        {!loading && filteredDocuments.map((doc) => {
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
                sx={{ p: 3, display: 'flex', alignItems: 'flex-start', gap: 2, pr: 10 }}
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

              <Box sx={{ position: 'absolute', top: 4, right: 4, display: 'flex' }}>
                <IconButton
                  size="small"
                  onClick={(e) => handleRenameClick(e, doc)}
                  aria-label={`Rename ${doc.filename}`}
                >
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton
                  size="small"
                  onClick={(e) => handleDeleteClick(e, doc)}
                  disabled={isDeleting}
                  aria-label={`Delete ${doc.filename}`}
                >
                  {isDeleting ? <CircularProgress size={16} /> : <DeleteIcon fontSize="small" />}
                </IconButton>
              </Box>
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

      {/* Rename dialog */}
      <Dialog open={!!renameTarget} onClose={closeRenameDialog}>
        <DialogTitle>Rename document</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            margin="dense"
            label="Filename"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            error={!!renameError}
            helperText={renameError || ' '}
            disabled={renaming}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={closeRenameDialog} disabled={renaming}>Cancel</Button>
          <Button onClick={confirmRename} variant="contained" disabled={renaming}>
            {renaming ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

    </Box>
  )
}

export default DocumentSidebar