import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import {
  TextInput,
  Card,
  Title,
  Paragraph,
  List,
  Chip,
  Button,
  ActivityIndicator,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useMap } from '../contexts/MapContext';

export default function SearchScreen({ navigation }) {
  const { searchBuildings, calculateRoute, currentLocation, loading } = useMap();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    loadRecentSearches();
  }, []);

  const loadRecentSearches = async () => {
    // In a real app, load from AsyncStorage
    setRecentSearches([
      { id: 1, name: 'Library', type: 'building' },
      { id: 2, name: 'VC Office', type: 'room' },
      { id: 3, name: 'Computer Lab', type: 'room' },
      { id: 4, name: 'Engineering Block', type: 'building' },
    ]);
  };

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    try {
      const results = await searchBuildings(searchQuery);
      setSearchResults(results);
    } catch (error) {
      Alert.alert('Error', 'Failed to search buildings');
    } finally {
      setIsSearching(false);
    }
  };

  const handleResultPress = async (building) => {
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

  const handleRecentSearchPress = (search) => {
    setSearchQuery(search.name);
    handleSearch();
  };

  const renderSearchResult = ({ item }) => (
    <Card style={styles.resultCard}>
      <Card.Content>
        <List.Item
          title={item.name}
          description={item.campus_name}
          left={(props) => <List.Icon {...props} icon="office-building" />}
          right={(props) => (
            <Button
              mode="outlined"
              onPress={() => handleResultPress(item)}
              style={styles.navigateButton}
            >
              Navigate
            </Button>
          )}
        />
        <View style={styles.resultMeta}>
          <Chip icon="office-building" style={styles.metaChip}>
            {item.levels} levels
          </Chip>
        </View>
      </Card.Content>
    </Card>
  );

  const renderRecentSearch = ({ item }) => (
    <TouchableOpacity onPress={() => handleRecentSearchPress(item)}>
      <List.Item
        title={item.name}
        description={item.type}
        left={(props) => <List.Icon {...props} icon="history" />}
        right={(props) => <List.Icon {...props} icon="chevron-right" />}
      />
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Header */}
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
            returnKeyType="search"
          />
        </Card.Content>
      </Card>

      {isSearching && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2E7D32" />
          <Paragraph style={styles.loadingText}>Searching...</Paragraph>
        </View>
      )}

      {/* Search Results */}
      {searchResults.length > 0 && (
        <View style={styles.resultsSection}>
          <Title style={styles.sectionTitle}>Search Results</Title>
          <FlatList
            data={searchResults}
            renderItem={renderSearchResult}
            keyExtractor={(item) => item.id.toString()}
            showsVerticalScrollIndicator={false}
          />
        </View>
      )}

      {/* Recent Searches */}
      {searchResults.length === 0 && !isSearching && (
        <View style={styles.recentSection}>
          <Title style={styles.sectionTitle}>Recent Searches</Title>
          <Card style={styles.recentCard}>
            <Card.Content>
              <FlatList
                data={recentSearches}
                renderItem={renderRecentSearch}
                keyExtractor={(item) => item.id.toString()}
                showsVerticalScrollIndicator={false}
              />
            </Card.Content>
          </Card>
        </View>
      )}

      {/* Quick Categories */}
      {searchResults.length === 0 && !isSearching && (
        <View style={styles.categoriesSection}>
          <Title style={styles.sectionTitle}>Quick Categories</Title>
          <View style={styles.categoriesGrid}>
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="library" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Libraries</Paragraph>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="construct" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Labs</Paragraph>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="business" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Offices</Paragraph>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="people" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Common Areas</Paragraph>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="restaurant" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Food</Paragraph>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.categoryItem}>
              <Ionicons name="car" size={30} color="#2E7D32" />
              <Paragraph style={styles.categoryText}>Parking</Paragraph>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchCard: {
    margin: 16,
    elevation: 2,
  },
  searchInput: {
    marginBottom: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    color: '#666',
  },
  resultsSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 20,
    marginBottom: 16,
    color: '#2E7D32',
  },
  resultCard: {
    marginBottom: 12,
    elevation: 2,
  },
  navigateButton: {
    marginTop: 8,
  },
  resultMeta: {
    flexDirection: 'row',
    marginTop: 8,
  },
  metaChip: {
    marginRight: 8,
  },
  recentSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  recentCard: {
    elevation: 2,
  },
  categoriesSection: {
    flex: 1,
    paddingHorizontal: 16,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryItem: {
    width: '48%',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
  },
  categoryText: {
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
});







