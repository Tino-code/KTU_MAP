import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Alert,
} from 'react-native';
import {
  Card,
  Title,
  Paragraph,
  Button,
  List,
  Avatar,
  Switch,
  Divider,
} from 'react-native-paper';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState(true);
  const [voiceGuidance, setVoiceGuidance] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', onPress: logout, style: 'destructive' },
      ]
    );
  };

  const handleClearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will remove all offline maps and data. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear', onPress: () => console.log('Cache cleared') },
      ]
    );
  };

  const handleExportData = () => {
    Alert.alert('Export Data', 'Data export feature coming soon!');
  };

  const handleAbout = () => {
    Alert.alert(
      'About KTU Campus Map',
      'Version 1.0.0\n\nKoforidua Technical University\nCampus Navigation System\n\n© 2024 KTU Development Team'
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* Profile Header */}
      <Card style={styles.profileCard}>
        <Card.Content style={styles.profileContent}>
          <Avatar.Text 
            size={80} 
            label={user?.name?.charAt(0) || 'U'} 
            style={styles.avatar}
          />
          <View style={styles.profileInfo}>
            <Title style={styles.userName}>{user?.name || 'User'}</Title>
            <Paragraph style={styles.userEmail}>{user?.email || 'user@ktu.edu.gh'}</Paragraph>
            <Paragraph style={styles.userRole}>
              {user?.role === 'admin' ? 'Administrator' : 'Student'}
            </Paragraph>
          </View>
        </Card.Content>
      </Card>

      {/* Settings */}
      <Card style={styles.settingsCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Settings</Title>
          
          <List.Item
            title="Push Notifications"
            description="Receive navigation updates and alerts"
            left={(props) => <List.Icon {...props} icon="bell" />}
            right={() => (
              <Switch
                value={notifications}
                onValueChange={setNotifications}
                color="#2E7D32"
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Voice Guidance"
            description="Turn-by-turn voice instructions"
            left={(props) => <List.Icon {...props} icon="volume-high" />}
            right={() => (
              <Switch
                value={voiceGuidance}
                onValueChange={setVoiceGuidance}
                color="#2E7D32"
              />
            )}
          />
          
          <Divider />
          
          <List.Item
            title="Offline Mode"
            description="Use cached maps when offline"
            left={(props) => <List.Icon {...props} icon="download" />}
            right={() => (
              <Switch
                value={offlineMode}
                onValueChange={setOfflineMode}
                color="#2E7D32"
              />
            )}
          />
        </Card.Content>
      </Card>

      {/* Data Management */}
      <Card style={styles.dataCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Data Management</Title>
          
          <List.Item
            title="Clear Cache"
            description="Remove offline maps and temporary data"
            left={(props) => <List.Icon {...props} icon="delete" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleClearCache}
          />
          
          <Divider />
          
          <List.Item
            title="Export Data"
            description="Download your navigation history"
            left={(props) => <List.Icon {...props} icon="download" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleExportData}
          />
        </Card.Content>
      </Card>

      {/* Support */}
      <Card style={styles.supportCard}>
        <Card.Content>
          <Title style={styles.sectionTitle}>Support</Title>
          
          <List.Item
            title="Help & FAQ"
            description="Get help with using the app"
            left={(props) => <List.Icon {...props} icon="help-circle" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Alert.alert('Help', 'Help section coming soon!')}
          />
          
          <Divider />
          
          <List.Item
            title="Contact Support"
            description="Report issues or get assistance"
            left={(props) => <List.Icon {...props} icon="email" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={() => Alert.alert('Contact', 'support@ktu.edu.gh')}
          />
          
          <Divider />
          
          <List.Item
            title="About"
            description="App version and information"
            left={(props) => <List.Icon {...props} icon="information" />}
            right={(props) => <List.Icon {...props} icon="chevron-right" />}
            onPress={handleAbout}
          />
        </Card.Content>
      </Card>

      {/* Logout Button */}
      <View style={styles.logoutContainer}>
        <Button
          mode="outlined"
          onPress={handleLogout}
          style={styles.logoutButton}
          textColor="#F44336"
          icon="logout"
        >
          Logout
        </Button>
      </View>

      {/* App Info */}
      <View style={styles.appInfo}>
        <Paragraph style={styles.appInfoText}>
          KTU Campus Map v1.0.0
        </Paragraph>
        <Paragraph style={styles.appInfoText}>
          © 2024 Koforidua Technical University
        </Paragraph>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  profileCard: {
    margin: 16,
    elevation: 4,
  },
  profileContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    backgroundColor: '#2E7D32',
    marginRight: 16,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  userEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 4,
  },
  userRole: {
    fontSize: 14,
    color: '#2E7D32',
    fontWeight: '500',
  },
  settingsCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  dataCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  supportCard: {
    margin: 16,
    marginTop: 0,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    marginBottom: 16,
    color: '#2E7D32',
  },
  logoutContainer: {
    margin: 16,
    marginTop: 0,
  },
  logoutButton: {
    borderColor: '#F44336',
  },
  appInfo: {
    alignItems: 'center',
    padding: 20,
  },
  appInfoText: {
    fontSize: 12,
    color: '#999',
    textAlign: 'center',
  },
});







