import axios from 'axios';

// Base API configuration
const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api';

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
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
        const token = localStorage.getItem('auth_token');
        if (token) {
          const response = await api.post('/auth/refresh', { token });
          const { token: newToken } = response.data;
          
          localStorage.setItem('auth_token', newToken);
          api.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
          
          // Retry original request
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, redirect to login
        localStorage.removeItem('auth_token');
        localStorage.removeItem('user_data');
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// API service functions
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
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
  getAll: () => api.get('/admin/campus'),
  create: (data) => api.post('/admin/campus', data),
  update: (id, data) => api.put(`/admin/campus/${id}`, data),
  delete: (id) => api.delete(`/admin/campus/${id}`),
};

export const buildingService = {
  getAll: (params) => api.get('/admin/buildings', { params }),
  getById: (id) => api.get(`/buildings/${id}`),
  getFloors: (id) => api.get(`/buildings/${id}/floors`),
  getRooms: (id, floorId) => api.get(`/buildings/${id}/rooms`, { 
    params: floorId ? { floor_id: floorId } : {} 
  }),
  getPanoramas: (id) => api.get(`/buildings/${id}/panoramas`),
  search: (query, campusId) => api.get('/buildings/search', { 
    params: { q: query, campus_id: campusId } 
  }),
  create: (data) => api.post('/admin/buildings', data),
  update: (id, data) => api.put(`/admin/buildings/${id}`, data),
  delete: (id) => api.delete(`/admin/buildings/${id}`),
};

export const roomService = {
  getAll: () => api.get('/admin/rooms'),
  create: (data) => api.post('/admin/rooms', data),
  update: (id, data) => api.put(`/admin/rooms/${id}`, data),
  delete: (id) => api.delete(`/admin/rooms/${id}`),
};

export const floorService = {
  create: (data) => api.post('/admin/floors', data),
  update: (id, data) => api.put(`/admin/floors/${id}`, data),
  delete: (id) => api.delete(`/admin/floors/${id}`),
};

export const routingService = {
  outdoor: (from, to, mode) => api.post('/routing/outdoor', { from, to, mode }),
  multimodal: (from, to) => api.post('/routing/multimodal', { from, to }),
  getNearbyNodes: (lat, lon, radius) => api.get('/routing/nodes/near', {
    params: { lat, lon, radius }
  }),
  getNodes: () => api.get('/admin/outdoor-nodes'),
  getEdges: () => api.get('/admin/outdoor-edges'),
  createNode: (data) => api.post('/admin/outdoor-nodes', data),
  createEdge: (data) => api.post('/admin/outdoor-edges', data),
  deleteNode: (id) => api.delete(`/admin/outdoor-nodes/${id}`),
  deleteEdge: (id) => api.delete(`/admin/outdoor-edges/${id}`),
};

export const mediaService = {
  upload: (file) => {
    const formData = new FormData();
    formData.append('media', file);
    
    return api.post('/media/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  getAll: () => api.get('/admin/media'),
  create: (data) => api.post('/admin/media', data),
  update: (id, data) => api.put(`/admin/media/${id}`, data),
  delete: (id) => api.delete(`/admin/media/${id}`),
  createPanorama: (data) => api.post('/media/panorama', data),
  getPanoramas: (params) => api.get('/media/panoramas', { params }),
  getNearbyPanoramas: (lat, lon, radius) => api.get('/media/panoramas/near', {
    params: { lat, lon, radius }
  }),
  getPanorama: (id) => api.get(`/media/panorama/${id}`),
  updatePanorama: (id, data) => api.put(`/media/panorama/${id}`, data),
  deletePanorama: (id) => api.delete(`/media/panorama/${id}`),
};

export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  updateUserRole: (id, role) => api.put(`/admin/users/${id}/role`, { role }),
  updateUserStatus: (id, is_active) => api.put(`/admin/users/${id}/status`, { is_active }),
};

export default api;





