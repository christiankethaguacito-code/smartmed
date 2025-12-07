import HTTPService from './HTTPService';
import BLEService from './BLEService';

export type ConnectionType = 'wifi' | 'bluetooth' | 'none';

class DeviceService {
  private connectionType: ConnectionType = 'none';

  async connectViaWiFi(): Promise<boolean> {
    try {
      const connected = await HTTPService.checkConnection();
      if (connected) {
        this.connectionType = 'wifi';
        return true;
      }
      return false;
    } catch (error) {
      console.error('WiFi connection error:', error);
      return false;
    }
  }

  async connectViaBluetooth(): Promise<boolean> {
    try {
      const connected = await BLEService.connect();
      if (connected) {
        this.connectionType = 'bluetooth';
        
        // Set up disconnect handler
        BLEService.onDisconnect(() => {
          this.connectionType = 'none';
        });
        
        return true;
      }
      return false;
    } catch (error) {
      console.error('Bluetooth connection error:', error);
      return false;
    }
  }

  async disconnect() {
    if (this.connectionType === 'bluetooth') {
      await BLEService.disconnect();
    }
    this.connectionType = 'none';
  }

  async getStatus() {
    if (this.connectionType === 'wifi') {
      return await HTTPService.getStatus();
    } else if (this.connectionType === 'bluetooth') {
      return await BLEService.getStatus();
    }
    throw new Error('Not connected to device');
  }

  async getSchedules() {
    if (this.connectionType === 'wifi') {
      return await HTTPService.getSchedules();
    }
    throw new Error('Schedules only available via WiFi');
  }

  async addSchedule(schedule: {
    hour: number;
    minute: number;
    interval: number;
    name: string;
  }) {
    if (this.connectionType === 'wifi') {
      return await HTTPService.addSchedule(schedule);
    } else if (this.connectionType === 'bluetooth') {
      return await BLEService.addSchedule(schedule);
    }
    throw new Error('Not connected to device');
  }

  async clearSchedules() {
    if (this.connectionType === 'wifi') {
      return await HTTPService.clearSchedules();
    }
    throw new Error('Clear schedules only available via WiFi');
  }

  async manualDispense() {
    if (this.connectionType === 'wifi') {
      return await HTTPService.manualDispense();
    } else if (this.connectionType === 'bluetooth') {
      return await BLEService.manualDispense();
    }
    throw new Error('Not connected to device');
  }

  async testDevice(type: 'alarm' | 'servo') {
    if (this.connectionType === 'wifi') {
      return await HTTPService.testDevice(type);
    }
    throw new Error('Device testing only available via WiFi');
  }

  async getBatteryStatus() {
    if (this.connectionType === 'wifi') {
      return await HTTPService.getBatteryStatus();
    }
    throw new Error('Battery status only available via WiFi');
  }

  getConnectionType(): ConnectionType {
    return this.connectionType;
  }

  isConnected(): boolean {
    return this.connectionType !== 'none';
  }
}

export default new DeviceService();
