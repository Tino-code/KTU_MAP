import React, { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardContent,
  Typography,
  Button,
  TextField,
  Box,
  Grid,
  Switch,
  FormControlLabel,
  Alert,
  Snackbar
} from '@mui/material';
import { Save, Settings as SettingsIcon } from '@mui/icons-material';
import api from '../services/api';

const Settings = () => {
  const [settings, setSettings] = useState({
    site_name: 'KTU Campus Map',
    site_description: 'Interactive campus mapping and navigation system',
    maintenance_mode: false,
    allow_registration: true,
    max_file_size: 10,
    api_rate_limit: 1000,
    email_notifications: true,
    push_notifications: true
  });
  const [loading, setLoading] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const fetchSettings = useCallback(async () => {
    try {
      const response = await api.get('/settings');
      setSettings({ ...settings, ...response.data });
    } catch (error) {
      console.error('Error fetching settings:', error);
    }
  }, [settings]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.put('/settings', settings);
      setSnackbar({
        open: true,
        message: 'Settings saved successfully!',
        severity: 'success'
      });
    } catch (error) {
      console.error('Error saving settings:', error);
      setSnackbar({
        open: true,
        message: 'Error saving settings',
        severity: 'error'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleCloseSnackbar = () => {
    setSnackbar(prev => ({ ...prev, open: false }));
  };

  return (
    <Box>
      <Box display="flex" alignItems="center" mb={3}>
        <SettingsIcon sx={{ mr: 2 }} />
        <Typography variant="h4">System Settings</Typography>
      </Box>

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                General Settings
              </Typography>
              <TextField
                fullWidth
                label="Site Name"
                value={settings.site_name}
                onChange={(e) => handleChange('site_name', e.target.value)}
                margin="normal"
              />
              <TextField
                fullWidth
                label="Site Description"
                multiline
                rows={3}
                value={settings.site_description}
                onChange={(e) => handleChange('site_description', e.target.value)}
                margin="normal"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.maintenance_mode}
                    onChange={(e) => handleChange('maintenance_mode', e.target.checked)}
                  />
                }
                label="Maintenance Mode"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.allow_registration}
                    onChange={(e) => handleChange('allow_registration', e.target.checked)}
                  />
                }
                label="Allow User Registration"
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                API Settings
              </Typography>
              <TextField
                fullWidth
                label="Max File Size (MB)"
                type="number"
                value={settings.max_file_size}
                onChange={(e) => handleChange('max_file_size', parseInt(e.target.value))}
                margin="normal"
              />
              <TextField
                fullWidth
                label="API Rate Limit (requests/hour)"
                type="number"
                value={settings.api_rate_limit}
                onChange={(e) => handleChange('api_rate_limit', parseInt(e.target.value))}
                margin="normal"
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Notification Settings
              </Typography>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.email_notifications}
                    onChange={(e) => handleChange('email_notifications', e.target.checked)}
                  />
                }
                label="Email Notifications"
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.push_notifications}
                    onChange={(e) => handleChange('push_notifications', e.target.checked)}
                  />
                }
                label="Push Notifications"
              />
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                System Information
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Version:</strong> 1.0.0
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Database:</strong> PostgreSQL with PostGIS
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Backend:</strong> Node.js/Express
              </Typography>
              <Typography variant="body2" color="text.secondary">
                <strong>Frontend:</strong> React
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Box mt={3} display="flex" justifyContent="flex-end">
        <Button
          variant="contained"
          startIcon={<Save />}
          onClick={handleSave}
          disabled={loading}
          size="large"
        >
          {loading ? 'Saving...' : 'Save Settings'}
        </Button>
      </Box>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={handleCloseSnackbar}
      >
        <Alert 
          onClose={handleCloseSnackbar} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  );
};

export default Settings;



