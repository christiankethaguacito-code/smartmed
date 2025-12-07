export const API_CONFIG = {
  // WiFi Direct HTTP endpoint (device IP when connected to SmartMed-Dispenser WiFi)
  DEVICE_IP: '192.168.4.1', // Default ESP32 AP IP
  HTTP_PORT: 80,
  BASE_URL: 'http://192.168.4.1',
  
  // Endpoints
  ENDPOINTS: {
    STATUS: '/status',
    SCHEDULES: '/schedules',
    DISPENSE: '/dispense',
    TEST: '/test',
    BATTERY: '/battery',
  },
  
  // Timeout
  REQUEST_TIMEOUT: 5000,
};

export const BLE_CONFIG = {
  SERVICE_UUID: '4fafc201-1fb5-459e-8fcc-c5c9c331914b',
  CHARACTERISTIC_UUID: 'beb5483e-36e1-4688-b7f5-ea07361b26a8',
  DEVICE_NAME: 'SmartMed',
  SCAN_TIMEOUT: 10000,
};

export const WIFI_CONFIG = {
  SSID: 'SmartMed-Dispenser',
  PASSWORD: 'smartmed2025',
};
