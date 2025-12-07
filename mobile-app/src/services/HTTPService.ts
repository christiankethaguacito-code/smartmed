import axios, {AxiosInstance} from 'axios';
import {API_CONFIG} from '../config/config';

class HTTPService {
  private axiosInstance: AxiosInstance;
  private connected: boolean = false;

  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_CONFIG.BASE_URL,
      timeout: API_CONFIG.REQUEST_TIMEOUT,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  async checkConnection(): Promise<boolean> {
    try {
      const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.STATUS);
      this.connected = response.status === 200;
      return this.connected;
    } catch (error) {
      this.connected = false;
      return false;
    }
  }

  async getStatus() {
    const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.STATUS);
    return response.data;
  }

  async getSchedules() {
    const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.SCHEDULES);
    return response.data;
  }

  async addSchedule(schedule: {
    hour: number;
    minute: number;
    interval: number;
    name: string;
  }) {
    const response = await this.axiosInstance.post(
      API_CONFIG.ENDPOINTS.SCHEDULES,
      schedule,
    );
    return response.data;
  }

  async clearSchedules() {
    const response = await this.axiosInstance.delete(
      API_CONFIG.ENDPOINTS.SCHEDULES,
    );
    return response.data;
  }

  async manualDispense() {
    const response = await this.axiosInstance.post(
      API_CONFIG.ENDPOINTS.DISPENSE,
    );
    return response.data;
  }

  async testDevice(type: 'alarm' | 'servo') {
    const response = await this.axiosInstance.post(API_CONFIG.ENDPOINTS.TEST, {
      type,
    });
    return response.data;
  }

  async getBatteryStatus() {
    const response = await this.axiosInstance.get(API_CONFIG.ENDPOINTS.BATTERY);
    return response.data;
  }

  isConnected(): boolean {
    return this.connected;
  }
}

export default new HTTPService();
