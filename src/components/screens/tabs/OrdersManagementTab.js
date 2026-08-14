import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../../ui/Typography';
import Card from '../../ui/Card';

const OrdersManagementTab = ({ theme }) => {
  return (
    <View style={styles.tabContent}>
      <View style={styles.tabHeader}>
        <Typography variant="h2">Orders Management</Typography>
      </View>
      
      <Card style={styles.comingSoonCard}>
        <View style={styles.comingSoonContent}>
          <Ionicons name="cart-outline" size={64} color={theme.colors.textSecondary} />
          <Typography variant="h3" style={{ color: theme.colors.textSecondary, marginTop: 20 }}>
            Coming Soon
          </Typography>
          <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10, textAlign: 'center' }}>
            The Orders Management feature is currently under development and will be available soon.
          </Typography>
        </View>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  tabContent: {
    flex: 1,
    padding: 15
  },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15
  },
  comingSoonCard: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15
  },
  comingSoonContent: {
    padding: 30,
    justifyContent: 'center',
    alignItems: 'center'
  }
});

export default OrdersManagementTab;
