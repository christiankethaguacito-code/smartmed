import React, {useState, useEffect} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DeviceService from '../services/DeviceService';

const ScheduleScreen = ({navigation}: any) => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const data = await DeviceService.getSchedules();
      setSchedules(data);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      Alert.alert('Error', 'Failed to fetch schedules');
    } finally {
      setLoading(false);
    }
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Schedules',
      'Are you sure you want to delete all medication schedules?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              await DeviceService.clearSchedules();
              fetchSchedules();
              Alert.alert('Success', 'All schedules cleared');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear schedules');
            }
          },
        },
      ],
    );
  };

  const formatTime = (hour: number, minute: number) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    const displayMinute = minute.toString().padStart(2, '0');
    return `${displayHour}:${displayMinute} ${period}`;
  };

  const getIntervalText = (hours: number) => {
    if (hours === 0) return 'Once daily';
    if (hours === 1) return 'Every hour';
    return `Every ${hours} hours`;
  };

  const renderScheduleItem = ({item}: any) => (
    <View style={styles.scheduleCard}>
      <View style={styles.scheduleHeader}>
        <Icon name="medication" size={24} color="#007AFF" />
        <Text style={styles.scheduleName}>{item.name}</Text>
      </View>
      <View style={styles.scheduleDetails}>
        <View style={styles.detailRow}>
          <Icon name="access-time" size={18} color="#666" />
          <Text style={styles.detailText}>
            {formatTime(item.hour, item.minute)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Icon name="repeat" size={18} color="#666" />
          <Text style={styles.detailText}>
            {getIntervalText(item.interval)}
          </Text>
        </View>
      </View>
      <View style={styles.statusBadge}>
        <Text style={[styles.statusText, item.enabled && styles.activeStatus]}>
          {item.enabled ? 'Active' : 'Inactive'}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medication Schedules</Text>
        <Text style={styles.headerSubtitle}>
          {schedules.length} {schedules.length === 1 ? 'schedule' : 'schedules'}
        </Text>
      </View>

      <FlatList
        data={schedules}
        renderItem={renderScheduleItem}
        keyExtractor={(item, index) => index.toString()}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchSchedules} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Icon name="event-busy" size={80} color="#ccc" />
            <Text style={styles.emptyText}>No schedules yet</Text>
            <Text style={styles.emptySubtext}>
              Add your first medication schedule
            </Text>
          </View>
        }
      />

      <View style={styles.buttonContainer}>
        {schedules.length > 0 && (
          <TouchableOpacity
            style={styles.clearButton}
            onPress={handleClearAll}>
            <Icon name="delete-outline" size={20} color="#F44336" />
            <Text style={styles.clearButtonText}>Clear All</Text>
          </TouchableOpacity>
        )}
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => {
            navigation.navigate('AddSchedule', {onScheduleAdded: fetchSchedules});
          }}>
          <Icon name="add" size={24} color="#fff" />
          <Text style={styles.addButtonText}>Add Schedule</Text>
        </TouchableOpacity>
      </View>
    </View>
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
    paddingTop: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  listContainer: {
    padding: 16,
    paddingBottom: 100,
  },
  scheduleCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scheduleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleName: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 10,
    color: '#333',
    flex: 1,
  },
  scheduleDetails: {
    marginLeft: 34,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  detailText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 8,
  },
  statusBadge: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  statusText: {
    fontSize: 12,
    color: '#999',
    fontWeight: '600',
  },
  activeStatus: {
    color: '#4CAF50',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 100,
  },
  emptyText: {
    fontSize: 20,
    color: '#999',
    marginTop: 20,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#ccc',
    marginTop: 8,
  },
  buttonContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 16,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
  },
  clearButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    marginBottom: 8,
  },
  clearButtonText: {
    color: '#F44336',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  addButton: {
    backgroundColor: '#007AFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
});

export default ScheduleScreen;
