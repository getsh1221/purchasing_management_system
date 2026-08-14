import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../ui/Typography';
import { useTheme } from '../../context/ThemeContext';

// Import modular tab components
import PurchaseRequestsTab from './tabs/PurchaseRequestsTab';
import TendersManagementTab from './tabs/TendersManagementTab';
import OrdersManagementTab from './tabs/OrdersManagementTab';

const PurchasingTeam = () => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('requests');

  // Render the appropriate tab content based on the active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'requests':
        return <PurchaseRequestsTab theme={theme} />;
      case 'tenders':
        return <TendersManagementTab theme={theme} />;
      case 'orders':
        return <OrdersManagementTab theme={theme} />;
      default:
        return <PurchaseRequestsTab theme={theme} />;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundLight }]}>
      <View style={styles.header}>
        <Typography variant="h1" style={{ color: theme.colors.text }}>
          Purchasing Team Portal
        </Typography>
      </View>

      {/* Tab Navigation */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'requests' && styles.activeTabButton,
            activeTab === 'requests' && { borderBottomColor: theme.colors.primary }
          ]}
          onPress={() => setActiveTab('requests')}
        >
          <Ionicons
            name="document-text-outline"
            size={20}
            color={activeTab === 'requests' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Typography
            variant="body"
            style={{
              color: activeTab === 'requests' ? theme.colors.primary : theme.colors.textSecondary,
              marginLeft: 5
            }}
          >
            Purchase Requests
          </Typography>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'tenders' && styles.activeTabButton,
            activeTab === 'tenders' && { borderBottomColor: theme.colors.primary }
          ]}
          onPress={() => setActiveTab('tenders')}
        >
          <Ionicons
            name="briefcase-outline"
            size={20}
            color={activeTab === 'tenders' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Typography
            variant="body"
            style={{
              color: activeTab === 'tenders' ? theme.colors.primary : theme.colors.textSecondary,
              marginLeft: 5
            }}
          >
            Tenders
          </Typography>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabButton,
            activeTab === 'orders' && styles.activeTabButton,
            activeTab === 'orders' && { borderBottomColor: theme.colors.primary }
          ]}
          onPress={() => setActiveTab('orders')}
        >
          <Ionicons
            name="cart-outline"
            size={20}
            color={activeTab === 'orders' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Typography
            variant="body"
            style={{
              color: activeTab === 'orders' ? theme.colors.primary : theme.colors.textSecondary,
              marginLeft: 5
            }}
          >
            Orders
          </Typography>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <View style={styles.tabContent}>
        {renderTabContent()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1
  },
  header: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE'
  },
  tabBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE'
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent'
  },
  activeTabButton: {
    borderBottomWidth: 2
  },
  tabContent: {
    flex: 1
  }
});

export default PurchasingTeam;
