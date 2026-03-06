import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Switch,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AnimatedButton} from '../components/AnimatedButton';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';
import {useAnimation} from '../hooks/useAnimation';
import {showToast} from '../components/Toast';
import {LoggerService} from '../services/LoggerService';

const SettingsScreen = ({navigation}: any) => {
  const [connectionType, setConnectionType] = useState<string>('none');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [batteryHealth, setBatteryHealth] = useState<number | null>(null);
  const [firmwareVersion, setFirmwareVersion] = useState<string>('N/A');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    updateConnectionType();
    loadSettings();
    if (connectionType === 'wifi') {
      fetchDeviceInfo();
    }
  }, []);

  const loadSettings = async () => {
    try {
      const notifications = await AsyncStorage.getItem('notificationsEnabled');
      const autoSync = await AsyncStorage.getItem('autoSyncEnabled');
      if (notifications !== null) setNotificationsEnabled(JSON.parse(notifications));
      if (autoSync !== null) setAutoSyncEnabled(JSON.parse(autoSync));
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const fetchDeviceInfo = async () => {
    try {
      const battery = await DeviceService.getBatteryStatus();
      const info = await DeviceService.getDeviceInfo();
      setBatteryHealth(battery.health);
      setFirmwareVersion(info.firmware || 'Unknown');
    } catch (error) {
      console.error('Error fetching device info:', error);
    }
  };

  const updateConnectionType = () => {
    const type = DeviceService.getConnectionType();
    setConnectionType(type);
    if (type === 'wifi') {
      fetchDeviceInfo();
    }
  };

  const handleToggleNotifications = async (value: boolean) => {
    setNotificationsEnabled(value);
    await AsyncStorage.setItem('notificationsEnabled', JSON.stringify(value));
    Alert.alert(
      'Notifications',
      value ? 'Notifications enabled' : 'Notifications disabled',
    );
  };

  const handleToggleAutoSync = async (value: boolean) => {
    setAutoSyncEnabled(value);
    await AsyncStorage.setItem('autoSyncEnabled', JSON.stringify(value));
    if (value && connectionType === 'wifi') {
      DeviceService.enableAutoSync();
    } else {
      DeviceService.disableAutoSync();
    }
  };

  const handleCheckForUpdates = async () => {
    setLoading(true);
    try {
      const updateAvailable = await DeviceService.checkFirmwareUpdate();
      if (updateAvailable) {
        Alert.alert(
          'Update Available',
          'A new firmware version is available. Update now?',
          [
            {text: 'Later', style: 'cancel'},
            {text: 'Update', onPress: () => navigation.navigate('FirmwareUpdate')},
          ],
        );
      } else {
        Alert.alert('No Updates', 'Your device firmware is up to date');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to check for updates. WiFi connection required.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportLogs = async () => {
    try {
      await DeviceService.exportDiagnosticLogs();
      Alert.alert('Success', 'Diagnostic logs exported successfully');
    } catch (error) {
      Alert.alert('Error', 'Failed to export logs');
    }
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
      showToast.success('Alarm test completed successfully');
    } catch (error) {
      LoggerService.error('Failed to test alarm', {error});
      showToast.error('Failed to test alarm. WiFi connection required.');
    }
  };

  const handleTestServo = async () => {
    try {
      await DeviceService.testDevice('servo');
      showToast.success('Servo test completed successfully');
    } catch (error) {
      LoggerService.error('Failed to test servo', {error});
      showToast.error('Failed to test servo. WiFi connection required.');
    }
  };

  const isConnected = connectionType !== 'none';
  const isWiFi = connectionType === 'wifi';

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['#fa709a', '#fee140']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <View style={styles.headerContent}>
          <Icon name="settings" size={32} color="#fff" />
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>Settings</Text>
            <Text style={styles.headerSubtitle}>Manage your device</Text>
          </View>
        </View>
      </LinearGradient>
      
      <ScrollView style={styles.container}>
      {/* Connection Status Section */}
      <SlideInView direction="down">
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="wifi" size={24} color="#007AFF" />
            <Text style={styles.sectionTitle}>Device Connection</Text>
          </View>
          
          <View style={styles.statusCard}>
            <View style={styles.statusIndicator}>
              <View style={[
                styles.statusDot,
                {backgroundColor: isConnected ? '#4CAF50' : '#ccc'}
              ]} />
              <Text style={styles.statusText}>
                {isConnected ? `Connected via ${connectionType.toUpperCase()}` : 'Not Connected'}
              </Text>
            </View>

            {isConnected ? (
              <AnimatedButton
                style={styles.disconnectButton}
                onPress={handleDisconnect}>
                <Icon name="link-off" size={20} color="#F44336" />
                <Text style={styles.disconnectButtonText}>Disconnect</Text>
              </AnimatedButton>
            ) : (
              <AnimatedButton
                style={styles.connectButton}
                onPress={() => navigation.navigate('DeviceConnection')}>
                <Icon name="link" size={20} color="#fff" />
                <Text style={styles.connectButtonText}>Connect to Device</Text>
              </AnimatedButton>
            )}
          </View>
        </View>
      </SlideInView>

      {/* Device Testing Section - Only show when WiFi connected */}
      {isWiFi && (
        <FadeInView>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="build" size={24} color="#FF9800" />
              <Text style={styles.sectionTitle}>Device Testing</Text>
            </View>
            
            <AnimatedButton style={styles.testButton} onPress={handleTestAlarm}>
              <View style={styles.testIconContainer}>
                <Icon name="notifications-active" size={24} color="#007AFF" />
              </View>
              <View style={styles.testButtonText}>
                <Text style={styles.testButtonTitle}>Test Alarm</Text>
                <Text style={styles.testButtonSubtitle}>Play a short alarm beep</Text>
              </View>
              <Icon name="chevron-right" size={24} color="#ccc" />
            </AnimatedButton>

            <AnimatedButton style={styles.testButton} onPress={handleTestServo}>
              <View style={styles.testIconContainer}>
                <Icon name="rotate-right" size={24} color="#007AFF" />
              </View>
              <View style={styles.testButtonText}>
                <Text style={styles.testButtonTitle}>Test Servo</Text>
                <Text style={styles.testButtonSubtitle}>Rotate disk to next slot</Text>
              </View>
              <Icon name="chevron-right" size={24} color="#ccc" />
            </AnimatedButton>
          </View>
        </FadeInView>
      )}

      {/* Preferences Section */}
      <SlideInView direction="left">
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="settings" size={24} color="#9C27B0" />
            <Text style={styles.sectionTitle}>Preferences</Text>
          </View>
          
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Icon name="notifications" size={24} color="#666" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Notifications</Text>
                <Text style={styles.settingValue}>
                  {notificationsEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </View>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={handleToggleNotifications}
              trackColor={{false: '#ccc', true: '#007AFF'}}
              thumbColor={notificationsEnabled ? '#fff' : '#f4f3f4'}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Icon name="sync" size={24} color="#666" />
              <View style={styles.settingTextContainer}>
                <Text style={styles.settingLabel}>Auto-Sync</Text>
                <Text style={styles.settingValue}>
                  {autoSyncEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </View>
            </View>
            <Switch
              value={autoSyncEnabled}
              onValueChange={handleToggleAutoSync}
              trackColor={{false: '#ccc', true: '#007AFF'}}
              thumbColor={autoSyncEnabled ? '#fff' : '#f4f3f4'}
            />
          </View>
        </View>
      </SlideInView>

      {/* Device Info Section */}
      <ScaleInView>
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="info" size={24} color="#2196F3" />
            <Text style={styles.sectionTitle}>About</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>App Version</Text>
            <Text style={styles.infoValue}>1.0.0</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Device Model</Text>
            <Text style={styles.infoValue}>SmartMed Dispenser</Text>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Firmware</Text>
            <Text style={styles.infoValue}>ESP32</Text>
          </View>
        </View>
      </ScaleInView>

      {/* Support Section */}
      <SlideInView direction="right">
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Icon name="help" size={24} color="#4CAF50" />
            <Text style={styles.sectionTitle}>Support</Text>
          </View>
          
          <AnimatedButton 
            style={styles.supportButton}
            onPress={() => navigation.navigate('Logger')}
          >
            <View style={styles.supportIconContainer}>
              <Icon name="bug-report" size={24} color="#666" />
            </View>
            <Text style={styles.supportButtonText}>App Logger</Text>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </AnimatedButton>
          
          <AnimatedButton 
            style={styles.supportButton}
            onPress={() => navigation.navigate('Developer')}
          >
            <View style={styles.supportIconContainer}>
              <Icon name="code" size={24} color="#666" />
            </View>
            <Text style={styles.supportButtonText}>Developer Options</Text>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </AnimatedButton>
          
          <AnimatedButton style={styles.supportButton}>
            <View style={styles.supportIconContainer}>
              <Icon name="help-outline" size={24} color="#666" />
            </View>
            <Text style={styles.supportButtonText}>Help & FAQ</Text>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </AnimatedButton>
          
          <AnimatedButton style={styles.supportButton}>
            <View style={styles.supportIconContainer}>
              <Icon name="description" size={24} color="#666" />
            </View>
            <Text style={styles.supportButtonText}>User Manual</Text>
            <Icon name="chevron-right" size={24} color="#ccc" />
          </AnimatedButton>
        </View>
      </SlideInView>

      <View style={{height: 40}} />
    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },
  container: {
    flex: 1,
  },
  section: {
    backgroundColor: '#fff',
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginLeft: 8,
  },
  statusCard: {
    paddingVertical: 8,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    color: '#333',
    fontWeight: '500',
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
    color: '#333',
    fontWeight: '500',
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
    borderWidth: 1,
    borderColor: '#F44336',
    backgroundColor: '#FFF5F5',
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
    backgroundColor: '#fff',
  },
  testIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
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
  divider: {
    height: 1,
    backgroundColor: '#f0f0f0',
    marginVertical: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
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
    backgroundColor: '#fff',
  },
  supportIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  supportButtonText: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    marginLeft: 12,
  },
});

export default SettingsScreen;
