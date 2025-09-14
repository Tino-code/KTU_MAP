import React, { useState, useEffect } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Box,
  Chip
} from '@mui/material';
import { Add, Edit, Delete, Photo, VideoLibrary, Panorama } from '@mui/icons-material';
import api from '../services/api';

const MediaManagement = () => {
  const [media, setMedia] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    media_type: 'panorama',
    location_id: '',
    file_url: ''
  });

  useEffect(() => {
    fetchMedia();
  }, []);

  const fetchMedia = async () => {
    try {
      const response = await api.get('/admin/media');
      setMedia(Array.isArray(response.data.media) ? response.data.media : []);
    } catch (error) {
      console.error('Error fetching media:', error);
      setMedia([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingMedia) {
        await api.put(`/media/${editingMedia.id}`, formData);
      } else {
        await api.post('/media', formData);
      }
      fetchMedia();
      handleClose();
    } catch (error) {
      console.error('Error saving media:', error);
    }
  };

  const handleEdit = (mediaItem) => {
    setEditingMedia(mediaItem);
    setFormData({
      title: mediaItem.title || '',
      description: mediaItem.description || '',
      media_type: mediaItem.media_type || 'panorama',
      location_id: mediaItem.location_id || '',
      file_url: mediaItem.file_url || ''
    });
    setOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this media item?')) {
      try {
        await api.delete(`/media/${id}`);
        fetchMedia();
      } catch (error) {
        console.error('Error deleting media:', error);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setEditingMedia(null);
    setFormData({ 
      title: '', 
      description: '', 
      media_type: 'panorama', 
      location_id: '', 
      file_url: '' 
    });
  };

  const getMediaTypeIcon = (type) => {
    switch (type) {
      case 'panorama': return <Panorama />;
      case 'photo': return <Photo />;
      case 'video': return <VideoLibrary />;
      default: return <Photo />;
    }
  };

  const getMediaTypeColor = (type) => {
    switch (type) {
      case 'panorama': return 'primary';
      case 'photo': return 'secondary';
      case 'video': return 'success';
      default: return 'default';
    }
  };

  if (loading) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Media Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
        >
          Add Media
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Preview</TableCell>
                  <TableCell>Title</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Array.isArray(media) && media.map((mediaItem) => (
                  <TableRow key={mediaItem.id}>
                    <TableCell>
                      {mediaItem.file_url ? (
                        <img 
                          src={mediaItem.file_url} 
                          alt={mediaItem.title}
                          style={{ width: 50, height: 50, objectFit: 'cover', borderRadius: 4 }}
                        />
                      ) : (
                        <Box 
                          sx={{ 
                            width: 50, 
                            height: 50, 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center',
                            backgroundColor: 'grey.200',
                            borderRadius: 1
                          }}
                        >
                          {getMediaTypeIcon(mediaItem.media_type)}
                        </Box>
                      )}
                    </TableCell>
                    <TableCell>{mediaItem.title}</TableCell>
                    <TableCell>
                      <Chip 
                        icon={getMediaTypeIcon(mediaItem.media_type)}
                        label={mediaItem.media_type} 
                        color={getMediaTypeColor(mediaItem.media_type)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>{mediaItem.description}</TableCell>
                    <TableCell>{mediaItem.location_id || 'N/A'}</TableCell>
                    <TableCell>
                      <IconButton onClick={() => handleEdit(mediaItem)}>
                        <Edit />
                      </IconButton>
                      <IconButton onClick={() => handleDelete(mediaItem.id)}>
                        <Delete />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingMedia ? 'Edit Media' : 'Add New Media'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Title"
              fullWidth
              variant="outlined"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
            <TextField
              margin="dense"
              label="Description"
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            <TextField
              margin="dense"
              label="Media Type"
              fullWidth
              select
              variant="outlined"
              value={formData.media_type}
              onChange={(e) => setFormData({ ...formData, media_type: e.target.value })}
              required
            >
              <option value="panorama">360° Panorama</option>
              <option value="photo">Photo</option>
              <option value="video">Video</option>
            </TextField>
            <TextField
              margin="dense"
              label="Location ID"
              fullWidth
              variant="outlined"
              value={formData.location_id}
              onChange={(e) => setFormData({ ...formData, location_id: e.target.value })}
            />
            <TextField
              margin="dense"
              label="File URL"
              fullWidth
              variant="outlined"
              value={formData.file_url}
              onChange={(e) => setFormData({ ...formData, file_url: e.target.value })}
              required
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingMedia ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default MediaManagement;


