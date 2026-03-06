import AsyncStorage from '@react-native-async-storage/async-storage';

export type LogLevel = 'error' | 'warning' | 'info' | 'success' | 'debug';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  details?: any;
  stack?: string;
}

type LogSubscriber = (log: LogEntry) => void;

class Logger {
  private static instance: Logger;
  private logs: LogEntry[] = [];
  private subscribers: LogSubscriber[] = [];
  private maxLogs = 500; // Maximum number of logs to keep in memory
  private storageKey = '@smartmed_logs';

  private constructor() {
    this.loadLogs();
    // No global error handlers - let React Native handle errors naturally
  }

  static getInstance(): Logger {
    if (!Logger.instance) {
      Logger.instance = new Logger();
    }
    return Logger.instance;
  }

  private async loadLogs() {
    try {
      const storedLogs = await AsyncStorage.getItem(this.storageKey);
      if (storedLogs) {
        this.logs = JSON.parse(storedLogs);
      }
    } catch (error) {
      console.warn('Failed to load logs from storage:', error);
    }
  }

  private async saveLogs() {
    try {
      await AsyncStorage.setItem(this.storageKey, JSON.stringify(this.logs));
    } catch (error) {
      console.warn('Failed to save logs to storage:', error);
    }
  }

  private addLog(level: LogLevel, message: string, details?: any, stack?: string) {
    const logEntry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      message,
      details,
      stack,
    };

    this.logs.push(logEntry);

    // Keep only the most recent logs
    if (this.logs.length > this.maxLogs) {
      this.logs = this.logs.slice(-this.maxLogs);
    }

    // Notify subscribers
    this.subscribers.forEach((subscriber) => subscriber(logEntry));

    // Save to storage (debounced)
    this.debouncedSave();
  }

  private saveTimeout: NodeJS.Timeout | null = null;
  private debouncedSave() {
    if (this.saveTimeout) {
      clearTimeout(this.saveTimeout);
    }
    this.saveTimeout = setTimeout(() => {
      this.saveLogs();
    }, 1000);
  }

  error(message: string, details?: any, stack?: string) {
    this.addLog('error', message, details, stack);
  }

  warning(message: string, details?: any) {
    this.addLog('warning', message, details);
  }

  info(message: string, details?: any) {
    this.addLog('info', message, details);
  }

  success(message: string, details?: any) {
    this.addLog('success', message, details);
  }

  debug(message: string, details?: any) {
    this.addLog('debug', message, details);
  }

  subscribe(callback: LogSubscriber): () => void {
    this.subscribers.push(callback);
    return () => {
      this.subscribers = this.subscribers.filter((sub) => sub !== callback);
    };
  }

  async getLogs(): Promise<LogEntry[]> {
    return [...this.logs];
  }

  async clearLogs() {
    this.logs = [];
    await AsyncStorage.removeItem(this.storageKey);
  }

  async getLogSummary(): Promise<{total: number; errors: number; warnings: number; info: number}> {
    return {
      total: this.logs.length,
      errors: this.logs.filter(l => l.level === 'error').length,
      warnings: this.logs.filter(l => l.level === 'warning').length,
      info: this.logs.filter(l => l.level === 'info' || l.level === 'success' || l.level === 'debug').length,
    };
  }

  async getRecentErrors(count: number = 10): Promise<LogEntry[]> {
    return this.logs
      .filter(l => l.level === 'error')
      .slice(-count)
      .reverse();
  }

  async exportLogs(): Promise<string> {
    return JSON.stringify(this.logs, null, 2);
  }
}

export const LoggerService = Logger.getInstance();
