import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import TimePickerModal from '../components/TimePickerModal';
import DeviceService from '../services/DeviceService';
import LoggerService from '../services/LoggerService';
import {showToast} from '../components/Toast';

const AddScheduleScreen = ({navigation, route}: any) => {
  const [name, setName] = useState('');
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [interval, setInterval] = useState('0');
  const [selectedSlot, setSelectedSlot] = useState<1 | 2>(1);
  const [isTimePickerVisible, setTimePickerVisible] = useState(false);

  const handleConfirmTime = (time: Date) => {
    setSelectedTime(time);
    setTimePickerVisible(false);
  };

  const showTimePicker = () => {
    setTimePickerVisible(true);
  };

  const formatTime = (date: Date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHours = hours % 12 || 12;
    const displayMinutes = minutes.toString().padStart(2, '0');
    return `${displayHours}:${displayMinutes} ${period}`;
  };

  const handleSave = async () => {
    if (!name.trim()) {
      showToast.warning('Please enter a medication name');
      return;
    }

    const intervalNum = parseInt(interval);
    if (isNaN(intervalNum) || intervalNum < 0) {
      showToast.warning('Please enter a valid interval (0 or more hours)');
      return;
    }

    // Check if device is connected
    const isConnected = await DeviceService.isConnected();
    if (!isConnected) {
      Alert.alert(
        'Not Connected',
        'Please connect to the SmartMed device first. Go to the Connection screen to connect via WiFi or Bluetooth, or enable Mock Mode in Developer Settings.',
        [
          {text: 'Go to Connection', onPress: () => navigation.navigate('DeviceConnection' as never)},
          {text: 'Cancel', style: 'cancel'},
        ],
      );
      return;
    }

    try {
      await DeviceService.addSchedule({
        hour: selectedTime.getHours(),
        minute: selectedTime.getMinutes(),
        interval: intervalNum,
        name: name.trim(),
        slot: selectedSlot,
      });

      showToast.success('Medication schedule added successfully');
      route.params?.onScheduleAdded?.();
      // Navigate back after a short delay to show the toast
      setTimeout(() => {
        navigation.goBack();
      }, 500);
    } catch (error: any) {
      LoggerService.error('Error adding schedule', {error: error?.message});
      const errorMessage = error?.message || 'Failed to add schedule';
      
      if (errorMessage.includes('Not connected')) {
        showToast.error('Connection lost. Please reconnect.', {
          label: 'Connect',
          onPress: () => navigation.navigate('DeviceConnection' as never),
        });
      } else if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
        showToast.error('Device did not respond. Check connection and try again.');
      } else if (errorMessage.includes('Network') || errorMessage.includes('ECONNREFUSED')) {
        showToast.error('Network error. Please check WiFi connection.');
      } else {
        showToast.error('Failed to add schedule. Please try again.');
      }
    }
  };

  const intervalOptions = [
    {label: 'Once daily', value: '0'},
    {label: 'Every 4 hours', value: '4'},
    {label: 'Every 6 hours', value: '6'},
    {label: 'Every 8 hours', value: '8'},
    {label: 'Every 12 hours', value: '12'},
  ];

  return (
    <View style={styles.wrapper}>
      <LinearGradient
        colors={['#4facfe', '#00f2fe']}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
        style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton}
            onPress={() => navigation.goBack()}>
            <Icon name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={styles.headerTextContainer}>
            <Text style={styles.headerTitle}>New Schedule</Text>
            <Text style={styles.headerSubtitle}>Add medication reminder</Text>
          </View>
          <View style={styles.backButton} />
        </View>
      </LinearGradient>
      
      <ScrollView style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.label}>Medication Name</Text>
        <TextInput
          style={styles.input}
          placeholder="e.g., Aspirin, Vitamin D"
          value={name}
          onChangeText={setName}
          maxLength={31}
        />
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Medicine Slot</Text>
        <Text style={styles.slotDescription}>Select which dispenser slot this medicine is in</Text>
        <View style={styles.slotContainer}>
          <TouchableOpacity
            style={[
              styles.slotButton,
              selectedSlot === 1 && styles.slotButtonActive,
            ]}
            onPress={() => setSelectedSlot(1)}>
            <Icon name="looks-one" size={28} color={selectedSlot === 1 ? '#fff' : '#667eea'} />
            <Text style={[
              styles.slotButtonText,
              selectedSlot === 1 && styles.slotButtonTextActive,
            ]}>Slot 1</Text>
            <Text style={[
              styles.slotSubtext,
              selectedSlot === 1 && styles.slotSubtextActive,
            ]}>Medicine 1</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.slotButton,
              selectedSlot === 2 && styles.slotButtonActive,
            ]}
            onPress={() => setSelectedSlot(2)}>
            <Icon name="looks-two" size={28} color={selectedSlot === 2 ? '#fff' : '#764ba2'} />
            <Text style={[
              styles.slotButtonText,
              selectedSlot === 2 && styles.slotButtonTextActive,
            ]}>Slot 2</Text>
            <Text style={[
              styles.slotSubtext,
              selectedSlot === 2 && styles.slotSubtextActive,
            ]}>Medicine 2</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Time</Text>
        <TouchableOpacity
          style={styles.timeButton}
          onPress={showTimePicker}>
          <Icon name="access-time" size={24} color="#007AFF" />
          <Text style={styles.timeButtonText}>{formatTime(selectedTime)}</Text>
          <Icon name="chevron-right" size={24} color="#ccc" />
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Repeat Interval</Text>
        <View style={styles.intervalContainer}>
          {intervalOptions.map(option => (
            <TouchableOpacity
              key={option.value}
              style={[
                styles.intervalButton,
                interval === option.value && styles.intervalButtonActive,
              ]}
              onPress={() => setInterval(option.value)}>
              <Text
                style={[
                  styles.intervalButtonText,
                  interval === option.value && styles.intervalButtonTextActive,
                ]}>
                {option.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.label}>Custom Interval (hours)</Text>
        <TextInput
          style={styles.input}
          placeholder="0 for once daily"
          value={interval}
          onChangeText={setInterval}
          keyboardType="number-pad"
          maxLength={2}
        />
      </View>

      <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
        <Icon name="check" size={24} color="#fff" />
        <Text style={styles.saveButtonText}>Save Schedule</Text>
      </TouchableOpacity>

      <TimePickerModal
        visible={isTimePickerVisible}
        onConfirm={handleConfirmTime}
        onCancel={() => setTimePickerVisible(false)}
        initialTime={selectedTime}
      />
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
    justifyContent: 'space-between',
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTextContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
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
    padding: 20,
    marginTop: 16,
    marginHorizontal: 16,
    borderRadius: 12,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  slotDescription: {
    fontSize: 13,
    color: '#888',
    marginBottom: 12,
    marginTop: -4,
  },
  slotContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  slotButton: {
    flex: 1,
    borderWidth: 2,
    borderColor: '#ddd',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#f8f9fa',
  },
  slotButtonActive: {
    backgroundColor: '#667eea',
    borderColor: '#667eea',
  },
  slotButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#333',
  },
  slotButtonTextActive: {
    color: '#fff',
  },
  slotSubtext: {
    fontSize: 12,
    color: '#888',
  },
  slotSubtextActive: {
    color: 'rgba(255,255,255,0.8)',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
  },
  timeButtonText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 12,
    color: '#333',
  },
  intervalContainer: {
    gap: 8,
  },
  intervalButton: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  intervalButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  intervalButtonText: {
    fontSize: 14,
    color: '#333',
  },
  intervalButtonTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  saveButton: {
    backgroundColor: '#4CAF50',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
  },
});

export default AddScheduleScreen;
