import React from 'react';
import {View, Animated, StyleSheet, ViewStyle, StyleProp} from 'react-native';
import {useAnimation} from '../hooks/useAnimation';

interface FadeInViewProps {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export const FadeInView: React.FC<FadeInViewProps> = ({
  children,
  delay = 0,
  duration = 300,
  style,
}) => {
  const {fadeAnim} = useAnimation();

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: fadeAnim,
        },
      ]}>
      {children}
    </Animated.View>
  );
};

interface SlideInViewProps {
  children: React.ReactNode;
  from?: 'left' | 'right' | 'top' | 'bottom';
  distance?: number;
  style?: StyleProp<ViewStyle>;
}

export const SlideInView: React.FC<SlideInViewProps> = ({
  children,
  from = 'bottom',
  distance = 50,
  style,
}) => {
  const {slideAnim} = useAnimation();

  const getTransform = () => {
    switch (from) {
      case 'left':
        return [{translateX: slideAnim}];
      case 'right':
        return [{translateX: Animated.multiply(slideAnim, -1)}];
      case 'top':
        return [{translateY: Animated.multiply(slideAnim, -1)}];
      case 'bottom':
      default:
        return [{translateY: slideAnim}];
    }
  };

  return (
    <Animated.View
      style={[
        style,
        {
          transform: getTransform(),
        },
      ]}>
      {children}
    </Animated.View>
  );
};

interface ScaleInViewProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export const ScaleInView: React.FC<ScaleInViewProps> = ({children, style}) => {
  const {scaleAnim} = useAnimation();

  return (
    <Animated.View
      style={[
        style,
        {
          transform: [{scale: scaleAnim}],
        },
      ]}>
      {children}
    </Animated.View>
  );
};
