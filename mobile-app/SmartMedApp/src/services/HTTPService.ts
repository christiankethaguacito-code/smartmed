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
  private connectionHealthy: boolean = false;
  private lastSuccessfulPing: number = 0;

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
        if (!config || !config.retry) {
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
      }
      return this.connected;
    } catch (error) {
      this.connected = false;
      LoggerService.error('HTTP connection failed', {error: error instanceof Error ? error.message : error});
      return false;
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
  }) {
    try {
      LoggerService.info('Adding new schedule', {medication: schedule.name});
      const response = await this.axiosInstance.post(
        API_CONFIG.ENDPOINTS.SCHEDULES,
        schedule,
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

  async manualDispense() {
    const response = await this.axiosInstance.post(
      API_CONFIG.ENDPOINTS.DISPENSE,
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

  isConnected(): boolean {
    return this.connected;
  }

  clearCache(): void {
    this.cache.clear();
    LoggerService.info('HTTP cache cleared');
  }
}

export default new HTTPService();
