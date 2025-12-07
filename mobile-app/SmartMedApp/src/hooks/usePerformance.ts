/**
 * Custom React Hooks for Performance Optimization
 */

import {useEffect, useRef, useState, useCallback, DependencyList} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import NetworkMonitor, {NetworkState} from '../services/NetworkMonitor';

/**
 * Hook to prevent unnecessary re-renders with debouncing
 */
export function useDebouncedValue<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

/**
 * Hook to throttle expensive operations
 */
export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  delay: number = 1000
): T {
  const lastRun = useRef(Date.now());
  const timeoutRef = useRef<NodeJS.Timeout>();

  return useCallback(
    ((...args) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const timeSinceLastRun = Date.now() - lastRun.current;

      if (timeSinceLastRun >= delay) {
        lastRun.current = Date.now();
        callback(...args);
      } else {
        timeoutRef.current = setTimeout(() => {
          lastRun.current = Date.now();
          callback(...args);
        }, delay - timeSinceLastRun);
      }
    }) as T,
    [callback, delay]
  );
}

/**
 * Hook to monitor network state
 */
export function useNetworkState(): NetworkState {
  const [networkState, setNetworkState] = useState<NetworkState>(
    NetworkMonitor.getState()
  );

  useEffect(() => {
    const unsubscribe = NetworkMonitor.subscribe(setNetworkState);
    return unsubscribe;
  }, []);

  return networkState;
}

/**
 * Hook to detect app foreground/background state
 */
export function useAppState(
  onChange?: (state: AppStateStatus) => void
): AppStateStatus {
  const [appState, setAppState] = useState<AppStateStatus>(
    AppState.currentState
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextAppState) => {
      setAppState(nextAppState);
      onChange?.(nextAppState);
    });

    return () => {
      subscription.remove();
    };
  }, [onChange]);

  return appState;
}

/**
 * Hook for lazy loading data only when component is visible
 */
export function useLazyLoad<T>(
  loadFunction: () => Promise<T>,
  dependencies: DependencyList = []
): {data: T | null; loading: boolean; error: Error | null; reload: () => void} {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const isMounted = useRef(true);

  const load = useCallback(async () => {
    if (!isMounted.current) return;
    
    setLoading(true);
    setError(null);

    try {
      const result = await loadFunction();
      if (isMounted.current) {
        setData(result);
      }
    } catch (err) {
      if (isMounted.current) {
        setError(err as Error);
      }
    } finally {
      if (isMounted.current) {
        setLoading(false);
      }
    }
  }, dependencies);

  useEffect(() => {
    load();
    
    return () => {
      isMounted.current = false;
    };
  }, [load]);

  return {data, loading, error, reload: load};
}

/**
 * Hook to automatically retry failed operations
 */
export function useAutoRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  retryDelay: number = 1000
): {
  execute: () => Promise<T>;
  loading: boolean;
  error: Error | null;
  retryCount: number;
} {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const execute = useCallback(async (): Promise<T> => {
    setLoading(true);
    setError(null);
    setRetryCount(0);

    let lastError: Error | null = null;

    for (let i = 0; i <= maxRetries; i++) {
      try {
        const result = await operation();
        setLoading(false);
        return result;
      } catch (err) {
        lastError = err as Error;
        setRetryCount(i + 1);

        if (i < maxRetries) {
          // Wait before retrying with exponential backoff
          await new Promise(resolve =>
            setTimeout(resolve, retryDelay * Math.pow(2, i))
          );
        }
      }
    }

    setError(lastError);
    setLoading(false);
    throw lastError;
  }, [operation, maxRetries, retryDelay]);

  return {execute, loading, error, retryCount};
}

/**
 * Hook for memory-efficient interval
 */
export function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef(callback);

  useEffect(() => {
    savedCallback.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delay === null) return;

    const id = setInterval(() => savedCallback.current(), delay);
    return () => clearInterval(id);
  }, [delay]);
}

/**
 * Hook to detect if component is mounted
 */
export function useIsMounted(): () => boolean {
  const isMounted = useRef(true);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  return useCallback(() => isMounted.current, []);
}

/**
 * Hook for adaptive timeout based on network quality
 */
export function useAdaptiveTimeout(): number {
  const networkState = useNetworkState();
  return NetworkMonitor.getRecommendedTimeout();
}

/**
 * Hook to pause operations when app is in background
 */
export function useBackgroundPause(callback: () => void, delay: number | null) {
  const appState = useAppState();
  const effectiveDelay = appState === 'active' ? delay : null;
  
  useInterval(callback, effectiveDelay);
}
