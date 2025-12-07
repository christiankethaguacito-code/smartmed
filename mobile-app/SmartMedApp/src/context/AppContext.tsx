import React, {createContext, useContext, useState, useEffect, ReactNode} from 'react';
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
  refreshDevice: () => Promise<void>;
  refreshSchedules: () => Promise<void>;
  updateSchedule: (schedule: any) => Promise<void>;
  deleteSchedule: (id: number) => Promise<void>;
  setLoading: (loading: boolean) => void;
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

  useEffect(() => {
    initializeDevice();
    const interval = setInterval(checkConnection, 5000);
    return () => clearInterval(interval);
  }, []);

  const initializeDevice = async () => {
    await checkConnection();
  };

  const checkConnection = async () => {
    const isConnected = DeviceService.isConnected();
    const connectionType = DeviceService.getConnectionType();
    
    setDeviceState(prev => ({
      ...prev,
      connected: isConnected,
      connectionType,
    }));

    if (isConnected) {
      await refreshDevice();
    }
  };

  const refreshDevice = async () => {
    setDeviceState(prev => ({...prev, loading: true}));
    
    try {
      const [status, battery, schedules] = await Promise.allSettled([
        DeviceService.getStatus(),
        DeviceService.getBatteryStatus(),
        DeviceService.getSchedules(),
      ]);

      setDeviceState(prev => ({
        ...prev,
        deviceStatus: status.status === 'fulfilled' ? status.value : null,
        batteryStatus: battery.status === 'fulfilled' ? battery.value : null,
        schedules: schedules.status === 'fulfilled' ? schedules.value : [],
        loading: false,
      }));
    } catch (error) {
      LoggerService.error('Failed to refresh device', error);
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
