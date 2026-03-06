import React, {useState, useEffect} from 'react';
import {View, Text, StyleSheet, Switch, TouchableOpacity, Alert, ScrollView, TextInput, ActivityIndicator} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {Card, SectionHeader, StatusBadge} from '../components/UIComponents';
import MockDeviceService, {getMockMode, setMockMode} from '../services/MockDeviceService';
import DeviceService from '../services/DeviceService';
import {LoggerService} from '../services/LoggerService';

const DeveloperScreen = () => {
  const [mockMode, setMockModeState] = useState(true);
  const [batteryLevel, setBatteryLevel] = useState('85');
  const [signalStrength, setSignalStrength] = useState('72');
  const [isApplying, setIsApplying] = useState(false);

  useEffect(() => {
    loadMockMode();
  }, []);

  const loadMockMode = async () => {
    const mode = await getMockMode();
    setMockModeState(mode);
  };

  const handleToggleMockMode = async () => {
    const newMode = !mockMode;
    setIsApplying(true);
    
    try {
      // Save new mode to storage
      await setMockMode(newMode);
      
      // Update UI state
      setMockModeState(newMode);
      
      // Apply the mode change in DeviceService (disconnect & reconnect)
      await DeviceService.applyMockModeChange();
      
      // Log success silently
      LoggerService.info(
        `Mock mode ${newMode ? 'enabled' : 'disabled'}`,
        {mode: newMode ? 'mock' : 'real', action: 'toggle'}
      );
    } catch (error) {
      // Log error silently instead of showing alert
      LoggerService.error('Failed to apply mock mode change', {
        error,
        attemptedMode: newMode,
      });
      
      // Revert UI state on error
      setMockModeState(!newMode);
    } finally {
      setIsApplying(false);
    }
  };

  const handleResetMockData = () => {
    Alert.alert(
      'Reset Mock Data',
      'This will reset all mock schedules and connection state to defaults.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            try {
              MockDeviceService.resetMockData();
              LoggerService.info('Mock data reset to defaults', {action: 'reset'});
            } catch (error) {
              LoggerService.error('Failed to reset mock data', {error});
            }
          },
        },
      ],
    );
  };

  const handleSetBattery = () => {
    Alert.prompt(
      'Set Battery Level',
      'Enter battery level (0-100)',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Set',
          onPress: (value) => {
            const level = parseInt(value || '85', 10);
            if (level >= 0 && level <= 100) {
              try {
                MockDeviceService.setMockBatteryLevel(level);
                setBatteryLevel(value || '85');
                LoggerService.info(`Battery level set to ${level}%`, {level, action: 'setBattery'});
              } catch (error) {
                LoggerService.error('Failed to set battery level', {error, level});
              }
            } else {
              LoggerService.warning('Invalid battery level', {value, message: 'Must be 0-100'});
            }
          },
        },
      ],
      'plain-text',
      batteryLevel,
    );
  };

  const handleSetSignal = () => {
    Alert.prompt(
      'Set Signal Strength',
      'Enter signal strength (0-100)',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Set',
          onPress: (value) => {
            const strength = parseInt(value || '72', 10);
            if (strength >= 0 && strength <= 100) {
              try {
                MockDeviceService.setMockSignalStrength(strength);
                setSignalStrength(value || '72');
                LoggerService.info(`Signal strength set to ${strength}%`, {strength, action: 'setSignal'});
              } catch (error) {
                LoggerService.error('Failed to set signal strength', {error, strength});
              }
            } else {
              LoggerService.warning('Invalid signal strength', {value, message: 'Must be 0-100'});
            }
          },
        },
      ],
      'plain-text',
      signalStrength,
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Icon name="bug-report" size={48} color="#FF9800" />
        <Text style={styles.title}>Developer Options</Text>
        <Text style={styles.subtitle}>Testing and debugging tools</Text>
      </View>

      <View style={styles.content}>
        <Card style={styles.warningCard}>
          <View style={styles.warningHeader}>
            <Icon name="warning" size={24} color="#FF9800" />
            <Text style={styles.warningTitle}>Developer Mode</Text>
          </View>
          <Text style={styles.warningText}>
            These settings are for development and testing only. 
            Mock mode simulates device connections without requiring ESP32 hardware.
          </Text>
        </Card>

        <SectionHeader title="Mock Mode Settings" icon="settings" />

        <Card>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Mock Device Mode</Text>
              <Text style={styles.settingDescription}>
                {isApplying
                  ? 'Applying changes...'
                  : mockMode 
                    ? 'Using simulated device (no ESP32 required)'
                    : 'Connected to real ESP32 hardware'}
              </Text>
            </View>
            {isApplying ? (
              <ActivityIndicator size="small" color="#2196F3" />
            ) : (
              <Switch
                value={mockMode}
                onValueChange={handleToggleMockMode}
                trackColor={{false: '#E0E0E0', true: '#81C784'}}
                thumbColor={mockMode ? '#FF9800' : '#BDBDBD'}
                disabled={isApplying}
              />
            )}
          </View>

          {mockMode && (
            <>
              <View style={styles.divider} />
              <View style={styles.mockInfo}>
                <StatusBadge status="warning" text="Mock Mode Active" icon="science" />
                <Text style={styles.mockInfoText}>
                  All connections and data are simulated. No ESP32 device required.
                </Text>
              </View>
            </>
          )}
        </Card>

        <SectionHeader title="Mock Data Controls" icon="storage" />

        <Card>
          <TouchableOpacity style={styles.actionRow} onPress={handleResetMockData}>
            <View style={styles.actionIcon}>
              <Icon name="refresh" size={24} color="#1E88E5" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Reset Mock Data</Text>
              <Text style={styles.actionDescription}>
                Restore default mock schedules and settings
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color="#BDBDBD" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionRow} onPress={handleSetBattery}>
            <View style={styles.actionIcon}>
              <Icon name="battery-charging-full" size={24} color="#4CAF50" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Set Battery Level</Text>
              <Text style={styles.actionDescription}>
                Current: {batteryLevel}% - Tap to change
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color="#BDBDBD" />
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity style={styles.actionRow} onPress={handleSetSignal}>
            <View style={styles.actionIcon}>
              <Icon name="signal-cellular-alt" size={24} color="#9C27B0" />
            </View>
            <View style={styles.actionInfo}>
              <Text style={styles.actionTitle}>Set Signal Strength</Text>
              <Text style={styles.actionDescription}>
                Current: {signalStrength}% - Tap to change
              </Text>
            </View>
            <Icon name="chevron-right" size={24} color="#BDBDBD" />
          </TouchableOpacity>
        </Card>

        <SectionHeader title="Mock Features" icon="checklist" />

        <Card>
          <View style={styles.featureList}>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>4 Pre-configured schedules</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>WiFi & Bluetooth simulation</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Battery level tracking</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Signal strength fluctuation</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Network delay simulation</Text>
            </View>
            <View style={styles.featureItem}>
              <Icon name="check-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>All API endpoints mocked</Text>
            </View>
          </View>
        </Card>

        <Card style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Icon name="info-outline" size={24} color="#1E88E5" />
            <Text style={styles.infoTitle}>How to Toggle Mock Mode</Text>
          </View>
          <Text style={styles.infoText}>
            1. Open: <Text style={styles.codeText}>src/services/MockDeviceService.ts</Text>{'\n'}
            2. Change: <Text style={styles.codeText}>MOCK_MODE = true</Text> or <Text style={styles.codeText}>false</Text>{'\n'}
            3. Reload the app{'\n\n'}
            
            • <Text style={styles.boldText}>true</Text> = Use mock data (no ESP32 needed){'\n'}
            • <Text style={styles.boldText}>false</Text> = Connect to real ESP32
          </Text>
        </Card>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    alignItems: 'center',
    paddingVertical: 32,
    paddingHorizontal: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
    marginTop: 12,
  },
  subtitle: {
    fontSize: 14,
    color: '#757575',
    marginTop: 4,
  },
  content: {
    padding: 16,
  },
  warningCard: {
    backgroundColor: '#FFF3E0',
    borderLeftWidth: 4,
    borderLeftColor: '#FF9800',
    marginBottom: 24,
  },
  warningHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  warningTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#E65100',
    marginLeft: 8,
  },
  warningText: {
    fontSize: 13,
    color: '#E65100',
    lineHeight: 20,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 13,
    color: '#757575',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
    marginVertical: 16,
  },
  mockInfo: {
    alignItems: 'flex-start',
  },
  mockInfoText: {
    fontSize: 13,
    color: '#616161',
    marginTop: 8,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  actionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  actionInfo: {
    flex: 1,
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  actionDescription: {
    fontSize: 12,
    color: '#757575',
  },
  featureList: {
    gap: 12,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  featureText: {
    fontSize: 14,
    color: '#424242',
  },
  infoCard: {
    backgroundColor: '#E3F2FD',
    borderLeftWidth: 4,
    borderLeftColor: '#1E88E5',
    marginTop: 16,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1565C0',
    marginLeft: 8,
  },
  infoText: {
    fontSize: 13,
    color: '#1565C0',
    lineHeight: 22,
  },
  codeText: {
    fontFamily: 'monospace',
    backgroundColor: 'rgba(0,0,0,0.1)',
    paddingHorizontal: 4,
    paddingVertical: 2,
    borderRadius: 3,
  },
  boldText: {
    fontWeight: 'bold',
  },
});

export default DeveloperScreen;
