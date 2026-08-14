import React from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import Typography from './Typography';

const StatusCard = ({
  id,
  title,
  description,
  status,
  statusColor,
  detailItems = [],
  badges = [],
  actions = [],
  onPress,
  style
}) => {
  const { theme } = useTheme();
  
  return (
    <TouchableOpacity
      style={[
        styles.card, 
        { backgroundColor: theme.colors.surface },
        style
      ]}
      activeOpacity={0.7}
      onPress={onPress}
      disabled={!onPress}
    >
      {/* Status Badge */}
      {status && (
        <View 
          style={[
            styles.statusBadge, 
            { backgroundColor: statusColor || theme.colors.success }
          ]}
        >
          <Typography variant="caption" style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
            {status}
          </Typography>
        </View>
      )}
      
      <View style={styles.cardContent}>
        {/* Header with ID and Badges */}
        <View style={styles.cardHeader}>
          <View style={styles.idContainer}>
            {id && (
              <>
                <Ionicons name="document-text" size={18} color={theme.colors.primary} style={{ marginRight: 5 }} />
                <Typography variant="subtitle" style={{ color: theme.colors.text }}>
                  {id}
                </Typography>
              </>
            )}
          </View>
          
          {badges.length > 0 && (
            <View style={styles.badgesContainer}>
              {badges.map((badge, index) => (
                <View 
                  key={index} 
                  style={[
                    styles.badge, 
                    { backgroundColor: badge.color || theme.colors.primary }
                  ]}
                >
                  <Typography variant="caption" style={{ color: '#FFFFFF' }}>
                    {badge.label}
                  </Typography>
                </View>
              ))}
            </View>
          )}
        </View>
        
        {/* Description */}
        <Typography 
          variant="body" 
          style={{ 
            marginVertical: 10, 
            color: theme.colors.text,
            fontWeight: '500',
            fontSize: 16
          }}
        >
          {title || description}
        </Typography>
        
        {/* Details */}
        {detailItems.length > 0 && (
          <View style={styles.detailsContainer}>
            {detailItems.map((detail, index) => (
              <View key={index} style={styles.detailItem}>
                <Ionicons 
                  name={detail.icon || 'information-circle-outline'} 
                  size={16} 
                  color={detail.iconColor || theme.colors.textSecondary} 
                />
                <Typography 
                  variant="caption" 
                  style={{ 
                    marginLeft: 5, 
                    color: detail.textColor || theme.colors.textSecondary,
                    fontWeight: detail.fontWeight || 'normal'
                  }}
                >
                  {detail.text}
                </Typography>
              </View>
            ))}
          </View>
        )}
        
        {/* Actions */}
        {actions.length > 0 && (
          <View style={styles.actionsContainer}>
            {actions.map((action, index) => (
              <TouchableOpacity
                key={index}
                style={[
                  styles.actionButton,
                  {
                    backgroundColor: action.primary 
                      ? theme.colors.primary 
                      : action.backgroundColor || theme.colors.primaryLight,
                    marginLeft: index > 0 ? 8 : 0
                  }
                ]}
                onPress={action.onPress}
              >
                <Ionicons 
                  name={action.icon} 
                  size={16} 
                  color={action.primary ? '#FFFFFF' : action.iconColor || theme.colors.primary} 
                />
                <Typography 
                  variant="body" 
                  style={{ 
                    marginLeft: 5, 
                    color: action.primary ? '#FFFFFF' : action.textColor || theme.colors.primary 
                  }}
                >
                  {action.label}
                </Typography>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

// Usage example:
/*
<StatusCard
  id="TND2025-001"
  title="50 Laptops for IT Dept"
  status="Open"
  statusColor="#34C759"
  badges={[
    { label: 'New', color: '#007AFF' },
    { label: 'Urgent', color: '#FF3B30' }
  ]}
  detailItems={[
    { icon: 'calendar-outline', text: 'Opens: 2025-03-15' },
    { icon: 'time-outline', text: 'Closes in 5 days', textColor: '#FF3B30', fontWeight: 'bold' }
  ]}
  actions={[
    { 
      icon: 'eye-outline', 
      label: 'View Details', 
      onPress: () => handleViewDetails(item)
    },
    { 
      icon: 'create-outline', 
      label: 'Bid Now', 
      primary: true, 
      onPress: () => handleBid(item)
    }
  ]}
  onPress={() => handleCardPress(item)}
/>
*/

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    marginHorizontal: 10,
    marginBottom: 15,
    padding: 0,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    position: 'relative',
  },
  statusBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomLeftRadius: 10,
    zIndex: 1,
  },
  cardContent: {
    padding: 15,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  idContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgesContainer: {
    flexDirection: 'row',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    marginLeft: 8,
  },
  detailsContainer: {
    marginTop: 5,
    marginBottom: 15,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    paddingTop: 10,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    minWidth: 100,
    justifyContent: 'center',
  },
});

export default StatusCard; 