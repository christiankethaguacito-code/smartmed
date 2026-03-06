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
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import HTTPService from '../services/HTTPService';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {AnimatedButton} from '../components/AnimatedButton';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';
import {useAnimation} from '../hooks/useAnimation';
import {showToast} from '../components/Toast';
import {LoggerService} from '../services/LoggerService';

const ALARM_PATTERNS = [
  {id: 0, name: 'Standard', icon: 'notifications', description: 'Regular beeping'},
  {id: 1, name: 'Gentle', icon: 'music-note', description: 'Soft, slow beeps'},
  {id: 2, name: 'Urgent', icon: 'warning', description: 'Rapid beeping'},
  {id: 3, name: 'Melody', icon: 'queue-music', description: 'Musical tones'},
];

const ALARM_DURATIONS = [10, 20, 30, 40, 50, 60];

const SettingsScreen = ({navigation}: any) => {
  const [connectionType, setConnectionType] = useState<string>('none');
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [batteryHealth, setBatteryHealth] = useState<number | null>(null);
  const [firmwareVersion, setFirmwareVersion] = useState<string>('N/A');
  const [loading, setLoading] = useState(false);
  
  // Alarm settings state
  const [alarmDuration, setAlarmDuration] = useState(30);
  const [alarmPattern, setAlarmPattern] = useState(0);
  const [alarmSettingsLoading, setAlarmSettingsLoading] = useState(false);
  const [savingAlarmSettings, setSavingAlarmSettings] = useState(false);

  // TOF sensor calibration state
  const [tofBuzzerStopMin, setTofBuzzerStopMin] = useState('116');
  const [tofBuzzerStopMax, setTofBuzzerStopMax] = useState('120');
  const [tofDrawerClosedMin, setTofDrawerClosedMin] = useState('102');
  const [tofDrawerClosedMax, setTofDrawerClosedMax] = useState('107');
  const [tofCurrentDistance, setTofCurrentDistance] = useState<number | null>(null);
  const [tofCurrentState, setTofCurrentState] = useState('');
  const [tofSensorReady, setTofSensorReady] = useState(false);
  const [tofConfigured, setTofConfigured] = useState(false);
  const [tofLoading, setTofLoading] = useState(false);
  const [tofSaving, setTofSaving] = useState(false);
  const [tofLiveReading, setTofLiveReading] = useState(false);

  useEffect(() => {
    updateConnectionType();
    loadSettings();
  }, []);

  // Fetch device data when connection type changes to wifi
  useEffect(() => {
    if (connectionType === 'wifi') {
      fetchDeviceInfo();
      fetchAlarmSettings();
      fetchTofCalibration();
    }
  }, [connectionType]);

  // Live TOF reading interval
  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (tofLiveReading && connectionType === 'wifi') {
      interval = setInterval(async () => {
        try {
          const data = await HTTPService.getTofReading();
          if (data) {
            setTofCurrentDistance(data.distance);
            setTofCurrentState(data.state || '');
            setTofSensorReady(data.sensorReady);
          }
        } catch (e) {
          // Silently fail during live reading
        }
      }, 800);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [tofLiveReading, connectionType]);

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

  const fetchAlarmSettings = async () => {
    setAlarmSettingsLoading(true);
    try {
      const settings = await HTTPService.getAlarmSettings();
      if (settings) {
        setAlarmDuration(settings.duration || 30);
        setAlarmPattern(settings.pattern || 0);
      }
    } catch (error) {
      LoggerService.error('Failed to fetch alarm settings', {error});
    } finally {
      setAlarmSettingsLoading(false);
    }
  };

  const fetchTofCalibration = async () => {
    setTofLoading(true);
    try {
      const data = await HTTPService.getTofCalibration();
      if (data) {
        setTofBuzzerStopMin(String(data.buzzerStopMin ?? 116));
        setTofBuzzerStopMax(String(data.buzzerStopMax ?? 120));
        setTofDrawerClosedMin(String(data.drawerClosedMin ?? 102));
        setTofDrawerClosedMax(String(data.drawerClosedMax ?? 107));
        setTofCurrentDistance(data.currentDistance ?? null);
        setTofCurrentState(data.currentState ?? '');
        setTofSensorReady(data.sensorReady ?? false);
        setTofConfigured(data.configured ?? false);
      }
    } catch (error) {
      LoggerService.error('Failed to fetch TOF calibration', {error});
    } finally {
      setTofLoading(false);
    }
  };

  const handleSaveTofCalibration = async () => {
    const minStop = parseInt(tofBuzzerStopMin, 10);
    const maxStop = parseInt(tofBuzzerStopMax, 10);
    const minClosed = parseInt(tofDrawerClosedMin, 10);
    const maxClosed = parseInt(tofDrawerClosedMax, 10);

    if (isNaN(minStop) || isNaN(maxStop) || isNaN(minClosed) || isNaN(maxClosed)) {
      Alert.alert('Invalid Input', 'Please enter valid numbers for all ranges.');
      return;
    }
    if (minStop > maxStop) {
      Alert.alert('Invalid Range', 'Buzzer stop min must be less than or equal to max.');
      return;
    }
    if (minClosed > maxClosed) {
      Alert.alert('Invalid Range', 'Drawer closed min must be less than or equal to max.');
      return;
    }

    setTofSaving(true);
    try {
      await HTTPService.setTofCalibration({
        buzzerStopMin: minStop,
        buzzerStopMax: maxStop,
        drawerClosedMin: minClosed,
        drawerClosedMax: maxClosed,
      });
      setTofConfigured(true);
      showToast.success('TOF sensor ranges saved');
    } catch (error) {
      LoggerService.error('Failed to save TOF calibration', {error});
      showToast.error('Failed to save TOF settings');
    } finally {
      setTofSaving(false);
    }
  };

  const handleReadTofDistance = async () => {
    try {
      const data = await HTTPService.getTofReading();
      if (data) {
        setTofCurrentDistance(data.distance);
        setTofCurrentState(data.state || '');
        setTofSensorReady(data.sensorReady);
      }
    } catch (error) {
      showToast.error('Failed to read TOF sensor');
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
      fetchAlarmSettings();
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

  const handleSaveAlarmSettings = async () => {
    setSavingAlarmSettings(true);
    try {
      await HTTPService.setAlarmSettings({
        duration: alarmDuration,
        pattern: alarmPattern,
      });
      showToast.success('Alarm settings saved');
    } catch (error) {
      LoggerService.error('Failed to save alarm settings', {error});
      showToast.error('Failed to save alarm settings');
    } finally {
      setSavingAlarmSettings(false);
    }
  };

  const handleTestAlarmPattern = async () => {
    try {
      await HTTPService.testAlarm(5, alarmPattern); // 5 second test with selected pattern
      showToast.success(`Playing ${ALARM_PATTERNS[alarmPattern].name} pattern`);
    } catch (error) {
      LoggerService.error('Failed to test alarm pattern', {error});
      showToast.error('Failed to test alarm. WiFi connection required.');
    }
  };

  const handlePatternSelect = (patternId: number) => {
    setAlarmPattern(patternId);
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

      {/* Alarm Settings Section - Only show when WiFi connected */}
      {isWiFi && (
        <FadeInView>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="alarm" size={24} color="#E91E63" />
              <Text style={styles.sectionTitle}>Alarm Settings</Text>
            </View>

            {alarmSettingsLoading ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <>
                {/* Duration Selection */}
                <View style={styles.alarmSettingItem}>
                  <View style={styles.alarmSettingHeader}>
                    <Icon name="timer" size={20} color="#666" />
                    <Text style={styles.alarmSettingLabel}>Alarm Duration</Text>
                  </View>
                  <View style={styles.durationGrid}>
                    {ALARM_DURATIONS.map((duration) => (
                      <TouchableOpacity
                        key={duration}
                        style={[
                          styles.durationOption,
                          alarmDuration === duration && styles.durationOptionSelected,
                        ]}
                        onPress={() => setAlarmDuration(duration)}>
                        <Text
                          style={[
                            styles.durationText,
                            alarmDuration === duration && styles.durationTextSelected,
                          ]}>
                          {duration}s
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Pattern Selection */}
                <View style={styles.alarmSettingItem}>
                  <View style={styles.alarmSettingHeader}>
                    <Icon name="queue-music" size={20} color="#666" />
                    <Text style={styles.alarmSettingLabel}>Beep Pattern</Text>
                  </View>
                  <View style={styles.patternGrid}>
                    {ALARM_PATTERNS.map((pattern) => (
                      <TouchableOpacity
                        key={pattern.id}
                        style={[
                          styles.patternOption,
                          alarmPattern === pattern.id && styles.patternOptionSelected,
                        ]}
                        onPress={() => handlePatternSelect(pattern.id)}>
                        <Icon
                          name={pattern.icon}
                          size={24}
                          color={alarmPattern === pattern.id ? '#fff' : '#666'}
                        />
                        <Text
                          style={[
                            styles.patternName,
                            alarmPattern === pattern.id && styles.patternNameSelected,
                          ]}>
                          {pattern.name}
                        </Text>
                        <Text
                          style={[
                            styles.patternDesc,
                            alarmPattern === pattern.id && styles.patternDescSelected,
                          ]}>
                          {pattern.description}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Action Buttons */}
                <View style={styles.alarmButtonsRow}>
                  <AnimatedButton
                    style={styles.previewButton}
                    onPress={handleTestAlarmPattern}>
                    <Icon name="play-arrow" size={20} color="#E91E63" />
                    <Text style={styles.previewButtonText}>Preview</Text>
                  </AnimatedButton>

                  <AnimatedButton
                    style={[
                      styles.saveAlarmButton,
                      savingAlarmSettings && styles.saveAlarmButtonDisabled,
                    ]}
                    onPress={handleSaveAlarmSettings}
                    disabled={savingAlarmSettings}>
                    {savingAlarmSettings ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Icon name="save" size={20} color="#fff" />
                        <Text style={styles.saveAlarmButtonText}>Save Settings</Text>
                      </>
                    )}
                  </AnimatedButton>
                </View>
              </>
            )}
          </View>
        </FadeInView>
      )}

      {/* TOF Sensor Calibration Section - Only show when WiFi connected */}
      {isWiFi && (
        <FadeInView>
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Icon name="sensors" size={24} color="#00BCD4" />
              <Text style={styles.sectionTitle}>TOF Sensor Calibration</Text>
            </View>

            {tofLoading ? (
              <ActivityIndicator size="small" color="#00BCD4" />
            ) : (
              <>
                {/* Live Distance Reading */}
                <View style={styles.tofLiveContainer}>
                  <View style={styles.tofLiveRow}>
                    <View style={styles.tofLiveInfo}>
                      <Icon name="straighten" size={20} color="#00BCD4" />
                      <Text style={styles.tofLiveLabel}>Current Reading</Text>
                    </View>
                    <Text style={[
                      styles.tofLiveValue,
                      {color: tofSensorReady ? '#00BCD4' : '#ccc'}
                    ]}>
                      {tofCurrentDistance != null && tofCurrentDistance >= 0
                        ? `${tofCurrentDistance} mm`
                        : 'N/A'}
                    </Text>
                  </View>
                  {tofCurrentState !== '' && tofCurrentState !== 'sensor_offline' && (
                    <View style={styles.tofStateRow}>
                      <View style={[
                        styles.tofStateBadge,
                        {backgroundColor: tofCurrentState === 'drawer_closed' ? '#E8F5E9' :
                                          tofCurrentState === 'buzzer_stop' ? '#FFF3E0' : '#F5F5F5'}
                      ]}>
                        <Text style={[
                          styles.tofStateBadgeText,
                          {color: tofCurrentState === 'drawer_closed' ? '#4CAF50' :
                                  tofCurrentState === 'buzzer_stop' ? '#FF9800' : '#999'}
                        ]}>
                          {tofCurrentState === 'drawer_closed' ? 'Drawer Closed' :
                           tofCurrentState === 'buzzer_stop' ? 'Buzzer Stop Range' :
                           tofCurrentState === 'offline' ? 'Sensor Offline' : 'Outside Ranges'}
                        </Text>
                      </View>
                    </View>
                  )}
                  <View style={styles.tofLiveButtons}>
                    <AnimatedButton
                      style={styles.tofReadButton}
                      onPress={handleReadTofDistance}>
                      <Icon name="refresh" size={18} color="#00BCD4" />
                      <Text style={styles.tofReadButtonText}>Read Once</Text>
                    </AnimatedButton>
                    <AnimatedButton
                      style={[
                        styles.tofLiveToggle,
                        tofLiveReading && styles.tofLiveToggleActive,
                      ]}
                      onPress={() => setTofLiveReading(!tofLiveReading)}>
                      <Icon name={tofLiveReading ? 'stop' : 'play-arrow'} size={18}
                            color={tofLiveReading ? '#fff' : '#00BCD4'} />
                      <Text style={[
                        styles.tofLiveToggleText,
                        tofLiveReading && styles.tofLiveToggleTextActive,
                      ]}>
                        {tofLiveReading ? 'Stop Live' : 'Live Read'}
                      </Text>
                    </AnimatedButton>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Buzzer Stop Range */}
                <View style={styles.tofRangeSection}>
                  <View style={styles.tofRangeHeader}>
                    <Icon name="notifications-off" size={20} color="#FF9800" />
                    <View style={styles.tofRangeHeaderText}>
                      <Text style={styles.tofRangeTitle}>Buzzer Stop Range</Text>
                      <Text style={styles.tofRangeDesc}>
                        When TOF reads within this range, the alarm buzzer will stop (pill taken)
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tofRangeInputRow}>
                    <View style={styles.tofInputGroup}>
                      <Text style={styles.tofInputLabel}>Min (mm)</Text>
                      <TextInput
                        style={styles.tofInput}
                        value={tofBuzzerStopMin}
                        onChangeText={setTofBuzzerStopMin}
                        keyboardType="numeric"
                        placeholder="116"
                        maxLength={4}
                      />
                    </View>
                    <Text style={styles.tofRangeDash}>—</Text>
                    <View style={styles.tofInputGroup}>
                      <Text style={styles.tofInputLabel}>Max (mm)</Text>
                      <TextInput
                        style={styles.tofInput}
                        value={tofBuzzerStopMax}
                        onChangeText={setTofBuzzerStopMax}
                        keyboardType="numeric"
                        placeholder="120"
                        maxLength={4}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Drawer Closed Range */}
                <View style={styles.tofRangeSection}>
                  <View style={styles.tofRangeHeader}>
                    <Icon name="inbox" size={20} color="#4CAF50" />
                    <View style={styles.tofRangeHeaderText}>
                      <Text style={styles.tofRangeTitle}>Drawer Closed Range</Text>
                      <Text style={styles.tofRangeDesc}>
                        Normal resting measurement when drawer is closed (reference)
                      </Text>
                    </View>
                  </View>
                  <View style={styles.tofRangeInputRow}>
                    <View style={styles.tofInputGroup}>
                      <Text style={styles.tofInputLabel}>Min (mm)</Text>
                      <TextInput
                        style={styles.tofInput}
                        value={tofDrawerClosedMin}
                        onChangeText={setTofDrawerClosedMin}
                        keyboardType="numeric"
                        placeholder="102"
                        maxLength={4}
                      />
                    </View>
                    <Text style={styles.tofRangeDash}>—</Text>
                    <View style={styles.tofInputGroup}>
                      <Text style={styles.tofInputLabel}>Max (mm)</Text>
                      <TextInput
                        style={styles.tofInput}
                        value={tofDrawerClosedMax}
                        onChangeText={setTofDrawerClosedMax}
                        keyboardType="numeric"
                        placeholder="107"
                        maxLength={4}
                      />
                    </View>
                  </View>
                </View>

                <View style={styles.divider} />

                {/* Status & Save */}
                <View style={styles.tofStatusRow}>
                  <View style={[
                    styles.tofConfigBadge,
                    {backgroundColor: tofConfigured ? '#E8F5E9' : '#FFF3E0'}
                  ]}>
                    <Icon
                      name={tofConfigured ? 'check-circle' : 'info'}
                      size={14}
                      color={tofConfigured ? '#4CAF50' : '#FF9800'}
                    />
                    <Text style={[
                      styles.tofConfigBadgeText,
                      {color: tofConfigured ? '#4CAF50' : '#FF9800'}
                    ]}>
                      {tofConfigured ? 'Custom ranges active' : 'Using auto-calibration (defaults)'}
                    </Text>
                  </View>
                </View>

                <AnimatedButton
                  style={[
                    styles.tofSaveButton,
                    tofSaving && styles.tofSaveButtonDisabled,
                  ]}
                  onPress={handleSaveTofCalibration}
                  disabled={tofSaving}>
                  {tofSaving ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <>
                      <Icon name="save" size={20} color="#fff" />
                      <Text style={styles.tofSaveButtonText}>Save TOF Settings</Text>
                    </>
                  )}
                </AnimatedButton>
              </>
            )}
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
          
          <AnimatedButton 
            style={styles.supportButton}
            onPress={() => navigation.navigate('Calibration')}
          >
            <View style={[styles.supportIconContainer, {backgroundColor: '#EDE7F6'}]}>
              <Icon name="tune" size={24} color="#667eea" />
            </View>
            <Text style={styles.supportButtonText}>Servo Calibration</Text>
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
          
          <AnimatedButton 
            style={styles.supportButton}
            onPress={() => navigation.navigate('AboutTeam')}
          >
            <View style={[styles.supportIconContainer, {backgroundColor: '#E8F5E9'}]}>
              <Icon name="groups" size={24} color="#4CAF50" />
            </View>
            <Text style={styles.supportButtonText}>Research Team</Text>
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
  // Alarm Settings Styles
  alarmSettingItem: {
    marginBottom: 8,
  },
  alarmSettingHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  alarmSettingLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginLeft: 8,
    flex: 1,
  },
  alarmDurationValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#E91E63',
  },
  durationGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  durationOption: {
    width: '30%',
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  durationOptionSelected: {
    backgroundColor: '#E91E63',
    borderColor: '#E91E63',
  },
  durationText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  durationTextSelected: {
    color: '#fff',
  },
  patternGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  patternOption: {
    width: '47%',
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  patternOptionSelected: {
    backgroundColor: '#E91E63',
    borderColor: '#E91E63',
  },
  patternName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    marginTop: 6,
  },
  patternNameSelected: {
    color: '#fff',
  },
  patternDesc: {
    fontSize: 11,
    color: '#999',
    textAlign: 'center',
    marginTop: 2,
  },
  patternDescSelected: {
    color: 'rgba(255, 255, 255, 0.8)',
  },
  alarmButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  previewButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E91E63',
    backgroundColor: '#FFF',
  },
  previewButtonText: {
    color: '#E91E63',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  saveAlarmButton: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#E91E63',
  },
  saveAlarmButtonDisabled: {
    backgroundColor: '#ccc',
  },
  saveAlarmButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
  },
  // TOF Sensor Calibration Styles
  tofLiveContainer: {
    marginBottom: 8,
  },
  tofLiveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  tofLiveInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tofLiveLabel: {
    fontSize: 15,
    color: '#666',
    marginLeft: 8,
    fontWeight: '500',
  },
  tofLiveValue: {
    fontSize: 22,
    fontWeight: '700',
  },
  tofStateRow: {
    marginBottom: 10,
  },
  tofStateBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  tofStateBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tofLiveButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  tofReadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#00BCD4',
    backgroundColor: '#fff',
  },
  tofReadButtonText: {
    color: '#00BCD4',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  tofLiveToggle: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#00BCD4',
    backgroundColor: '#fff',
  },
  tofLiveToggleActive: {
    backgroundColor: '#00BCD4',
    borderColor: '#00BCD4',
  },
  tofLiveToggleText: {
    color: '#00BCD4',
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 4,
  },
  tofLiveToggleTextActive: {
    color: '#fff',
  },
  tofRangeSection: {
    marginBottom: 4,
  },
  tofRangeHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  tofRangeHeaderText: {
    flex: 1,
    marginLeft: 8,
  },
  tofRangeTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#333',
  },
  tofRangeDesc: {
    fontSize: 12,
    color: '#999',
    marginTop: 2,
  },
  tofRangeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  tofInputGroup: {
    flex: 1,
    alignItems: 'center',
  },
  tofInputLabel: {
    fontSize: 12,
    color: '#999',
    marginBottom: 4,
  },
  tofInput: {
    width: '100%',
    height: 44,
    borderWidth: 1.5,
    borderColor: '#ddd',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '700',
    color: '#333',
    backgroundColor: '#fafafa',
  },
  tofRangeDash: {
    fontSize: 20,
    color: '#ccc',
    marginTop: 16,
  },
  tofStatusRow: {
    marginBottom: 12,
  },
  tofConfigBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  tofConfigBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tofSaveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 10,
    backgroundColor: '#00BCD4',
  },
  tofSaveButtonDisabled: {
    backgroundColor: '#ccc',
  },
  tofSaveButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default SettingsScreen;
