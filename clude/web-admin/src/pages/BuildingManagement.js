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
  Select,
  MenuItem,
  FormControl,
  InputLabel
} from '@mui/material';
import { Add, Edit, Delete } from '@mui/icons-material';
import api from '../services/api';

const BuildingManagement = () => {
  const [buildings, setBuildings] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    levels: 1,
    campus_id: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [buildingsRes, campusesRes] = await Promise.all([
        api.get('/admin/buildings'),
        api.get('/admin/campus')
      ]);
      setBuildings(Array.isArray(buildingsRes.data.buildings) ? buildingsRes.data.buildings : []);
      const campusesData = campusesRes.data.campuses || campusesRes.data;
      setCampuses(Array.isArray(campusesData) ? campusesData : []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingBuilding) {
        await api.put(`/buildings/${editingBuilding.id}`, formData);
      } else {
        await api.post('/buildings', formData);
      }
      fetchData();
      handleClose();
    } catch (error) {
      console.error('Error saving building:', error);
    }
  };

  const handleEdit = (building) => {
    setEditingBuilding(building);
    setFormData({
      name: building.name || '',
      description: building.description || '',
      levels: building.levels || 1,
      campus_id: building.campus_id || ''
    });
    setOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this building?')) {
      try {
        await api.delete(`/buildings/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting building:', error);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setEditingBuilding(null);
    setFormData({ name: '', description: '', levels: 1, campus_id: '' });
  };

  if (loading) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Building Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
        >
          Add Building
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Name</TableCell>
                  <TableCell>Description</TableCell>
                  <TableCell>Levels</TableCell>
                  <TableCell>Campus</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Array.isArray(buildings) && buildings.map((building) => (
                  <TableRow key={building.id}>
                    <TableCell>{building.name}</TableCell>
                    <TableCell>{building.description}</TableCell>
                    <TableCell>{building.levels}</TableCell>
                    <TableCell>
                      {(Array.isArray(campuses) && campuses.find(c => c.id === building.campus_id)?.name) || 'N/A'}
                    </TableCell>
                    <TableCell>
                      <IconButton onClick={() => handleEdit(building)}>
                        <Edit />
                      </IconButton>
                      <IconButton onClick={() => handleDelete(building.id)}>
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
          {editingBuilding ? 'Edit Building' : 'Add New Building'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Building Name"
              fullWidth
              variant="outlined"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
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
              label="Number of Levels"
              type="number"
              fullWidth
              variant="outlined"
              value={formData.levels}
              onChange={(e) => setFormData({ ...formData, levels: parseInt(e.target.value) })}
              required
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Campus</InputLabel>
              <Select
                value={formData.campus_id}
                onChange={(e) => setFormData({ ...formData, campus_id: e.target.value })}
                required
              >
                {campuses.map((campus) => (
                  <MenuItem key={campus.id} value={campus.id}>
                    {campus.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingBuilding ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default BuildingManagement;


