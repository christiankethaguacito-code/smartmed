import React, {useState, useEffect, useCallback, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Modal,
  Switch,
  ScrollView,
  Dimensions,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DeviceService from '../services/DeviceService';
import {Card, StatusBadge, StatCard, SectionHeader} from '../components/UIComponents';
import {showToast} from '../components/Toast';
import {LoggerService} from '../services/LoggerService';
import {FadeInView, SlideInView, ScaleInView} from '../components/AnimatedViews';
import {AnimatedButton} from '../components/AnimatedButton';

const {width} = Dimensions.get('window');

interface Schedule {
  id: number;
  name: string;
  hour: number;
  minute: number;
  enabled: boolean;
  interval: number;
  pillCount: number;
  lastDispensed?: Date;
}

const ScheduleScreen = ({navigation}: any) => {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedSchedule, setSelectedSchedule] = useState<Schedule | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSchedules();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchSchedules = useCallback(async () => {
    // Check connection first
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
      // Only show toast if we have a connection
      if (connType !== 'none') {
        if (error.message?.includes('WiFi Direct')) {
          showToast.warning('WiFi Direct connection required for schedules', {
            label: 'Connect',
            onPress: () => navigation.navigate('DeviceConnection'),
          });
        } else {
          showToast.error('Failed to fetch schedules. Check connection.');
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
              if (error.message?.includes('WiFi Direct')) {
                showToast.warning('WiFi Direct connection required to delete schedules', {
                  label: 'Connect',
                  onPress: () => navigation.navigate('DeviceConnection'),
                });
              } else {
                showToast.error('Failed to delete schedule. Please try again.');
              }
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

  const getAdherenceStats = useCallback(() => {
    const totalSchedules = schedules.length;
    const activeSchedules = schedules.filter(s => s.enabled).length;
    const adherenceRate = totalSchedules > 0 ? Math.round((activeSchedules / totalSchedules) * 100) : 0;
    const totalPills = schedules.reduce((sum, s) => sum + s.pillCount, 0);
    
    return {totalSchedules, activeSchedules, adherenceRate, totalPills};
  }, [schedules]);

  const stats = useMemo(() => getAdherenceStats(), [getAdherenceStats]);

  const filteredSchedules = useMemo(() => {
    return schedules.filter(schedule => {
      if (filter === 'active' && !schedule.enabled) return false;
      if (filter === 'inactive' && schedule.enabled) return false;
      if (searchQuery && !schedule.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [schedules, filter, searchQuery]);

  const renderCalendarView = () => {
    const daysInMonth = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth() + 1,
      0
    ).getDate();
    
    const firstDay = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      1
    ).getDay();

    const days = [];
    for (let i = 0; i < firstDay; i++) {
      days.push(<View key={`empty-${i}`} style={styles.calendarDay} />);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const daySchedules = schedules.filter(s => s.enabled);
      const hasSchedules = daySchedules.length > 0;
      
      days.push(
        <TouchableOpacity
          key={day}
          style={[
            styles.calendarDay,
            hasSchedules && styles.calendarDayWithSchedules,
          ]}>
          <Text style={styles.calendarDayText}>{day}</Text>
          {hasSchedules && (
            <View style={styles.scheduleDot}>
              <Text style={styles.scheduleDotText}>{daySchedules.length}</Text>
            </View>
          )}
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.calendarContainer}>
        <View style={styles.calendarHeader}>
          <TouchableOpacity onPress={() => {
            const newDate = new Date(selectedDate);
            newDate.setMonth(newDate.getMonth() - 1);
            setSelectedDate(newDate);
          }}>
            <Icon name="chevron-left" size={28} color="#1E88E5" />
          </TouchableOpacity>
          
          <Text style={styles.calendarMonth}>
            {selectedDate.toLocaleDateString('en-US', {month: 'long', year: 'numeric'})}
          </Text>
          
          <TouchableOpacity onPress={() => {
            const newDate = new Date(selectedDate);
            newDate.setMonth(newDate.getMonth() + 1);
            setSelectedDate(newDate);
          }}>
            <Icon name="chevron-right" size={28} color="#1E88E5" />
          </TouchableOpacity>
        </View>
        
        <View style={styles.weekDaysRow}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => (
            <Text key={i} style={styles.weekDay}>{day}</Text>
          ))}
        </View>
        
        <View style={styles.daysGrid}>{days}</View>
      </View>
    );
  };

  const renderScheduleCard = ({item}: {item: Schedule}) => (
    <Card style={styles.scheduleCard}>
      <View style={styles.scheduleCardHeader}>
        <View style={[styles.scheduleIconContainer, {backgroundColor: item.enabled ? '#4CAF50' : '#9E9E9E'}]}>
          <Icon name="medication" size={24} color="#FFFFFF" />
        </View>
        
        <View style={styles.scheduleInfo}>
          <Text style={styles.scheduleName}>{item.name}</Text>
          <View style={styles.scheduleTimeRow}>
            <Icon name="access-time" size={16} color="#616161" />
            <Text style={styles.scheduleTime}>
              {formatTime(item.hour, item.minute)}
            </Text>
            {item.enabled && (
              <StatusBadge
                status="info"
                text={`Next: ${getNextDoseTime(item)}`}
                size="small"
              />
            )}
          </View>
        </View>

        <Switch
          value={item.enabled}
          onValueChange={() => handleToggleSchedule(item.id, item.enabled)}
          trackColor={{false: '#E0E0E0', true: '#81C784'}}
          thumbColor={item.enabled ? '#4CAF50' : '#BDBDBD'}
        />
      </View>

      <View style={styles.scheduleDetails}>
        <View style={styles.scheduleDetailItem}>
          <Icon name="local-pharmacy" size={18} color="#1E88E5" />
          <Text style={styles.scheduleDetailText}>{item.pillCount} pills</Text>
        </View>
        <View style={styles.scheduleDetailItem}>
          <Icon name="repeat" size={18} color="#FF9800" />
          <Text style={styles.scheduleDetailText}>Every {item.interval}h</Text>
        </View>
        {item.lastDispensed && (
          <View style={styles.scheduleDetailItem}>
            <Icon name="history" size={18} color="#9C27B0" />
            <Text style={styles.scheduleDetailText}>
              Last: {new Date(item.lastDispensed).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.scheduleActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => {
            setSelectedSchedule(item);
            setModalVisible(true);
          }}>
          <Icon name="info-outline" size={20} color="#1E88E5" />
          <Text style={styles.actionButtonText}>Details</Text>
        </TouchableOpacity>
        
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDeleteSchedule(item.id)}>
          <Icon name="delete-outline" size={20} color="#F44336" />
          <Text style={[styles.actionButtonText, {color: '#F44336'}]}>Delete</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Medication Schedule</Text>
        <Text style={styles.headerSubtitle}>
          {stats.activeSchedules} of {stats.totalSchedules} active
        </Text>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchSchedules} />
        }>
        {/* Statistics Cards */}
        <View style={styles.statsContainer}>
          <StatCard
            label="Active Schedules"
            value={stats.activeSchedules}
            icon="event-available"
            color="#4CAF50"
          />
          <StatCard
            label="Adherence Rate"
            value={`${stats.adherenceRate}%`}
            icon="trending-up"
            color="#1E88E5"
            trend={{value: 12, isPositive: true}}
          />
          <StatCard
            label="Total Pills/Day"
            value={stats.totalPills}
            icon="local-pharmacy"
            color="#FF9800"
          />
        </View>

        {/* View Mode Toggle */}
        <View style={styles.viewModeToggle}>
          <TouchableOpacity
            style={[styles.viewModeButton, viewMode === 'list' && styles.viewModeButtonActive]}
            onPress={() => setViewMode('list')}>
            <Icon name="list" size={20} color={viewMode === 'list' ? '#FFFFFF' : '#616161'} />
            <Text style={[styles.viewModeText, viewMode === 'list' && styles.viewModeTextActive]}>
              List
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.viewModeButton, viewMode === 'calendar' && styles.viewModeButtonActive]}
            onPress={() => setViewMode('calendar')}>
            <Icon name="calendar-today" size={20} color={viewMode === 'calendar' ? '#FFFFFF' : '#616161'} />
            <Text style={[styles.viewModeText, viewMode === 'calendar' && styles.viewModeTextActive]}>
              Calendar
            </Text>
          </TouchableOpacity>
        </View>

        {/* Filter Chips */}
        <View style={styles.filterContainer}>
          {['all', 'active', 'inactive'].map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
              onPress={() => setFilter(f as any)}>
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {viewMode === 'calendar' ? (
          renderCalendarView()
        ) : (
          <>
            <SectionHeader
              title="All Schedules"
              subtitle={`${filteredSchedules.length} items`}
              action={{
                label: '+ Add New',
                onPress: () => navigation.navigate('AddSchedule'),
              }}
            />
            
            <FlatList
              data={filteredSchedules}
              renderItem={renderScheduleCard}
              keyExtractor={(item) => item.id.toString()}
              scrollEnabled={false}
              ListEmptyComponent={
                <Card style={styles.emptyCard}>
                  <Icon name="event-busy" size={64} color="#BDBDBD" />
                  <Text style={styles.emptyTitle}>No Schedules Found</Text>
                  <Text style={styles.emptyText}>
                    {filter !== 'all'
                      ? `No ${filter} schedules. Try changing the filter.`
                      : 'Tap "+ Add New" to create your first medication schedule.'}
                  </Text>
                </Card>
              }
            />
          </>
        )}
      </ScrollView>

      {/* Schedule Details Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedSchedule && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>{selectedSchedule.name}</Text>
                  <TouchableOpacity onPress={() => setModalVisible(false)}>
                    <Icon name="close" size={24} color="#212121" />
                  </TouchableOpacity>
                </View>
                
                <View style={styles.modalBody}>
                  <View style={styles.modalRow}>
                    <Icon name="access-time" size={24} color="#1E88E5" />
                    <View style={styles.modalRowContent}>
                      <Text style={styles.modalLabel}>Scheduled Time</Text>
                      <Text style={styles.modalValue}>
                        {formatTime(selectedSchedule.hour, selectedSchedule.minute)}
                      </Text>
                    </View>
                  </View>
                  
                  <View style={styles.modalRow}>
                    <Icon name="local-pharmacy" size={24} color="#4CAF50" />
                    <View style={styles.modalRowContent}>
                      <Text style={styles.modalLabel}>Pills per Dose</Text>
                      <Text style={styles.modalValue}>{selectedSchedule.pillCount}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.modalRow}>
                    <Icon name="repeat" size={24} color="#FF9800" />
                    <View style={styles.modalRowContent}>
                      <Text style={styles.modalLabel}>Repeat Interval</Text>
                      <Text style={styles.modalValue}>Every {selectedSchedule.interval} hours</Text>
                    </View>
                  </View>
                  
                  <View style={styles.modalRow}>
                    <Icon name={selectedSchedule.enabled ? "check-circle" : "cancel"} size={24} color={selectedSchedule.enabled ? "#4CAF50" : "#F44336"} />
                    <View style={styles.modalRowContent}>
                      <Text style={styles.modalLabel}>Status</Text>
                      <Text style={styles.modalValue}>{selectedSchedule.enabled ? 'Active' : 'Inactive'}</Text>
                    </View>
                  </View>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* Floating Action Button */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => navigation.navigate('AddSchedule')}>
        <Icon name="add" size={28} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F7FA',
  },
  header: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
    backgroundColor: '#4CAF50',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#E8F5E9',
    marginTop: 4,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  statsContainer: {
    marginBottom: 20,
  },
  viewModeToggle: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 4,
    marginBottom: 16,
  },
  viewModeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  viewModeButtonActive: {
    backgroundColor: '#1E88E5',
  },
  viewModeText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
    color: '#616161',
  },
  viewModeTextActive: {
    color: '#FFFFFF',
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E0E0E0',
  },
  filterChipActive: {
    backgroundColor: '#1E88E5',
    borderColor: '#1E88E5',
  },
  filterChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#616161',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  scheduleCard: {
    marginBottom: 12,
  },
  scheduleCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  scheduleIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scheduleInfo: {
    flex: 1,
  },
  scheduleName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#212121',
    marginBottom: 4,
  },
  scheduleTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scheduleTime: {
    fontSize: 14,
    color: '#616161',
  },
  scheduleDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 12,
  },
  scheduleDetailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  scheduleDetailText: {
    fontSize: 13,
    color: '#616161',
  },
  scheduleActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#F0F0F0',
    paddingTop: 12,
    gap: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E88E5',
  },
  calendarContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calendarMonth: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
  },
  weekDaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
  },
  weekDay: {
    width: (width - 64) / 7,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#616161',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  calendarDay: {
    width: (width - 64) / 7,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  calendarDayWithSchedules: {
    backgroundColor: '#E3F2FD',
    borderRadius: 8,
  },
  calendarDayText: {
    fontSize: 14,
    color: '#212121',
  },
  scheduleDot: {
    position: 'absolute',
    bottom: 4,
    backgroundColor: '#1E88E5',
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scheduleDotText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  emptyCard: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#616161',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#9E9E9E',
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
  },
  modalBody: {
    padding: 20,
  },
  modalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalRowContent: {
    marginLeft: 16,
    flex: 1,
  },
  modalLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  modalValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212121',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4CAF50',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
});

export default ScheduleScreen;
