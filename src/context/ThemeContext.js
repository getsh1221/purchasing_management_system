import React, { createContext, useState, useContext } from 'react';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(false);

  const toggleTheme = () => {
    setIsDarkMode(prev => !prev);
  };

  // Enhanced theme with comprehensive design system
  const theme = {
    isDarkMode,
    colors: isDarkMode ? {
      // Primary colors
      background: '#121212',
      surface: '#1E1E1E',
      surfaceVariant: '#2C2C2C',
      text: '#FFFFFF',
      textSecondary: '#AAAAAA',
      primary: '#BB86FC',
      primaryVariant: '#9966CC',
      secondary: '#03DAC6',
      accent: '#CF6679',
      
      // UI elements
      border: '#2C2C2C',
      divider: '#333333',
      icon: '#FFFFFF',
      iconInactive: '#777777',
      error: '#CF6679',
      success: '#4CAF50',
      warning: '#FB8C00',
      info: '#2196F3',
      
      // Card and surface elements
      card: '#252525',
      cardBorder: '#333333',
      modalBackground: '#2A2A2A',
      tooltip: '#616161',
    } : {
      // Primary colors
      background: '#F5F5F5',
      surface: '#FFFFFF',
      surfaceVariant: '#F0F0F0',
      text: '#000000',
      textSecondary: '#555555',
      primary: '#007AFF',
      primaryVariant: '#0055CC',
      secondary: '#FF9500',
      accent: '#FF3B30',
      
      // UI elements
      border: '#DDDDDD',
      divider: '#EEEEEE',
      icon: '#000000',
      iconInactive: '#999999',
      error: '#FF3B30',
      success: '#34C759',
      warning: '#FF9500',
      info: '#007AFF',
      
      // Card and surface elements
      card: '#FFFFFF',
      cardBorder: '#EEEEEE',
      modalBackground: '#FFFFFF',
      tooltip: '#757575',
    },
    
    // Typography system
    typography: {
      fontFamily: {
        regular: 'System',
        medium: 'System',
        bold: 'System',
      },
      fontSize: {
        xs: 12,
        sm: 14,
        md: 16,
        lg: 18,
        xl: 20,
        xxl: 24,
        xxxl: 30,
      },
      fontWeight: {
        regular: '400',
        medium: '500',
        semiBold: '600',
        bold: '700',
      },
    },
    
    // Spacing system
    spacing: {
      xs: 4,
      sm: 8,
      md: 16,
      lg: 24,
      xl: 32,
      xxl: 48,
    },
    
    // Border radius
    borderRadius: {
      xs: 4,
      sm: 8,
      md: 12,
      lg: 16,
      xl: 24,
      round: 9999,
    },
    
    // Shadows
    shadows: isDarkMode ? {
      small: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.22,
        shadowRadius: 2.22,
        elevation: 3,
      },
      medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        elevation: 5,
      },
      large: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.30,
        shadowRadius: 4.65,
        elevation: 8,
      },
    } : {
      small: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.18,
        shadowRadius: 1.00,
        elevation: 1,
      },
      medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.20,
        shadowRadius: 1.41,
        elevation: 2,
      },
      large: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.23,
        shadowRadius: 2.62,
        elevation: 4,
      },
    },
    
    // Animation durations
    animation: {
      short: 150,
      medium: 300,
      long: 500,
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);