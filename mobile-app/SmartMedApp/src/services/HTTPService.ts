import axios, {AxiosInstance, AxiosError} from 'axios';
import {API_CONFIG} from '../config/config';
import {LoggerService} from './LoggerService';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

class HTTPService {
  private axiosInstance: AxiosInstance;
  private connected: boolean = false;
  private cache: Map<string, CacheEntry<any>> = new Map();
  private requestQueue: Map<string, Promise<any>> = new Map();
  private readonly CACHE_TTL = 5000; // 5 seconds
  private readonly MAX_RETRIES = API_CONFIG.MAX_RETRIES || 5;
  private readonly RETRY_DELAY = API_CONFIG.RETRY_DELAY || 1500;
  private currentDeviceIP: string = API_CONFIG.DEVICE_IP;
  private keepAliveTimer: NodeJS.Timeout | null = null;
  private timeSyncTimer: NodeJS.Timeout | null = null;
  private connectionHealthy: boolean = false;
  private lastSuccessfulPing: number = 0;
  private lastTimeSync: number = 0;
  private readonly TIME_SYNC_INTERVAL = 30000; // Sync time every 30 seconds

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_CONFIG.BASE_URL,
      timeout: API_CONFIG.REQUEST_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Connection': 'keep-alive',
      },
      // Enable connection pooling and optimize for ESP32
      maxRedirects: 5,
      validateStatus: (status) => status < 500,
      // ESP32 compatibility settings
      maxContentLength: 100000,
      maxBodyLength: 100000,
    });

    // Add request interceptor for retry logic
    this.axiosInstance.interceptors.response.use(
      response => response,
      async (error: AxiosError) => {
        const config: any = error.config;
        
        // Safety: if config is missing, reject immediately (prevents crash)
        if (!config) {
          return Promise.reject(error);
        }
        
        if (!config.retry) {
          config.retry = 0;
        }

        if (config.retry < this.MAX_RETRIES && this.shouldRetry(error)) {
          config.retry += 1;
          const delay = this.getRetryDelay(config.retry);
          await this.sleep(delay);
          LoggerService.warning(`Retrying request (attempt ${config.retry})`, {url: config.url});
          return this.axiosInstance(config);
        }

        return Promise.reject(error);
      }
    );
  }

  private shouldRetry(error: AxiosError): boolean {
    if (!error.response) return true; // Network errors
    const status = error.response.status;
    return status === 408 || status === 429 || (status >= 500 && status <= 599);
  }

  private getRetryDelay(retryCount: number): number {
    // Exponential backoff: 1s, 2s, 4s
    return this.RETRY_DELAY * Math.pow(2, retryCount - 1);
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Discover ESP32 device IP by trying multiple addresses
   */
  private async discoverDeviceIP(): Promise<string | null> {
    const ips = API_CONFIG.FALLBACK_IPS || [API_CONFIG.DEVICE_IP];
    
    LoggerService.info('Starting ESP32 device discovery', {ips});
    
    for (const ip of ips) {
      try {
        const testUrl = `http://${ip}${API_CONFIG.ENDPOINTS.PING || '/ping'}`;
        const response = await axios.get(testUrl, {
          timeout: API_CONFIG.CONNECTION_TIMEOUT || 3000,
          validateStatus: () => true,
        });
        
        if (response.status === 200 || response.status === 204) {
          LoggerService.success(`ESP32 found at ${ip}`);
          this.currentDeviceIP = ip;
          this.axiosInstance.defaults.baseURL = `http://${ip}`;
          return ip;
        }
      } catch (error) {
        LoggerService.debug(`ESP32 not found at ${ip}`);
      }
    }
    
    LoggerService.warning('ESP32 device not found on any known IP');
    return null;
  }

  /**
   * Start keep-alive pings to maintain connection
   */
  private startKeepAlive(): void {
    this.stopKeepAlive();
    
    this.keepAliveTimer = setInterval(async () => {
      try {
        await this.ping();
        this.connectionHealthy = true;
        this.lastSuccessfulPing = Date.now();
      } catch (error) {
        this.connectionHealthy = false;
        LoggerService.warning('Keep-alive ping failed', {error});
        
        // Try to rediscover device if pings fail
        const timeSinceLastPing = Date.now() - this.lastSuccessfulPing;
        if (timeSinceLastPing > 60000) { // 1 minute without successful ping
          await this.discoverDeviceIP();
        }
      }
    }, API_CONFIG.PING_INTERVAL || 30000);
  }

  /**
   * Stop keep-alive pings
   */
  private stopKeepAlive(): void {
    if (this.keepAliveTimer) {
      clearInterval(this.keepAliveTimer);
      this.keepAliveTimer = null;
    }
  }

  /**
   * Ping ESP32 device to check connectivity
   */
  private async ping(): Promise<boolean> {
    try {
      const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.PING || '/ping', {
        timeout: 2000,
      });
      return response.status === 200 || response.status === 204;
    } catch (error) {
      return false;
    }
  }

  private getCacheKey(url: string, params?: any): string {
    return `${url}_${JSON.stringify(params || {})}`;
  }

  private getCachedData<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;
    
    const age = Date.now() - entry.timestamp;
    if (age > this.CACHE_TTL) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data as T;
  }

  private setCachedData<T>(key: string, data: T): void {
    this.cache.set(key, {data, timestamp: Date.now()});
  }

  async checkConnection(): Promise<boolean> {
    try {
      LoggerService.info('Checking HTTP connection...');
      const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.STATUS, {
        timeout: 5000,
      });
      this.connected = response.status === 200;
      if (this.connected) {
        LoggerService.success('HTTP connection established');
        // Sync time with ESP32 when connected
        await this.syncTime();
        // Start periodic time sync
        this.startPeriodicTimeSync();
      }
      return this.connected;
    } catch (error) {
      this.connected = false;
      this.stopPeriodicTimeSync();
      LoggerService.error('HTTP connection failed', {error: error instanceof Error ? error.message : error});
      return false;
    }
  }

  private startPeriodicTimeSync(): void {
    // Stop existing timer if any
    this.stopPeriodicTimeSync();
    
    // Start new periodic sync every 30 seconds
    this.timeSyncTimer = setInterval(async () => {
      if (this.connected) {
        await this.syncTime();
      }
    }, this.TIME_SYNC_INTERVAL);
    
    LoggerService.info('Periodic time sync started (every 30s)');
  }

  private stopPeriodicTimeSync(): void {
    if (this.timeSyncTimer) {
      clearInterval(this.timeSyncTimer);
      this.timeSyncTimer = null;
    }
  }

  async syncTime(): Promise<void> {
    try {
      const now = new Date();
      this.lastTimeSync = Date.now();
      await this.axiosInstance.post('/api/time', {
        hour: now.getHours(),
        minute: now.getMinutes(),
        second: now.getSeconds(),
      });
      LoggerService.info('Time synced with device', {time: `${now.getHours()}:${now.getMinutes()}:${now.getSeconds()}`});
    } catch (error) {
      LoggerService.warning('Failed to sync time', {error: error instanceof Error ? error.message : error});
    }
  }

  async getStatus(forceRefresh: boolean = false) {
    const cacheKey = this.getCacheKey('status');
    if (!forceRefresh) {
      const cached = this.getCachedData(cacheKey);
      if (cached) return cached;
    }

    const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.STATUS);
    this.setCachedData(cacheKey, response.data);
    return response.data;
  }

  async getSchedules() {
    const cacheKey = this.getCacheKey('schedules');
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    // Deduplicate concurrent requests
    if (this.requestQueue.has('schedules')) {
      return this.requestQueue.get('schedules');
    }

    const request = this.axiosInstance.get(API_CONFIG.ENDPOINTS.SCHEDULES)
      .then(response => {
        this.setCachedData(cacheKey, response.data);
        this.requestQueue.delete('schedules');
        return response.data;
      })
      .catch(error => {
        this.requestQueue.delete('schedules');
        throw error;
      });

    this.requestQueue.set('schedules', request);
    return request;
  }

  async addSchedule(schedule: {
    hour: number;
    minute: number;
    interval: number;
    name: string;
    slot?: number;
  }) {
    try {
      LoggerService.info('Adding new schedule', {medication: schedule.name, slot: schedule.slot || 1});
      const response = await this.axiosInstance.post(
        API_CONFIG.ENDPOINTS.SCHEDULES,
        {
          ...schedule,
          slot: schedule.slot || 1,
        },
      );
      // Invalidate schedules cache
      this.cache.delete(this.getCacheKey('schedules'));
      LoggerService.success('Schedule added successfully');
      return response.data;
    } catch (error) {
      LoggerService.error('Failed to add schedule', {error: error instanceof Error ? error.message : error});
      throw error;
    }
  }

  async clearSchedules() {
    const response = await this.axiosInstance.delete(
      API_CONFIG.ENDPOINTS.SCHEDULES,
    );
    this.cache.delete(this.getCacheKey('schedules'));
    return response.data;
  }

  async manualDispense(slot: number = 1) {
    const response = await this.axiosInstance.post(
      API_CONFIG.ENDPOINTS.DISPENSE,
      {slot},
    );
    this.cache.delete(this.getCacheKey('status'));
    return response.data;
  }

  async testDevice(type: 'alarm' | 'servo') {
    const response = await this.axiosInstance.post(API_CONFIG.ENDPOINTS.TEST, {
      type,
    });
    return response.data;
  }

  async getBatteryStatus() {
    const cacheKey = this.getCacheKey('battery');
    const cached = this.getCachedData(cacheKey);
    if (cached) return cached;

    const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.BATTERY);
    this.setCachedData(cacheKey, response.data);
    return response.data;
  }

  async getSignalStrength(): Promise<number> {
    try {
      const response = await this.axiosInstance.get('/api/wifi/signal');
      return response.data.strength || 0;
    } catch (error) {
      return 0;
    }
  }

  async getDeviceInfo() {
    const response = await this.axiosInstance.get('/api/device/info');
    return response.data;
  }

  async checkFirmwareUpdate(): Promise<boolean> {
    try {
      const response = await this.axiosInstance.get('/api/firmware/check');
      return response.data.updateAvailable || false;
    } catch (error) {
      return false;
    }
  }

  async deleteSchedule(id: number) {
    const response = await this.axiosInstance.delete(
      `${API_CONFIG.ENDPOINTS.SCHEDULES}/${id}`,
    );
    this.cache.delete(this.getCacheKey('schedules'));
    return response.data;
  }

  async toggleSchedule(id: number, enabled: boolean) {
    const response = await this.axiosInstance.patch(
      `${API_CONFIG.ENDPOINTS.SCHEDULES}/${id}`,
      {enabled},
    );
    this.cache.delete(this.getCacheKey('schedules'));
    return response.data;
  }

  async getDiagnosticLogs() {
    const response = await this.axiosInstance.get('/api/diagnostics/logs');
    return response.data;
  }

  // Alarm settings
  async getAlarmSettings() {
    const response = await this.axiosInstance.get('/api/alarm/settings');
    return response.data;
  }

  async setAlarmSettings(settings: {duration?: number; pattern?: number}) {
    const response = await this.axiosInstance.post('/api/alarm/settings', settings);
    return response.data;
  }

  async testAlarm(duration?: number, pattern?: number) {
    const params = new URLSearchParams();
    if (duration !== undefined) params.append('duration', duration.toString());
    if (pattern !== undefined) params.append('pattern', pattern.toString());
    const queryString = params.toString();
    const url = queryString ? `/api/alarm/test?${queryString}` : '/api/alarm/test';
    const response = await this.axiosInstance.get(url);
    return response.data;
  }

  isConnected(): boolean {
    return this.connected;
  }

  // Servo calibration
  async getCalibration() {
    // Use a longer timeout for calibration reads (may follow a save)
    const response = await this.axiosInstance.get('/api/calibration', {
      timeout: 10000,
    });
    return response.data;
  }

  // TOF Sensor re-init
  async reinitSensor() {
    const response = await this.axiosInstance.get('/api/sensor/reinit');
    return response.data;
  }

  // TOF Sensor calibration (buzzer stop range + drawer closed range)
  async getTofCalibration() {
    const response = await this.axiosInstance.get('/api/tof/calibration', {
      timeout: 10000,
    });
    return response.data;
  }

  async setTofCalibration(settings: {
    buzzerStopMin?: number;
    buzzerStopMax?: number;
    drawerClosedMin?: number;
    drawerClosedMax?: number;
  }) {
    const response = await this.axiosInstance.post('/api/tof/calibration', settings, {
      timeout: 15000,
    });
    return response.data;
  }

  async getTofReading() {
    const response = await this.axiosInstance.get('/api/tof/reading', {
      timeout: 5000,
    });
    return response.data;
  }

  async setCalibration(settings: any) {
    // Use a longer timeout for calibration saves (ESP32 flash writes are slow)
    const response = await this.axiosInstance.post('/api/calibration', settings, {
      timeout: 15000,
    });
    return response.data;
  }

  async testRotate(params: {slot: number; homeAngle?: number; dispenseAngle?: number; holdTime?: number; moveDelay?: number}) {
    const response = await this.axiosInstance.post('/api/calibration/test', params);
    return response.data;
  }

  async nudgeServo(params: {slot: number; angle: number; holdMs?: number}) {
    const response = await this.axiosInstance.post('/api/calibration/nudge', params);
    return response.data;
  }

  clearCache(): void {
    this.cache.clear();
    LoggerService.info('HTTP cache cleared');
  }
}

export default new HTTPService();
