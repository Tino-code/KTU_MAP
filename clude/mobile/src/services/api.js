import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Base API configuration
const resolveDevApiBaseUrl = () => {
  const envUrl = process.env.EXPO_PUBLIC_API_URL || Constants.expoConfig?.extra?.apiUrl;
  if (envUrl) return envUrl;

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest?.hostUri || '';
  let host = hostUri.split(':')[0];
  if (!host || host === 'undefined') host = 'localhost';
  if (Platform.OS === 'android' && (host === 'localhost' || host === '127.0.0.1')) {
    host = '10.0.2.2';
  }
  return `http://${host}:3000/api`;
};

const API_BASE_URL = __DEV__
  ? resolveDevApiBaseUrl()
  : (process.env.EXPO_PUBLIC_API_URL || 'https://your-production-api.com/api');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      console.error('Error getting auth token:', error);
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle token expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const token = await AsyncStorage.getItem('auth_token');
        if (token) {
          const response = await api.post('/auth/refresh', { token });
          const { token: newToken } = response.data;
          
          await AsyncStorage.setItem('auth_token', newToken);
          api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
          
          // Retry original request
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        await AsyncStorage.removeItem('auth_token');
        await AsyncStorage.removeItem('user_data');
        // You might want to dispatch a logout action here
      }
    }

    return Promise.reject(error);
  }
);

// API service functions
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (email, password, name) => api.post('/auth/register', { email, password, name }),
  refresh: (token) => api.post('/auth/refresh', { token }),
  getProfile: () => api.get('/auth/me'),
};

export const campusService = {
  getCampus: (id) => api.get(`/campus/${id}`),
  getCampusBounds: (id) => api.get(`/campus/${id}/bounds`),
  getBuildings: (campusId) => api.get(`/campus/${campusId}/buildings`),
  getOutdoorNodes: (campusId) => api.get(`/campus/${campusId}/outdoor-nodes`),
  getOutdoorEdges: (campusId) => api.get(`/campus/${campusId}/outdoor-edges`),
  getPanoramas: (campusId, params) => api.get(`/campus/${campusId}/panoramas`, { params }),
};

export const buildingService = {
  getAll: (params) => api.get('/buildings', { params }),
  getById: (id) => api.get(`/buildings/${id}`),
  getFloors: (id) => api.get(`/buildings/${id}/floors`),
  getRooms: (id, floorId) => api.get(`/buildings/${id}/rooms`, { 
    params: floorId ? { floor_id: floorId } : {} 
  }),
  getPanoramas: (id) => api.get(`/buildings/${id}/panoramas`),
  search: (query, campusId) => api.get('/buildings/search', { 
    params: { q: query, campus_id: campusId } 
  }),
};

export const routingService = {
  outdoor: (from, to, mode) => api.post('/routing/outdoor', { from, to, mode }),
  multimodal: (from, to) => api.post('/routing/multimodal', { from, to }),
  getNearbyNodes: (lat, lon, radius) => api.get('/routing/nodes/near', {
    params: { lat, lon, radius }
  }),
};

export const mediaService = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('media', {
      uri: file.uri,
      type: file.type,
      name: file.name,
    });
    
    return api.post('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  createPanorama: (data) => api.post('/media/panorama', data),
  getPanoramas: (params) => api.get('/media/panoramas', { params }),
  getNearbyPanoramas: (lat, lon, radius) => api.get('/media/panoramas/near', {
    params: { lat, lon, radius }
  }),
  getPanorama: (id) => api.get(`/media/panorama/${id}`),
  updatePanorama: (id, data) => api.put(`/media/panorama/${id}`, data),
  deletePanorama: (id) => api.delete(`/media/panorama/${id}`),
};

export default api;


