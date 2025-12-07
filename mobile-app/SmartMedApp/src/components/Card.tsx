import React from 'react';
import {View, Text, StyleSheet, ViewStyle} from 'react-native';
import {colors, spacing, borderRadius, shadows, typography} from '../theme';

interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  elevated?: boolean;
  padding?: keyof typeof spacing;
}

export const Card: React.FC<CardProps> = ({
  children,
  style,
  elevated = true,
  padding = 'md',
}) => {
  return (
    <View
      style={[
        styles.card,
        elevated && shadows.md,
        {padding: spacing[padding]},
        style,
      ]}>
      {children}
    </View>
  );
};

interface StatusCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  subtitle?: string;
  color?: string;
  onPress?: () => void;
}

export const StatusCard: React.FC<StatusCardProps> = ({
  title,
  value,
  icon,
  subtitle,
  color = colors.primary,
}) => {
  return (
    <Card style={styles.statusCard}>
      <View style={styles.statusCardHeader}>
        <View style={[styles.iconContainer, {backgroundColor: `${color}20`}]}>
          {icon}
        </View>
        <Text style={styles.statusTitle}>{title}</Text>
      </View>
      <Text style={[styles.statusValue, {color}]}>{value}</Text>
      {subtitle && <Text style={styles.statusSubtitle}>{subtitle}</Text>}
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statusCard: {
    flex: 1,
    minWidth: 150,
  },
  statusCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  iconContainer: {
    padding: spacing.sm,
    borderRadius: borderRadius.md,
    marginRight: spacing.sm,
  },
  statusTitle: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
  },
  statusValue: {
    ...typography.h3,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  statusSubtitle: {
    ...typography.body2,
    color: colors.textSecondary,
  },
});
