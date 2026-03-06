/**
 * Device Compatibility and Performance Utilities
 * Provides graceful degradation for low-end devices
 */

import DeviceInfo from 'react-native-device-info';
import {Platform, Dimensions} from 'react-native';

export interface DeviceCapabilities {
  isLowEnd: boolean;
  hasLowMemory: boolean;
  shouldReduceAnimations: boolean;
  shouldReduceImageQuality: boolean;
  maxConcurrentRequests: number;
  cacheSize: number;
  animationDuration: number;
}

class DeviceCompatibility {
  private capabilities: DeviceCapabilities | null = null;

  async initialize(): Promise<void> {
    const totalMemory = await DeviceInfo.getTotalMemory();
    const systemVersion = Platform.Version;
    const {width, height} = Dimensions.get('window');
    const screenSize = width * height;

    // Determine if device is low-end
    const memoryInGB = totalMemory / (1024 * 1024 * 1024);
    const isLowMemory = memoryInGB < 3;
    const isSmallScreen = screenSize < 1280 * 720;
    const versionNum = typeof systemVersion === 'string' ? parseInt(systemVersion, 10) : systemVersion;
    const isOldAndroid = Platform.OS === 'android' && versionNum < 28; // Android 9
    const isOldIOS = Platform.OS === 'ios' && versionNum < 13;

    const isLowEnd = isLowMemory || isSmallScreen || isOldAndroid || isOldIOS;

    this.capabilities = {
      isLowEnd,
      hasLowMemory: isLowMemory,
      shouldReduceAnimations: isLowEnd,
      shouldReduceImageQuality: isLowMemory,
      maxConcurrentRequests: isLowEnd ? 2 : 5,
      cacheSize: isLowMemory ? 10 * 1024 * 1024 : 50 * 1024 * 1024, // 10MB vs 50MB
      animationDuration: isLowEnd ? 150 : 300, // Faster animations on low-end
    };
  }

  getCapabilities(): DeviceCapabilities {
    if (!this.capabilities) {
      // Default capabilities if not initialized
      return {
        isLowEnd: false,
        hasLowMemory: false,
        shouldReduceAnimations: false,
        shouldReduceImageQuality: false,
        maxConcurrentRequests: 5,
        cacheSize: 50 * 1024 * 1024,
        animationDuration: 300,
      };
    }
    return this.capabilities;
  }

  isLowEndDevice(): boolean {
    return this.getCapabilities().isLowEnd;
  }

  getOptimalImageSize(originalWidth: number, originalHeight: number): {width: number; height: number} {
    const {shouldReduceImageQuality} = this.getCapabilities();
    
    if (!shouldReduceImageQuality) {
      return {width: originalWidth, height: originalHeight};
    }

    // Reduce to 75% for low-end devices
    return {
      width: Math.round(originalWidth * 0.75),
      height: Math.round(originalHeight * 0.75),
    };
  }

  getAnimationConfig(duration: number) {
    const {shouldReduceAnimations, animationDuration} = this.getCapabilities();
    
    if (shouldReduceAnimations) {
      return {
        duration: Math.min(duration, animationDuration),
        useNativeDriver: true,
      };
    }

    return {
      duration,
      useNativeDriver: true,
    };
  }

  shouldEnableFeature(featureName: string): boolean {
    const {isLowEnd} = this.getCapabilities();
    
    // List of features to disable on low-end devices
    const heavyFeatures = [
      'complex-animations',
      'background-blur',
      'particle-effects',
      'real-time-graphs',
      'video-background',
    ];

    if (isLowEnd && heavyFeatures.includes(featureName)) {
      return false;
    }

    return true;
  }

  getRecommendedListPageSize(): number {
    const {isLowEnd} = this.getCapabilities();
    return isLowEnd ? 10 : 20;
  }

  getRecommendedCacheTime(): number {
    const {hasLowMemory} = this.getCapabilities();
    // Shorter cache time for low memory devices
    return hasLowMemory ? 3000 : 10000; // 3s vs 10s
  }

  getImageResizeMode(): 'cover' | 'contain' | 'stretch' {
    const {shouldReduceImageQuality} = this.getCapabilities();
    // Use 'contain' on low-end to reduce memory usage
    return shouldReduceImageQuality ? 'contain' : 'cover';
  }

  async getDeviceInfo(): Promise<{
    brand: string;
    model: string;
    systemVersion: string;
    apiLevel: number;
    totalMemory: number;
    manufacturer: string;
    isTablet: boolean;
  }> {
    const [brand, model, systemVersion, apiLevel, totalMemory, manufacturer, isTablet] = await Promise.all([
      DeviceInfo.getBrand(),
      DeviceInfo.getModel(),
      DeviceInfo.getSystemVersion(),
      DeviceInfo.getApiLevel(),
      DeviceInfo.getTotalMemory(),
      DeviceInfo.getManufacturer(),
      DeviceInfo.isTablet(),
    ]);

    return {
      brand,
      model,
      systemVersion,
      apiLevel,
      totalMemory,
      manufacturer,
      isTablet,
    };
  }

  optimizeForDevice<T>(options: {
    highEnd: T;
    midRange: T;
    lowEnd: T;
  }): T {
    const {isLowEnd, hasLowMemory} = this.getCapabilities();

    if (isLowEnd) return options.lowEnd;
    if (hasLowMemory) return options.midRange;
    return options.highEnd;
  }
}

export default new DeviceCompatibility();
