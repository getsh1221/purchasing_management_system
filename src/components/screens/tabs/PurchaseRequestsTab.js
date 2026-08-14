import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../../ui/Typography';
import Card from '../../ui/Card';
import RequestDetailsModal from './modals/RequestDetailsModal';
import { checkItemAvailability } from '../../../config/firebase';

const PurchaseRequestsTab = ({ requests, loading, theme, formatDate }) => {
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requestsWithAvailability, setRequestsWithAvailability] = useState([]);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  // Check availability for all requests when the component mounts or requests change
  useEffect(() => {
    const checkAllAvailability = async () => {
      if (!requests || requests.length === 0) return;
      
      setCheckingAvailability(true);
      const updatedRequests = await Promise.all(
        requests.map(async (request) => {
          try {
            const result = await checkItemAvailability(request.itemName, request.quantity);
            return {
              ...request,
              availability: result?.success ? {
                isAvailable: result.totalQuantityAvailable >= request.quantity,
                totalAvailable: result.totalQuantityAvailable,
                needed: request.quantity,
                matchingItems: result.matchingItems || []
              } : null
            };
          } catch (error) {
            console.error(`Error checking availability for ${request.itemName}:`, error);
            return request;
          }
        })
      );
      setRequestsWithAvailability(updatedRequests);
      setCheckingAvailability(false);
    };

    checkAllAvailability();
  }, [requests]);

  const renderAvailabilityIndicator = (availability) => {
    if (!availability) return null;

    const { isAvailable, totalAvailable, needed } = availability;
    const color = isAvailable ? '#4BB543' : '#FF6B6B';
    const icon = isAvailable ? 'checkmark-circle' : 'alert-circle';

    return (
      <View style={[styles.availabilityIndicator, { borderColor: color }]}>
        <Ionicons name={icon} size={16} color={color} />
        <Typography variant="caption" style={[styles.availabilityText, { color }]}>
          {isAvailable 
            ? `${totalAvailable} Available` 
            : `${totalAvailable}/${needed} Available`}
        </Typography>
      </View>
    );
  };

  const renderRequestItem = ({ item }) => (
    <TouchableOpacity
      onPress={() => setSelectedRequest(item)}
      style={styles.requestCard}
    >
      <Card>
        <View style={styles.cardHeader}>
          <View style={styles.headerLeft}>
            <Typography variant="h3">{item.itemName}</Typography>
            <Typography variant="caption" style={styles.requestId}>
              ID: {item.id}
            </Typography>
          </View>
          <View style={styles.headerRight}>
            {renderAvailabilityIndicator(item.availability)}
            <View style={[
              styles.statusBadge,
              { backgroundColor: 
                item.status === 'Approved' ? theme.colors.success :
                item.status === 'Rejected' ? theme.colors.error :
                theme.colors.warning 
              }
            ]}>
              <Typography variant="caption" style={styles.statusText}>
                {item.status}
              </Typography>
            </View>
          </View>
        </View>

        <View style={styles.cardContent}>
          <View style={styles.infoRow}>
            <Typography variant="body">Quantity: {item.quantity}</Typography>
            <Typography variant="body">Department: {item.department}</Typography>
          </View>
          <Typography variant="caption" style={styles.dateText}>
            Requested: {formatDate(item.requestDate)}
          </Typography>
        </View>
      </Card>
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={requestsWithAvailability}
        renderItem={renderRequestItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Typography variant="body">No purchase requests found</Typography>
          </View>
        }
      />

      {selectedRequest && (
        <RequestDetailsModal
          visible={!!selectedRequest}
          request={selectedRequest}
          onClose={() => setSelectedRequest(null)}
          theme={theme}
          formatDate={formatDate}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContainer: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  requestCard: {
    marginBottom: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requestId: {
    color: '#666666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  cardContent: {
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    paddingTop: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateText: {
    color: '#666666',
  },
  availabilityIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
  },
  availabilityText: {
    marginLeft: 4,
    fontSize: 12,
  },
});

export default PurchaseRequestsTab;
