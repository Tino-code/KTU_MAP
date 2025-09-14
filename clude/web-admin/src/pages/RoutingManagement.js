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
  Chip,
  Grid
} from '@mui/material';
import { Add, Edit, Delete, Route, Map } from '@mui/icons-material';
import api from '../services/api';

const RoutingManagement = () => {
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [editingNode, setEditingNode] = useState(null);
  const [formData, setFormData] = useState({
    type: 'intersection',
    name: '',
    description: '',
    latitude: '',
    longitude: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [nodesRes, edgesRes] = await Promise.all([
        api.get('/admin/outdoor-nodes'),
        api.get('/admin/outdoor-edges')
      ]);
      setNodes(Array.isArray(nodesRes.data.nodes) ? nodesRes.data.nodes : []);
      setEdges(Array.isArray(edgesRes.data.edges) ? edgesRes.data.edges : []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const nodeData = {
        ...formData,
        latitude: parseFloat(formData.latitude),
        longitude: parseFloat(formData.longitude)
      };
      
      if (editingNode) {
        await api.put(`/routing/nodes/${editingNode.id}`, nodeData);
      } else {
        await api.post('/routing/nodes', nodeData);
      }
      fetchData();
      handleClose();
    } catch (error) {
      console.error('Error saving node:', error);
    }
  };

  const handleEdit = (node) => {
    setEditingNode(node);
    setFormData({
      type: node.type || 'intersection',
      name: node.name || '',
      description: node.description || '',
      latitude: node.latitude?.toString() || '',
      longitude: node.longitude?.toString() || ''
    });
    setOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this node?')) {
      try {
        await api.delete(`/routing/nodes/${id}`);
        fetchData();
      } catch (error) {
        console.error('Error deleting node:', error);
      }
    }
  };

  const handleClose = () => {
    setOpen(false);
    setEditingNode(null);
    setFormData({ 
      type: 'intersection', 
      name: '', 
      description: '', 
      latitude: '', 
      longitude: '' 
    });
  };

  const getNodeTypeColor = (type) => {
    switch (type) {
      case 'intersection': return 'primary';
      case 'path': return 'secondary';
      case 'building_entry': return 'success';
      case 'landmark': return 'warning';
      default: return 'default';
    }
  };

  if (loading) return <Typography>Loading...</Typography>;

  return (
    <Box>
      <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
        <Typography variant="h4">Routing Management</Typography>
        <Button
          variant="contained"
          startIcon={<Add />}
          onClick={() => setOpen(true)}
        >
          Add Node
        </Button>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Route /> Outdoor Nodes
              </Typography>
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Name</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Location</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {Array.isArray(nodes) && nodes.map((node) => (
                      <TableRow key={node.id}>
                        <TableCell>{node.name || `Node ${node.id}`}</TableCell>
                        <TableCell>
                          <Chip 
                            label={node.type} 
                            color={getNodeTypeColor(node.type)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>
                          {node.latitude?.toFixed(4)}, {node.longitude?.toFixed(4)}
                        </TableCell>
                        <TableCell>
                          <IconButton onClick={() => handleEdit(node)}>
                            <Edit />
                          </IconButton>
                          <IconButton onClick={() => handleDelete(node.id)}>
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
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                <Map /> Routing Edges
              </Typography>
              <TableContainer component={Paper}>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>From Node</TableCell>
                      <TableCell>To Node</TableCell>
                      <TableCell>Distance</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {Array.isArray(edges) && edges.map((edge) => (
                      <TableRow key={edge.id}>
                        <TableCell>{edge.from_node_id}</TableCell>
                        <TableCell>{edge.to_node_id}</TableCell>
                        <TableCell>{edge.distance?.toFixed(2)}m</TableCell>
                        <TableCell>
                          <IconButton onClick={() => handleDelete(edge.id)}>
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
        </Grid>
      </Grid>

      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          {editingNode ? 'Edit Node' : 'Add New Node'}
        </DialogTitle>
        <form onSubmit={handleSubmit}>
          <DialogContent>
            <TextField
              autoFocus
              margin="dense"
              label="Node Name"
              fullWidth
              variant="outlined"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
            <TextField
              margin="dense"
              label="Description"
              fullWidth
              multiline
              rows={2}
              variant="outlined"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            <TextField
              margin="dense"
              label="Type"
              fullWidth
              select
              variant="outlined"
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              required
            >
              <option value="intersection">Intersection</option>
              <option value="path">Path</option>
              <option value="building_entry">Building Entry</option>
              <option value="landmark">Landmark</option>
            </TextField>
            <TextField
              margin="dense"
              label="Latitude"
              type="number"
              fullWidth
              variant="outlined"
              value={formData.latitude}
              onChange={(e) => setFormData({ ...formData, latitude: e.target.value })}
              required
              inputProps={{ step: "0.000001" }}
            />
            <TextField
              margin="dense"
              label="Longitude"
              type="number"
              fullWidth
              variant="outlined"
              value={formData.longitude}
              onChange={(e) => setFormData({ ...formData, longitude: e.target.value })}
              required
              inputProps={{ step: "0.000001" }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={handleClose}>Cancel</Button>
            <Button type="submit" variant="contained">
              {editingNode ? 'Update' : 'Create'}
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </Box>
  );
};

export default RoutingManagement;


