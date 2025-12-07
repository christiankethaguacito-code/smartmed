import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DeviceService from '../services/DeviceService';
import {WIFI_CONFIG} from '../config/config';

const DeviceConnectionScreen = ({navigation}: any) => {
  const [connecting, setConnecting] = useState(false);
  const [connectionType, setConnectionType] = useState<'wifi' | 'bluetooth' | null>(null);

  const handleConnectWiFi = async () => {
    setConnecting(true);
    setConnectionType('wifi');
    
    try {
      const connected = await DeviceService.connectViaWiFi();
      
      if (connected) {
        Alert.alert('Success', 'Connected via WiFi', [
          {text: 'OK', onPress: () => navigation.goBack()},
        ]);
      } else {
        Alert.alert(
          'Connection Failed',
          `Please connect to WiFi network "${WIFI_CONFIG.SSID}" first, then try again.`,
          [
            {text: 'Cancel', style: 'cancel'},
            {text: 'WiFi Settings', onPress: () => Linking.openSettings()},
          ],
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect via WiFi');
    } finally {
      setConnecting(false);
      setConnectionType(null);
    }
  };

  const handleConnectBluetooth = async () => {
    setConnecting(true);
    setConnectionType('bluetooth');
    
    try {
      const connected = await DeviceService.connectViaBluetooth();
      
      if (connected) {
        Alert.alert('Success', 'Connected via Bluetooth', [
          {text: 'OK', onPress: () => navigation.goBack()},
        ]);
      } else {
        Alert.alert('Connection Failed', 'Could not find SmartMed device');
      }
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to connect via Bluetooth');
    } finally {
      setConnecting(false);
      setConnectionType(null);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Icon name="bluetooth-searching" size={80} color="#007AFF" />
        <Text style={styles.title}>Connect to Device</Text>
        <Text style={styles.subtitle}>
          Choose your preferred connection method
        </Text>
      </View>

      <View style={styles.optionsContainer}>
        <TouchableOpacity
          style={styles.connectionCard}
          onPress={handleConnectWiFi}
          disabled={connecting}>
          <View style={styles.cardHeader}>
            <Icon name="wifi" size={40} color="#007AFF" />
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Recommended</Text>
            </View>
          </View>
          <Text style={styles.cardTitle}>WiFi Direct</Text>
          <Text style={styles.cardDescription}>
            Full features including schedules, battery status, and device testing
          </Text>
          <View style={styles.instructionBox}>
            <Text style={styles.instructionTitle}>How to connect:</Text>
            <Text style={styles.instructionText}>
              1. Go to WiFi settings{'\n'}
              2. Connect to "{WIFI_CONFIG.SSID}"{'\n'}
              3. Password: {WIFI_CONFIG.PASSWORD}{'\n'}
              4. Return here and tap Connect
            </Text>
          </View>
          {connecting && connectionType === 'wifi' ? (
            <ActivityIndicator size="small" color="#007AFF" style={styles.loader} />
          ) : (
            <View style={styles.connectButton}>
              <Text style={styles.connectButtonText}>Connect WiFi</Text>
              <Icon name="arrow-forward" size={20} color="#fff" />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.connectionCard}
          onPress={handleConnectBluetooth}
          disabled={connecting}>
          <View style={styles.cardHeader}>
            <Icon name="bluetooth" size={40} color="#2196F3" />
          </View>
          <Text style={styles.cardTitle}>Bluetooth</Text>
          <Text style={styles.cardDescription}>
            Basic control - dispense medication and view device status
          </Text>
          <View style={styles.instructionBox}>
            <Text style={styles.instructionTitle}>How to connect:</Text>
            <Text style={styles.instructionText}>
              1. Enable Bluetooth on your phone{'\n'}
              2. Tap Connect below{'\n'}
              3. Wait for device scan to complete
            </Text>
          </View>
          {connecting && connectionType === 'bluetooth' ? (
            <ActivityIndicator size="small" color="#2196F3" style={styles.loader} />
          ) : (
            <View style={[styles.connectButton, styles.bluetoothButton]}>
              <Text style={styles.connectButtonText}>Connect Bluetooth</Text>
              <Icon name="arrow-forward" size={20} color="#fff" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 20,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
  },
  optionsContainer: {
    padding: 16,
  },
  connectionCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  badge: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
    marginBottom: 16,
  },
  instructionBox: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20,
  },
  connectButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 8,
  },
  bluetoothButton: {
    backgroundColor: '#2196F3',
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  loader: {
    marginVertical: 14,
  },
});

export default DeviceConnectionScreen;
