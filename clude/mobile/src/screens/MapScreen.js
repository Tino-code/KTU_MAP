import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
  TouchableOpacity,
  Text,
  Modal,
  FlatList,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { useAuth } from '../contexts/AuthContext';
import { useMap } from '../contexts/MapContext';
import api from '../services/api';

const { width, height } = Dimensions.get('window');

// Koforidua Technical University coordinates (Ghana)
const KTU_REGION = {
  latitude: 6.0847,
  longitude: -0.2606,
  latitudeDelta: 0.01,
  longitudeDelta: 0.01,
};

const MapScreen = () => {
  const { user } = useAuth();
  const { 
    currentLocation, 
    route, 
    buildings
  } = useMap();
  
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [showBuildingList, setShowBuildingList] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);
  const [destination, setDestination] = useState(null);
  const [localRoute, setLocalRoute] = useState([]);
  const mapRef = useRef(null);

  useEffect(() => {
    loadBuildings();
  }, []);

  useEffect(() => {
    if (destination && currentLocation) {
      calculateRoute();
    }
  }, [destination, currentLocation]);

  const loadBuildings = async () => {
    try {
      const response = await api.get('/buildings');
      // Buildings are already loaded in MapContext, no need to set them here
    } catch (error) {
      console.error('Error loading buildings:', error);
      Alert.alert('Error', 'Failed to load buildings');
    }
  };

  const calculateRoute = async () => {
    if (!destination || !currentLocation) return;

    try {
      setIsNavigating(true);
      const response = await api.post('/routing/outdoor', {
        from: {
          lat: currentLocation.latitude,
          lon: currentLocation.longitude
        },
        to: {
          lat: destination.latitude,
          lon: destination.longitude
        },
        mode: 'walking'
      });

      if (response.data.route) {
        setLocalRoute(response.data.route);
        
        // Fit map to show the entire route
        if (mapRef.current && response.data.route.length > 0) {
          const coordinates = response.data.route;
          mapRef.current.fitToCoordinates(coordinates, {
            edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
            animated: true,
          });
        }
      }
    } catch (error) {
      console.error('Error calculating route:', error);
      Alert.alert('Navigation Error', 'Unable to calculate route to destination');
    } finally {
      setIsNavigating(false);
    }
  };

  const handleBuildingPress = (building) => {
    setSelectedBuilding(building);
    setShowBuildingList(false);
    
    // Center map on building
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: building.centroid.coordinates[1],
        longitude: building.centroid.coordinates[0],
        latitudeDelta: 0.005,
        longitudeDelta: 0.005,
      });
    }
  };

  const handleDestinationSelect = (building) => {
    setDestination({
      latitude: building.centroid.coordinates[1],
      longitude: building.centroid.coordinates[0],
      name: building.name,
      type: 'building'
    });
    setShowBuildingList(false);
    setSelectedBuilding(null);
  };

  const clearRoute = () => {
    setLocalRoute([]);
    setDestination(null);
    setSelectedBuilding(null);
  };

  const renderBuildingMarker = (building) => (
    <Marker
      key={building.id}
      coordinate={{
        latitude: building.centroid.coordinates[1],
        longitude: building.centroid.coordinates[0],
      }}
      title={building.name}
      description={`${building.levels} levels`}
      pinColor={selectedBuilding?.id === building.id ? '#ff6b6b' : '#4ecdc4'}
      onPress={() => handleBuildingPress(building)}
    />
  );

  const renderBuildingItem = ({ item: building }) => (
    <TouchableOpacity
      style={styles.buildingItem}
      onPress={() => handleDestinationSelect(building)}
    >
      <Text style={styles.buildingName}>{building.name}</Text>
      <Text style={styles.buildingDetails}>
        {building.levels} levels • {building.campus_name}
      </Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_GOOGLE}
        initialRegion={KTU_REGION}
        showsUserLocation={true}
        showsMyLocationButton={true}
        showsCompass={true}
        showsScale={true}
        mapType="standard"
      >
        {/* Building markers */}
        {buildings && buildings.length > 0 && buildings.map(renderBuildingMarker)}

        {/* Current location marker */}
        {currentLocation && (
          <Marker
            coordinate={currentLocation}
            title="Your Location"
            pinColor="#2ecc71"
          />
        )}

        {/* Destination marker */}
        {destination && (
          <Marker
            coordinate={{
              latitude: destination.latitude,
              longitude: destination.longitude,
            }}
            title={destination.name || "Destination"}
            pinColor="#e74c3c"
          />
        )}

        {/* Route polyline */}
        {localRoute.length > 0 && (
          <Polyline
            coordinates={localRoute}
            strokeColor="#3498db"
            strokeWidth={4}
            lineDashPattern={[5, 5]}
          />
        )}
      </MapView>

      {/* Building selection button */}
      <TouchableOpacity
        style={styles.buildingButton}
        onPress={() => setShowBuildingList(true)}
      >
        <Text style={styles.buildingButtonText}>🏢 Buildings</Text>
      </TouchableOpacity>

      {/* Clear route button */}
      {destination && (
        <TouchableOpacity
          style={styles.clearButton}
          onPress={clearRoute}
        >
          <Text style={styles.clearButtonText}>Clear Route</Text>
        </TouchableOpacity>
      )}

      {/* Building list modal */}
      <Modal
        visible={showBuildingList}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBuildingList(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Building</Text>
              <TouchableOpacity
                onPress={() => setShowBuildingList(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>✕</Text>
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={buildings || []}
              renderItem={renderBuildingItem}
              keyExtractor={(item) => item.id.toString()}
              style={styles.buildingList}
            />
          </View>
        </View>
      </Modal>

      {/* Selected building info */}
      {selectedBuilding && (
        <View style={styles.buildingInfo}>
          <Text style={styles.buildingInfoTitle}>{selectedBuilding.name}</Text>
          <Text style={styles.buildingInfoText}>
            {selectedBuilding.levels} levels • {selectedBuilding.campus_name}
          </Text>
          <TouchableOpacity
            style={styles.navigateButton}
            onPress={() => handleDestinationSelect(selectedBuilding)}
          >
            <Text style={styles.navigateButtonText}>Navigate Here</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Loading indicator */}
      {isNavigating && (
        <View style={styles.loadingOverlay}>
          <Text style={styles.loadingText}>Calculating route...</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: width,
    height: height,
  },
  buildingButton: {
    position: 'absolute',
    top: 50,
    right: 20,
    backgroundColor: '#4ecdc4',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buildingButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  clearButton: {
    position: 'absolute',
    top: 100,
    right: 20,
    backgroundColor: '#e74c3c',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 25,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  clearButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.7,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 5,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  buildingList: {
    maxHeight: height * 0.5,
  },
  buildingItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  buildingName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  buildingDetails: {
    fontSize: 14,
    color: '#666',
  },
  buildingInfo: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    right: 20,
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  buildingInfoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 5,
  },
  buildingInfoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
  },
  navigateButton: {
    backgroundColor: '#4ecdc4',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 20,
    alignItems: 'center',
  },
  navigateButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default MapScreen;
