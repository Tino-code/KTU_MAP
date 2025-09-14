import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  TextInput,
  List,
  Avatar,
  Chip,
  FAB,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { useMap } from '../contexts/MapContext';

export default function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { 
    currentLocation, 
    buildings, 
    searchBuildings, 
    calculateRoute,
    loading 
  } = useMap();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [quickActions] = useState([
    { id: 1, title: 'Library', icon: 'library', buildingId: 2 },
    { id: 2, title: 'Admin Block', icon: 'business', buildingId: 1 },
    { id: 3, title: 'Engineering', icon: 'construct', buildingId: 3 },
    { id: 4, title: 'Student Center', icon: 'people', buildingId: 4 },
  ]);

  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    // In a real app, you'd load this from AsyncStorage
    setRecentSearches([
      { id: 1, name: 'Library', type: 'building' },
      { id: 2, name: 'VC Office', type: 'room' },
      { id: 3, name: 'Computer Lab', type: 'room' },
    ]);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    try {
      const results = await searchBuildings(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'Failed to search buildings');
    }
  };

  const handleQuickAction = async (action) => {
    try {
      if (!currentLocation) {
        Alert.alert('Error', 'Location not available');
        return;
      }

      const building = buildings.find(b => b.id === action.buildingId);
      if (!building) {
        Alert.alert('Error', 'Building not found');
        return;
      }

      const route = await calculateRoute(
        { lat: currentLocation.latitude, lon: currentLocation.longitude },
        { lat: building.centroid.coordinates[1], lon: building.centroid.coordinates[0] }
      );

      navigation.navigate('Navigation', { route, destination: building });
    } catch (error) {
      Alert.alert('Error', 'Failed to calculate route');
    }
  };

  const handleSearchResult = async (building) => {
    try {
      if (!currentLocation) {
        Alert.alert('Error', 'Location not available');
        return;
      }

      const route = await calculateRoute(
        { lat: currentLocation.latitude, lon: currentLocation.longitude },
        { lat: building.centroid.coordinates[1], lon: building.centroid.coordinates[0] }
      );

      navigation.navigate('Navigation', { route, destination: building });
    } catch (error) {
      Alert.alert('Error', 'Failed to calculate route');
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Title style={styles.greeting}>
              {getGreeting()}, {user?.name || 'User'}!
            </Title>
            <Paragraph style={styles.subtitle}>
              Where would you like to go today?
            </Paragraph>
          </View>
          <Avatar.Text 
            size={50} 
            label={user?.name?.charAt(0) || 'U'} 
            style={styles.avatar}
          />
        </View>

        {/* Search */}
        <Card style={styles.searchCard}>
          <Card.Content>
            <TextInput
              label="Search buildings, rooms, or services"
              value={searchQuery}
              onChangeText={setSearchQuery}
              mode="outlined"
              style={styles.searchInput}
              right={
                <TextInput.Icon 
                  icon="magnify" 
                  onPress={handleSearch}
                />
              }
              onSubmitEditing={handleSearch}
            />
          </Card.Content>
        </Card>

        {/* Search Results */}
        {searchResults.length > 0 && (
          <Card style={styles.resultsCard}>
            <Card.Content>
              <Title>Search Results</Title>
              {searchResults.map((building) => (
                <List.Item
                  key={building.id}
                  title={building.name}
                  description={building.campus_name}
                  left={(props) => <List.Icon {...props} icon="office-building" />}
                  right={(props) => (
                    <Button 
                      mode="outlined" 
                      onPress={() => handleSearchResult(building)}
                    >
                      Navigate
                    </Button>
                  )}
                />
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Quick Actions */}
        <Card style={styles.quickActionsCard}>
          <Card.Content>
            <Title>Quick Actions</Title>
            <View style={styles.quickActionsGrid}>
              {quickActions.map((action) => (
                <TouchableOpacity
                  key={action.id}
                  style={styles.quickActionItem}
                  onPress={() => handleQuickAction(action)}
                >
                  <Ionicons 
                    name={action.icon} 
                    size={30} 
                    color="#2E7D32" 
                  />
                  <Paragraph style={styles.quickActionText}>
                    {action.title}
                  </Paragraph>
                </TouchableOpacity>
              ))}
            </View>
          </Card.Content>
        </Card>

        {/* Recent Searches */}
        {recentSearches.length > 0 && (
          <Card style={styles.recentCard}>
            <Card.Content>
              <Title>Recent Searches</Title>
              {recentSearches.map((search) => (
                <List.Item
                  key={search.id}
                  title={search.name}
                  description={search.type}
                  left={(props) => <List.Icon {...props} icon="history" />}
                  right={(props) => <List.Icon {...props} icon="chevron-right" />}
                />
              ))}
            </Card.Content>
          </Card>
        )}

        {/* Location Status */}
        <Card style={styles.locationCard}>
          <Card.Content>
            <View style={styles.locationHeader}>
              <Ionicons 
                name={currentLocation ? "location" : "location-outline"} 
                size={20} 
                color={currentLocation ? "#4CAF50" : "#FF9800"} 
              />
              <Title style={styles.locationTitle}>
                {currentLocation ? 'Location Active' : 'Location Inactive'}
              </Title>
            </View>
            {currentLocation && (
              <Paragraph style={styles.locationText}>
                Accuracy: {Math.round(currentLocation.accuracy)}m
              </Paragraph>
            )}
          </Card.Content>
        </Card>
      </ScrollView>

      {/* Floating Action Button */}
      <FAB
        style={styles.fab}
        icon="map"
        onPress={() => navigation.navigate('Map')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#2E7D32',
  },
  greeting: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
  },
  subtitle: {
    color: 'white',
    opacity: 0.9,
  },
  avatar: {
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  searchCard: {
    margin: 16,
    elevation: 2,
  },
  searchInput: {
    marginBottom: 8,
  },
  resultsCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  quickActionsCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  quickActionItem: {
    width: '48%',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    marginBottom: 12,
  },
  quickActionText: {
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  recentCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  locationCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  locationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  locationTitle: {
    marginLeft: 8,
    fontSize: 18,
  },
  locationText: {
    marginTop: 4,
    color: '#666',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#2E7D32',
  },
});




