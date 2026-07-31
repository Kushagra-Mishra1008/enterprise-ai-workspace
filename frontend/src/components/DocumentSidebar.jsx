import { useState, useEffect, useRef } from 'react'
import {
  Box, Typography, Button, CircularProgress, IconButton,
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
    <Box sx={(theme) => ({ display: 'flex', flexDirection: 'column', height: '100%', ...theme.glass })}>

      {/* Header block */}
      <Box sx={{ p: 4, pb: 2 }}>
        <Typography variant="h3">Enterprise</Typography>
        <Typography variant="overline" color="text.secondary" sx={{ textTransform: 'none' }}>
          Document Intelligence
        </Typography>
      </Box>

      {/* Upload button */}
      <Box sx={{ px: 4, pb: 3 }}>
        <input
          type="file"
          accept="application/pdf"
          ref={fileInputRef}
          onChange={handleFileSelected}
          style={{ display: 'none' }}
        />
        <Button
          fullWidth
          disableElevation
          onClick={handleUploadClick}
          disabled={uploading}
          startIcon={uploading ? <CircularProgress size={16} sx={{ color: 'white' }} /> : <UploadFileIcon />}
          sx={(theme) => ({
            ...theme.gradients.primaryButton,
            color: '#fff',
            py: 1.5,
            borderRadius: 1,
            fontWeight: 700,
            letterSpacing: '0.08em',
            fontSize: '13px',
            '&:hover': { ...theme.gradients.primaryButton, filter: 'brightness(1.1)' },
          })}
        >
          {uploading ? 'Uploading...' : 'Upload Document'}
        </Button>
      </Box>

      {/* Document list */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 0.5, px: 2, pb: 4, overflowY: 'auto', flex: 1 }}>
        {loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
            <CircularProgress size={24} />
          </Box>
        )}

        {!loading && error && (
          <Typography variant="body2" color="error" sx={{ px: 2 }}>
            {error}
          </Typography>
        )}

        {!loading && !error && filteredDocuments.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ px: 2 }}>
            {searchQuery ? 'No documents match your search.' : 'No documents uploaded yet.'}
          </Typography>
        )}

        {!loading && filteredDocuments.map((doc) => {
          const isSelected = selectedDocument?.id === doc.id
          const isDeleting = deletingFilename === doc.filename
          return (
            <Box
              key={doc.id}
              onClick={() => onSelectDocument(doc)}
              sx={(theme) => ({
                p: 1.5,
                borderRadius: 1,
                cursor: 'pointer',
                bgcolor: isSelected ? 'primary.dark' : 'transparent',
                color: isSelected ? theme.palette.tones.onPrimaryContainer : theme.palette.text.secondary,
                transition: 'background-color 0.15s',
                '&:hover': {
                  bgcolor: isSelected ? 'primary.dark' : theme.palette.tones.surfaceContainer,
                },
                '&:hover .doc-actions': { opacity: 1 },
              })}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, minWidth: 0 }}>
                  <DescriptionIcon fontSize="small" sx={{ flexShrink: 0 }} />
                  <Typography
                    variant="body2"
                    sx={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
                  >
                    {doc.filename}
                  </Typography>
                </Box>
                <Box className="doc-actions" sx={{ display: 'flex', flexShrink: 0, opacity: isSelected ? 1 : 0, transition: 'opacity 0.15s' }}>
                  <IconButton
                    size="small"
                    onClick={(e) => handleRenameClick(e, doc)}
                    aria-label={`Rename ${doc.filename}`}
                    sx={{ color: 'inherit' }}
                  >
                    <EditIcon sx={{ fontSize: 16 }} />
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={(e) => handleDeleteClick(e, doc)}
                    disabled={isDeleting}
                    aria-label={`Delete ${doc.filename}`}
                    sx={{ color: 'inherit' }}
                  >
                    {isDeleting ? <CircularProgress size={14} sx={{ color: 'inherit' }} /> : <DeleteIcon sx={{ fontSize: 16 }} />}
                  </IconButton>
                </Box>
              </Box>
              <Typography variant="caption" sx={{ opacity: 0.6, ml: 4.5, fontSize: '10px' }}>
                {doc.uploaded_at ? new Date(doc.uploaded_at).toLocaleDateString() : ''}
              </Typography>
            </Box>
          )
        })}
      </Box>

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onClose={closeDeleteDialog}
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
      <Dialog
        open={!!renameTarget}
        onClose={closeRenameDialog}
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