import React, {useState, useEffect, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Animated,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import DeviceService from '../services/DeviceService';
import {showToast} from '../components/Toast';
import {LoggerService} from '../services/LoggerService';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';

const {width} = Dimensions.get('window');

interface Schedule {
  id: number;
  name: string;
  hour: number;
  minute: number;
  enabled: boolean;
  interval: number;
  pillCount: number;
  slot: number;  // 1 = Slot 1 (Medicine 1), 2 = Slot 2 (Medicine 2)
  lastDispensed?: Date;
}

const ScheduleScreen = ({navigation}: any) => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [slotFilter, setSlotFilter] = useState<'all' | 1 | 2>('all');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchSchedules();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // Auto-refresh when screen comes into focus (e.g., after adding schedule)
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      fetchSchedules();
    });
    return unsubscribe;
  }, [navigation, fetchSchedules]);

  const fetchSchedules = useCallback(async () => {
    const connType = DeviceService.getConnectionType();
    if (connType === 'none') {
      setSchedules([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await DeviceService.getSchedules();
      setSchedules(data);
    } catch (error: any) {
      LoggerService.error('Error fetching schedules', {error: error?.message});
      if (connType !== 'none') {
        if (error.message?.includes('WiFi Direct')) {
          showToast.warning('WiFi Direct connection required for schedules', {
            label: 'Connect',
            onPress: () => navigation.navigate('DeviceConnection'),
          });
        }
      }
      setSchedules([]);
    } finally {
      setLoading(false);
    }
  }, [navigation]);

  const handleDeleteSchedule = async (id: number) => {
    Alert.alert(
      'Delete Schedule',
      'Are you sure you want to delete this schedule?',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await DeviceService.deleteSchedule(id);
              fetchSchedules();
              showToast.success('Schedule deleted successfully');
            } catch (error: any) {
              LoggerService.error('Failed to delete schedule', {error: error?.message});
              showToast.error('Failed to delete schedule. Please try again.');
            }
          },
        },
      ],
    );
  };

  const handleToggleSchedule = async (id: number, enabled: boolean) => {
    try {
      await DeviceService.toggleSchedule(id, !enabled);
      fetchSchedules();
      showToast.success(!enabled ? 'Schedule enabled' : 'Schedule disabled');
    } catch (error) {
      LoggerService.error('Failed to toggle schedule', {error});
      showToast.error('Failed to update schedule. Please try again.');
    }
  };

  const formatTime = (hour: number, minute: number) => {
    const period = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    const displayMinute = minute.toString().padStart(2, '0');
    return `${displayHour}:${displayMinute} ${period}`;
  };

  const getNextDoseTime = (schedule: Schedule) => {
    const now = currentTime;
    const scheduleTime = new Date();
    scheduleTime.setHours(schedule.hour, schedule.minute, 0, 0);
    
    if (scheduleTime < now) {
      scheduleTime.setDate(scheduleTime.getDate() + 1);
    }
    
    const diff = scheduleTime.getTime() - now.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours === 0) return `${minutes}m`;
    return `${hours}h ${minutes}m`;
  };

  const filteredSchedules = schedules.filter(s => {
    // Status filter
    if (filter === 'active' && !s.enabled) return false;
    if (filter === 'inactive' && s.enabled) return false;
    // Slot filter
    if (slotFilter !== 'all' && s.slot !== slotFilter) return false;
    return true;
  });

  const renderScheduleCard = ({item, index}: {item: Schedule; index: number}) => (
    <ScaleInView key={item.id}>
      <View style={[styles.scheduleCard, !item.enabled && styles.disabledCard]}>
        <LinearGradient
          colors={item.enabled ? ['#667eea', '#764ba2'] : ['#d3d3d3', '#a8a8a8']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.cardGradient}>
          
          <View style={styles.cardHeader}>
            <View style={styles.medicationInfo}>
              <View style={styles.iconCircle}>
                <Icon name="healing" size={24} color="#fff" />
              </View>
              <View style={styles.nameContainer}>
                <Text style={styles.medicationName}>{item.name}</Text>
                <View style={styles.slotBadge}>
                  <Icon name={item.slot === 1 ? 'looks-one' : 'looks-two'} size={14} color="#fff" />
                  <Text style={styles.slotBadgeText}>Slot {item.slot}</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              onPress={() => handleToggleSchedule(item.id, item.enabled)}
              style={styles.toggleContainer}>
              <View style={[styles.toggle, item.enabled && styles.toggleActive]}>
                <View style={[styles.toggleThumb, item.enabled && styles.toggleThumbActive]} />
              </View>
            </TouchableOpacity>
          </View>

          <View style={styles.timeSection}>
            <View style={styles.timeDisplay}>
              <Icon name="schedule" size={20} color="#fff" />
              <Text style={styles.timeText}>{formatTime(item.hour, item.minute)}</Text>
            </View>
            {item.enabled && (
              <View style={styles.nextDose}>
                <Text style={styles.nextDoseLabel}>Next in</Text>
                <Text style={styles.nextDoseTime}>{getNextDoseTime(item)}</Text>
              </View>
            )}
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.intervalTag}>
              <Icon name="repeat" size={16} color="#fff" />
              <Text style={styles.intervalText}>Every {item.interval}h</Text>
            </View>

            <TouchableOpacity
              onPress={() => handleDeleteSchedule(item.id)}
              style={styles.deleteButton}>
              <Icon name="delete-outline" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </LinearGradient>
      </View>
    </ScaleInView>
  );

  const renderEmpty = () => (
    <FadeInView>
      <View style={styles.emptyContainer}>
        <LinearGradient
          colors={['#f093fb', '#f5576c']}
          style={styles.emptyIconContainer}>
          <Icon name="event-busy" size={60} color="#fff" />
        </LinearGradient>
        <Text style={styles.emptyTitle}>No Schedules Yet</Text>
        <Text style={styles.emptyText}>
          {filter !== 'all'
            ? `No ${filter} schedules found. Try changing the filter.`
            : 'Create your first medication schedule to get started!'}
        </Text>
        <TouchableOpacity
          style={styles.emptyButton}
          onPress={() => navigation.navigate('AddSchedule')}
          activeOpacity={0.8}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.emptyButtonGradient}>
            <Icon name="add" size={24} color="#fff" />
            <Text style={styles.emptyButtonText}>Add Schedule</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </FadeInView>
  );

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#667eea', '#764ba2']}
        style={styles.header}>
        <FadeInView>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerTitle}>Medication Schedule</Text>
              <Text style={styles.headerSubtitle}>{filteredSchedules.length} active schedules</Text>
            </View>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => navigation.navigate('AddSchedule')}
              activeOpacity={0.8}>
              <Icon name="add" size={28} color="#fff" />
            </TouchableOpacity>
          </View>
        </FadeInView>

        <SlideInView direction="down">
          <View style={styles.filterContainer}>
            {(['all', 'active', 'inactive'] as const).map(f => (
              <TouchableOpacity
                key={f}
                style={[styles.filterChip, filter === f && styles.filterChipActive]}
                onPress={() => setFilter(f)}
                activeOpacity={0.7}>
                <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.slotFilterContainer}>
            {([{key: 'all', label: 'All Slots'}, {key: 1, label: 'Slot 1'}, {key: 2, label: 'Slot 2'}] as const).map(s => (
              <TouchableOpacity
                key={String(s.key)}
                style={[styles.slotFilterChip, slotFilter === s.key && styles.slotFilterChipActive]}
                onPress={() => setSlotFilter(s.key as 'all' | 1 | 2)}
                activeOpacity={0.7}>
                <Text style={[styles.slotFilterText, slotFilter === s.key && styles.slotFilterTextActive]}>
                  {s.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </SlideInView>
      </LinearGradient>

      <FlatList
        data={filteredSchedules}
        renderItem={renderScheduleCard}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={fetchSchedules}
            tintColor="#667eea"
            colors={['#667eea']}
          />
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fa',
  },
  header: {
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#fff',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#fff',
    opacity: 0.8,
    marginTop: 4,
  },
  addButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  filterChip: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  filterChipActive: {
    backgroundColor: '#fff',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  filterTextActive: {
    color: '#667eea',
  },
  listContent: {
    padding: 16,
    paddingTop: 20,
  },
  scheduleCard: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 5,
  },
  disabledCard: {
    opacity: 0.7,
  },
  cardGradient: {
    padding: 20,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  medicationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  nameContainer: {
    flex: 1,
  },
  medicationName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  pillCount: {
    fontSize: 13,
    color: '#fff',
    opacity: 0.8,
    marginTop: 2,
  },
  slotBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  slotBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  slotFilterContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  slotFilterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  slotFilterChipActive: {
    backgroundColor: '#fff',
    borderColor: '#fff',
  },
  slotFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  slotFilterTextActive: {
    color: '#764ba2',
  },
  toggleContainer: {
    padding: 8,
  },
  toggle: {
    width: 50,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleActive: {
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  toggleThumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  timeSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#fff',
  },
  nextDose: {
    alignItems: 'flex-end',
  },
  nextDoseLabel: {
    fontSize: 11,
    color: '#fff',
    opacity: 0.8,
  },
  nextDoseTime: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
    marginTop: 2,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intervalTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    gap: 6,
  },
  intervalText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#fff',
  },
  deleteButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1a1a1a',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 15,
    color: '#8e8e93',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  emptyButton: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#667eea',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  emptyButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 32,
    gap: 8,
  },
  emptyButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
});

export default ScheduleScreen;
