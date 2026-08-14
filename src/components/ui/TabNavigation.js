import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import Typography from './Typography';

const TabNavigation = ({ 
  tabs, 
  activeTab, 
  onTabChange,
  style,
  tabStyle
}) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.tabNavigation, style]}>
      {tabs.map((tab) => (
        <TouchableOpacity 
          key={tab.id}
          style={[
            styles.tabButton, 
            activeTab === tab.id && [
              styles.activeTabButton,
              { borderBottomColor: theme.colors.primary }
            ],
            tabStyle
          ]}
          onPress={() => onTabChange(tab.id)}
        >
          <Ionicons 
            name={tab.icon} 
            size={22} 
            color={activeTab === tab.id ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Typography 
            variant="body" 
            style={{ 
              marginLeft: 8,
              color: activeTab === tab.id ? theme.colors.primary : theme.colors.textSecondary
            }}
          >
            {tab.label}
          </Typography>
          
          {tab.badgeCount > 0 && (
            <View style={styles.badgeContainer}>
              <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
                <Typography variant="caption" style={{ color: '#FFFFFF' }}>
                  {tab.badgeCount}
                </Typography>
              </View>
            </View>
          )}
        </TouchableOpacity>
      ))}
    </View>
  );
};

// Usage example:
/*
const tabsData = [
  { id: 'tenders', label: 'Tenders', icon: 'document-text-outline', badgeCount: 0 },
  { id: 'bids', label: 'My Bids', icon: 'briefcase-outline', badgeCount: 5 },
  { id: 'profile', label: 'Profile', icon: 'person-outline', badgeCount: 0 }
];

const [activeTab, setActiveTab] = useState('tenders');

<TabNavigation
  tabs={tabsData}
  activeTab={activeTab}
  onTabChange={setActiveTab}
/>
*/

const styles = StyleSheet.create({
  tabNavigation: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    marginBottom: 10,
  },
  tabButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 15,
    position: 'relative',
  },
  activeTabButton: {
    borderBottomWidth: 2,
  },
  badgeContainer: {
    position: 'absolute',
    top: 0,
    right: 0,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 5,
  },
});

export default TabNavigation; 