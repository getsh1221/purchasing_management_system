import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useTheme } from '../../context/ThemeContext';

/**
 * Reusable Card component with various elevation and style options
 * @param {Object} props - Component props
 * @param {string} props.elevation - Card elevation ('none', 'small', 'medium', 'large')
 * @param {boolean} props.outlined - Whether the card has an outline
 * @param {boolean} props.pressable - Whether the card is pressable
 * @param {Function} props.onPress - Function to call when card is pressed (if pressable)
 */
const Card = ({
  children,
  elevation = 'small',
  outlined = false,
  pressable = false,
  onPress,
  style,
  ...rest
}) => {
  const { theme } = useTheme();
  
  // Get shadow based on elevation
  const getShadow = () => {
    if (elevation === 'none') return {};
    return theme.shadows[elevation] || theme.shadows.small;
  };
  
  const cardStyles = [
    styles.card,
    {
      backgroundColor: theme.colors.card,
      borderRadius: theme.borderRadius.md,
      borderWidth: outlined ? 1 : 0,
      borderColor: outlined ? theme.colors.cardBorder : 'transparent',
      ...getShadow(),
    },
    style,
  ];
  
  if (pressable) {
    return (
      <TouchableOpacity
        style={cardStyles}
        onPress={onPress}
        activeOpacity={0.9}
        {...rest}
      >
        {children}
      </TouchableOpacity>
    );
  }
  
  return (
    <View style={cardStyles} {...rest}>
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    marginVertical: 8,
    marginHorizontal: 0,
  },
});

export default Card;
