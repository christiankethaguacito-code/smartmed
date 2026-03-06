import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Alert,
  RefreshControl,
  ScrollView,
  Dimensions,
  Animated,
  TouchableOpacity,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {Button, Card, StatusCard, StatusBadge, BatteryIndicator} from '../components';
import {AnimatedButton} from '../components/AnimatedButton';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';
import {colors, spacing, borderRadius, shadows, typography} from '../theme';
import {LoggerService} from '../services/LoggerService';
import {useAnimation, usePulseAnimation} from '../hooks/useAnimation';
import {showToast} from '../components/Toast';

const HomeScreen = ({navigation}: any) => {
  const [deviceStatus, setDeviceStatus] = useState<any>(null);
  const [batteryStatus, setBatteryStatus] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [dispensing, setDispensing] = useState(false);
  const {fadeAnim, slideAnim} = useAnimation();
  const {pulseAnim, startPulse, stopPulse} = usePulseAnimation();

  useEffect(() => {
    // Start pulse animation
    startPulse();
    
    // Small delay to allow DeviceService to initialize
    const timer = setTimeout(() => {
      checkConnection();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Auto-refresh every 10 seconds if connected and enabled
    if (!autoRefresh || !connected) return;
    
    const interval = setInterval(() => {
      fetchStatus();
    }, 10000);
    
    return () => clearInterval(interval);
  }, [autoRefresh, connected]);

  const checkConnection = async () => {
    const isConnected = DeviceService.isConnected();
    setConnected(isConnected);
    if (isConnected) {
      // Immediately fetch status when connected
      setTimeout(() => fetchStatus(), 100);
    }
  };

  const fetchStatus = async () => {
    // Skip if not connected to avoid errors
    if (!DeviceService.isConnected()) {
      return;
    }
    
    setLoading(true);
    try {
      const status = await DeviceService.getStatus();
      setDeviceStatus(status);

      if (DeviceService.getConnectionType() === 'wifi') {
        const battery = await DeviceService.getBatteryStatus();
        setBatteryStatus(battery);
      }
    } catch (error) {
      // Log silently to LoggerService
      LoggerService.error('Failed to fetch device status', {
        error: error instanceof Error ? error.message : String(error),
        connected: DeviceService.isConnected(),
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManualDispense = async () => {
    if (dispensing) return;
    
    Alert.alert(
      'Manual Dispense',
      'Are you sure you want to manually dispense medication?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Dispense',
          style: 'default',
          onPress: async () => {
            setDispensing(true);
            startPulse();
            try {
              await DeviceService.manualDispense();
              showToast.success('Manual dispensing started successfully');
              setTimeout(() => {
                fetchStatus();
                setDispensing(false);
                stopPulse();
              }, 3000);
            } catch (error) {
              LoggerService.error('Failed to dispense medication', {
                error: error instanceof Error ? error.message : String(error),
              });
              showToast.error('Failed to dispense medication. Please try again.');
              setDispensing(false);
              stopPulse();
            }
          },
        },
      ],
    );
  };

  const getStateText = (state: number) => {
    const states = ['Idle', 'Alarm Triggered', 'Waiting for Hand', 'Dispensing', 'Pill Dropped', 'Error'];
    return states[state] || 'Unknown';
  };

  const getStateColor = (state: number) => {
    switch (state) {
      case 0: return colors.textSecondary; // Idle
      case 1: return colors.warning; // Alarm
      case 2: return colors.info; // Waiting
      case 3: return colors.primary; // Dispensing
      case 4: return colors.success; // Pill Dropped
      case 5: return colors.error; // Error
      default: return colors.textSecondary;
    }
  };

  if (!connected) {
    return (
      <View style={styles.container}>
        <LinearGradient
          colors={['#667eea', '#764ba2', '#f093fb']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.disconnectedGradient}>
          <FadeInView>
            <View style={styles.disconnectedContainer}>
              <ScaleInView>
                <View style={styles.floatingIconContainer}>
                  <Animated.View style={{transform: [{scale: pulseAnim}]}}>
                    <Icon name="medication" size={100} color="#fff" />
                  </Animated.View>
                </View>
              </ScaleInView>
              <SlideInView direction="up">
                <Text style={styles.disconnectedTitle}>SmartMed Dispenser</Text>
                <Text style={styles.disconnectedSubtitle}>
                  Connect to your device to start managing your medications
                </Text>
                <View style={styles.featuresContainer}>
                  <View style={styles.featureItem}>
                    <Icon name="notifications-active" size={24} color="#fff" />
                    <Text style={styles.featureText}>Smart Reminders</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Icon name="schedule" size={24} color="#fff" />
                    <Text style={styles.featureText}>Auto Schedule</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Icon name="local-pharmacy" size={24} color="#fff" />
                    <Text style={styles.featureText}>Easy Dispensing</Text>
                  </View>
                </View>
                <TouchableOpacity
                  style={styles.modernConnectButton}
                  onPress={() => navigation.navigate('DeviceConnection')}
                  activeOpacity={0.8}>
                  <LinearGradient
                    colors={['#ffffff', '#f0f0f0']}
                    style={styles.connectButtonGradient}>
                    <Icon name="bluetooth-searching" size={24} color="#667eea" />
                    <Text style={styles.connectButtonText}>Connect Device</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </SlideInView>
            </View>
          </FadeInView>
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.modernHeader}>
        <FadeInView>
          <View style={styles.headerTop}>
            <View style={styles.headerLeft}>
              <Text style={styles.modernHeaderTitle}>SmartMed</Text>
              <Text style={styles.modernHeaderSubtitle}>
                {new Date().toLocaleDateString('en-US', {weekday: 'long', month: 'short', day: 'numeric'})}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.connectionBadge}
              onPress={fetchStatus}
              activeOpacity={0.7}>
              <View style={styles.connectionDot} />
              <Text style={styles.connectionText}>
                {DeviceService.getConnectionType() === 'wifi' ? 'WiFi' : 'BT'}
              </Text>
            </TouchableOpacity>
          </View>
        </FadeInView>
      </LinearGradient>

      <ScrollView
        style={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={fetchStatus}
            tintColor="#667eea"
            colors={['#667eea']}
          />
        }>
        
        {/* Quick Stats Cards - Always Show */}
        <SlideInView direction="up">
          <View style={styles.statsContainer}>
            <View style={styles.statCard}>
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                style={styles.statGradient}>
                <Icon name="medical_services" size={32} color="#fff" />
                <Text style={styles.statValue}>{deviceStatus ? deviceStatus.currentSlot + 1 : '-'}</Text>
                <Text style={styles.statLabel}>Current Slot</Text>
              </LinearGradient>
            </View>
            
            <View style={styles.statCard}>
              <LinearGradient
                colors={['#f093fb', '#f5576c']}
                style={styles.statGradient}>
                <Icon name="event_available" size={32} color="#fff" />
                <Text style={styles.statValue}>{deviceStatus?.scheduleCount || 0}</Text>
                <Text style={styles.statLabel}>Schedules</Text>
              </LinearGradient>
            </View>
            
            <View style={styles.statCard}>
              <LinearGradient
                colors={batteryStatus?.percentage > 50 ? ['#4facfe', '#00f2fe'] : ['#fa709a', '#fee140']}
                style={styles.statGradient}>
                <Icon name={batteryStatus?.percentage > 20 ? 'battery_charging_full' : 'battery_alert'} size={32} color="#fff" />
                <Text style={styles.statValue}>{batteryStatus?.percentage || '--'}%</Text>
                <Text style={styles.statLabel}>Battery</Text>
              </LinearGradient>
            </View>
          </View>
        </SlideInView>

        {/* Device Status Card - Always Show */}
        <ScaleInView>
          <View style={styles.glassCard}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>Device Status</Text>
              {deviceStatus ? (
                <View style={[styles.statusPill, {backgroundColor: getStateColor(deviceStatus.state) + '20'}]}>
                  <View style={[styles.statusDot, {backgroundColor: getStateColor(deviceStatus.state)}]} />
                  <Text style={[styles.statusText, {color: getStateColor(deviceStatus.state)}]}>
                    {getStateText(deviceStatus.state)}
                  </Text>
                </View>
              ) : (
                <View style={[styles.statusPill, {backgroundColor: '#8e8e9320'}]}>
                  <View style={[styles.statusDot, {backgroundColor: '#8e8e93'}]} />
                  <Text style={[styles.statusText, {color: '#8e8e93'}]}>Loading...</Text>
                </View>
              )}
            </View>
            
            <View style={styles.deviceInfoGrid}>
              <View style={styles.infoItem}>
                <Icon name="alarm" size={24} color={deviceStatus?.alarmActive ? '#f5576c' : '#8e8e93'} />
                <Text style={styles.infoLabel}>Alarm</Text>
                <Text style={styles.infoValue}>{deviceStatus?.alarmActive ? 'Active' : 'Inactive'}</Text>
              </View>
              <View style={styles.infoItem}>
                <Icon name="inventory" size={24} color="#667eea" />
                <Text style={styles.infoLabel}>Slots</Text>
                <Text style={styles.infoValue}>6 Total</Text>
              </View>
            </View>
          </View>
        </ScaleInView>

        {/* Manual Dispense Button - Always Show */}
        <SlideInView direction="up">
          <TouchableOpacity
            style={styles.dispenseButton}
            onPress={handleManualDispense}
            disabled={dispensing || !deviceStatus}
            activeOpacity={0.8}>
            <LinearGradient
              colors={dispensing || !deviceStatus ? ['#8e8e93', '#b0b0b0'] : ['#f093fb', '#f5576c']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.dispenseGradient}>
              <Animated.View style={{transform: [{scale: dispensing ? pulseAnim : 1}]}}>
                <Icon name="local_pharmacy" size={32} color="#fff" />
              </Animated.View>
              <Text style={styles.dispenseText}>
                {dispensing ? 'Dispensing...' : !deviceStatus ? 'Loading...' : 'Manual Dispense'}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
        </SlideInView>

        {/* Quick Actions */}
        <FadeInView>
          <Text style={styles.sectionHeader}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Schedule')}
              activeOpacity={0.7}>
              <LinearGradient
                colors={['#ffffff', '#f8f8f8']}
                style={styles.actionGradient}>
                <Icon name="schedule" size={36} color="#667eea" />
                <Text style={styles.actionTitle}>Schedules</Text>
                <Text style={styles.actionSubtitle}>Manage medication times</Text>
              </LinearGradient>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('Settings')}
              activeOpacity={0.7}>
              <LinearGradient
                colors={['#ffffff', '#f8f8f8']}
                style={styles.actionGradient}>
                <Icon name="settings" size={36} color="#f5576c" />
                <Text style={styles.actionTitle}>Settings</Text>
                <Text style={styles.actionSubtitle}>Configure device</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </FadeInView>

        <View style={{height: 40}} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  
  // Disconnected State - Modern Design
  disconnectedGradient: {
    flex: 1,
  },
  disconnectedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  floatingIconContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 10},
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  disconnectedTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  disconnectedSubtitle: {
    fontSize: 16,
    color: '#fff',
    textAlign: 'center',
    opacity: 0.9,
    marginBottom: 40,
    lineHeight: 24,
  },
  featuresContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    marginBottom: 40,
  },
  featureItem: {
    alignItems: 'center',
    width: 100,
  },
  featureText: {
    fontSize: 12,
    color: '#fff',
    marginTop: 8,
    textAlign: 'center',
  },
  modernConnectButton: {
    width: '100%',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 5,
  },
  connectButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    paddingHorizontal: 32,
    gap: 12,
  },
  connectButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#667eea',
  },

  // Modern Header
  modernHeader: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  modernHeaderTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
    letterSpacing: 0.5,
  },
  modernHeaderSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginTop: 4,
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  connectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34C759',
  },
  connectionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },

  // Scroll Content
  scrollContent: {
    flex: 1,
    marginTop: -20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: '#f5f7fa',
    paddingTop: 24,
  },

  // Stats Cards
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  statGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 120,
  },
  statValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
    marginTop: 8,
  },
  statLabel: {
    fontSize: 12,
    color: '#fff',
    opacity: 0.9,
    marginTop: 4,
  },

  // Glass Card
  glassCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '600',
  },
  deviceInfoGrid: {
    flexDirection: 'row',
    gap: 16,
  },
  infoItem: {
    flex: 1,
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#f8f9fa',
    borderRadius: 12,
  },
  infoLabel: {
    fontSize: 12,
    color: '#8e8e93',
    marginTop: 8,
  },
  infoValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginTop: 4,
  },

  // Dispense Button
  dispenseButton: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#f5576c',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  dispenseGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 12,
  },
  dispenseText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },

  // Actions
  sectionHeader: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1a1a1a',
    marginHorizontal: 16,
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 12,
  },
  actionCard: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  actionGradient: {
    padding: 20,
    alignItems: 'center',
    minHeight: 140,
  },
  actionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1a1a1a',
    marginTop: 12,
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#8e8e93',
    marginTop: 4,
    textAlign: 'center',
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    overflow: 'hidden',
    shadowColor: '#667eea',
    shadowOffset: {width: 0, height: 8},
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  emptyIconGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1a1a1a',
    marginTop: 24,
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#8e8e93',
    textAlign: 'center',
  },
});

export default HomeScreen;
