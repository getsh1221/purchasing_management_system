import React, { createContext, useState, useContext, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authenticateUser, updateUserCredentials } from '../config/firebase';

// Create the authentication context
const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check for stored user on app start
  useEffect(() => {
    const loadStoredUser = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('currentUser');
        if (storedUser) {
          setCurrentUser(JSON.parse(storedUser));
        }
      } catch (e) {
        console.error('Failed to load stored user:', e);
      } finally {
        setLoading(false);
      }
    };

    loadStoredUser();
  }, []);

  // Login function that accepts username, password, and role
  const login = async (username, password, role) => {
    try {
      setLoading(true);
      setError(null);
      
      const result = await authenticateUser(username, password, role);
      
      if (result.success) {
        const userData = result.user;
        // Store department information from the user's root field
        const userWithDepartment = {
          ...userData,
          department: userData.root || 'General Department'
        };
        
        setCurrentUser(userWithDepartment);
        
        // Store user data in AsyncStorage
        await AsyncStorage.setItem('currentUser', JSON.stringify(userWithDepartment));
        return { success: true, user: userWithDepartment };
      } else {
        setError(result.message);
        return { success: false, message: result.message };
      }
    } catch (e) {
      const errorMessage = 'Login failed: ' + e.message;
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Update credentials function with current password verification
  const updateCredentials = async (newUsername, newPassword, currentPassword) => {
    try {
      if (!currentUser || !currentUser.id) {
        return { success: false, message: 'You must be logged in to update credentials' };
      }

      setLoading(true);
      setError(null);
      
      // First verify the current password
      const verifyResult = await authenticateUser(
        currentUser.username,
        currentPassword,
        currentUser.role
      );
      
      if (!verifyResult.success) {
        return { success: false, message: 'Current password is incorrect' };
      }
      
      // If verification successful, proceed with update
      const result = await updateUserCredentials(
        currentUser.id,
        newUsername,
        newPassword
      );
      
      if (result.success) {
        // Update current user with new credentials
        const updatedUser = {
          ...currentUser,
          username: newUsername || currentUser.username,
        };
        setCurrentUser(updatedUser);
        
        // Update stored user data in AsyncStorage
        await AsyncStorage.setItem('currentUser', JSON.stringify(updatedUser));
        return { success: true, message: 'Credentials updated successfully', user: updatedUser };
      } else {
        setError(result.message);
        return { success: false, message: result.message };
      }
    } catch (e) {
      const errorMessage = 'Update failed: ' + e.message;
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Logout function
  const logout = async () => {
    try {
      setCurrentUser(null);
      await AsyncStorage.removeItem('currentUser');
      return { success: true };
    } catch (e) {
      console.error('Logout error:', e);
      return { success: false, message: 'Failed to logout' };
    }
  };

  // Check if user has a specific role
  const hasRole = (role) => {
    return currentUser && currentUser.role === role;
  };

  // Check if user is authenticated
  const isAuthenticated = () => {
    return !!currentUser;
  };

  // Value object to be provided to consumers
  const value = {
    currentUser,
    loading,
    error,
    login,
    logout,
    updateCredentials,
    hasRole,
    isAuthenticated,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use the auth context
export const useAuth = () => {
  return useContext(AuthContext);
};
