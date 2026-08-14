import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import Typography from './Typography';

const AppHeader = ({ 
  title,
  subtitle, 
  userName,
  onProfilePress,
  rightComponent,
  hideAvatar = false,
}) => {
  const { theme } = useTheme();
  const firstLetter = userName ? userName.charAt(0).toUpperCase() : 'U';

  return (
    <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
      <View style={styles.headerContent}>
        <View style={styles.headerLeft}>
          <Typography variant="h1" style={{ color: '#FFFFFF', marginBottom: 5 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
              {subtitle}
            </Typography>
          )}
        </View>
        <View style={styles.headerRight}>
          {rightComponent}
          
          {!hideAvatar && (
            <TouchableOpacity 
              style={styles.profileButton}
              onPress={onProfilePress}
            >
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {firstLetter}
                </Text>
              </View>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    padding: 20,
    paddingTop: 40,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileButton: {
    marginLeft: 10,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default AppHeader; 