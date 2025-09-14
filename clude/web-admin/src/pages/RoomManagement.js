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

const RoomManagement = () => {
  const [rooms, setRooms] = useState([]);
  const [floors, setFloors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    room_number: '',
    description: '',
    capacity: 0,
    room_type: 'classroom',
    floor_id: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [roomsRes, buildingsRes] = await Promise.all([
        api.get('/admin/rooms'),
        api.get('/admin/buildings')
      ]);
      setRooms(Array.isArray(roomsRes.data.rooms) ? roomsRes.data.rooms : []);
      
      // Fetch floors for each building
      const floorsData = [];
      const buildingsData = Array.isArray(buildingsRes.data.buildings) ? buildingsRes.data.buildings : [];
      for (const building of buildingsData) {
        try {
          const floorsRes = await api.get(`/buildings/${building.id}/floors`);
          floorsData.push(...floorsRes.data.floors.map(floor => ({ ...floor, building_name: building.name })));
        } catch (error) {
          console.error(`Error fetching floors for building ${building.id}:`, error);
        }
      }
      setFloors(floorsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingRoom) {
        await api.put(`/rooms/${editingRoom.id}`, formData);
      } else {
        await api.post('/rooms', formData);
      }
      fetchData();
      handleClose();
    } catch (error) {
      console.error('Error saving room:', error);
    }
  };

  const handleEdit = (room) => {
    setEditingRoom(room);
    setFormData({
      name: room.name || '',
      room_number: room.room_number || '',
      description: room.description || '',
      capacity: room.capacity || 0,
      room_type: room.room_type || 'classroom',
      floor_id: room.floor_id || ''
    });
    setOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this room?')) {
      try {
        await api.delete(`/rooms/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting room:', error);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setEditingRoom(null);
    setFormData({ 
      name: '', 
      room_number: '', 
      description: '', 
      capacity: 0, 
      room_type: 'classroom', 
      floor_id: '' 
    });
  };

  if (loading) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Room Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
        >
          Add Room
        </Button>
      </Box>

      <Card>
        <CardContent>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Room Number</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Capacity</TableCell>
                  <TableCell>Floor</TableCell>
                  <TableCell>Building</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {Array.isArray(rooms) && rooms.map((room) => {
                  const floor = Array.isArray(floors) && floors.find(f => f.id === room.floor_id);
                  return (
                    <TableRow key={room.id}>
                      <TableCell>{room.room_number}</TableCell>
                      <TableCell>{room.name}</TableCell>
                      <TableCell>{room.room_type}</TableCell>
                      <TableCell>{room.capacity}</TableCell>
                      <TableCell>{floor?.level_number || 'N/A'}</TableCell>
                      <TableCell>{floor?.building_name || 'N/A'}</TableCell>
                      <TableCell>
                        <IconButton onClick={() => handleEdit(room)}>
                          <Edit />
                        </IconButton>
                        <IconButton onClick={() => handleDelete(room.id)}>
                          <Delete />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingRoom ? 'Edit Room' : 'Add New Room'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Room Number"
              fullWidth
              variant="outlined"
              value={formData.room_number}
              onChange={(e) => setFormData({ ...formData, room_number: e.target.value })}
              required
            />
            <TextField
              margin="dense"
              label="Room Name"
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
              label="Capacity"
              type="number"
              fullWidth
              variant="outlined"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
            />
            <FormControl fullWidth margin="dense">
              <InputLabel>Room Type</InputLabel>
              <Select
                value={formData.room_type}
                onChange={(e) => setFormData({ ...formData, room_type: e.target.value })}
                required
              >
                <MenuItem value="classroom">Classroom</MenuItem>
                <MenuItem value="lecture_hall">Lecture Hall</MenuItem>
                <MenuItem value="laboratory">Laboratory</MenuItem>
                <MenuItem value="office">Office</MenuItem>
                <MenuItem value="library">Library</MenuItem>
                <MenuItem value="cafeteria">Cafeteria</MenuItem>
                <MenuItem value="other">Other</MenuItem>
              </Select>
            </FormControl>
            <FormControl fullWidth margin="dense">
              <InputLabel>Floor</InputLabel>
              <Select
                value={formData.floor_id}
                onChange={(e) => setFormData({ ...formData, floor_id: e.target.value })}
                required
              >
                {floors.map((floor) => (
                  <MenuItem key={floor.id} value={floor.id}>
                    {floor.building_name} - Floor {floor.level_number}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingRoom ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default RoomManagement;


