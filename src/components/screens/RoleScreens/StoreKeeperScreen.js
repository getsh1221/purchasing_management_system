import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import RoleBasedLogin from '../../auth/RoleBasedLogin';
import StoreKeeper from '../StoreKeeper';

const StoreKeeperScreen = ({ navigation }) => {
  const { currentUser, hasRole } = useAuth();
  
  // If user is authenticated with the store keeper role, show the StoreKeeper component
  if (currentUser && hasRole('store')) {
    return <StoreKeeper />;
  }
  
  // Otherwise, show the login screen
  const handleLoginSuccess = () => {
    // Force a re-render which will show the StoreKeeper component
    navigation.setParams({ refresh: Date.now() });
  };
  
  const handleCancel = () => {
    navigation.goBack();
  };
  
  return (
    <View style={styles.container}>
      <RoleBasedLogin 
        role="store" 
        onLoginSuccess={handleLoginSuccess} 
        onCancel={handleCancel}
        navigation={navigation}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
});

export default StoreKeeperScreen;
