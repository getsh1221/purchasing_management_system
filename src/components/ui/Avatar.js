import React from 'react';
import { View, Image, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';

/**
 * Avatar component for displaying user profile images or initials
 * @param {Object} props - Component props
 * @param {string} props.source - Image source (uri)
 * @param {string} props.name - User name (for generating initials)
 * @param {string} props.size - Avatar size ('small', 'medium', 'large')
 * @param {string} props.icon - Icon name to display (if no image or name)
 */
const Avatar = ({
  source,
  name,
  size = 'medium',
  icon = 'person',
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  
  // Get size dimensions
  const getSize = () => {
    switch (size) {
      case 'small':
        return 32;
      case 'large':
        return 64;
      default: // medium
        return 48;
    }
  };
  
  // Get font size based on avatar size
  const getFontSize = () => {
    switch (size) {
      case 'small':
        return theme.typography.fontSize.sm;
      case 'large':
        return theme.typography.fontSize.xl;
      default:
        return theme.typography.fontSize.lg;
    }
  };
  
  // Get icon size based on avatar size
  const getIconSize = () => {
    switch (size) {
      case 'small':
        return 16;
      case 'large':
        return 32;
      default:
        return 24;
    }
  };
  
  // Generate initials from name
  const getInitials = () => {
    if (!name) return '';
    
    const nameParts = name.split(' ');
    if (nameParts.length === 1) {
      return nameParts[0].charAt(0).toUpperCase();
    }
    
    return (nameParts[0].charAt(0) + nameParts[nameParts.length - 1].charAt(0)).toUpperCase();
  };
  
  const avatarSize = getSize();
  const avatarStyles = [
    styles.avatar,
    {
      width: avatarSize,
      height: avatarSize,
      borderRadius: avatarSize / 2,
      backgroundColor: source ? 'transparent' : theme.colors.primary,
    },
    style,
  ];
  
  // Render image if source is provided
  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={avatarStyles}
        {...rest}
      />
    );
  }
  
  // Render initials if name is provided
  if (name) {
    return (
      <View style={avatarStyles} {...rest}>
        <Text style={[
          styles.initials,
          { 
            fontSize: getFontSize(),
            color: '#FFFFFF',
          }
        ]}>
          {getInitials()}
        </Text>
      </View>
    );
  }
  
  // Render icon as fallback
  return (
    <View style={avatarStyles} {...rest}>
      <Ionicons
        name={icon}
        size={getIconSize()}
        color="#FFFFFF"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  initials: {
    fontWeight: 'bold',
  },
});

export default Avatar;
