import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
  Animated,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {useFocusEffect} from '@react-navigation/native';
import {showToast} from '../components/Toast';

const HomeScreen = ({navigation}: any) => {
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [batteryStatus, setBatteryStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    checkConnection();
    startPulseAnimation();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      checkConnection();
    }, [])
  );

  useEffect(() => {
    if (!connected) return;
    const interval = setInterval(() => {
      fetchStatus();
    }, 5000);
    return () => clearInterval(interval);
  }, [connected]);

  const startPulseAnimation = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.2,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  };

  const checkConnection = async () => {
    const isConnected = DeviceService.isConnected();
    console.log('[HomeScreen] Connection status:', isConnected);
    setConnected(isConnected);
    if (isConnected) {
      fetchStatus();
    } else {
      setDeviceStatus(null);
      setBatteryStatus(null);
      setLastUpdate(null);
    }
  };

  const fetchStatus = async () => {
    if (!connected) return;
    
    setLoading(true);
    try {
      const status = await DeviceService.getStatus();
      setDeviceStatus(status);
      setLastUpdate(new Date());

      if (DeviceService.getConnectionType() === 'wifi') {
        const battery = await DeviceService.getBatteryStatus();
        setBatteryStatus(battery);
      }
    } catch (error) {
      console.error('Error fetching status:', error);
      showToast.error('Failed to fetch device status');
    } finally {
      setLoading(false);
    }
  };

  const handleManualDispense = async () => {
    try {
      await DeviceService.manualDispense();
      showToast.success('Manual dispensing started');
      setTimeout(fetchStatus, 1000);
    } catch (error) {
      showToast.error('Failed to dispense medication');
    }
  };

  const getStateText = (state: number) => {
    const states = ['Idle', 'Alarm Triggered', 'Waiting for Hand', 'Dispensing', 'Pill Dropped', 'Error'];
    return states[state] || 'Unknown';
  };

  const getStateColor = (state: number) => {
    const colors = ['#4CAF50', '#FF9800', '#2196F3', '#9C27B0', '#4CAF50', '#F44336'];
    return colors[state] || '#666';
  };

  const getBatteryColor = (percentage: number) => {
    if (percentage > 50) return '#4CAF50';
    if (percentage > 20) return '#FF9800';
    return '#F44336';
  };

  const getBatteryIcon = (percentage: number) => {
    if (percentage > 90) return 'battery-full';
    if (percentage > 60) return 'battery-80';
    if (percentage > 30) return 'battery-50';
    if (percentage > 10) return 'battery-20';
    return 'battery-alert';
  };

  const StatusRow = ({ label, value, icon, color, isLast }: any) => (
    <View style={[styles.tableRow, !isLast && styles.tableRowBorder]}>
      <View style={styles.tableRowLeft}>
        <Icon name={icon} size={20} color={connected ? "#666" : "#ccc"} />
        <Text style={styles.tableLabel}>{label}</Text>
      </View>
      <Text style={[styles.tableValue, { color: color || '#333' }]}>{value}</Text>
    </View>
  );

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={fetchStatus} />
      }>
      {/* Compact Header */}
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.headerGradient}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerTitle}>SmartMed</Text>
            <Text style={styles.headerSubtitle}>Dispenser</Text>
          </View>
          <View style={styles.headerBadges}>
            <View style={styles.connectionBadge}>
              <View style={[styles.connectedDot, { backgroundColor: connected ? '#4CAF50' : '#F44336' }]} />
              <Text style={styles.connectionText}>
                {connected ? (DeviceService.getConnectionType() === 'wifi' ? 'WiFi' : 'BT') : 'Offline'}
              </Text>
            </View>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.contentContainer}>
        {/* Compact Status Table */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Device Status</Text>
            {connected && (
              <View style={styles.liveIndicator}>
                <Animated.View style={[styles.liveDot, {transform: [{scale: pulseAnim}]}]} />
                <Text style={styles.liveText}>LIVE</Text>
              </View>
            )}
          </View>
          
          <View style={styles.tableContainer}>
            <StatusRow 
              label="State" 
              value={connected && deviceStatus ? getStateText(deviceStatus.state) : 'Offline'}
              icon="power-settings-new"
              color={connected && deviceStatus ? getStateColor(deviceStatus.state) : '#999'}
            />
            <StatusRow 
              label="Current Slot" 
              value={connected && deviceStatus ? `${deviceStatus.currentSlot + 1} / 6` : '- / -'}
              icon="inventory-2"
              color={connected ? '#333' : '#999'}
            />
            <StatusRow 
              label="Alarm" 
              value={connected && deviceStatus ? (deviceStatus.alarmActive ? 'Active' : 'Inactive') : 'Offline'}
              icon={connected && deviceStatus && deviceStatus.alarmActive ? "notifications-active" : "notifications-off"}
              color={connected && deviceStatus ? (deviceStatus.alarmActive ? '#FF9800' : '#4CAF50') : '#999'}
            />
            <StatusRow 
              label="Schedules" 
              value={connected && deviceStatus ? deviceStatus.scheduleCount : '-'}
              icon="event-note"
              color={connected ? '#333' : '#999'}
              isLast={true}
            />
          </View>
        </View>

        {/* Connect Button (if offline) */}
        {!connected && (
          <TouchableOpacity
            style={styles.connectButton}
            onPress={() => navigation.navigate('DeviceConnection')}>
            <LinearGradient
              colors={['#fff', '#f8f9fa']}
              style={styles.connectButtonGradient}>
              <Icon name="bluetooth-searching" size={20} color="#667eea" />
              <Text style={styles.connectButtonText}>Connect Device</Text>
            </LinearGradient>
          </TouchableOpacity>
        )}

        {/* Battery (if wifi) */}
        {connected && batteryStatus && (
          <View style={styles.card}>
            <View style={styles.batteryRow}>
              <View style={styles.batteryInfo}>
                <Icon name={getBatteryIcon(batteryStatus.level)} size={24} color={getBatteryColor(batteryStatus.level)} />
                <Text style={styles.batteryLabel}>Battery</Text>
              </View>
              <Text style={[styles.batteryValue, {color: getBatteryColor(batteryStatus.level)}]}>
                {batteryStatus.level}%
              </Text>
            </View>
          </View>
        )}

        {/* Compact Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity
            style={[styles.actionButton, { opacity: connected ? 1 : 0.6 }]}
            onPress={connected ? handleManualDispense : () => showToast.info('Connect device to dispense')}
            disabled={!connected}>
            <LinearGradient
              colors={connected ? ['#4CAF50', '#45a049'] : ['#e0e0e0', '#d0d0d0']}
              style={styles.actionGradient}>
              <Icon name="healing" size={24} color="#fff" />
              <Text style={styles.actionText}>Dispense</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Schedule')}>
            <LinearGradient
              colors={['#4facfe', '#00f2fe']}
              style={styles.actionGradient}>
              <Icon name="schedule" size={24} color="#fff" />
              <Text style={styles.actionText}>Schedule</Text>
            </LinearGradient>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => navigation.navigate('Settings')}>
            <LinearGradient
              colors={['#43e97b', '#38f9d7']}
              style={styles.actionGradient}>
              <Icon name="settings" size={24} color="#fff" />
              <Text style={styles.actionText}>Settings</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>

      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  headerGradient: {
    paddingTop: 40,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#e0e0e0',
    fontWeight: '500',
  },
  headerBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  connectedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  connectionText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '700',
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#4CAF50',
  },
  liveText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4CAF50',
  },
  tableContainer: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 4,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
  },
  tableRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tableRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tableLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  tableValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  connectButton: {
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
  },
  connectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  connectButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#667eea',
  },
  batteryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  batteryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  batteryLabel: {
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  batteryValue: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
    marginTop: 4,
    marginBottom: 4,
  },
  actionsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    elevation: 2,
  },
  actionGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 100,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
});

export default HomeScreen;
