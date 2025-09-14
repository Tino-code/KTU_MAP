import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ScrollView,
  Alert,
} from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import {
  Card,
  Title,
  Paragraph,
  Button,
  IconButton,
  Chip,
  List,
  Divider,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import Tts from 'react-native-tts';
import { useMap } from '../contexts/MapContext';

const { width, height } = Dimensions.get('window');

export default function NavigationScreen({ route, navigation }) {
  const { currentLocation, isNavigating, stopNavigation } = useMap();
  const { route: routeData, destination } = route.params;
  
  const [currentStep, setCurrentStep] = useState(0);
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const mapRef = useRef(null);

  useEffect(() => {
    // Initialize TTS
    Tts.setDefaultLanguage('en');
    Tts.setDefaultRate(0.5);
    
    return () => {
      Tts.stop();
    };
  }, []);

  useEffect(() => {
    if (routeData && routeData.turn_instructions) {
      speakCurrentInstruction();
    }
  }, [currentStep, routeData]);

  const speakCurrentInstruction = () => {
    if (!isVoiceEnabled || !routeData?.turn_instructions) return;
    
    const instruction = routeData.turn_instructions[currentStep];
    if (instruction) {
      Tts.speak(instruction.instruction);
    }
  };

  const nextStep = () => {
    if (routeData?.turn_instructions && currentStep < routeData.turn_instructions.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const previousStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const toggleVoice = () => {
    setIsVoiceEnabled(!isVoiceEnabled);
    if (!isVoiceEnabled) {
      speakCurrentInstruction();
    } else {
      Tts.stop();
    }
  };

  const togglePause = () => {
    setIsPaused(!isPaused);
    if (isPaused) {
      speakCurrentInstruction();
    } else {
      Tts.stop();
    }
  };

  const endNavigation = () => {
    Tts.stop();
    stopNavigation();
    navigation.goBack();
  };

  const getInstructionIcon = (type) => {
    switch (type) {
      case 'start':
        return 'play-circle';
      case 'turn_left':
        return 'arrow-left';
      case 'turn_right':
        return 'arrow-right';
      case 'continue':
        return 'arrow-up';
      case 'arrive':
        return 'flag';
      default:
        return 'arrow-up';
    }
  };

  const getInstructionColor = (type) => {
    switch (type) {
      case 'start':
        return '#4CAF50';
      case 'turn_left':
      case 'turn_right':
        return '#FF9800';
      case 'continue':
        return '#2196F3';
      case 'arrive':
        return '#F44336';
      default:
        return '#666';
    }
  };

  const renderRoute = () => {
    if (!routeData || !routeData.path) return null;

    const coordinates = routeData.path.map(point => ({
      latitude: point.lat,
      longitude: point.lon,
    }));

    return (
      <Polyline
        coordinates={coordinates}
        strokeColor="#FF5722"
        strokeWidth={4}
      />
    );
  };

  const currentInstruction = routeData?.turn_instructions?.[currentStep];

  return (
    <View style={styles.container}>
      {/* Map */}
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        region={{
          latitude: currentLocation?.latitude || destination?.centroid?.coordinates[1] || 0,
          longitude: currentLocation?.longitude || destination?.centroid?.coordinates[0] || 0,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        {/* Route */}
        {renderRoute()}

        {/* Destination Marker */}
        {destination && (
          <Marker
            coordinate={{
              latitude: destination.centroid.coordinates[1],
              longitude: destination.centroid.coordinates[0],
            }}
            title={destination.name}
            pinColor="#F44336"
          />
        )}
      </MapView>

      {/* Navigation Controls */}
      <View style={styles.controls}>
        <Card style={styles.controlCard}>
          <IconButton
            icon={isVoiceEnabled ? 'volume-high' : 'volume-off'}
            size={24}
            onPress={toggleVoice}
            iconColor={isVoiceEnabled ? "#2E7D32" : "#666"}
          />
        </Card>
        
        <Card style={styles.controlCard}>
          <IconButton
            icon={isPaused ? 'play' : 'pause'}
            size={24}
            onPress={togglePause}
            iconColor="#2E7D32"
          />
        </Card>

        <Card style={styles.controlCard}>
          <IconButton
            icon="stop"
            size={24}
            onPress={endNavigation}
            iconColor="#F44336"
          />
        </Card>
      </View>

      {/* Current Instruction */}
      {currentInstruction && (
        <Card style={styles.instructionCard}>
          <Card.Content>
            <View style={styles.instructionHeader}>
              <Ionicons
                name={getInstructionIcon(currentInstruction.type)}
                size={30}
                color={getInstructionColor(currentInstruction.type)}
              />
              <View style={styles.instructionText}>
                <Title style={styles.instructionTitle}>
                  {currentInstruction.instruction}
                </Title>
                {currentInstruction.distance > 0 && (
                  <Chip icon="map-marker-distance" style={styles.distanceChip}>
                    {Math.round(currentInstruction.distance)}m
                  </Chip>
                )}
              </View>
            </View>
            
            <View style={styles.stepControls}>
              <Button
                mode="outlined"
                onPress={previousStep}
                disabled={currentStep === 0}
                style={styles.stepButton}
              >
                Previous
              </Button>
              <Button
                mode="outlined"
                onPress={nextStep}
                disabled={currentStep === routeData.turn_instructions.length - 1}
                style={styles.stepButton}
              >
                Next
              </Button>
            </View>
          </Card.Content>
        </Card>
      )}

      {/* Route Summary */}
      <Card style={styles.summaryCard}>
        <Card.Content>
          <Title>Route Summary</Title>
          <View style={styles.summaryRow}>
            <Chip icon="map-marker-distance" style={styles.summaryChip}>
              {Math.round(routeData?.distance || 0)}m
            </Chip>
            <Chip icon="clock" style={styles.summaryChip}>
              {Math.round((routeData?.eta || 0) / 60)}min
            </Chip>
            <Chip icon="flag" style={styles.summaryChip}>
              {destination?.name}
            </Chip>
          </View>
        </Card.Content>
      </Card>

      {/* Turn-by-Turn Instructions */}
      <Card style={styles.instructionsCard}>
        <Card.Content>
          <Title>Turn-by-Turn</Title>
          <ScrollView style={styles.instructionsList}>
            {routeData?.turn_instructions?.map((instruction, index) => (
              <View key={index}>
                <List.Item
                  title={instruction.instruction}
                  description={`${Math.round(instruction.distance || 0)}m`}
                  left={(props) => (
                    <List.Icon
                      {...props}
                      icon={getInstructionIcon(instruction.type)}
                      color={index === currentStep ? getInstructionColor(instruction.type) : '#666'}
                    />
                  )}
                  style={[
                    styles.instructionItem,
                    index === currentStep && styles.currentInstruction
                  ]}
                />
                {index < routeData.turn_instructions.length - 1 && <Divider />}
              </View>
            ))}
          </ScrollView>
        </Card.Content>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    width: width,
    height: height * 0.4,
  },
  controls: {
    position: 'absolute',
    top: 50,
    right: 16,
  },
  controlCard: {
    marginBottom: 8,
    elevation: 4,
  },
  instructionCard: {
    position: 'absolute',
    top: height * 0.4 + 16,
    left: 16,
    right: 16,
    elevation: 8,
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  instructionText: {
    flex: 1,
    marginLeft: 16,
  },
  instructionTitle: {
    fontSize: 18,
    marginBottom: 8,
  },
  distanceChip: {
    alignSelf: 'flex-start',
  },
  stepControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  stepButton: {
    flex: 1,
    marginHorizontal: 4,
  },
  summaryCard: {
    position: 'absolute',
    top: height * 0.4 + 120,
    left: 16,
    right: 16,
    elevation: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  summaryChip: {
    marginRight: 8,
    marginBottom: 8,
  },
  instructionsCard: {
    position: 'absolute',
    top: height * 0.4 + 200,
    left: 16,
    right: 16,
    bottom: 16,
    elevation: 4,
  },
  instructionsList: {
    maxHeight: 200,
  },
  instructionItem: {
    paddingVertical: 8,
  },
  currentInstruction: {
    backgroundColor: '#E8F5E8',
  },
});







