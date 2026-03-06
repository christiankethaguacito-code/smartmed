export const API_CONFIG = {
  // WiFi Direct HTTP endpoint (device IP when connected to SmartMed-Dispenser WiFi)
  DEVICE_IP: '192.168.4.1', // Default ESP32 AP IP
  FALLBACK_IPS: ['192.168.4.1', '192.168.1.1', '10.0.0.1'], // Try multiple common ESP32 IPs
  HTTP_PORT: 80,
  BASE_URL: 'http://192.168.4.1',
  
  // Endpoints
  ENDPOINTS: {
    STATUS: '/api/status',
    SCHEDULES: '/api/schedules',
    DISPENSE: '/api/dispense',
    TEST: '/api/test',
    BATTERY: '/api/battery',
    PING: '/api/health',
    INFO: '/api/device/info',
  },
  
  // Timeout and retry settings
  REQUEST_TIMEOUT: 8000, // Increased to 8s for ESP32 compatibility
  CONNECTION_TIMEOUT: 3000, // Quick timeout for connection attempts
  PING_INTERVAL: 30000, // Keep-alive ping every 30s
  MAX_RETRIES: 5,
  RETRY_DELAY: 1500,
};

export const BLE_CONFIG = {
  SERVICE_UUID: '0000ffe0-0000-1000-8000-00805f9b34fb',
  CHARACTERISTIC_UUID: '0000ffe1-0000-1000-8000-00805f9b34fb',
  DEVICE_NAME: 'SmartMed',
  DEVICE_NAME_PATTERNS: ['SmartMed', 'ESP32', 'smartmed'], // Match variations
  SCAN_TIMEOUT: 15000, // Increased for better device discovery
  SCAN_RETRY_COUNT: 3,
  CONNECTION_RETRY_COUNT: 5,
  MTU_SIZE: 512, // Request larger MTU for better throughput
  AUTO_RECONNECT: true,
  KEEP_ALIVE_INTERVAL: 10000, // Send keep-alive every 10s
};

export const WIFI_CONFIG = {
  SSID: 'SmartMed_Device',
  PASSWORD: 'smartmed123',
};
