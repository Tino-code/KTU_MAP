import React from 'react';
import {
  Grid,
  Paper,
  Typography,
  Box,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemIcon,
  Chip,
  IconButton,
} from '@mui/material';
import {
  School,
  Business,
  MeetingRoom,
  Route,
  PhotoLibrary,
  People,
  TrendingUp,
  Notifications,
} from '@mui/icons-material';
import { useQuery } from 'react-query';
import { adminService } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#2E7D32', '#FF5722', '#2196F3', '#FF9800', '#9C27B0', '#F44336'];

export default function Dashboard() {
  const { data: stats, isLoading } = useQuery('dashboard-stats', adminService.getStats);

  const recentActivities = [
    { id: 1, action: 'New building added', target: 'Engineering Block', time: '2 hours ago', type: 'building' },
    { id: 2, action: 'Panorama uploaded', target: 'Library Reading Hall', time: '4 hours ago', type: 'media' },
    { id: 3, action: 'Route updated', target: 'Main Campus Path', time: '6 hours ago', type: 'routing' },
    { id: 4, action: 'User registered', target: 'john.doe@ktu.edu.gh', time: '1 day ago', type: 'user' },
    { id: 5, action: 'Room added', target: 'Computer Lab E301', time: '2 days ago', type: 'room' },
  ];

  const chartData = [
    { name: 'Jan', users: 120, routes: 45 },
    { name: 'Feb', users: 190, routes: 67 },
    { name: 'Mar', users: 300, routes: 89 },
    { name: 'Apr', users: 280, routes: 78 },
    { name: 'May', users: 189, routes: 56 },
    { name: 'Jun', users: 239, routes: 67 },
  ];

  const pieData = [
    { name: 'Buildings', value: stats?.building_count || 0 },
    { name: 'Rooms', value: stats?.room_count || 0 },
    { name: 'Panoramas', value: stats?.panorama_count || 0 },
    { name: 'Users', value: stats?.user_count || 0 },
  ];

  const getActivityIcon = (type) => {
    switch (type) {
      case 'building': return <Business />;
      case 'media': return <PhotoLibrary />;
      case 'routing': return <Route />;
      case 'user': return <People />;
      case 'room': return <MeetingRoom />;
      default: return <Notifications />;
    }
  };

  const getActivityColor = (type) => {
    switch (type) {
      case 'building': return 'primary';
      case 'media': return 'secondary';
      case 'routing': return 'info';
      case 'user': return 'success';
      case 'room': return 'warning';
      default: return 'default';
    }
  };

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <Box>
      <Typography variant="h4" gutterBottom>
        Dashboard
      </Typography>
      <Typography variant="subtitle1" color="text.secondary" gutterBottom>
        Welcome to the KTU Campus Map Admin Dashboard
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <School sx={{ fontSize: 40, color: 'primary.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.campus_count || 0}</Typography>
                  <Typography color="text.secondary">Campus</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Business sx={{ fontSize: 40, color: 'secondary.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.building_count || 0}</Typography>
                  <Typography color="text.secondary">Buildings</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <MeetingRoom sx={{ fontSize: 40, color: 'info.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.room_count || 0}</Typography>
                  <Typography color="text.secondary">Rooms</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <People sx={{ fontSize: 40, color: 'success.main', mr: 2 }} />
                <Box>
                  <Typography variant="h4">{stats?.user_count || 0}</Typography>
                  <Typography color="text.secondary">Users</Typography>
                </Box>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Grid container spacing={3}>
        {/* Usage Chart */}
        <Grid item xs={12} md={8}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Usage Statistics
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="users" stroke="#2E7D32" strokeWidth={2} />
                <Line type="monotone" dataKey="routes" stroke="#FF5722" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Data Distribution */}
        <Grid item xs={12} md={4}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Data Distribution
            </Typography>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Paper>
        </Grid>

        {/* Recent Activities */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
              <Typography variant="h6">
                Recent Activities
              </Typography>
              <IconButton size="small">
                <TrendingUp />
              </IconButton>
            </Box>
            <List>
              {recentActivities.map((activity) => (
                <ListItem key={activity.id} divider>
                  <ListItemIcon>
                    {getActivityIcon(activity.type)}
                  </ListItemIcon>
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="body1" component="div">
                      {activity.action}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" component="div">
                      {activity.target}
                    </Typography>
                    <Chip
                      label={activity.time}
                      size="small"
                      color={getActivityColor(activity.type)}
                      sx={{ mt: 0.5 }}
                    />
                  </Box>
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* Quick Actions */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 2 }}>
            <Typography variant="h6" gutterBottom>
              Quick Actions
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <Card sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Business sx={{ fontSize: 40, color: 'primary.main', mb: 1 }} />
                    <Typography variant="subtitle2">Add Building</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <PhotoLibrary sx={{ fontSize: 40, color: 'secondary.main', mb: 1 }} />
                    <Typography variant="subtitle2">Upload Media</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <Route sx={{ fontSize: 40, color: 'info.main', mb: 1 }} />
                    <Typography variant="subtitle2">Edit Routes</Typography>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={6}>
                <Card sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' } }}>
                  <CardContent sx={{ textAlign: 'center' }}>
                    <People sx={{ fontSize: 40, color: 'success.main', mb: 1 }} />
                    <Typography variant="subtitle2">Manage Users</Typography>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
}






