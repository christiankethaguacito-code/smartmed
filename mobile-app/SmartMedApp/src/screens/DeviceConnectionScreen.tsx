import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Linking,
  FlatList,
  Animated,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {WIFI_CONFIG} from '../config/config';
import {LoggerService} from '../services/LoggerService';
import {Card, StatusBadge, ConnectionIndicator, FeatureCard, SectionHeader} from '../components/UIComponents';
import {showToast} from '../components/Toast';

const DeviceConnectionScreen = ({navigation}: any) => {
  const [connecting, setConnecting] = useState(false);
  const [connectionType, setConnectionType] = useState<'wifi' | 'bluetooth' | null>(null);
  const [scanning, setScanning] = useState(false);
  const [devices, setDevices] = useState<any[]>([]);
  const [wifiSignalStrength, setWifiSignalStrength] = useState<number | null>(null);
  const scanAnimation = new Animated.Value(0);

  useEffect(() => {
    if (scanning) {
      Animated.loop(
        Animated.timing(scanAnimation, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
      ).start();
    }
  }, [scanning]);

  const startScanning = () => {
    setScanning(true);
    setDevices([]);
    // Simulate device discovery
    setTimeout(() => {
      setScanning(false);
    }, 5000);
  };

  const handleConnectWiFi = async (retryCount = 0) => {
    LoggerService.info('User initiated WiFi connection', {retryCount});
    setConnecting(true);
    setConnectionType('wifi');
    
    try {
      const connected = await DeviceService.connectViaWiFi();
      
      if (connected) {
        const signalStrength = await DeviceService.getWiFiSignalStrength();
        setWifiSignalStrength(signalStrength);
        LoggerService.success('WiFi connection established', {signalStrength});
        const quality = signalStrength >= 75 ? 'Excellent' : signalStrength >= 50 ? 'Good' : signalStrength >= 25 ? 'Fair' : 'Weak';
        showToast.success(`Connected via WiFi - Signal: ${quality} (${signalStrength}%)`);
        setTimeout(() => navigation.goBack(), 1000);
      } else {
        if (retryCount < 2) {
          LoggerService.warning(`WiFi connection attempt ${retryCount + 1} failed`);
          // Auto-retry without showing alert
          setTimeout(() => handleConnectWiFi(retryCount + 1), 1500);
        } else {
          LoggerService.error('WiFi connection failed after 3 attempts');
          showToast.error(`Connection failed. Please connect to "${WIFI_CONFIG.SSID}" WiFi first.`, {
            label: 'WiFi Settings',
            onPress: () => Linking.openSettings(),
          });
          setConnecting(false);
          setConnectionType(null);
        }
      }
    } catch (error) {
      LoggerService.error('WiFi connection exception', {error: error instanceof Error ? error.message : error});
      showToast.error('Failed to connect via WiFi. Check your network settings.');
      setConnecting(false);
      setConnectionType(null);
    }
  };

  const handleConnectBluetooth = async () => {
    LoggerService.info('User initiated Bluetooth connection');
    setConnecting(true);
    setConnectionType('bluetooth');
    
    try {
      setScanning(true);
      const deviceList = await DeviceService.scanBluetoothDevices();
      setDevices(deviceList);
      setScanning(false);
      
      if (deviceList.length === 0) {
        LoggerService.warning('No BLE devices found during scan');
        showToast.warning('No devices found. Make sure your SmartMed device is powered on and within range.', {
          label: 'Scan Again',
          onPress: () => handleConnectBluetooth(),
        });
        setConnecting(false);
        setConnectionType(null);
        return;
      }
      
      // Auto-connect to first device or show list
      const connected = await DeviceService.connectViaBluetooth(deviceList[0].id);
      
      if (connected) {
        LoggerService.success('Bluetooth connection established', {deviceName: deviceList[0].name});
        showToast.success(`Connected to ${deviceList[0].name || 'SmartMed Device'} via Bluetooth`);
        setTimeout(() => navigation.goBack(), 1000);
      } else {
        LoggerService.error('Bluetooth connection failed');
        showToast.error('Could not connect to SmartMed device. Please try again.');
      }
    } catch (error: any) {
      LoggerService.error('Bluetooth connection exception', {error: error.message});
      showToast.error(error.message || 'Failed to connect via Bluetooth. Check permissions.');
    } finally {
      setConnecting(false);
      setConnectionType(null);
      setScanning(false);
    }
  };

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['#30cfd0', '#330867']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.gradientHeader}>
        <View style={styles.headerContent}>
          <View style={styles.iconCircle}>
            <Icon name="settings-input-antenna" size={40} color="#fff" />
          </View>
          <Text style={styles.title}>Connect Device</Text>
          <Text style={styles.subtitle}>
            Choose your preferred connection method
          </Text>
        </View>
      </LinearGradient>
      
      <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent}>

      <View style={styles.optionsContainer}>
        {/* WiFi Direct Card */}
        <TouchableOpacity
          style={[styles.connectionCard, styles.wifiCard, connecting && connectionType === 'wifi' && styles.cardConnecting]}
          onPress={handleConnectWiFi}
          disabled={connecting}
          activeOpacity={0.7}>
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconContainer, styles.wifiIcon]}>
                <Icon name="wifi" size={32} color="#FFFFFF" />
              </View>
              <StatusBadge status="success" text="Recommended" icon="star" />
            </View>
            
            <Text style={styles.cardTitle}>WiFi Direct</Text>
            <Text style={styles.cardDescription}>
              Full control with all advanced features enabled
            </Text>

            <SectionHeader title="Available Features" />
            
            <FeatureCard
              icon="event"
              iconColor="#1E88E5"
              iconBackground="#E3F2FD"
              title="Schedule Management"
              description="View, create, and manage medication schedules"
              available={true}
            />
            <FeatureCard
              icon="medication"
              iconColor="#4CAF50"
              iconBackground="#E8F5E9"
              title="Manual Dispense"
              description="Trigger immediate medication dispensing"
              available={true}
            />
            <FeatureCard
              icon="battery-charging-full"
              iconColor="#FF9800"
              iconBackground="#FFF3E0"
              title="Battery & Status"
              description="Real-time battery level and device information"
              available={true}
            />
            <FeatureCard
              icon="system-update"
              iconColor="#9C27B0"
              iconBackground="#F3E5F5"
              title="Firmware Updates"
              description="Update device firmware remotely"
              available={true}
            />

            <View style={styles.instructionBox}>
              <View style={styles.instructionHeader}>
                <Icon name="info-outline" size={18} color="#1565C0" />
                <Text style={styles.instructionTitle}>Connection Steps</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={styles.stepNumber}><Text style={styles.stepText}>1</Text></View>
                <Text style={styles.instructionText}>Open WiFi settings on your device</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={styles.stepNumber}><Text style={styles.stepText}>2</Text></View>
                <Text style={styles.instructionText}>Connect to "{WIFI_CONFIG.SSID}"</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={styles.stepNumber}><Text style={styles.stepText}>3</Text></View>
                <Text style={styles.instructionText}>Password: {WIFI_CONFIG.PASSWORD}</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={styles.stepNumber}><Text style={styles.stepText}>4</Text></View>
                <Text style={styles.instructionText}>Return here and tap Connect</Text>
              </View>
            </View>

            {connecting && connectionType === 'wifi' ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#1E88E5" />
                <Text style={styles.loadingText}>Connecting to WiFi...</Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.connectButtonContainer, styles.wifiButton]} disabled={connecting}>
                <Icon name="wifi" size={20} color="#FFFFFF" style={{marginRight: 8}} />
                <Text style={styles.connectButtonText}>Connect via WiFi</Text>
                <Icon name="arrow-forward" size={20} color="#FFFFFF" style={{marginLeft: 8}} />
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>

        {/* Bluetooth Card */}
        <TouchableOpacity
          style={[styles.connectionCard, styles.bluetoothCard, connecting && connectionType === 'bluetooth' && styles.cardConnecting]}
          onPress={handleConnectBluetooth}
          disabled={connecting}
          activeOpacity={0.7}>
          <View style={styles.cardContent}>
            <View style={styles.cardHeader}>
              <View style={[styles.iconContainer, styles.bluetoothIcon]}>
                <Icon name="bluetooth" size={32} color="#FFFFFF" />
              </View>
              <StatusBadge status="info" text="Basic Control" icon="bluetooth" />
            </View>
            
            <Text style={styles.cardTitle}>Bluetooth</Text>
            <Text style={styles.cardDescription}>
              Essential features for quick medication control
            </Text>

            <SectionHeader title="Available Features" />
            
            <FeatureCard
              icon="medication"
              iconColor="#4CAF50"
              iconBackground="#E8F5E9"
              title="Manual Dispense"
              description="Trigger immediate medication dispensing"
              available={true}
            />
            <FeatureCard
              icon="add-circle"
              iconColor="#1E88E5"
              iconBackground="#E3F2FD"
              title="Add Schedules"
              description="Create new medication schedules"
              available={true}
            />
            <FeatureCard
              icon="toggle-on"
              iconColor="#FF9800"
              iconBackground="#FFF3E0"
              title="Toggle Schedules"
              description="Enable or disable existing schedules"
              available={true}
            />
            <FeatureCard
              icon="battery-charging-full"
              iconColor="#757575"
              iconBackground="#F5F5F5"
              title="Battery & Advanced"
              description="Not available via Bluetooth"
              available={false}
            />

            <View style={styles.instructionBox}>
              <View style={styles.instructionHeader}>
                <Icon name="info-outline" size={18} color="#4527A0" />
                <Text style={styles.instructionTitle}>Connection Steps</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={[styles.stepNumber, styles.stepNumberBluetooth]}><Text style={styles.stepText}>1</Text></View>
                <Text style={styles.instructionText}>Enable Bluetooth on your phone</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={[styles.stepNumber, styles.stepNumberBluetooth]}><Text style={styles.stepText}>2</Text></View>
                <Text style={styles.instructionText}>Ensure SmartMed device is powered on</Text>
              </View>
              <View style={styles.instructionStep}>
                <View style={[styles.stepNumber, styles.stepNumberBluetooth]}><Text style={styles.stepText}>3</Text></View>
                <Text style={styles.instructionText}>Tap Connect to scan for devices</Text>
              </View>
            </View>

            {connecting && connectionType === 'bluetooth' ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="small" color="#5E35B1" />
                <Text style={styles.loadingText}>
                  {scanning ? 'Scanning for devices...' : 'Connecting to Bluetooth...'}
                </Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.connectButtonContainer, styles.bluetoothButton]} disabled={connecting}>
                <Icon name="bluetooth" size={20} color="#FFFFFF" style={{marginRight: 8}} />
                <Text style={styles.connectButtonText}>Connect via Bluetooth</Text>
                <Icon name="arrow-forward" size={20} color="#FFFFFF" style={{marginLeft: 8}} />
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>

        {/* Help Card */}
        <Card style={styles.helpCard}>
          <View style={styles.helpHeader}>
            <Icon name="help-outline" size={24} color="#1E88E5" />
            <Text style={styles.helpTitle}>Need Help?</Text>
          </View>
          <Text style={styles.helpText}>
            For best performance, we recommend using WiFi Direct which provides access to all features.
            Bluetooth is ideal for quick tasks when you're away from the WiFi network.
          </Text>
        </Card>
      </View>
    </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  gradientHeader: {
    paddingTop: 50,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerContent: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#fff',
    opacity: 0.9,
    textAlign: 'center',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 24,
  },
  optionsContainer: {
    padding: 16,
  },
  connectionCard: {
    borderRadius: 20,
    marginBottom: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  cardConnecting: {
    opacity: 0.7,
  },
  wifiCard: {
    backgroundColor: '#E3F2FD',
  },
  bluetoothCard: {
    backgroundColor: '#EDE7F6',
  },
  cardContent: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  wifiIcon: {
    backgroundColor: '#1E88E5',
  },
  bluetoothIcon: {
    backgroundColor: '#5E35B1',
  },
  cardTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#616161',
    lineHeight: 20,
    marginBottom: 20,
  },
  instructionBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    padding: 16,
    borderRadius: 12,
    marginTop: 16,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#1E88E5',
  },
  instructionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#212121',
    marginLeft: 8,
  },
  instructionStep: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  stepNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#1E88E5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberBluetooth: {
    backgroundColor: '#5E35B1',
  },
  stepText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  instructionText: {
    fontSize: 13,
    color: '#424242',
    flex: 1,
    lineHeight: 18,
  },
  connectButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  wifiButton: {
    backgroundColor: '#1E88E5',
  },
  bluetoothButton: {
    backgroundColor: '#5E35B1',
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 14,
    color: '#616161',
    fontWeight: '500',
  },
  helpCard: {
    marginTop: 8,
  },
  helpHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  helpTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#212121',
    marginLeft: 8,
  },
  helpText: {
    fontSize: 13,
    color: '#616161',
    lineHeight: 20,
  },
});

export default DeviceConnectionScreen;
