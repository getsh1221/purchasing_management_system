import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

/**
 * Typography component for consistent text styling across the app
 * @param {Object} props - Component props
 * @param {string} props.variant - Text variant ('h1', 'h2', 'h3', 'subtitle1', 'subtitle2', 'body1', 'body2', 'caption', 'button', 'overline')
 * @param {string} props.color - Text color ('primary', 'secondary', 'error', etc. or custom color)
 * @param {boolean} props.bold - Whether the text should be bold
 * @param {boolean} props.italic - Whether the text should be italic
 * @param {string} props.align - Text alignment ('left', 'center', 'right')
 */
const Typography = ({
  children,
  variant = 'body1',
  color,
  bold = false,
  italic = false,
  align = 'left',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  
  // Get font size based on variant
  const getFontSize = () => {
    switch (variant) {
      case 'h1':
        return theme.typography.fontSize.xxxl;
      case 'h2':
        return theme.typography.fontSize.xxl;
      case 'h3':
        return theme.typography.fontSize.xl;
      case 'subtitle1':
        return theme.typography.fontSize.lg;
      case 'subtitle2':
        return theme.typography.fontSize.md;
      case 'body1':
        return theme.typography.fontSize.md;
      case 'body2':
        return theme.typography.fontSize.sm;
      case 'caption':
      case 'overline':
        return theme.typography.fontSize.xs;
      case 'button':
        return theme.typography.fontSize.md;
      default:
        return theme.typography.fontSize.md;
    }
  };
  
  // Get font weight based on variant and bold prop
  const getFontWeight = () => {
    if (bold) return theme.typography.fontWeight.bold;
    
    switch (variant) {
      case 'h1':
      case 'h2':
      case 'h3':
        return theme.typography.fontWeight.bold;
      case 'subtitle1':
      case 'subtitle2':
      case 'button':
        return theme.typography.fontWeight.medium;
      case 'overline':
        return theme.typography.fontWeight.semiBold;
      default:
        return theme.typography.fontWeight.regular;
    }
  };
  
  // Get text color
  const getTextColor = () => {
    if (!color) {
      return variant === 'caption' || variant === 'overline' 
        ? theme.colors.textSecondary 
        : theme.colors.text;
    }
    
    // If color is a theme color
    if (theme.colors[color]) {
      return theme.colors[color];
    }
    
    // If color is a custom color
    return color;
  };
  
  // Get text transform
  const getTextTransform = () => {
    if (variant === 'overline') return 'uppercase';
    return 'none';
  };
  
  // Get letter spacing
  const getLetterSpacing = () => {
    if (variant === 'overline') return 1.5;
    if (variant === 'button') return 0.75;
    return 0;
  };
  
  const textStyles = [
    {
      fontSize: getFontSize(),
      fontWeight: getFontWeight(),
      color: getTextColor(),
      textAlign: align,
      fontStyle: italic ? 'italic' : 'normal',
      textTransform: getTextTransform(),
      letterSpacing: getLetterSpacing(),
    },
    style,
  ];
  
  return (
    <Text style={textStyles} {...rest}>
      {children}
    </Text>
  );
};

export default Typography;
