import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  RefreshControl,
  ScrollView,
  Animated,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {useFocusEffect} from '@react-navigation/native';
import {showToast} from '../components/Toast';
import {useApp} from '../context/AppContext';

const HomeScreen = ({navigation}: any) => {
  const {deviceState, refreshDevice, startLiveUpdates, stopLiveUpdates} = useApp();
  const {deviceStatus, batteryStatus, connected, loading} = deviceState;
  const [lastUpdate, setLastUpdate] = useState<Date | null>(null);
  const pulseAnim = new Animated.Value(1);

  useEffect(() => {
    startPulseAnimation();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      startLiveUpdates();
      return () => stopLiveUpdates();
    }, [])
  );

  useEffect(() => {
    if (deviceStatus) {
      setLastUpdate(new Date());
    }
  }, [deviceStatus]);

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

  const onRefresh = async () => {
    await refreshDevice(true);
  };

  const handleManualDispense = () => {
    Alert.alert(
      'Manual Dispense',
      'Select which medicine slot to dispense:',
      [
        {
          text: 'Slot 1 (Medicine 1)',
          onPress: () => dispenseSlot(1),
        },
        {
          text: 'Slot 2 (Medicine 2)',
          onPress: () => dispenseSlot(2),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ],
    );
  };

  const dispenseSlot = async (slot: number) => {
    try {
      await DeviceService.manualDispense(slot);
      showToast.success(`Slot ${slot} dispensing started`);
      setTimeout(() => refreshDevice(true), 1000);
    } catch (error) {
      showToast.error('Failed to dispense medication');
    }
  };

  const getStateText = (state: number, alarmActive?: boolean) => {
    if (alarmActive) return 'Alarm Active!';
    const states = ['Idle', 'Alarm Active!', 'Waiting', 'Dispensing', 'Complete', 'Error'];
    return states[state] || 'Idle';
  };

  const getStateColor = (state: number, alarmActive?: boolean) => {
    if (alarmActive) return '#FF9800';
    const colors = ['#4CAF50', '#FF9800', '#2196F3', '#9C27B0', '#4CAF50', '#F44336'];
    return colors[state] || '#4CAF50';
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
        <RefreshControl refreshing={loading} onRefresh={onRefresh} />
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
              value={connected && deviceStatus ? getStateText(deviceStatus.state, deviceStatus.alarmActive) : 'Offline'}
              icon="power-settings-new"
              color={connected && deviceStatus ? getStateColor(deviceStatus.state, deviceStatus.alarmActive) : '#999'}
            />
            <StatusRow 
              label="Medicine Slots" 
              value={connected ? 'Slot 1 & Slot 2' : '- / -'}
              icon="medication"
              color={connected ? '#333' : '#999'}
            />
            <StatusRow 
              label="Alarm" 
              value={connected && deviceStatus ? (deviceStatus.alarmActive ? '🔔 RINGING!' : 'Silent') : 'Offline'}
              icon={connected && deviceStatus && deviceStatus.alarmActive ? "notifications-active" : "notifications-off"}
              color={connected && deviceStatus ? (deviceStatus.alarmActive ? '#FF9800' : '#4CAF50') : '#999'}
            />
            <StatusRow 
              label="TOF Sensor" 
              value={connected && deviceStatus ? (deviceStatus.tofSensorReady ? (deviceStatus.medicineTakenByTOF ? '✅ Medicine Taken' : `${deviceStatus.tofDistance || 0}mm`) : 'Not Ready') : 'Offline'}
              icon="sensors"
              color={connected && deviceStatus ? (deviceStatus.medicineTakenByTOF ? '#4CAF50' : (deviceStatus.tofSensorReady ? '#2196F3' : '#999')) : '#999'}
            />
            {connected && deviceStatus && !deviceStatus.tofSensorReady && (
              <TouchableOpacity
                style={styles.retrySensorButton}
                onPress={async () => {
                  try {
                    showToast('Reinitializing TOF sensor...', 'info');
                    const result = await DeviceService.reinitSensor();
                    if (result?.sensorReady) {
                      showToast('TOF sensor initialized!', 'success');
                      await refreshDevice(true);
                    } else {
                      showToast('Sensor not detected. Check wiring.', 'error');
                    }
                  } catch (e) {
                    showToast('Failed to reinit sensor', 'error');
                  }
                }}>
                <Icon name="refresh" size={16} color="#2196F3" />
                <Text style={styles.retrySensorText}>Retry Sensor</Text>
              </TouchableOpacity>
            )}
            <StatusRow 
              label="Device Time" 
              value={connected && deviceStatus ? deviceStatus.time : '--:--'}
              icon="access-time"
              color={connected ? '#333' : '#999'}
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
  retrySensorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    marginTop: -4,
    marginBottom: 8,
    gap: 4,
  },
  retrySensorText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#2196F3',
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
