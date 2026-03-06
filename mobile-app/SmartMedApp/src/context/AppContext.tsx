import React, {createContext, useContext, useState, useEffect, useRef, ReactNode} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import DeviceService from '../services/DeviceService';
import {LoggerService} from '../services/LoggerService';

interface DeviceState {
  connected: boolean;
  connectionType: 'wifi' | 'ble' | 'bluetooth' | 'mock' | 'none';
  deviceStatus: any | null;
  batteryStatus: any | null;
  schedules: any[];
  loading: boolean;
}

interface AppContextType {
  deviceState: DeviceState;
  refreshDevice: (force?: boolean) => Promise<void>;
  refreshSchedules: () => Promise<void>;
  updateSchedule: (schedule: any) => Promise<void>;
  deleteSchedule: (id: number) => Promise<void>;
  setLoading: (loading: boolean) => void;
  startLiveUpdates: () => void;
  stopLiveUpdates: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{children: ReactNode}> = ({children}) => {
  const [deviceState, setDeviceState] = useState<DeviceState>({
    connected: false,
    connectionType: 'none',
    deviceStatus: null,
    batteryStatus: null,
    schedules: [],
    loading: false,
  });

  const [liveUpdateCount, setLiveUpdateCount] = useState(0);
  const [autoConnectAttempted, setAutoConnectAttempted] = useState(false);

  useEffect(() => {
    // Auto-connect when app starts
    autoConnectOnStart();
  }, []);

  useEffect(() => {
    const isLive = liveUpdateCount > 0;
    const intervalTime = isLive ? 1000 : 5000;
    
    const interval = setInterval(() => {
      checkConnection(isLive);
    }, intervalTime);

    return () => clearInterval(interval);
  }, [liveUpdateCount]);

  // Listen for app state changes (foreground/background)
  const appState = useRef(AppState.currentState);
  
  useEffect(() => {
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => subscription?.remove();
  }, []);

  const handleAppStateChange = async (nextAppState: AppStateStatus) => {
    // When app comes to foreground from background
    if (appState.current.match(/inactive|background/) && nextAppState === 'active') {
      LoggerService.info('App came to foreground, checking connection...');
      
      // If not connected, try to reconnect
      if (!DeviceService.isConnected()) {
        try {
          const connected = await DeviceService.connectViaWiFi();
          if (connected) {
            LoggerService.success('Reconnected to ESP32 on app resume');
            await checkConnection(true);
          }
        } catch (error) {
          LoggerService.warning('Reconnect on resume failed', {error});
        }
      } else {
        // Already connected, just refresh data
        await checkConnection(true);
      }
    }
    appState.current = nextAppState;
  };

  const startLiveUpdates = () => setLiveUpdateCount(prev => prev + 1);
  const stopLiveUpdates = () => setLiveUpdateCount(prev => Math.max(0, prev - 1));

  // Auto-connect to ESP32 when app opens
  const autoConnectOnStart = async () => {
    if (autoConnectAttempted) return;
    setAutoConnectAttempted(true);
    
    LoggerService.info('Auto-connecting to ESP32...');
    setDeviceState(prev => ({...prev, loading: true}));
    
    try {
      // Try to connect via WiFi (assuming phone is already on SmartMed WiFi)
      const connected = await DeviceService.connectViaWiFi();
      
      if (connected) {
        LoggerService.success('Auto-connected to ESP32!');
        // Refresh device data after connecting
        await checkConnection(true);
      } else {
        LoggerService.info('Auto-connect: Device not found (connect manually if needed)');
      }
    } catch (error) {
      LoggerService.warning('Auto-connect failed', {error});
    } finally {
      setDeviceState(prev => ({...prev, loading: false}));
    }
  };

  const initializeDevice = async () => {
    await checkConnection(false);
  };

  const checkConnection = async (forceRefresh: boolean = false) => {
    const isConnected = DeviceService.isConnected();
    const connectionType = DeviceService.getConnectionType();
    
    setDeviceState(prev => ({
      ...prev,
      connected: isConnected,
      connectionType,
    }));

    if (isConnected) {
      await refreshDevice(forceRefresh);
    }
  };

  const refreshDevice = async (forceRefresh: boolean = false) => {
    if (!forceRefresh && !liveUpdateCount) {
        setDeviceState(prev => ({...prev, loading: true}));
    }
    
    try {
      const promises: Promise<any>[] = [
        DeviceService.getStatus(forceRefresh),
        DeviceService.getBatteryStatus(),
      ];

      if (deviceState.schedules.length === 0 || !liveUpdateCount) {
          promises.push(DeviceService.getSchedules());
      }

      const results = await Promise.allSettled(promises);
      
      const statusResult = results[0];
      const batteryResult = results[1];
      const schedulesResult = results[2];

      setDeviceState(prev => ({
        ...prev,
        deviceStatus: statusResult.status === 'fulfilled' ? statusResult.value : prev.deviceStatus,
        batteryStatus: batteryResult.status === 'fulfilled' ? batteryResult.value : prev.batteryStatus,
        schedules: (schedulesResult && schedulesResult.status === 'fulfilled') ? schedulesResult.value : prev.schedules,
        loading: false,
      }));
    } catch (error) {
      if (!liveUpdateCount) {
        LoggerService.error('Failed to refresh device', error);
      }
      setDeviceState(prev => ({...prev, loading: false}));
    }
  };

  const refreshSchedules = async () => {
    try {
      const schedules = await DeviceService.getSchedules();
      setDeviceState(prev => ({...prev, schedules}));
    } catch (error) {
      LoggerService.error('Failed to refresh schedules', error);
    }
  };

  const updateSchedule = async (schedule: any) => {
    try {
      // Toggle schedule or update it
      await DeviceService.toggleSchedule(schedule.id, !schedule.enabled);
      await refreshSchedules();
    } catch (error) {
      LoggerService.error('Failed to update schedule', error);
      throw error;
    }
  };

  const deleteSchedule = async (id: number) => {
    try {
      await DeviceService.deleteSchedule(id);
      await refreshSchedules();
    } catch (error) {
      LoggerService.error('Failed to delete schedule', error);
      throw error;
    }
  };

  const setLoading = (loading: boolean) => {
    setDeviceState(prev => ({...prev, loading}));
  };

  return (
    <AppContext.Provider
      value={{
        deviceState,
        refreshDevice,
        refreshSchedules,
        updateSchedule,
        deleteSchedule,
        setLoading,
        startLiveUpdates,
        stopLiveUpdates,
      }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
