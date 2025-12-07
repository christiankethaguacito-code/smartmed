import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Switch,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DeviceService from '../services/DeviceService';

const SettingsScreen = ({navigation}: any) => {
  const [connectionType, setConnectionType] = useState<string>('none');

  useEffect(() => {
    updateConnectionType();
  }, []);

  const updateConnectionType = () => {
    setConnectionType(DeviceService.getConnectionType());
  };

  const handleDisconnect = async () => {
    Alert.alert(
      'Disconnect Device',
      'Are you sure you want to disconnect?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: async () => {
            await DeviceService.disconnect();
            updateConnectionType();
            Alert.alert('Disconnected', 'Device has been disconnected');
          },
        },
      ],
    );
  };

  const handleTestAlarm = async () => {
    try {
      await DeviceService.testDevice('alarm');
      Alert.alert('Success', 'Alarm test completed');
    } catch (error) {
      Alert.alert('Error', 'Failed to test alarm. WiFi connection required.');
    }
  };

  const handleTestServo = async () => {
    try {
      await DeviceService.testDevice('servo');
      Alert.alert('Success', 'Servo test completed');
    } catch (error) {
      Alert.alert('Error', 'Failed to test servo. WiFi connection required.');
    }
  };

  const isConnected = connectionType !== 'none';
  const isWiFi = connectionType === 'wifi';

  return (
    <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Device Connection</Text>
        
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Icon
              name={isConnected ? 'check-circle' : 'cancel'}
              size={24}
              color={isConnected ? '#4CAF50' : '#ccc'}
            />
            <View style={styles.settingTextContainer}>
              <Text style={styles.settingLabel}>Status</Text>
              <Text style={styles.settingValue}>
                {isConnected ? `Connected (${connectionType})` : 'Not Connected'}
              </Text>
            </View>
          </View>
        </View>

        {isConnected ? (
          <TouchableOpacity
            style={styles.disconnectButton}
            onPress={handleDisconnect}>
            <Icon name="link-off" size={20} color="#F44336" />
            <Text style={styles.disconnectButtonText}>Disconnect</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.connectButton}
            onPress={() => navigation.navigate('DeviceConnection')}>
            <Icon name="link" size={20} color="#fff" />
            <Text style={styles.connectButtonText}>Connect to Device</Text>
          </TouchableOpacity>
        )}
      </View>

      {isWiFi && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Device Testing</Text>
          
          <TouchableOpacity style={styles.testButton} onPress={handleTestAlarm}>
            <Icon name="notifications-active" size={24} color="#007AFF" />
            <View style={styles.testButtonText}>
              <Text style={styles.testButtonTitle}>Test Alarm</Text>
              <Text style={styles.testButtonSubtitle}>Play a short alarm beep</Text>
            </View>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.testButton} onPress={handleTestServo}>
            <Icon name="rotate-right" size={24} color="#007AFF" />
            <View style={styles.testButtonText}>
              <Text style={styles.testButtonTitle}>Test Servo</Text>
              <Text style={styles.testButtonSubtitle}>Rotate disk to next slot</Text>
            </View>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>About</Text>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>App Version</Text>
          <Text style={styles.infoValue}>1.0.0</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Device Model</Text>
          <Text style={styles.infoValue}>SmartMed Dispenser</Text>
        </View>
        
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Firmware</Text>
          <Text style={styles.infoValue}>ESP32</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <TouchableOpacity style={styles.supportButton}>
          <Icon name="help-outline" size={24} color="#666" />
          <Text style={styles.supportButtonText}>Help & FAQ</Text>
          <Icon name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.supportButton}>
          <Icon name="description" size={24} color="#666" />
          <Text style={styles.supportButtonText}>User Manual</Text>
          <Icon name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#666',
  },
  settingValue: {
    fontSize: 14,
    color: '#999',
    marginTop: 2,
  },
  connectButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 8,
    marginTop: 12,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  disconnectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 14,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#F44336',
  },
  disconnectButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  testButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  testButtonText: {
    flex: 1,
    marginLeft: 12,
  },
  testButtonTitle: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  testButtonSubtitle: {
    fontSize: 13,
    color: '#999',
    marginTop: 2,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: {
    fontSize: 16,
    color: '#666',
  },
  infoValue: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
  },
  supportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  supportButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
});

export default SettingsScreen;
