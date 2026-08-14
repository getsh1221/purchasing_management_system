import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import Typography from './Typography';

const StatCard = ({ 
  value, 
  label, 
  icon, 
  iconColor, 
  iconBackgroundColor,
  style 
}) => {
  const { theme } = useTheme();

  return (
    <View 
      style={[
        styles.statCard, 
        { backgroundColor: theme.colors.surface },
        style
      ]}
    >
      <View 
        style={[
          styles.statIconContainer, 
          { backgroundColor: iconBackgroundColor || 'rgba(66, 133, 244, 0.15)' }
        ]}
      >
        <Ionicons 
          name={icon} 
          size={24} 
          color={iconColor || '#4285F4'} 
        />
      </View>
      <View style={styles.statContent}>
        <Typography 
          variant="h2" 
          style={{ 
            color: theme.colors.text, 
            marginBottom: 4 
          }}
        >
          {value}
        </Typography>
        <Typography 
          variant="caption" 
          style={{ 
            color: theme.colors.textSecondary 
          }}
        >
          {label}
        </Typography>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  statContent: {
    flex: 1,
  },
});

export default StatCard; 