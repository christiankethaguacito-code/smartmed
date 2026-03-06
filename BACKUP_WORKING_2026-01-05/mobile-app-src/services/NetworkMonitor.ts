/**
 * Network Monitoring Service
 * Monitors network connectivity and provides connection quality information
 */

import NetInfo, {NetInfoState} from '@react-native-community/netinfo';
import {LoggerService} from './LoggerService';

export type NetworkQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'offline';
export type ConnectionType = 'wifi' | 'cellular' | 'ethernet' | 'none';

export interface NetworkState {
  isConnected: boolean;
  type: ConnectionType;
  quality: NetworkQuality;
  signalStrength?: number;
  isInternetReachable: boolean;
}

class NetworkMonitor {
  private listeners: Set<(state: NetworkState) => void> = new Set();
  private currentState: NetworkState = {
    isConnected: false,
    type: 'none',
    quality: 'offline',
    isInternetReachable: false,
  };
  private unsubscribe: (() => void) | null = null;
  private pingInterval: NodeJS.Timeout | null = null;

  constructor() {
    this.startMonitoring();
  }

  private startMonitoring() {
    // Subscribe to network state changes
    this.unsubscribe = NetInfo.addEventListener(this.handleNetworkChange);
    
    // Periodic ping to verify internet connectivity
    this.pingInterval = setInterval(() => {
      this.checkInternetQuality();
    }, 30000); // Every 30 seconds

    // Initial check
    NetInfo.fetch().then(this.handleNetworkChange);
  }

  private handleNetworkChange = (state: NetInfoState) => {
    const newState: NetworkState = {
      isConnected: state.isConnected ?? false,
      type: this.mapConnectionType(state.type),
      quality: this.determineQuality(state),
      signalStrength: this.getSignalStrength(state),
      isInternetReachable: state.isInternetReachable ?? false,
    };

    const hasChanged = JSON.stringify(this.currentState) !== JSON.stringify(newState);
    
    if (hasChanged) {
      this.currentState = newState;
      LoggerService.info('Network state changed', newState);
      this.notifyListeners();
    }
  };

  private mapConnectionType(type: string): ConnectionType {
    switch (type) {
      case 'wifi':
        return 'wifi';
      case 'cellular':
        return 'cellular';
      case 'ethernet':
        return 'ethernet';
      default:
        return 'none';
    }
  }

  private getSignalStrength(state: NetInfoState): number | undefined {
    if (state.details && 'strength' in state.details) {
      return (state.details as any).strength;
    }
    return undefined;
  }

  private determineQuality(state: NetInfoState): NetworkQuality {
    if (!state.isConnected) return 'offline';

    // WiFi quality based on signal strength
    if (state.type === 'wifi' && state.details) {
      const details = state.details as any;
      const strength = details.strength || 0;
      
      if (strength >= 75) return 'excellent';
      if (strength >= 50) return 'good';
      if (strength >= 25) return 'fair';
      return 'poor';
    }

    // Cellular quality based on generation
    if (state.type === 'cellular' && state.details) {
      const details = state.details as any;
      const cellularGeneration = details.cellularGeneration;
      
      if (cellularGeneration === '5g') return 'excellent';
      if (cellularGeneration === '4g') return 'good';
      if (cellularGeneration === '3g') return 'fair';
      return 'poor';
    }

    // Ethernet is always excellent when connected
    if (state.type === 'ethernet') return 'excellent';

    // Default to good if connected
    return state.isConnected ? 'good' : 'offline';
  }

  private async checkInternetQuality() {
    try {
      const startTime = Date.now();
      const response = await fetch('https://www.google.com/generate_204', {
        method: 'HEAD',
        cache: 'no-cache',
      });
      const latency = Date.now() - startTime;

      if (response.ok) {
        // Update quality based on latency
        let quality: NetworkQuality;
        if (latency < 100) quality = 'excellent';
        else if (latency < 300) quality = 'good';
        else if (latency < 600) quality = 'fair';
        else quality = 'poor';

        if (this.currentState.quality !== quality) {
          this.currentState.quality = quality;
          this.notifyListeners();
        }
      }
    } catch (error) {
      // Network unreachable
      if (this.currentState.isInternetReachable) {
        this.currentState.isInternetReachable = false;
        this.notifyListeners();
      }
    }
  }

  private notifyListeners() {
    this.listeners.forEach(listener => {
      try {
        listener(this.currentState);
      } catch (error) {
        LoggerService.error('Network listener error', {error});
      }
    });
  }

  // Public API
  getState(): NetworkState {
    return {...this.currentState};
  }

  isOnline(): boolean {
    return this.currentState.isConnected && this.currentState.isInternetReachable;
  }

  getQuality(): NetworkQuality {
    return this.currentState.quality;
  }

  subscribe(listener: (state: NetworkState) => void): () => void {
    this.listeners.add(listener);
    // Immediately notify with current state
    listener(this.currentState);
    
    // Return unsubscribe function
    return () => {
      this.listeners.delete(listener);
    };
  }

  async waitForConnection(timeout: number = 30000): Promise<boolean> {
    if (this.isOnline()) return true;

    return new Promise((resolve) => {
      const timeoutId = setTimeout(() => {
        unsubscribe();
        resolve(false);
      }, timeout);

      const unsubscribe = this.subscribe((state) => {
        if (state.isConnected && state.isInternetReachable) {
          clearTimeout(timeoutId);
          unsubscribe();
          resolve(true);
        }
      });
    });
  }

  shouldUseCache(): boolean {
    // Use cache for poor connections or offline
    return this.currentState.quality === 'poor' || !this.isOnline();
  }

  getRecommendedTimeout(): number {
    // Return recommended timeout based on connection quality
    switch (this.currentState.quality) {
      case 'excellent':
        return 5000;
      case 'good':
        return 10000;
      case 'fair':
        return 15000;
      case 'poor':
        return 30000;
      default:
        return 60000;
    }
  }

  cleanup() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.pingInterval) {
      clearInterval(this.pingInterval);
      this.pingInterval = null;
    }
    this.listeners.clear();
  }
}

export default new NetworkMonitor();
