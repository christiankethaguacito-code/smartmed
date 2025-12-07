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
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import DeviceService from '../services/DeviceService';

const AddScheduleScreen = ({navigation, route}: any) => {
  const [name, setName] = useState('');
  const [selectedTime, setSelectedTime] = useState(new Date());
  const [interval, setInterval] = useState('0');
  const [isTimePickerVisible, setTimePickerVisible] = useState(false);

  const handleConfirmTime = (time: Date) => {
    setSelectedTime(time);
    setTimePickerVisible(false);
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
      Alert.alert('Error', 'Please enter a medication name');
      return;
    }

    const intervalNum = parseInt(interval);
    if (isNaN(intervalNum) || intervalNum < 0) {
      Alert.alert('Error', 'Please enter a valid interval');
      return;
    }

    try {
      await DeviceService.addSchedule({
        hour: selectedTime.getHours(),
        minute: selectedTime.getMinutes(),
        interval: intervalNum,
        name: name.trim(),
      });

      Alert.alert('Success', 'Medication schedule added', [
        {
          text: 'OK',
          onPress: () => {
            route.params?.onScheduleAdded?.();
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      console.error('Error adding schedule:', error);
      Alert.alert('Error', 'Failed to add schedule');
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
        <Text style={styles.label}>Time</Text>
        <TouchableOpacity
          style={styles.timeButton}
          onPress={() => setTimePickerVisible(true)}>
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

      <DateTimePickerModal
        isVisible={isTimePickerVisible}
        mode="time"
        onConfirm={handleConfirmTime}
        onCancel={() => setTimePickerVisible(false)}
        date={selectedTime}
      />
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
