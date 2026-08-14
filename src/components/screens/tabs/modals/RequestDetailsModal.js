import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  Image,
  Linking,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../../../ui/Typography';
import Card from '../../../ui/Card';
import Button from '../../../ui/Button';
import ImageViewerModal from './ImageViewerModal';

const RequestDetailsModal = ({ 
  visible, 
  request, 
  onClose, 
  theme, 
  formatDate
}) => {
  const [showImageModal, setShowImageModal] = React.useState(false);
  const [selectedImage, setSelectedImage] = React.useState(null);
  const [selectedImageIndex, setSelectedImageIndex] = React.useState(null);

  // Handle image tap
  const handleImageTap = (imageUrl, index) => {
    setSelectedImage(imageUrl);
    setSelectedImageIndex(index);
    setShowImageModal(true);
  };

  // Handle downloading an image
  const handleDownloadImage = async (imageUrl) => {
    try {
      if (!imageUrl) {
        Alert.alert('Download Failed', 'No valid image URL provided');
        return;
      }
      
      if (Platform.OS === 'web') {
        window.open(imageUrl, '_blank');
      } else {
        await Linking.openURL(imageUrl);
      }
    } catch (error) {
      console.error('Error downloading image:', error);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
          <View style={styles.modalHeader}>
            <Typography variant="h2">Request Details</Typography>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {/* Status Banner - if availability info exists */}
            {request.availability && (
              <View style={[
                styles.availabilityBanner,
                { backgroundColor: request.availability.isAvailable ? '#4BB543' : '#FF6B6B' }
              ]}>
                <View style={styles.bannerContent}>
                  <Ionicons 
                    name={request.availability.isAvailable ? "checkmark-circle" : "alert-circle"} 
                    size={24} 
                    color="#FFFFFF" 
                  />
                  <Typography variant="h3" style={styles.bannerText}>
                    {request.availability.isAvailable 
                      ? `Available (${request.availability.totalAvailable} units)` 
                      : `Only ${request.availability.totalAvailable} of ${request.availability.needed} units available`}
                  </Typography>
                </View>
              </View>
            )}

            {/* Request ID and Status */}
            <View style={styles.detailSection}>
              <View style={styles.detailHeader}>
                <Typography variant="subtitle">Request ID: {request.id}</Typography>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: 
                    request.status === 'Approved' ? theme.colors.success :
                    request.status === 'Rejected' ? theme.colors.error :
                    theme.colors.warning 
                  }
                ]}>
                  <Typography variant="caption" style={styles.statusText}>
                    {request.status}
                  </Typography>
                </View>
              </View>
            </View>

            {/* Department Info */}
            <View style={styles.detailSection}>
              <Typography variant="h3">Department Information</Typography>
              <Card style={styles.detailCard}>
                <Typography variant="body">Department: {request.department}</Typography>
              </Card>
            </View>

            {/* Item Details with Inventory Status */}
            <View style={styles.detailSection}>
              <Typography variant="h3">Item Details & Availability</Typography>
              <Card style={styles.detailCard}>
                <View style={styles.itemInfoRow}>
                  <View style={styles.itemInfoCol}>
                    <Typography variant="body" style={styles.label}>Item Name:</Typography>
                    <Typography variant="body" style={styles.value}>{request.itemName}</Typography>
                  </View>
                  <View style={styles.itemInfoCol}>
                    <Typography variant="body" style={styles.label}>Quantity Requested:</Typography>
                    <Typography variant="body" style={styles.value}>{request.quantity}</Typography>
                  </View>
                </View>

                {/* Availability Information */}
                {request.availability && (
                  <>
                    <View style={styles.availabilityInfo}>
                      <Typography variant="subtitle" style={styles.sectionTitle}>Inventory Status</Typography>
                      <View style={styles.availabilityStats}>
                        <View style={styles.statItem}>
                          <Typography variant="body" style={styles.label}>Total Available:</Typography>
                          <Typography 
                            variant="body" 
                            style={[
                              styles.value,
                              { color: request.availability.isAvailable ? theme.colors.success : theme.colors.error }
                            ]}
                          >
                            {request.availability.totalAvailable} units
                          </Typography>
                        </View>
                        <View style={styles.statItem}>
                          <Typography variant="body" style={styles.label}>Status:</Typography>
                          <Typography 
                            variant="body" 
                            style={[
                              styles.value,
                              { color: request.availability.isAvailable ? theme.colors.success : theme.colors.error }
                            ]}
                          >
                            {request.availability.isAvailable ? 'Available' : 'Insufficient Stock'}
                          </Typography>
                        </View>
                      </View>
                    </View>

                    {/* Matching Items List */}
                    {request.availability.matchingItems?.length > 0 && (
                      <View style={styles.matchingItems}>
                        <Typography variant="subtitle" style={styles.sectionTitle}>Matching Items in Inventory</Typography>
                        {request.availability.matchingItems.map((item, index) => (
                          <View key={item.id} style={styles.matchingItem}>
                            <View style={styles.itemHeader}>
                              <Typography variant="body" style={styles.itemId}>ID: {item.itemId}</Typography>
                              <View style={[
                                styles.statusBadge,
                                { backgroundColor: item.status === 'New' ? theme.colors.success : theme.colors.warning }
                              ]}>
                                <Typography variant="caption" style={styles.statusText}>
                                  {item.status}
                                </Typography>
                              </View>
                            </View>
                            <View style={styles.itemDetails}>
                              <Typography variant="body">Quantity: {item.quantity} units</Typography>
                              <Typography variant="body">
                                Received: {new Date(item.receivedDate).toLocaleDateString()}
                              </Typography>
                            </View>
                          </View>
                        ))}
                      </View>
                    )}
                  </>
                )}
              </Card>
            </View>

            {/* Images Section */}
            {request.imageUrls && request.imageUrls.length > 0 && (
              <View style={styles.detailSection}>
                <Typography variant="h3">Attached Images</Typography>
                <ScrollView horizontal style={styles.imageScroll}>
                  {request.imageUrls.map((url, index) => (
                    <TouchableOpacity
                      key={index}
                      onPress={() => handleImageTap(url, index)}
                      style={styles.imageContainer}
                    >
                      <Image source={{ uri: url }} style={styles.image} />
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </ScrollView>

          {/* Modal Footer */}
          <View style={styles.modalFooter}>
            <Button variant="secondary" onPress={onClose} style={{ flex: 1 }}>
              Close
            </Button>
            {request.status === 'Pending' && (
              <Button variant="primary" style={{ flex: 1, marginLeft: 10 }}>
                Process Request
              </Button>
            )}
          </View>
        </View>
      </View>

      {/* Image Viewer Modal */}
      <ImageViewerModal
        visible={showImageModal}
        imageUrl={selectedImage}
        onClose={() => setShowImageModal(false)}
        onDownload={handleDownloadImage}
        theme={theme}
      />
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContent: {
    flex: 1,
    marginTop: 50,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  modalBody: {
    flex: 1,
    padding: 20,
  },
  modalFooter: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  detailSection: {
    marginBottom: 20,
  },
  detailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  detailCard: {
    padding: 15,
  },
  availabilityBanner: {
    padding: 12,
    marginBottom: 15,
    borderRadius: 8,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerText: {
    color: '#FFFFFF',
    marginLeft: 8,
    fontWeight: 'bold',
  },
  itemInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  itemInfoCol: {
    flex: 1,
  },
  label: {
    color: '#666666',
    marginBottom: 4,
  },
  value: {
    fontWeight: 'bold',
  },
  inventorySection: {
    marginTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    paddingTop: 15,
  },
  sectionTitle: {
    marginBottom: 10,
    fontWeight: 'bold',
  },
  inventoryItem: {
    backgroundColor: '#F8F9FA',
    padding: 12,
    borderRadius: 6,
    marginBottom: 8,
  },
  inventoryItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemId: {
    fontWeight: 'bold',
  },
  statusIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  dateText: {
    color: '#666666',
    marginTop: 4,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  imageScroll: {
    flexGrow: 0,
    marginTop: 10,
  },
  imageContainer: {
    marginRight: 10,
  },
  image: {
    width: 100,
    height: 100,
    borderRadius: 8,
  },
  availabilityInfo: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  availabilityStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statItem: {
    flex: 1,
  },
  matchingItems: {
    marginTop: 15,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  matchingItem: {
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemDetails: {
    gap: 4,
  },
});

export default RequestDetailsModal;
