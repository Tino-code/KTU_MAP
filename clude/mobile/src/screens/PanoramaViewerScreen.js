import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Alert,
  Image,
  ScrollView,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  IconButton,
  Chip,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

export default function PanoramaViewerScreen({ route, navigation }) {
  const { panorama } = route.params;
  const [isLoading, setIsLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfo, setShowInfo] = useState(true);

  useEffect(() => {
    // Simulate loading
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const toggleInfo = () => {
    setShowInfo(!showInfo);
  };

  const sharePanorama = () => {
    Alert.alert('Share', 'Panorama sharing functionality would be implemented here');
  };

  const downloadPanorama = () => {
    Alert.alert('Download', 'Panorama download functionality would be implemented here');
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="camera" size={64} color="#2E7D32" />
        <Title style={styles.loadingText}>Loading Panorama...</Title>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Panorama Image */}
      <View style={[styles.imageContainer, isFullscreen && styles.fullscreenImage]}>
        <Image
          source={{ uri: panorama.thumbnail_url || panorama.url }}
          style={styles.panoramaImage}
          resizeMode="cover"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            Alert.alert('Error', 'Failed to load panorama image');
            setIsLoading(false);
          }}
        />
        
        {/* Controls Overlay */}
        <View style={styles.controlsOverlay}>
          <IconButton
            icon={isFullscreen ? "fullscreen-exit" : "fullscreen"}
            size={24}
            iconColor="white"
            onPress={toggleFullscreen}
            style={styles.controlButton}
          />
          <IconButton
            icon="information"
            size={24}
            iconColor="white"
            onPress={toggleInfo}
            style={styles.controlButton}
          />
          <IconButton
            icon="share"
            size={24}
            iconColor="white"
            onPress={sharePanorama}
            style={styles.controlButton}
          />
          <IconButton
            icon="download"
            size={24}
            iconColor="white"
            onPress={downloadPanorama}
            style={styles.controlButton}
          />
        </View>
      </View>

      {/* Panorama Info Card */}
      {showInfo && !isFullscreen && (
        <Card style={styles.infoCard}>
          <Card.Content>
            <View style={styles.infoHeader}>
              <View style={styles.infoContent}>
                <Title style={styles.infoTitle}>
                  {panorama.location_type === 'building' ? 'Building View' :
                   panorama.location_type === 'room' ? 'Room View' :
                   panorama.location_type === 'floor' ? 'Floor View' :
                   'Outdoor View'}
                </Title>
                <Paragraph style={styles.infoSubtitle}>
                  {panorama.description || '360° Panorama View'}
                </Paragraph>
              </View>
              <IconButton
                icon="close"
                size={20}
                onPress={toggleInfo}
                style={styles.closeButton}
              />
            </View>
            
            <View style={styles.infoDetails}>
              <Chip
                icon="location"
                style={styles.locationChip}
                textStyle={styles.chipText}
              >
                {panorama.building_name || 'Unknown Location'}
              </Chip>
              
              {panorama.room_name && (
                <Chip
                  icon="door"
                  style={styles.roomChip}
                  textStyle={styles.chipText}
                >
                  {panorama.room_name}
                </Chip>
              )}
              
              <Chip
                icon="calendar"
                style={styles.dateChip}
                textStyle={styles.chipText}
              >
                {new Date(panorama.created_at).toLocaleDateString()}
              </Chip>
            </View>

            <View style={styles.actionButtons}>
              <Button
                mode="outlined"
                icon="navigation"
                onPress={() => navigation.navigate('Map', { 
                  focusLocation: {
                    latitude: panorama.latitude,
                    longitude: panorama.longitude
                  }
                })}
                style={styles.actionButton}
              >
                Navigate Here
              </Button>
              
              <Button
                mode="contained"
                icon="camera"
                onPress={() => navigation.navigate('Camera')}
                style={styles.actionButton}
              >
                Take Photo
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#000',
  },
  loadingText: {
    color: 'white',
    marginTop: 16,
  },
  imageContainer: {
    flex: 1,
    position: 'relative',
  },
  fullscreenImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  panoramaImage: {
    width: '100%',
    height: '100%',
  },
  controlsOverlay: {
    position: 'absolute',
    top: 50,
    right: 16,
    flexDirection: 'column',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 8,
  },
  controlButton: {
    margin: 4,
  },
  infoCard: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 12,
  },
  infoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2E7D32',
  },
  infoSubtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  closeButton: {
    margin: 0,
  },
  infoDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  locationChip: {
    backgroundColor: '#E8F5E8',
    marginRight: 8,
    marginBottom: 8,
  },
  roomChip: {
    backgroundColor: '#E3F2FD',
    marginRight: 8,
    marginBottom: 8,
  },
  dateChip: {
    backgroundColor: '#FFF3E0',
    marginRight: 8,
    marginBottom: 8,
  },
  chipText: {
    fontSize: 12,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  actionButton: {
    flex: 1,
    marginHorizontal: 4,
  },
});