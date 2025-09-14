import React, { createContext, useContext, useState, useEffect } from 'react';
import * as Location from 'expo-location';
import { api } from '../services/api';

const MapContext = createContext({});

export const useMap = () => {
  const context = useContext(MapContext);
  if (!context) {
    throw new Error('useMap must be used within a MapProvider');
  }
  return context;
};

export const MapProvider = ({ children }) => {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [campusData, setCampusData] = useState(null);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [route, setRoute] = useState(null);
  const [isNavigating, setIsNavigating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCampusData();
    startLocationTracking();
  }, []);

  const loadCampusData = async () => {
    try {
      setLoading(true);
      const response = await api.get('/campus/1');
      setCampusData(response.data.campus);
      
      // Load buildings
      const buildingsResponse = await api.get('/campus/1/buildings');
      setBuildings(buildingsResponse.data.buildings);
    } catch (error) {
      console.error('Error loading campus data:', error);
      setError('Failed to load campus data');
    } finally {
      setLoading(false);
    }
  };

  const startLocationTracking = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied');
        return;
      }

      // Get initial location
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      
      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        accuracy: location.coords.accuracy,
      });

      // Start watching position
      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        (location) => {
          setCurrentLocation({
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
            accuracy: location.coords.accuracy,
            heading: location.coords.heading,
            speed: location.coords.speed,
          });
        }
      );

      return subscription;
    } catch (error) {
      console.error('Error starting location tracking:', error);
      setError('Failed to start location tracking');
    }
  };

  const searchBuildings = async (query) => {
    try {
      const response = await api.get(`/buildings/search?q=${encodeURIComponent(query)}`);
      return response.data.buildings;
    } catch (error) {
      console.error('Error searching buildings:', error);
      throw error;
    }
  };

  const getBuildingDetails = async (buildingId) => {
    try {
      const response = await api.get(`/buildings/${buildingId}`);
      return response.data.building;
    } catch (error) {
      console.error('Error getting building details:', error);
      throw error;
    }
  };

  const getBuildingRooms = async (buildingId, floorId = null) => {
    try {
      const url = floorId 
        ? `/buildings/${buildingId}/rooms?floor_id=${floorId}`
        : `/buildings/${buildingId}/rooms`;
      const response = await api.get(url);
      return response.data.rooms;
    } catch (error) {
      console.error('Error getting building rooms:', error);
      throw error;
    }
  };

  const calculateRoute = async (from, to, mode = 'walking') => {
    try {
      setLoading(true);
      const response = await api.post('/routing/outdoor', {
        from,
        to,
        mode
      });
      
      const routeData = response.data;
      setRoute(routeData);
      return routeData;
    } catch (error) {
      console.error('Error calculating route:', error);
      setError('Failed to calculate route');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const calculateMultimodalRoute = async (from, to) => {
    try {
      setLoading(true);
      const response = await api.post('/routing/multimodal', {
        from,
        to
      });
      
      const routeData = response.data;
      setRoute(routeData);
      return routeData;
    } catch (error) {
      console.error('Error calculating multimodal route:', error);
      setError('Failed to calculate route');
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getNearbyPanoramas = async (lat, lon, radius = 100) => {
    try {
      const response = await api.get(`/media/panoramas/near?lat=${lat}&lon=${lon}&radius=${radius}`);
      return response.data.panoramas;
    } catch (error) {
      console.error('Error getting nearby panoramas:', error);
      throw error;
    }
  };

  const startNavigation = (routeData) => {
    setRoute(routeData);
    setIsNavigating(true);
  };

  const stopNavigation = () => {
    setRoute(null);
    setIsNavigating(false);
  };

  const clearError = () => {
    setError(null);
  };

  const value = {
    // State
    currentLocation,
    campusData,
    buildings,
    selectedBuilding,
    route,
    isNavigating,
    loading,
    error,
    
    // Actions
    setSelectedBuilding,
    searchBuildings,
    getBuildingDetails,
    getBuildingRooms,
    calculateRoute,
    calculateMultimodalRoute,
    getNearbyPanoramas,
    startNavigation,
    stopNavigation,
    clearError,
    loadCampusData,
  };

  return (
    <MapContext.Provider value={value}>
      {children}
    </MapContext.Provider>
  );
};




