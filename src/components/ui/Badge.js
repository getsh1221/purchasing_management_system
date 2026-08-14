import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

/**
 * Badge component for displaying status indicators or counts
 * @param {Object} props - Component props
 * @param {string} props.variant - Badge variant ('primary', 'secondary', 'success', 'warning', 'error', 'info')
 * @param {string} props.size - Badge size ('small', 'medium', 'large')
 * @param {boolean} props.dot - Whether to display as a dot (no content)
 */
const Badge = ({
  children,
  variant = 'primary',
  size = 'medium',
  dot = false,
  style,
  textStyle,
  ...rest
}) => {
  const { theme } = useTheme();
  
  // Get background color based on variant
  const getBackgroundColor = () => {
    switch (variant) {
      case 'primary':
        return theme.colors.primary;
      case 'secondary':
        return theme.colors.secondary;
      case 'success':
        return theme.colors.success;
      case 'warning':
        return theme.colors.warning;
      case 'error':
        return theme.colors.error;
      case 'info':
        return theme.colors.info;
      default:
        return theme.colors.primary;
    }
  };
  
  // Get size dimensions
  const getSizeStyles = () => {
    if (dot) {
      switch (size) {
        case 'small':
          return {
            width: 8,
            height: 8,
            borderRadius: 4,
          };
        case 'large':
          return {
            width: 16,
            height: 16,
            borderRadius: 8,
          };
        default: // medium
          return {
            width: 12,
            height: 12,
            borderRadius: 6,
          };
      }
    }
    
    switch (size) {
      case 'small':
        return {
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: 2,
          borderRadius: theme.borderRadius.xs,
          minWidth: 16,
          height: 16,
        };
      case 'large':
        return {
          paddingHorizontal: theme.spacing.sm,
          paddingVertical: theme.spacing.xs,
          borderRadius: theme.borderRadius.md,
          minWidth: 24,
          height: 24,
        };
      default: // medium
        return {
          paddingHorizontal: theme.spacing.xs,
          paddingVertical: 3,
          borderRadius: theme.borderRadius.sm,
          minWidth: 20,
          height: 20,
        };
    }
  };
  
  // Get text size based on badge size
  const getTextSize = () => {
    switch (size) {
      case 'small':
        return theme.typography.fontSize.xs - 2;
      case 'large':
        return theme.typography.fontSize.sm;
      default:
        return theme.typography.fontSize.xs;
    }
  };
  
  const badgeStyles = [
    styles.badge,
    {
      backgroundColor: getBackgroundColor(),
      ...getSizeStyles(),
    },
    style,
  ];
  
  const textStyles = [
    styles.text,
    { 
      color: '#FFFFFF',
      fontSize: getTextSize(),
      fontWeight: theme.typography.fontWeight.medium,
    },
    textStyle,
  ];
  
  if (dot) {
    return <View style={badgeStyles} {...rest} />;
  }
  
  return (
    <View style={badgeStyles} {...rest}>
      <Text style={textStyles} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    textAlign: 'center',
  },
});

export default Badge;
