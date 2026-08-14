import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { createDrawerNavigator, DrawerContentScrollView, DrawerItemList } from '@react-navigation/drawer';
import Home from '../screens/Home';
import SupplierApplicationForm from '../screens/SupplierApplicationForm';
import HelpScreen from '../screens/HelpScreen';
import AboutScreen from '../screens/AboutScreen';
import ExitScreen from '../screens/ExitScreen';
import ProfileUpdate from '../profile/ProfileUpdate';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';

// Import role-based screen components
import SupplierScreen from '../screens/RoleScreens/SupplierScreen';
import CampusRequesterScreen from '../screens/RoleScreens/CampusRequesterScreen';
import StoreKeeperScreen from '../screens/RoleScreens/StoreKeeperScreen';
import PurchasingTeamScreen from '../screens/RoleScreens/PurchasingTeamScreen';

const Drawer = createDrawerNavigator();

const CustomDrawerContent = (props) => {
  const { theme } = useTheme();
  const { currentUser, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    // Navigate to Home after logout
    props.navigation.navigate('Home');
  };

  return (
    <View style={[styles.drawerContainer, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.drawerHeader, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.drawerBanner}>
          <Image 
            source={require('../../../assets/logo.png')} 
            style={styles.drawerLogo} 
            resizeMode="contain"
          />
          <Text style={[styles.drawerHeaderText, { color: theme.colors.text }]}>
            WLDU PURCHESING
          </Text>
        </View>
      </View>

      {currentUser && (
        <View style={[styles.userInfo, { backgroundColor: theme.colors.surfaceVariant }]}>
          <View style={styles.userInfoContent}>
            <Ionicons name="person-circle" size={40} color={theme.colors.primary} />
            <View style={styles.userTextContainer}>
              <Text style={[styles.userName, { color: theme.colors.text }]}>
                {currentUser.username}
              </Text>
              <Text style={[styles.userRole, { color: theme.colors.textSecondary }]}>
                {currentUser.role}
              </Text>
            </View>
          </View>
          <TouchableOpacity 
            style={[styles.logoutButton, { backgroundColor: theme.colors.error }]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={18} color="#FFFFFF" />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>
      )}

      <DrawerContentScrollView {...props}>
        <DrawerItemList {...props} />
      </DrawerContentScrollView>

      <View style={[styles.drawerFooter, { borderTopColor: theme.colors.border }]}>
        <Text style={[styles.footerText, { color: theme.colors.text }]}>
          2024 Procurement System
        </Text>
        <Text style={[styles.footerText, { color: theme.colors.text }]}>
          All rights reserved
        </Text>
      </View>
    </View>
  );
};

const DrawerNavigator = () => {
  const { theme, toggleTheme } = useTheme();
  const { currentUser, hasRole } = useAuth();

  return (
    <Drawer.Navigator
      drawerContent={(props) => <CustomDrawerContent {...props} />}
      screenOptions={{
        drawerStyle: {
          backgroundColor: theme.colors.background,
        },
        drawerActiveTintColor: theme.colors.primary,
        drawerInactiveTintColor: theme.colors.text,
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTintColor: theme.colors.text,
      }}
    >
      <Drawer.Screen
        name="Home"
        component={Home}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={size} color={color} />
          ),
          headerTitle: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
              <View style={{ flex: 1, alignItems: 'flex-start', flexDirection: 'row' }}>
                <Image 
                  source={require('../../../assets/logo.png')} 
                  style={{ width: 30, height: 30, marginRight: 10 }} 
                  resizeMode="contain"
                />
                <Text style={{ fontSize: 18, fontWeight: 'bold', color: theme.colors.text }}>Home</Text>
              </View>
              <View style={{ display: "flex", alignItems: 'flex-end' }}>
                <TouchableOpacity onPress={toggleTheme} style={{ marginLeft: 10 }}>
                  <Ionicons
                    name={theme.isDarkMode ? 'sunny' : 'moon-outline'}
                    size={24}
                    color={theme.colors.icon}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ),
        }}
      />
      <Drawer.Screen
        name="Supplier"
        component={SupplierScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'cart' : 'cart-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="SupplierApplicationForm"
        component={SupplierApplicationForm}
        options={{ drawerItemStyle: { display: 'none' }, headerTitle: 'Supplier Application' }}
      />
      <Drawer.Screen
        name="Campus Requester"
        component={CampusRequesterScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'ribbon' : 'ribbon-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Store Keeper"
        component={StoreKeeperScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'warehouse' : 'warehouse-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Purchasing Team"
        component={PurchasingTeamScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'people' : 'people-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Profile Settings"
        component={ProfileUpdate}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} size={size} color={color} />
          ),
          drawerItemStyle: { display: currentUser ? 'flex' : 'none' }
        }}
      />
      <Drawer.Screen
        name="Help"
        component={HelpScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'help-circle' : 'help-circle-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="About"
        component={AboutScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'information-circle' : 'information-circle-outline'} size={size} color={color} />
          ),
        }}
      />
      <Drawer.Screen
        name="Exit"
        component={ExitScreen}
        options={{
          drawerIcon: ({ focused, color, size }) => (
            <Ionicons name={focused ? 'exit' : 'exit-outline'} size={size} color={color} />
          ),
        }}
      />
    </Drawer.Navigator>
  );
};

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
  },
  drawerHeader: {
    height: 170,
    justifyContent: 'center',
    alignItems: 'center',
  },
  drawerBanner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerLogo: {
    width: 100,
    height: 100,
    marginBottom: 10,
  },
  drawerHeaderText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  userInfo: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  userInfoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  userTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userRole: {
    fontSize: 14,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 4,
  },
  logoutText: {
    color: '#FFFFFF',
    marginLeft: 4,
    fontWeight: '500',
  },
  drawerFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#ccc',
  },
  footerText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});

export default DrawerNavigator;