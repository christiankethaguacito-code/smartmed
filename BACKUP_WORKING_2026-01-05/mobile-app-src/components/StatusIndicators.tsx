import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import {colors, spacing, borderRadius, typography} from '../theme';

interface StatusBadgeProps {
  status: 'online' | 'offline' | 'connected' | 'disconnected' | 'active' | 'inactive';
  text?: string;
  size?: 'small' | 'medium' | 'large';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  text,
  size = 'medium',
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'online':
      case 'connected':
      case 'active':
        return {
          color: colors.success,
          icon: 'check-circle',
          defaultText: 'Connected',
        };
      case 'offline':
      case 'disconnected':
      case 'inactive':
        return {
          color: colors.textLight,
          icon: 'cancel',
          defaultText: 'Disconnected',
        };
      default:
        return {
          color: colors.textSecondary,
          icon: 'info',
          defaultText: status,
        };
    }
  };

  const config = getStatusConfig();
  const iconSize = size === 'small' ? 14 : size === 'large' ? 20 : 16;
  const fontSize = size === 'small' ? 12 : size === 'large' ? 16 : 14;

  return (
    <View style={[styles.badge, {backgroundColor: `${config.color}20`}]}>
      <Icon name={config.icon} size={iconSize} color={config.color} />
      <Text style={[styles.badgeText, {color: config.color, fontSize}]}>
        {text || config.defaultText}
      </Text>
    </View>
  );
};

interface BatteryIndicatorProps {
  percentage: number;
  charging?: boolean;
  size?: 'small' | 'medium' | 'large';
}

export const BatteryIndicator: React.FC<BatteryIndicatorProps> = ({
  percentage,
  charging = false,
  size = 'medium',
}) => {
  const getBatteryColor = () => {
    if (percentage > 50) return colors.batteryHigh;
    if (percentage > 20) return colors.batteryMedium;
    return colors.batteryLow;
  };

  const getBatteryIcon = () => {
    if (charging) return 'battery-charging-full';
    if (percentage > 80) return 'battery-full';
    if (percentage > 50) return 'battery-80';
    if (percentage > 30) return 'battery-50';
    if (percentage > 10) return 'battery-20';
    return 'battery-alert';
  };

  const iconSize = size === 'small' ? 20 : size === 'large' ? 32 : 24;
  const fontSize = size === 'small' ? 12 : size === 'large' ? 16 : 14;

  return (
    <View style={styles.batteryContainer}>
      <Icon name={getBatteryIcon()} size={iconSize} color={getBatteryColor()} />
      <Text style={[styles.batteryText, {color: getBatteryColor(), fontSize}]}>
        {percentage}%
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    gap: spacing.xs,
  },
  badgeText: {
    ...typography.caption,
    fontWeight: '600',
  },
  batteryContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  batteryText: {
    ...typography.body2,
    fontWeight: '600',
  },
});
