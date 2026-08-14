import React, { useState } from 'react';
import { View, TextInput, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

/**
 * Enhanced Input component with various states and features
 * @param {Object} props - Component props
 * @param {string} props.label - Input label
 * @param {string} props.placeholder - Input placeholder
 * @param {string} props.value - Input value
 * @param {Function} props.onChangeText - Function to call when text changes
 * @param {string} props.error - Error message to display
 * @param {string} props.helperText - Helper text to display below input
 * @param {boolean} props.secureTextEntry - Whether the input is for password
 * @param {string} props.iconLeft - Name of icon to display on the left
 * @param {string} props.iconRight - Name of icon to display on the right
 * @param {Function} props.onIconRightPress - Function to call when right icon is pressed
 */
const Input = ({
  label,
  placeholder,
  value,
  onChangeText,
  error,
  helperText,
  secureTextEntry,
  iconLeft,
  iconRight,
  onIconRightPress,
  style,
  inputStyle,
  disabled = false,
  ...rest
}) => {
  const { theme } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const togglePasswordVisibility = () => {
    setIsPasswordVisible(!isPasswordVisible);
  };

  const handleFocus = () => {
    setIsFocused(true);
    if (rest.onFocus) {
      rest.onFocus();
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    if (rest.onBlur) {
      rest.onBlur();
    }
  };

  // Determine border color based on state
  const getBorderColor = () => {
    if (error) return theme.colors.error;
    if (isFocused) return theme.colors.primary;
    return theme.colors.border;
  };

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text style={[
          styles.label, 
          { 
            color: error ? theme.colors.error : theme.colors.textSecondary,
            fontSize: theme.typography.fontSize.sm,
            marginBottom: theme.spacing.xs,
          }
        ]}>
          {label}
        </Text>
      )}
      
      <View style={[
        styles.inputContainer,
        {
          backgroundColor: disabled ? theme.colors.surfaceVariant : theme.colors.surface,
          borderColor: getBorderColor(),
          borderRadius: theme.borderRadius.sm,
          borderWidth: 1,
        }
      ]}>
        {iconLeft && (
          <Ionicons 
            name={iconLeft} 
            size={20} 
            color={theme.colors.icon} 
            style={styles.iconLeft} 
          />
        )}
        
        <TextInput
          style={[
            styles.input,
            {
              color: theme.colors.text,
              fontSize: theme.typography.fontSize.md,
              flex: 1,
            },
            inputStyle
          ]}
          placeholder={placeholder}
          placeholderTextColor={theme.colors.textSecondary}
          value={value}
          onChangeText={onChangeText}
          secureTextEntry={secureTextEntry && !isPasswordVisible}
          onFocus={handleFocus}
          onBlur={handleBlur}
          editable={!disabled}
          {...rest}
        />
        
        {secureTextEntry && (
          <TouchableOpacity onPress={togglePasswordVisibility} style={styles.iconRight}>
            <Ionicons
              name={isPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={theme.colors.icon}
            />
          </TouchableOpacity>
        )}
        
        {iconRight && !secureTextEntry && (
          <TouchableOpacity 
            onPress={onIconRightPress} 
            style={styles.iconRight}
            disabled={!onIconRightPress}
          >
            <Ionicons name={iconRight} size={20} color={theme.colors.icon} />
          </TouchableOpacity>
        )}
      </View>
      
      {(error || helperText) && (
        <Text style={[
          styles.helperText,
          { 
            color: error ? theme.colors.error : theme.colors.textSecondary,
            fontSize: theme.typography.fontSize.xs,
            marginTop: theme.spacing.xs,
          }
        ]}>
          {error || helperText}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 4,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  input: {
    height: 48,
    paddingVertical: 8,
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
    padding: 4,
  },
  helperText: {
    marginTop: 4,
  },
});

export default Input;
