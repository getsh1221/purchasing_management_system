import React from 'react';
import { View, StyleSheet } from 'react-native';
import StatCard from './StatCard';

const StatsRow = ({ stats }) => {
  return (
    <View style={styles.statsRow}>
      {stats.map((stat, index) => (
        <StatCard
          key={index}
          value={stat.value}
          label={stat.label}
          icon={stat.icon}
          iconColor={stat.iconColor}
          iconBackgroundColor={stat.iconBackgroundColor}
          style={index > 0 ? { marginLeft: 10 } : {}}
        />
      ))}
    </View>
  );
};

// Usage example:
/*
const statsData = [
  { 
    value: '5', 
    label: 'Open Tenders', 
    icon: 'document-text', 
    iconColor: '#4285F4',
    iconBackgroundColor: 'rgba(66, 133, 244, 0.15)'
  },
  { 
    value: '12', 
    label: 'Total Bids', 
    icon: 'checkmark-circle', 
    iconColor: '#0F9D58',
    iconBackgroundColor: 'rgba(15, 157, 88, 0.15)'
  }
];

<StatsRow stats={statsData} />
*/

const styles = StyleSheet.create({
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
});

export default StatsRow; 