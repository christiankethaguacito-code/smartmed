import {useRef, useEffect} from 'react';
import {Animated} from 'react-native';
import * as animations from '../utils/animations';

export const useAnimation = () => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    animations.fadeIn(fadeAnim).start();
    animations.slideIn(slideAnim, 50).start();
    animations.scaleIn(scaleAnim).start();
  }, []);

  return {
    fadeAnim,
    slideAnim,
    scaleAnim,
    rotateAnim,
    animations,
  };
};

export const usePulseAnimation = (autoStart: boolean = false) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (autoStart) {
      Animated.loop(animations.pulse(pulseAnim)).start();
    }
  }, [autoStart]);

  const startPulse = () => {
    Animated.loop(animations.pulse(pulseAnim)).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    pulseAnim.setValue(1);
  };

  return {pulseAnim, startPulse, stopPulse};
};

export const useShakeAnimation = () => {
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    animations.shake(shakeAnim).start();
  };

  return {shakeAnim, shake};
};
