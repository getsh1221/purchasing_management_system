import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../../../context/AuthContext';
import RoleBasedLogin from '../../auth/RoleBasedLogin';
import DepHead from '../DepHead';

const CampusRequesterScreen = ({ navigation }) => {
  const { currentUser, hasRole } = useAuth();
  
  // If user is authenticated with the campus requester role, show the DepHead component
  if (currentUser && hasRole('campus')) {
    console.log('CampusRequesterScreen - User data:', currentUser);
    // Pass the root value directly as the department
    return <DepHead department={currentUser.root || currentUser.department} user={currentUser} />;
  }
  
  // Otherwise, show the login screen
  const handleLoginSuccess = () => {
    // Force a re-render which will show the DepHead component
    navigation.setParams({ refresh: Date.now() });
  };
  
  const handleCancel = () => {
    navigation.goBack();
  };
  
  return (
    <View style={styles.container}>
      <RoleBasedLogin 
        role="campus" 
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

export default CampusRequesterScreen;
