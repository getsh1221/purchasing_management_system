import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import RoleBasedLogin from '../../auth/RoleBasedLogin';
import PurchasingTeam from '../PurchasingTeam';

const PurchasingTeamScreen = ({ navigation }) => {
  const { currentUser, hasRole } = useAuth();
  
  // If user is authenticated with the purchase team role, show the PurchasingTeam component
  if (currentUser && hasRole('purchase')) {
    return <PurchasingTeam />;
  }
  
  // Otherwise, show the login screen
  const handleLoginSuccess = () => {
    // Force a re-render which will show the PurchasingTeam component
    navigation.setParams({ refresh: Date.now() });
  };
  
  const handleCancel = () => {
    navigation.goBack();
  };
  
  return (
    <View style={styles.container}>
      <RoleBasedLogin 
        role="purchase" 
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

export default PurchasingTeamScreen;
