import React, { useState, useEffect } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Share,
} from 'react-native';
import { Text } from 'react-native-paper';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { LoggerService, LogEntry, LogLevel } from '../services/LoggerService';

export const LoggerScreen = ({ navigation }: any) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [filter, setFilter] = useState<LogLevel | 'all'>('all');
  const [autoScroll, setAutoScroll] = useState(true);
  const [summary, setSummary] = useState({total: 0, errors: 0, warnings: 0, info: 0});
  const scrollViewRef = React.useRef<ScrollView>(null);

  useEffect(() => {
    // Load existing logs
    loadLogs();

    // Subscribe to new logs
    const unsubscribe = LoggerService.subscribe((newLog: LogEntry) => {
      setLogs((prevLogs) => [...prevLogs, newLog]);
      updateSummary();
      if (autoScroll && scrollViewRef.current) {
        scrollViewRef.current.scrollToEnd({ animated: true });
      }
    });

    return () => unsubscribe();
  }, [autoScroll]);

  const loadLogs = async () => {
    const allLogs = await LoggerService.getLogs();
    setLogs(allLogs);
    updateSummary();
  };

  const updateSummary = async () => {
    const sum = await LoggerService.getLogSummary();
    setSummary(sum);
  };

  const clearLogs = async () => {
    await LoggerService.clearLogs();
    setLogs([]);
    setSummary({total: 0, errors: 0, warnings: 0, info: 0});
  };

  const exportLogs = async () => {
    const logText = logs
      .map(
        (log) =>
          `[${log.timestamp}] [${log.level.toUpperCase()}] ${log.message}${
            log.details ? '\nDetails: ' + JSON.stringify(log.details, null, 2) : ''
          }`
      )
      .join('\n\n');

    try {
      await Share.share({
        message: logText,
        title: 'SmartMed App Logs',
      });
    } catch (error) {
      console.error('Error sharing logs:', error);
    }
  };

  const filteredLogs = logs.filter(
    (log) => filter === 'all' || log.level === filter
  );

  const getLogColor = (level: LogLevel): string => {
    switch (level) {
      case 'error':
        return '#EF4444';
      case 'warning':
        return '#F59E0B';
      case 'info':
        return '#3B82F6';
      case 'success':
        return '#10B981';
      case 'debug':
        return '#6B7280';
      default:
        return '#6B7280';
    }
  };

  const getLogIcon = (level: LogLevel): string => {
    switch (level) {
      case 'error':
        return '❌';
      case 'warning':
        return '⚠️';
      case 'info':
        return 'ℹ️';
      case 'success':
        return '✅';
      case 'debug':
        return '🔍';
      default:
        return '📝';
    }
  };

  const getFilterCount = (level: LogLevel): number => {
    return logs.filter((log) => log.level === level).length;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerButton}>
          <Icon name="arrow-back" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>App Logger</Text>
        <TouchableOpacity onPress={clearLogs} style={styles.headerButton}>
          <Icon name="delete" size={24} color="#FFF" />
        </TouchableOpacity>
        <TouchableOpacity onPress={exportLogs} style={styles.headerButton}>
          <Icon name="share" size={24} color="#FFF" />
        </TouchableOpacity>
      </View>

      {/* Summary Card */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Total</Text>
          <Text style={styles.summaryValue}>{summary.total}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, {color: '#EF4444'}]}>Errors</Text>
          <Text style={[styles.summaryValue, {color: '#EF4444'}]}>{summary.errors}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, {color: '#F59E0B'}]}>Warnings</Text>
          <Text style={[styles.summaryValue, {color: '#F59E0B'}]}>{summary.warnings}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={[styles.summaryLabel, {color: '#3B82F6'}]}>Info</Text>
          <Text style={[styles.summaryValue, {color: '#3B82F6'}]}>{summary.info}</Text>
        </View>
      </View>

      <View style={styles.filterContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'all' && styles.filterChipSelected]}
            onPress={() => setFilter('all')}
          >
            <Text style={[styles.filterChipText, filter === 'all' && styles.filterChipTextSelected]}>
              All ({logs.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'error' && {backgroundColor: '#EF4444'}]}
            onPress={() => setFilter('error')}
          >
            <Text style={[styles.filterChipText, filter === 'error' && {color: '#FFF'}]}>
              Errors ({getFilterCount('error')})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'warning' && {backgroundColor: '#F59E0B'}]}
            onPress={() => setFilter('warning')}
          >
            <Text style={[styles.filterChipText, filter === 'warning' && {color: '#FFF'}]}>
              Warnings ({getFilterCount('warning')})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'info' && {backgroundColor: '#3B82F6'}]}
            onPress={() => setFilter('info')}
          >
            <Text style={[styles.filterChipText, filter === 'info' && {color: '#FFF'}]}>
              Info ({getFilterCount('info')})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, filter === 'success' && {backgroundColor: '#10B981'}]}
            onPress={() => setFilter('success')}
          >
            <Text style={[styles.filterChipText, filter === 'success' && {color: '#FFF'}]}>
              Success ({getFilterCount('success')})
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.logContainer}
        contentContainerStyle={styles.logContent}
      >
        {filteredLogs.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No logs to display</Text>
          </View>
        ) : (
          filteredLogs.map((log, index) => (
            <View
              key={`${log.timestamp}-${index}`}
              style={[
                styles.logEntry,
                { borderLeftColor: getLogColor(log.level) },
              ]}
            >
              <View style={styles.logHeader}>
                <Text style={styles.logIcon}>{getLogIcon(log.level)}</Text>
                <Text style={[styles.logLevel, { color: getLogColor(log.level) }]}>
                  {log.level.toUpperCase()}
                </Text>
                <Text style={styles.logTimestamp}>
                  {new Date(log.timestamp).toLocaleTimeString()}
                </Text>
              </View>
              <Text style={styles.logMessage}>{log.message}</Text>
              {log.details && (
                <View style={styles.logDetails}>
                  <Text style={styles.logDetailsLabel}>Details:</Text>
                  <Text style={styles.logDetailsText}>
                    {typeof log.details === 'string'
                      ? log.details
                      : JSON.stringify(log.details, null, 2)}
                  </Text>
                </View>
              )}
              {log.stack && (
                <View style={styles.logStack}>
                  <Text style={styles.logStackLabel}>Stack Trace:</Text>
                  <Text style={styles.logStackText}>{log.stack}</Text>
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => setAutoScroll(!autoScroll)}
      >
        <Icon name={autoScroll ? 'pause' : 'play-arrow'} size={24} color="#FFF" />
        <Text style={styles.fabText}>
          {autoScroll ? 'Auto-scroll ON' : 'Auto-scroll OFF'}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
  },
  header: {
    backgroundColor: '#6200EE',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 12,
    elevation: 4,
  },
  headerButton: {
    padding: 8,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF',
    marginLeft: 8,
  },
  filterContainer: {
    backgroundColor: '#FFF',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  filterChip: {
    marginRight: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#E0E0E0',
  },
  filterChipSelected: {
    backgroundColor: '#6200EE',
  },
  filterChipText: {
    fontSize: 14,
    color: '#424242',
  },
  filterChipTextSelected: {
    color: '#FFF',
  },
  logContainer: {
    flex: 1,
  },
  logContent: {
    padding: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 16,
    color: '#9E9E9E',
  },
  logEntry: {
    backgroundColor: '#FFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderLeftWidth: 4,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.41,
  },
  logHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  logIcon: {
    fontSize: 16,
    marginRight: 8,
  },
  logLevel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 8,
  },
  summaryCard: {
    flexDirection: 'row',
    backgroundColor: '#FFF',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 8,
    elevation: 2,
    justifyContent: 'space-around',
  },
  summaryItem: {
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#666',
    marginBottom: 4,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#212121',
  },
  logTimestamp: {
    fontSize: 11,
    color: '#9E9E9E',
    marginLeft: 'auto',
  },
  logMessage: {
    fontSize: 14,
    color: '#212121',
    marginBottom: 4,
  },
  logDetails: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#F5F5F5',
    borderRadius: 4,
  },
  logDetailsLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#616161',
    marginBottom: 4,
  },
  logDetailsText: {
    fontSize: 12,
    color: '#424242',
    fontFamily: 'monospace',
  },
  logStack: {
    marginTop: 8,
    padding: 8,
    backgroundColor: '#FFEBEE',
    borderRadius: 4,
  },
  logStackLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#C62828',
    marginBottom: 4,
  },
  logStackText: {
    fontSize: 11,
    color: '#D32F2F',
    fontFamily: 'monospace',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#6200EE',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 28,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
  },
  fabText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: 'bold',
    marginLeft: 8,
  },
});
