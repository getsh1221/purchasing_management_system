import React from 'react';
import { View, Text, StyleSheet, Platform, Picker } from 'react-native';
import SelectDropdown from 'react-native-select-dropdown';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';

/**
 * Enhanced SelectDropdown component with consistent styling
 * @param {Object} props - Component props
 * @param {Array} props.data - Array of items to display in the dropdown
 * @param {Function} props.onSelect - Function to call when an item is selected
 * @param {string} props.label - Label for the dropdown
 * @param {string} props.placeholder - Placeholder text
 * @param {string} props.error - Error message to display
 * @param {boolean} props.disabled - Whether the dropdown is disabled
 */

// Native implementation using react-native-select-dropdown
const NativeSelectDropdown = ({
  data,
  onSelect,
  defaultValue,
  label,
  placeholder = 'Select an option',
  error,
  disabled = false,
  style,
  ...rest
}) => {
  const { theme } = useTheme();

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
      
      <SelectDropdown
        data={data}
        onSelect={onSelect}
        defaultValue={defaultValue}
        disabled={disabled}
        buttonStyle={[
          styles.dropdownButton,
          {
            backgroundColor: disabled ? theme.colors.surfaceVariant : theme.colors.surface,
            borderColor: error ? theme.colors.error : theme.colors.border,
            borderRadius: theme.borderRadius.sm,
          }
        ]}
        buttonTextStyle={[
          styles.dropdownButtonText,
          {
            color: theme.colors.text,
            fontSize: theme.typography.fontSize.md,
          }
        ]}
        renderDropdownIcon={(isOpened) => (
          <Ionicons
            name={isOpened ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={theme.colors.icon}
          />
        )}
        dropdownIconPosition="right"
        dropdownStyle={{
          backgroundColor: theme.colors.surface,
          borderRadius: theme.borderRadius.sm,
          ...theme.shadows.medium,
        }}
        rowStyle={{
          backgroundColor: theme.colors.surface,
          borderBottomColor: theme.colors.divider,
        }}
        rowTextStyle={{
          color: theme.colors.text,
          fontSize: theme.typography.fontSize.md,
        }}
        selectedRowStyle={{
          backgroundColor: theme.colors.surfaceVariant,
        }}
        selectedRowTextStyle={{
          color: theme.colors.primary,
          fontWeight: theme.typography.fontWeight.medium,
        }}
        defaultButtonText={placeholder}
        {...rest}
      />
      
      {error && (
        <Text style={[
          styles.errorText,
          { 
            color: theme.colors.error,
            fontSize: theme.typography.fontSize.xs,
            marginTop: theme.spacing.xs,
          }
        ]}>
          {error}
        </Text>
      )}
    </View>
  );
};

// Web implementation using React Native's Picker
const WebSelectDropdown = ({
  data,
  onSelect,
  defaultValue,
  label,
  placeholder = 'Select an option',
  error,
  disabled = false,
  style,
  ...rest
}) => {
  const { theme } = useTheme();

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
        styles.dropdownButton,
        {
          backgroundColor: disabled ? theme.colors.surfaceVariant : theme.colors.surface,
          borderColor: error ? theme.colors.error : theme.colors.border,
          borderRadius: theme.borderRadius.sm,
        }
      ]}>
        <Picker
          selectedValue={defaultValue}
          onValueChange={(itemValue, itemIndex) => {
            const selectedItem = data.find(item => item.value === itemValue);
            if (selectedItem && onSelect) {
              onSelect(selectedItem);
            }
          }}
          enabled={!disabled}
          style={{ width: '100%', height: 48 }}
          {...rest}
        >
          <Picker.Item label={placeholder} value="" />
          {data && data.map((item, index) => (
            <Picker.Item key={index} label={item.label} value={item.value} />
          ))}
        </Picker>
      </View>
      
      {error && (
        <Text style={[
          styles.errorText,
          { 
            color: theme.colors.error,
            fontSize: theme.typography.fontSize.xs,
            marginTop: theme.spacing.xs,
          }
        ]}>
          {error}
        </Text>
      )}
    </View>
  );
};

// Use different components based on platform
const CustomSelectDropdown = Platform.select({
  web: WebSelectDropdown,
  default: NativeSelectDropdown,
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
    width: '100%',
  },
  label: {
    marginBottom: 4,
  },
  dropdownButton: {
    width: '100%',
    height: 48,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  dropdownButtonText: {
    textAlign: 'left',
  },
  errorText: {
    marginTop: 4,
  },
});

export default CustomSelectDropdown;
