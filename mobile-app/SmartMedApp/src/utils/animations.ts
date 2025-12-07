import {Animated, Easing} from 'react-native';

export const fadeIn = (
  value: Animated.Value,
  duration: number = 300,
  delay: number = 0,
): Animated.CompositeAnimation => {
  return Animated.timing(value, {
    toValue: 1,
    duration,
    delay,
    easing: Easing.out(Easing.ease),
    useNativeDriver: true,
  });
};

export const fadeOut = (
  value: Animated.Value,
  duration: number = 300,
  delay: number = 0,
): Animated.CompositeAnimation => {
  return Animated.timing(value, {
    toValue: 0,
    duration,
    delay,
    easing: Easing.in(Easing.ease),
    useNativeDriver: true,
  });
};

export const slideIn = (
  value: Animated.Value,
  fromValue: number,
  toValue: number = 0,
  duration: number = 300,
): Animated.CompositeAnimation => {
  value.setValue(fromValue);
  return Animated.spring(value, {
    toValue,
    useNativeDriver: true,
    tension: 65,
    friction: 8,
  });
};

export const scaleIn = (
  value: Animated.Value,
  duration: number = 300,
): Animated.CompositeAnimation => {
  value.setValue(0);
  return Animated.spring(value, {
    toValue: 1,
    useNativeDriver: true,
    tension: 100,
    friction: 8,
  });
};

export const pulse = (
  value: Animated.Value,
  minScale: number = 0.95,
  maxScale: number = 1.05,
): Animated.CompositeAnimation => {
  return Animated.sequence([
    Animated.timing(value, {
      toValue: maxScale,
      duration: 500,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }),
    Animated.timing(value, {
      toValue: minScale,
      duration: 500,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: true,
    }),
  ]);
};

export const shake = (value: Animated.Value): Animated.CompositeAnimation => {
  return Animated.sequence([
    Animated.timing(value, {toValue: 10, duration: 50, useNativeDriver: true}),
    Animated.timing(value, {toValue: -10, duration: 50, useNativeDriver: true}),
    Animated.timing(value, {toValue: 10, duration: 50, useNativeDriver: true}),
    Animated.timing(value, {toValue: 0, duration: 50, useNativeDriver: true}),
  ]);
};

export const staggerAnimation = (
  animations: Animated.CompositeAnimation[],
  delay: number = 100,
): Animated.CompositeAnimation => {
  return Animated.stagger(delay, animations);
};

export const rotateAnimation = (
  value: Animated.Value,
  duration: number = 1000,
): Animated.CompositeAnimation => {
  return Animated.loop(
    Animated.timing(value, {
      toValue: 1,
      duration,
      easing: Easing.linear,
      useNativeDriver: true,
    }),
  );
};

export const bounceIn = (
  value: Animated.Value,
): Animated.CompositeAnimation => {
  value.setValue(0);
  return Animated.spring(value, {
    toValue: 1,
    useNativeDriver: true,
    bounciness: 15,
    speed: 10,
  });
};
