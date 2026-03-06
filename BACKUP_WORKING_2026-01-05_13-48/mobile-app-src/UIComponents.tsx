import React from 'react';
import {View, Text, StyleSheet, ViewStyle, TextStyle} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  backgroundColor?: string;
  elevation?: number;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  backgroundColor = '#FFFFFF',
  elevation = 2,
}) => {
  const shadowStyle = {
    shadowColor: '#000',
    shadowOffset: {width: 0, height: elevation},
    shadowOpacity: 0.1 + (elevation * 0.02),
    shadowRadius: elevation * 2,
    elevation: elevation,
  };

  return <View style={[styles.card, shadowStyle, {backgroundColor}, style]}>{children}</View>;
};

interface StatusBadgeProps {
  status: 'success' | 'warning' | 'error' | 'info' | 'offline';
  text: string;
  icon?: string;
  size?: 'small' | 'medium' | 'large';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  text,
  icon,
  size = 'medium',
}) => {
  const badgeColors = {
    success: {bg: '#E8F5E9', text: '#2E7D32', icon: '#4CAF50'},
    warning: {bg: '#FFF3E0', text: '#E65100', icon: '#FF9800'},
    error: {bg: '#FFEBEE', text: '#C62828', icon: '#F44336'},
    info: {bg: '#E3F2FD', text: '#1565C0', icon: '#1E88E5'},
    offline: {bg: '#F5F5F5', text: '#616161', icon: '#9E9E9E'},
  };

  const sizes = {
    small: {padding: 4, fontSize: 11, iconSize: 14},
    medium: {padding: 6, fontSize: 12, iconSize: 16},
    large: {padding: 8, fontSize: 14, iconSize: 18},
  };

  const colors = badgeColors[status];
  const sizeConfig = sizes[size];

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: colors.bg,
          paddingHorizontal: sizeConfig.padding * 2,
          paddingVertical: sizeConfig.padding,
        },
      ]}>
      {icon && (
        <Icon
          name={icon}
          size={sizeConfig.iconSize}
          color={colors.icon}
          style={{marginRight: 4}}
        />
      )}
      <Text
        style={[
          styles.badgeText,
          {color: colors.text, fontSize: sizeConfig.fontSize},
        ]}>
        {text}
      </Text>
    </View>
  );
};

interface ConnectionIndicatorProps {
  type: 'wifi' | 'bluetooth' | 'offline';
  strength?: number; // 0-100
  label?: string;
}

export const ConnectionIndicator: React.FC<ConnectionIndicatorProps> = ({
  type,
  strength,
  label,
}) => {
  const indicators = {
    wifi: {
      icon: 'wifi',
      color: '#1E88E5',
      bg: '#E3F2FD',
      label: label || 'WiFi Direct',
    },
    bluetooth: {
      icon: 'bluetooth',
      color: '#5E35B1',
      bg: '#EDE7F6',
      label: label || 'Bluetooth',
    },
    offline: {
      icon: 'cloud-off',
      color: '#757575',
      bg: '#F5F5F5',
      label: label || 'Offline',
    },
  };

  const config = indicators[type];

  return (
    <View style={[styles.connectionIndicator, {backgroundColor: config.bg}]}>
      <Icon name={config.icon} size={20} color={config.color} />
      <View style={styles.connectionInfo}>
        <Text style={[styles.connectionLabel, {color: config.color}]}>
          {config.label}
        </Text>
        {strength !== undefined && (
          <View style={styles.strengthBar}>
            <View
              style={[
                styles.strengthFill,
                {
                  width: `${strength}%`,
                  backgroundColor: config.color,
                },
              ]}
            />
          </View>
        )}
      </View>
    </View>
  );
};

interface FeatureCardProps {
  icon: string;
  iconColor: string;
  iconBackground: string;
  title: string;
  description: string;
  available: boolean;
  onPress?: () => void;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  icon,
  iconColor,
  iconBackground,
  title,
  description,
  available,
  onPress,
}) => {
  return (
    <View style={styles.featureCard}>
      <View style={[styles.featureIcon, {backgroundColor: iconBackground}]}>
        <Icon name={icon} size={24} color={iconColor} />
      </View>
      <View style={styles.featureContent}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDescription}>{description}</Text>
      </View>
      <Icon
        name={available ? 'check-circle' : 'cancel'}
        size={20}
        color={available ? '#4CAF50' : '#FF9800'}
      />
    </View>
  );
};

interface StatCardProps {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  trend?: {value: number; isPositive: boolean};
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  color,
  trend,
}) => {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIcon, {backgroundColor: color + '20'}]}>
        <Icon name={icon} size={28} color={color} />
      </View>
      <View style={styles.statContent}>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue}>{value}</Text>
        {trend && (
          <View style={styles.trend}>
            <Icon
              name={trend.isPositive ? 'trending-up' : 'trending-down'}
              size={14}
              color={trend.isPositive ? '#4CAF50' : '#F44336'}
            />
            <Text
              style={[
                styles.trendText,
                {color: trend.isPositive ? '#4CAF50' : '#F44336'},
              ]}>
              {Math.abs(trend.value)}%
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  icon?: string;
  action?: {label: string; onPress: () => void};
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  icon,
  action,
}) => {
  return (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleContainer}>
        {icon && <Icon name={icon} size={24} color="#1E88E5" style={{marginRight: 8}} />}
        <View>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle && <Text style={styles.sectionSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {action && (
        <Text style={styles.sectionAction} onPress={action.onPress}>
          {action.label}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontWeight: '600',
  },
  connectionIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
  },
  connectionInfo: {
    marginLeft: 12,
    flex: 1,
  },
  connectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  strengthBar: {
    height: 4,
    backgroundColor: 'rgba(0,0,0,0.1)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: 2,
  },
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#FAFAFA',
    borderRadius: 12,
    marginBottom: 8,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  featureContent: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#212121',
    marginBottom: 2,
  },
  featureDescription: {
    fontSize: 12,
    color: '#757575',
  },
  statCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  statContent: {
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#212121',
  },
  trend: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  trendText: {
    fontSize: 12,
    fontWeight: '600',
    marginLeft: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    marginTop: 8,
  },
  sectionTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#212121',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#757575',
    marginTop: 2,
  },
  sectionAction: {
    fontSize: 14,
    color: '#1E88E5',
    fontWeight: '600',
  },
});
