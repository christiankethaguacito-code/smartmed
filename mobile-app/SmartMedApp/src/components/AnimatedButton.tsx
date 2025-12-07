import React, {useRef, useState} from 'react';
import {
  TouchableOpacity,
  Animated,
  ViewStyle,
  StyleProp,
  GestureResponderEvent,
  View,
  ActivityIndicator,
} from 'react-native';

interface AnimatedButtonProps {
  onPress?: (event: GestureResponderEvent) => void;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  disabled?: boolean;
  loading?: boolean;
  scaleValue?: number;
}

export const AnimatedButton: React.FC<AnimatedButtonProps> = ({
  onPress,
  style,
  children,
  disabled = false,
  loading = false,
  scaleValue = 0.95,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const [pressing, setPressing] = useState(false);

  const handlePressIn = () => {
    setPressing(true);
    Animated.spring(scaleAnim, {
      toValue: scaleValue,
      useNativeDriver: true,
      tension: 100,
      friction: 5,
    }).start();
  };

  const handlePressOut = () => {
    setPressing(false);
    Animated.spring(scaleAnim, {
      toValue: 1,
      useNativeDriver: true,
      tension: 100,
      friction: 5,
    }).start();
  };

  return (
    <TouchableOpacity
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={1}>
      <Animated.View
        style={[
          style,
          {
            transform: [{scale: scaleAnim}],
            opacity: disabled ? 0.5 : 1,
          },
        ]}>
        {loading ? (
          <View style={{alignItems: 'center', justifyContent: 'center'}}>
            <ActivityIndicator color="#fff" />
          </View>
        ) : (
          children
        )}
      </Animated.View>
    </TouchableOpacity>
  );
};
