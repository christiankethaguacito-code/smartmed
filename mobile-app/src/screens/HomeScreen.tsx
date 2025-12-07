import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DeviceService from '../services/DeviceService';

const HomeScreen = ({navigation}: any) => {
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [batteryStatus, setBatteryStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    const isConnected = DeviceService.isConnected();
    setConnected(isConnected);
    if (isConnected) {
      fetchStatus();
    }
  };

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const status = await DeviceService.getStatus();
      setDeviceStatus(status);

      if (DeviceService.getConnectionType() === 'wifi') {
        const battery = await DeviceService.getBatteryStatus();
        setBatteryStatus(battery);
      }
    } catch (error) {
      console.error('Error fetching status:', error);
      Alert.alert('Error', 'Failed to fetch device status');
    } finally {
      setLoading(false);
    }
  };

  const handleManualDispense = async () => {
    try {
      await DeviceService.manualDispense();
      Alert.alert('Success', 'Manual dispensing started');
      setTimeout(fetchStatus, 1000);
    } catch (error) {
      Alert.alert('Error', 'Failed to dispense medication');
    }
  };

  const getStateText = (state: number) => {
    const states = ['Idle', 'Alarm Triggered', 'Waiting for Hand', 'Dispensing', 'Pill Dropped', 'Error'];
    return states[state] || 'Unknown';
  };

  const getBatteryColor = (percentage: number) => {
    if (percentage > 50) return '#4CAF50';
    if (percentage > 20) return '#FF9800';
    return '#F44336';
  };

  if (!connected) {
    return (
      <View style={styles.container}>
        <View style={styles.disconnectedContainer}>
          <Icon name="bluetooth-disabled" size={80} color="#ccc" />
          <Text style={styles.disconnectedText}>Not Connected</Text>
          <TouchableOpacity
            style={styles.connectButton}
            onPress={() => navigation.navigate('DeviceConnection')}>
            <Text style={styles.connectButtonText}>Connect to Device</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={fetchStatus} />
      }>
      <View style={styles.header}>
        <Text style={styles.title}>SmartMed Dispenser</Text>
        <View style={styles.connectionBadge}>
          <Icon name="check-circle" size={16} color="#4CAF50" />
          <Text style={styles.connectionText}>
            {DeviceService.getConnectionType() === 'wifi' ? 'WiFi' : 'Bluetooth'}
          </Text>
        </View>
      </View>

      {batteryStatus && (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Icon name="battery-std" size={24} color={getBatteryColor(batteryStatus.percentage)} />
            <Text style={styles.cardTitle}>Battery</Text>
          </View>
          <Text style={[styles.batteryText, {color: getBatteryColor(batteryStatus.percentage)}]}>
            {batteryStatus.percentage}%
          </Text>
          <Text style={styles.cardSubtext}>
            {batteryStatus.voltage.toFixed(2)}V
          </Text>
          {batteryStatus.isLow && (
            <Text style={styles.warningText}>⚠️ Low Battery</Text>
          )}
        </View>
      )}

      {deviceStatus && (
        <>
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Icon name="info-outline" size={24} color="#2196F3" />
              <Text style={styles.cardTitle}>Device Status</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>State:</Text>
              <Text style={styles.statusValue}>
                {getStateText(deviceStatus.state)}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Alarm:</Text>
              <Text style={[styles.statusValue, deviceStatus.alarmActive && styles.alertText]}>
                {deviceStatus.alarmActive ? 'Active' : 'Inactive'}
              </Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Current Slot:</Text>
              <Text style={styles.statusValue}>{deviceStatus.currentSlot + 1} of 6</Text>
            </View>
            <View style={styles.statusRow}>
              <Text style={styles.statusLabel}>Schedules:</Text>
              <Text style={styles.statusValue}>{deviceStatus.scheduleCount}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.dispenseButton}
            onPress={handleManualDispense}>
            <Icon name="local-pharmacy" size={24} color="#fff" />
            <Text style={styles.dispenseButtonText}>Manual Dispense</Text>
          </TouchableOpacity>
        </>
      )}

      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Schedule')}>
          <Icon name="schedule" size={32} color="#007AFF" />
          <Text style={styles.actionButtonText}>Schedules</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => navigation.navigate('Settings')}>
          <Icon name="settings" size={32} color="#007AFF" />
          <Text style={styles.actionButtonText}>Settings</Text>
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
  header: {
    backgroundColor: '#007AFF',
    padding: 20,
    paddingTop: 40,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 10,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
  },
  connectionText: {
    color: '#fff',
    marginLeft: 6,
    fontSize: 12,
    fontWeight: '600',
  },
  card: {
    backgroundColor: '#fff',
    margin: 16,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
    color: '#333',
  },
  batteryText: {
    fontSize: 48,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 10,
  },
  cardSubtext: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  warningText: {
    color: '#F44336',
    textAlign: 'center',
    marginTop: 10,
    fontWeight: '600',
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  statusLabel: {
    fontSize: 16,
    color: '#666',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  alertText: {
    color: '#F44336',
  },
  dispenseButton: {
    backgroundColor: '#4CAF50',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dispenseButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
  quickActions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 16,
  },
  actionButton: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 12,
    width: '45%',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionButtonText: {
    marginTop: 8,
    fontSize: 14,
    color: '#333',
    fontWeight: '600',
  },
  disconnectedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  disconnectedText: {
    fontSize: 20,
    color: '#999',
    marginTop: 20,
    marginBottom: 30,
  },
  connectButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 25,
  },
  connectButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default HomeScreen;
