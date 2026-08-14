import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Switch,
  TouchableOpacity,
  ScrollView,
  FlatList,
  Modal,
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Platform,
  TextInput,
  Animated
} from 'react-native';
import {
  Ionicons
} from '@expo/vector-icons';
import Typography from '../ui/Typography';
import Card from '../ui/Card';
import Button from '../ui/Button';
import { fetchPurchaseRequests, checkItemAvailability, db, fetchForSupplierItems, addSupplierToTenderItem, toggleTenderItemStatus, updateCampusRequestStatus } from '../../config/firebase';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import ChatComponent from './chat/ChatComponent';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import DateTimePicker from '@react-native-community/datetimepicker';

// Import our new UI components
import { 
  AppHeader, 
  StatCard, 
  StatsRow, 
  TabNavigation,
  StatusCard, 
  EnhancedModal,
  Input
} from '../ui';

const PurchasingTeam = () => {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('requests');
  
  // Chat state
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedRequestForChat, setSelectedRequestForChat] = useState(null);
  
  // Toast notification state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // success or error
  const [toastOpacity] = useState(new Animated.Value(0));

  // Statistics data
  const [stats, setStats] = useState({
    requestsCount: 0,
    approvedCount: 0,
    pendingCount: 0,
    rejectedCount: 0
  });
  
  // Fetch statistics from the database
  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch all campus requests to calculate stats
        const result = await fetchPurchaseRequests();
        
        if (result.success) {
          const requests = result.requests;
          const approvedCount = requests.filter(req => req.status === 'approved').length;
          const pendingCount = requests.filter(req => req.status === 'pending').length;
          const rejectedCount = requests.filter(req => req.status === 'rejected').length;
          
          setStats({
            requestsCount: requests.length,
            approvedCount,
            pendingCount,
            rejectedCount
          });
        }
      } catch (error) {
        console.error('Error fetching stats:', error);
      }
    };
    
    fetchStats();
  }, []);

  // Function to display toast notification
  const displayToast = (isSuccess, message) => {
    // Set toast state
    setToastType(isSuccess ? 'success' : 'error');
    setToastMessage(message);
    setShowToast(true);
    
    // Animate toast
    Animated.sequence([
      Animated.timing(toastOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true
      }),
      Animated.delay(3000),
      Animated.timing(toastOpacity, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      })
    ]).start(() => {
      setShowToast(false);
    });
  };

  // Tab configuration
  const tabsConfig = [
    { id: 'requests', label: 'Purchase Requests', icon: 'document-text-outline', badgeCount: 0 },
    { id: 'tenders', label: 'Tenders', icon: 'briefcase-outline', badgeCount: 0 },
    { id: 'bids', label: 'Supplier Bids', icon: 'people-outline', badgeCount: 0 }
  ];

  // Render the appropriate tab content based on the active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'requests':
        return <PurchaseRequestsTab theme={theme} displayToast={displayToast} currentUser={currentUser} />;
      case 'tenders':
        return <TendersManagementTab theme={theme} displayToast={displayToast} />;
      case 'bids':
        return <SupplierBidsTab theme={theme} displayToast={displayToast} />;
      default:
        return <PurchaseRequestsTab theme={theme} displayToast={displayToast} currentUser={currentUser} />;
    }
  };

  // Calculate stats for the dashboard
  const calculateStats = () => {
    // Use real data from the stats state
    return [
      { 
        value: stats.requestsCount.toString(), 
        label: 'Purchase Requests', 
        icon: 'document-text', 
        iconColor: '#4285F4',
        iconBackgroundColor: 'rgba(66, 133, 244, 0.15)'
      },
      { 
        value: stats.approvedCount.toString(), 
        label: 'Approved', 
        icon: 'checkmark-circle', 
        iconColor: '#0F9D58',
        iconBackgroundColor: 'rgba(15, 157, 88, 0.15)'
      }
    ];
  };

  // Handle chat with Store Keeper (standalone button)
  const handleChatWithStorekeeper = () => {
    // Use a fixed ID for the general chat
    const genericRequest = {
      id: 'general-purchasing-storekeeper',
      itemName: 'General Inquiry',
      quantity: 0
    };

    setSelectedRequestForChat(genericRequest);
    setShowChatModal(true);
  };
  
  // Close chat modal
  const handleCloseChatModal = () => {
    setShowChatModal(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundLight }]}>
      {/* Enhanced Header */}
      <AppHeader
        title="Purchasing Team Portal"
        subtitle={`Welcome, ${currentUser?.displayName || 'User'}`}
        userName={currentUser?.displayName || 'User'}
        onProfilePress={() => {/* Handle profile press */}}
      />
      
      {/* Statistics Dashboard */}
      <View style={styles.statsContainer}>
        <StatsRow stats={calculateStats()} />
        <StatsRow 
          stats={[
            { 
              value: stats.pendingCount.toString(), 
              label: 'Pending', 
              icon: 'time', 
              iconColor: '#F4B400',
              iconBackgroundColor: 'rgba(244, 180, 0, 0.15)'
            },
            { 
              value: stats.rejectedCount.toString(), 
              label: 'Rejected', 
              icon: 'close-circle', 
              iconColor: '#DB4437',
              iconBackgroundColor: 'rgba(219, 68, 55, 0.15)'
            }
          ]} 
        />
        
        {/* Standalone Chat with Storekeeper Button */}
        <View style={styles.chatButtonContainer}>
          <Button
            variant="primary"
            style={styles.chatButton}
            onPress={() => handleChatWithStorekeeper()}
          >
            <View style={styles.chatButtonContent}>
              <Ionicons name="chatbubbles-outline" size={20} color="#FFFFFF" />
              <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 8 }}>
                Chat with Storekeeper
              </Typography>
            </View>
          </Button>
        </View>
      </View>
      
      {/* Tab Navigation */}
      <TabNavigation
        tabs={tabsConfig}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      {/* Tab Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>
      
      {/* Chat Modal (Standalone) */}
      {showChatModal && selectedRequestForChat && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={true}
          onRequestClose={handleCloseChatModal}
          hardwareAccelerated={true}
        >
          <View style={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 15,
            zIndex: 1000,
          }}>
            <View style={{ 
              width: '95%', 
              flex: 1,
              maxHeight: '95%',
              backgroundColor: theme.colors.background || '#FFF',
              borderRadius: 15,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.3,
              shadowRadius: 5,
              elevation: 10,
            }}>
              <ChatComponent
                theme={theme}
                userRole="Purchasing Team"
                userId={currentUser?.id || `purchasing-${Date.now()}`}
                userName={currentUser?.displayName || 'Purchasing Team'}
                recipientRole="Store Keeper"
                productInfo={{
                  name: selectedRequestForChat.itemName,
                  quantity: selectedRequestForChat.quantity,
                  department: selectedRequestForChat.department,
                  requestDate: selectedRequestForChat.requestDate,
                  description: selectedRequestForChat.description,
                  budgetEstimate: selectedRequestForChat.budgetEstimate,
                  status: selectedRequestForChat.status,
                  requestId: selectedRequestForChat.id
                }}
                requestId={selectedRequestForChat.id}
                onClose={handleCloseChatModal}
              />
            </View>
          </View>
        </Modal>
      )}
      
      {/* Toast Notification */}
      {showToast && (
        <Animated.View
          style={[
            styles.toast,
            { 
              backgroundColor: toastType === 'success' ? theme.colors.success : theme.colors.error,
              opacity: toastOpacity 
            }
          ]}
        >
          <Ionicons 
            name={toastType === 'success' ? 'checkmark-circle' : 'alert-circle'} 
            size={24} 
            color="#FFFFFF" 
          />
          <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 10, flex: 1 }}>
            {toastMessage}
          </Typography>
        </Animated.View>
      )}
    </View>
  );
};

// Purchase Requests Tab Component
const PurchaseRequestsTab = ({ theme, displayToast, currentUser }) => {
  const auth = useAuth();
  const currentUserAuth = auth?.currentUser;
  
  // Create a fallback user if authentication fails
  const fallbackUser = {
    id: `purchasing-${Date.now()}`,
    username: 'Purchasing Team',
    role: 'Purchasing Team'
  };
  
  console.log("Auth context:", auth ? "Available" : "Not available");
  console.log("Current user:", currentUserAuth ? `${currentUserAuth.displayName} (${currentUserAuth.role})` : "Not logged in");
  
  const [purchaseRequests, setPurchaseRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [availabilityResult, setAvailabilityResult] = useState(null);
  const [showChatModal, setShowChatModal] = useState(false);
  const [openChatAfterModalClose, setOpenChatAfterModalClose] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Effect to handle opening chat modal after details modal closes
  useEffect(() => {
    if (openChatAfterModalClose && !showDetailsModal) {
      // Reset the flag
      setOpenChatAfterModalClose(false);
      
      // Make sure we still have the selected request
      if (!selectedRequest) {
        console.error("Lost selected request when trying to open chat");
        return;
      }
      
      console.log("useEffect: Setting showChatModal to true for request:", selectedRequest.id);
      setShowChatModal(true); // Set directly, removing the previous setTimeout
      
      // Timer cleanup is removed as timer is removed
    }
  }, [showDetailsModal, openChatAfterModalClose, selectedRequest]);

  // Format date for display
  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch (error) {
      return dateString;
    }
  };

  // Load purchase requests and check availability
  const loadPurchaseRequests = async () => {
    try {
      setLoading(true);
      const result = await fetchPurchaseRequests();
      
      if (result.success) {
        // Check availability for each request
        const requestsWithAvailability = await Promise.all(
          result.requests.map(async (request) => {
            try {
              const availabilityResult = await checkItemAvailability(request.itemName, request.quantity);
              return {
                ...request,
                availability: availabilityResult?.success ? {
                  isAvailable: availabilityResult.totalQuantityAvailable >= request.quantity,
                  totalAvailable: availabilityResult.totalQuantityAvailable,
                  needed: request.quantity,
                  matchingItems: availabilityResult.matchingItems || []
                } : null
              };
            } catch (error) {
              console.error(`Error checking availability for ${request.itemName}:`, error);
              return request;
            }
          })
        );
        
        setPurchaseRequests(requestsWithAvailability);
      }
    } catch (error) {
      console.error('Error loading purchase requests:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // Load data on component mount
  useEffect(() => {
    loadPurchaseRequests();
  }, []);

  // Handle refresh
  const handleRefresh = () => {
    setRefreshing(true);
    loadPurchaseRequests();
  };
  
  // Handle accepting a request
  const handleAcceptRequest = async () => {
    if (!selectedRequest) return;
    
    try {
      setUpdatingStatus(true);
      
      // Update the request status to 'approved'
      const result = await updateCampusRequestStatus(selectedRequest.id, 'approved');
      
      if (result.success) {
        // Update the local state
        setPurchaseRequests(prevRequests => 
          prevRequests.map(req => 
            req.id === selectedRequest.id ? { ...req, status: 'approved' } : req
          )
        );
        
        // Update the selected request
        setSelectedRequest(prev => ({ ...prev, status: 'approved' }));
        
        // Show success message
        displayToast(true, `Request ${selectedRequest.id} has been approved`);
      } else {
        // Show error message
        displayToast(false, result.message || 'Failed to approve request');
      }
    } catch (error) {
      console.error('Error accepting request:', error);
      displayToast(false, 'An error occurred while approving the request');
    } finally {
      setUpdatingStatus(false);
    }
  };
  
  // Handle returning an approved request to pending status
  const handleReturnToPending = async () => {
    if (!selectedRequest) return;
    
    try {
      setUpdatingStatus(true);
      
      // Update the request status back to 'pending'
      const result = await updateCampusRequestStatus(selectedRequest.id, 'pending');
      
      if (result.success) {
        // Update the local state
        setPurchaseRequests(prevRequests => 
          prevRequests.map(req => 
            req.id === selectedRequest.id ? { ...req, status: 'pending' } : req
          )
        );
        
        // Update the selected request
        setSelectedRequest(prev => ({ ...prev, status: 'pending' }));
        
        // Show success message
        displayToast(true, `Request ${selectedRequest.id} has been returned to pending status`);
      } else {
        // Show error message
        displayToast(false, result.message || 'Failed to update request status');
      }
    } catch (error) {
      console.error('Error returning request to pending:', error);
      displayToast(false, 'An error occurred while updating the request status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  // Handle view details
  const handleViewDetails = (request) => {
    setSelectedRequest(request);
    setAvailabilityResult(null); // Reset availability result when a new request is selected
    setShowDetailsModal(true);
  };

  // Handle checking availability of the item in the store
  const handleCheckAvailability = async () => {
    try {
      setCheckingAvailability(true);
      setAvailabilityResult(null);
      
      // Use partial matching for better results
      const result = await checkItemAvailability(selectedRequest.itemName, selectedRequest.quantity, true);
      
      if (result.success) {
        const isAvailable = result.totalQuantityAvailable >= selectedRequest.quantity;
        setAvailabilityResult({
          ...result,
          isAvailable,
          needed: selectedRequest.quantity
        });
        
        if (!isAvailable) {
          // If item is not available, save to for_supplier collection
          try {
            // Create a reference to the for_supplier collection
            const forSupplierRef = collection(db, "for_supplier");
            
            // Prepare data to save
            const supplierRequestData = {
              itemName: selectedRequest.itemName,
              quantityNeeded: selectedRequest.quantity,
              quantityAvailable: result.totalQuantityAvailable,
              shortfall: selectedRequest.quantity - result.totalQuantityAvailable,
              requestId: selectedRequest.id,
              department: selectedRequest.department,
              requestDate: selectedRequest.requestDate,
              createdAt: serverTimestamp(),
              status: false, // Changed from "pending" to boolean false
              who_is: [] // Added new empty array field
            };
            
            // Save to for_supplier collection
            await addDoc(forSupplierRef, supplierRequestData);
            
            console.log("Saved unavailable item to for_supplier collection:", supplierRequestData);
            displayToast(true, "Item shortage recorded for supplier procurement");
          } catch (saveError) {
            console.error("Error saving to for_supplier collection:", saveError);
          }
          
          // Suggest contacting the Store Keeper
          setTimeout(() => {
            Alert.alert(
              'Item Not Available',
              'Would you like to chat with the Store Keeper about this item?',
              [
                { text: 'Not Now', style: 'cancel' },
                { text: 'Start Chat', onPress: () => handleChatWithStorekeeper() }
              ]
            );
          }, 500);
        }
      } else {
        Alert.alert('Error', result.message || 'Failed to check availability');
      }
    } catch (error) {
      console.error('Error checking availability:', error);
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setCheckingAvailability(false);
    }
  };

  // Close the detail modal
  const handleCloseModal = () => {
    setShowDetailsModal(false);
  };
  
  // Handle chat with Store Keeper
  const handleChatWithStorekeeper = () => {
    if (!selectedRequest) {
      console.error("Cannot start chat: No request selected");
      return;
    }
    
    console.log("Starting chat for request:", selectedRequest.id);
    
    if (showDetailsModal) {
      // Set flag to open chat modal after details modal closes
      setOpenChatAfterModalClose(true);
      // Close details modal
      setShowDetailsModal(false);
    } else {
      // If details modal is not showing, open chat modal directly
      setShowChatModal(true);
    }
  };
  
  // Close chat modal
  const handleCloseChatModal = () => {
    console.log("Closing chat modal");
    setShowChatModal(false);
    // No need to reset selectedRequest here as we may want to show its details again
  };

  const renderRequestItem = ({ item }) => (
    <Card style={styles.requestCard}>
      <View style={styles.requestHeader}>
        <View>
          <Typography variant="subtitle">{item.id}</Typography>
          <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
            {item.department}
          </Typography>
        </View>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor:
                item.status === 'approved'
                  ? '#4BB543' // Brighter green for better visibility
                  : item.status === 'rejected'
                  ? '#FF5252' // Brighter red for better visibility
                  : '#FFC107', // Amber yellow for pending
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 20
            }
          ]}
        >
          <Typography variant="caption" style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' }}>
            {item.status === 'approved' ? 'Approved' : 
             item.status === 'rejected' ? 'Rejected' : 'Pending'}
          </Typography>
        </View>
      </View>

      <View style={styles.requestDetails}>
        <View style={styles.requestDetailRow}>
          <Typography variant="body">Item:</Typography>
          <Typography variant="body">{item.itemName}</Typography>
        </View>
        <View style={styles.requestDetailRow}>
          <Typography variant="body">Quantity:</Typography>
          <Typography variant="body">{item.quantity}</Typography>
        </View>
        <View style={styles.requestDetailRow}>
          <Typography variant="body">Budget:</Typography>
          <Typography variant="body">ETB {Number(item.estimatedBudget).toLocaleString()}</Typography>
        </View>
        <View style={styles.requestDetailRow}>
          <Typography variant="body">Date:</Typography>
          <Typography variant="body">{item.requestDate}</Typography>
        </View>
      </View>

      <View style={styles.requestActions}>
        <Button 
          variant="outline" 
          style={{ flex: 1, marginRight: 10 }}
          onPress={() => handleViewDetails(item)}
        >
          View Details
        </Button>
        {item.status === 'pending' && (
          <Button 
            variant="primary" 
            style={{ 
              flex: 1, 
              backgroundColor: theme.colors.success,
              paddingVertical: 8
            }}
            onPress={() => handleViewDetails(item)}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
              <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5, fontWeight: 'bold' }}>
                APPROVE REQUEST
              </Typography>
            </View>
          </Button>
        )}
      </View>
    </Card>
  );

  // Details Modal Component
  const RequestDetailsModal = () => {
    if (!selectedRequest) return null;
    
    // State for enlarged image modal
    const [showImageModal, setShowImageModal] = useState(false);
    const [selectedImage, setSelectedImage] = useState(null);
    const [selectedImageIndex, setSelectedImageIndex] = useState(null);
    
    // Handle image tap to enlarge
    const handleImageTap = (imageUrl, index) => {
      setSelectedImage(imageUrl);
      setSelectedImageIndex(index);
      setShowImageModal(true);
    };
    
    // Handle image download
    const handleDownloadImage = async (imageUrl) => {
      try {
        if (imageUrl.startsWith('placeholder') || imageUrl.startsWith('failed')) {
          Alert.alert(
            'Image Not Available',
            'This is a placeholder for an image that could not be uploaded due to CORS restrictions. The actual image exists in Firebase Storage but cannot be accessed directly from this interface.',
            [{ text: 'OK' }]
          );
          return;
        }
        
        if (Platform.OS === 'web') {
          // For web, open the image in a new tab to download
          window.open(imageUrl, '_blank');
        } else {
          // For native, use Linking to open the URL
          await Linking.openURL(imageUrl);
        }
      } catch (error) {
        console.error('Error downloading image:', error);
        Alert.alert('Error', 'Failed to download image. Please try again.');
      }
    };
    
    // Extract request ID from placeholder image URL
    const extractRequestId = (placeholderUrl) => {
      if (!placeholderUrl || !placeholderUrl.startsWith('placeholder')) return null;
      
      const parts = placeholderUrl.split('-for-request-');
      if (parts.length < 2) return null;
      
      return parts[1];
    };
    
    // Get image info text based on URL
    const getImageInfo = (url, index) => {
      if (url.startsWith('placeholder')) {
        const requestId = extractRequestId(url);
        return `Image ${index + 1} (Placeholder)
Request ID: ${requestId || 'Unknown'}`;
      } else if (url.startsWith('failed')) {
        return `Image ${index + 1} (Upload Failed)`;
      } else {
        return `Image ${index + 1}`;
      }
    };
    
    // Image Modal Component
    const ImageViewerModal = () => (
      <Modal
        visible={showImageModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowImageModal(false)}
      >
        <View style={styles.imageModalOverlay}>
          <View style={styles.imageModalContent}>
            <View style={styles.imageModalHeader}>
              <TouchableOpacity onPress={() => setShowImageModal(false)}>
                <Ionicons name="close" size={24} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            
            {selectedImage && !selectedImage.startsWith('placeholder') && !selectedImage.startsWith('failed') ? (
              <View style={styles.enlargedImageContainer}>
                <Image
                  source={{ uri: selectedImage }}
                  style={styles.enlargedImage}
                  resizeMode="contain"
                />
                
                <TouchableOpacity 
                  style={styles.downloadButton}
                  onPress={() => handleDownloadImage(selectedImage)}
                >
                  <Ionicons name="download-outline" size={24} color="#FFFFFF" />
                  <Typography variant="body" style={styles.downloadButtonText}>
                    Download Image
                  </Typography>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.enlargedPlaceholder}>
                <Ionicons name="image-outline" size={80} color="#FFFFFF" />
                <Typography variant="body" style={{ color: '#FFFFFF', marginTop: 20, textAlign: 'center' }}>
                  {selectedImage && selectedImageIndex !== null ? 
                    getImageInfo(selectedImage, selectedImageIndex) : 
                    'Image not available for preview'}
                </Typography>
                {selectedImage && selectedImage.startsWith('placeholder') && (
                  <Typography variant="caption" style={{ color: '#FFFFFF', marginTop: 20, textAlign: 'center', maxWidth: '80%' }}>
                    This is a placeholder for an image that exists in Firebase Storage but cannot be displayed due to CORS restrictions.
                    The actual image can be viewed in the Firebase Console.
                  </Typography>
                )}
              </View>
            )}
          </View>
        </View>
      </Modal>
    );
    
    return (
      <Modal
        visible={showDetailsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={[
            styles.modalContent, 
            { 
              backgroundColor: theme.colors.background,
              maxHeight: '90%',
              borderRadius: 16,
              padding: 20
            }
          ]}>
            <ScrollView contentContainerStyle={{ paddingBottom: 30 }} showsVerticalScrollIndicator={true}>
            <View style={[styles.modalHeader, { marginBottom: 15 }]}>
              <Typography variant="h2" style={{ fontWeight: 'bold' }}>Request Details</Typography>
              <TouchableOpacity 
                onPress={handleCloseModal}
                style={{ 
                  backgroundColor: 'rgba(0,0,0,0.05)', 
                  padding: 8, 
                  borderRadius: 20 
                }}
              >
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
              {/* Request ID and Status */}
              <View style={[styles.detailSection, { marginBottom: 20 }]}>
                <View style={styles.detailHeader}>
                  <Typography variant="subtitle" style={{ fontWeight: 'bold' }}>Request ID: {selectedRequest.id}</Typography>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          selectedRequest.status === 'approved'
                            ? '#4BB543' // Brighter green for better visibility
                            : selectedRequest.status === 'rejected'
                            ? '#FF5252' // Brighter red for better visibility
                            : '#FFC107', // Amber yellow for pending
                        paddingHorizontal: 12,
                        paddingVertical: 6,
                        borderRadius: 20
                      }
                    ]}
                  >
                    <Typography variant="caption" style={{ color: '#FFFFFF', fontWeight: 'bold', fontSize: 12, textTransform: 'uppercase' }}>
                      {selectedRequest.status === 'approved' ? 'Approved' : 
                       selectedRequest.status === 'rejected' ? 'Rejected' : 'Pending'}
                    </Typography>
                  </View>
                </View>
              </View>
              
              {/* Department Info */}
              <View style={[styles.detailSection, { marginBottom: 20 }]}>
                <Typography variant="h3" style={{ marginBottom: 10, fontWeight: '600' }}>Department Information</Typography>
                <Card style={[styles.detailCard, { padding: 15 }]}>
                  <Typography variant="body" style={{ fontSize: 16 }}>
                    <Text style={{ fontWeight: 'bold' }}>Department:</Text> {selectedRequest.department}
                  </Typography>
                </Card>
              </View>
              
              {/* Action Buttons Section */}
              {selectedRequest.status === 'pending' && (
                <View style={[styles.detailSection, { marginBottom: 25 }]}>
                  <Typography variant="h3" style={{ marginBottom: 12, color: theme.colors.primary, fontWeight: 'bold' }}>
                    <Ionicons name="alert-circle" size={22} color={theme.colors.primary} /> Action Required
                  </Typography>
                  <Card style={[styles.detailCard, { 
                    padding: 25, 
                    borderWidth: 2, 
                    borderColor: theme.colors.success,
                    borderRadius: 16,
                    marginBottom: 15,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.15,
                    shadowRadius: 6,
                    elevation: 5,
                    backgroundColor: 'rgba(75, 181, 67, 0.05)'
                  }]}>
                    <View style={{ alignItems: 'center', marginBottom: 15 }}>
                      <Typography variant="subtitle" style={{ textAlign: 'center', marginBottom: 8, fontWeight: 'bold', fontSize: 16 }}>
                        This request is pending your approval
                      </Typography>
                      <Typography variant="caption" style={{ textAlign: 'center', color: theme.colors.textSecondary, fontSize: 14 }}>
                        Once approved, the campus department will be notified
                      </Typography>
                    </View>
                    
                    <Button
                      variant="primary"
                      style={{ 
                        backgroundColor: '#4BB543', 
                        paddingVertical: 15,
                        marginTop: 15,
                        borderRadius: 10
                      }}
                      onPress={handleAcceptRequest}
                      disabled={updatingStatus}
                    >
                      {updatingStatus ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="checkmark-circle" size={26} color="#FFFFFF" />
                          <Typography variant="subtitle" style={{ color: '#FFFFFF', marginLeft: 12, fontWeight: 'bold', fontSize: 16 }}>
                            APPROVE REQUEST
                          </Typography>
                        </View>
                      )}
                    </Button>
                  </Card>
                </View>
              )}
              
              {/* Return to Pending Button for Approved Requests */}
              {selectedRequest.status === 'approved' && (
                <View style={[styles.detailSection, { marginBottom: 25 }]}>
                  <Typography variant="h3" style={{ marginBottom: 12, color: '#4BB543', fontWeight: 'bold' }}>
                    <Ionicons name="checkmark-circle" size={22} color="#4BB543" /> Request Approved
                  </Typography>
                  <Card style={[styles.detailCard, { 
                    padding: 25, 
                    borderWidth: 2, 
                    borderColor: '#FFC107',
                    borderRadius: 16,
                    marginBottom: 15,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 3 },
                    shadowOpacity: 0.15,
                    shadowRadius: 6,
                    elevation: 5,
                    backgroundColor: 'rgba(255, 193, 7, 0.05)'
                  }]}>
                    <View style={{ alignItems: 'center', marginBottom: 15 }}>
                      <Typography variant="subtitle" style={{ textAlign: 'center', marginBottom: 8, fontWeight: 'bold', fontSize: 16 }}>
                        This request has been approved
                      </Typography>
                      <Typography variant="caption" style={{ textAlign: 'center', color: theme.colors.textSecondary, fontSize: 14 }}>
                        You can return it to pending status if needed
                      </Typography>
                    </View>
                    
                    <Button
                      variant="primary"
                      style={{ 
                        backgroundColor: '#FFC107', 
                        paddingVertical: 15,
                        marginTop: 15,
                        borderRadius: 10
                      }}
                      onPress={handleReturnToPending}
                      disabled={updatingStatus}
                    >
                      {updatingStatus ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name="refresh-circle" size={26} color="#FFFFFF" />
                          <Typography variant="subtitle" style={{ color: '#FFFFFF', marginLeft: 12, fontWeight: 'bold', fontSize: 16 }}>
                            RETURN TO PENDING
                          </Typography>
                        </View>
                      )}
                    </Button>
                  </Card>
                </View>
              )}
              
              {/* Item Details */}
              <View style={[styles.detailSection, { marginBottom: 25 }]}>
                <Typography variant="h3" style={{ marginBottom: 12, fontWeight: 'bold' }}>Item Details</Typography>
                <Card style={[styles.detailCard, { padding: 20, borderRadius: 12 }]}>
                  <View style={[styles.detailRow, { marginBottom: 12 }]}>
                    <Typography variant="body" style={[styles.detailLabel, { fontWeight: 'bold', fontSize: 15 }]}>Item Name:</Typography>
                    <Typography variant="body" style={[styles.detailValue, { fontSize: 15 }]}>{selectedRequest.itemName}</Typography>
                  </View>
                  
                  <View style={[styles.detailRow, { marginBottom: 12 }]}>
                    <Typography variant="body" style={[styles.detailLabel, { fontWeight: 'bold', fontSize: 15 }]}>Quantity:</Typography>
                    <Typography variant="body" style={[styles.detailValue, { fontSize: 15 }]}>{selectedRequest.quantity}</Typography>
                  </View>
                  
                  <View style={[styles.detailRow, { marginBottom: 12 }]}>
                    <Typography variant="body" style={[styles.detailLabel, { fontWeight: 'bold', fontSize: 15 }]}>Budget Estimate:</Typography>
                    <Typography variant="body" style={[styles.detailValue, { fontSize: 15, color: '#4CAF50' }]}>
                      ETB {parseFloat(selectedRequest.estimatedBudget).toLocaleString()}
                    </Typography>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Typography variant="body" style={[styles.detailLabel, { fontWeight: 'bold', fontSize: 15 }]}>Request Date:</Typography>
                    <Typography variant="body" style={[styles.detailValue, { fontSize: 15 }]}>
                      {formatDate(selectedRequest.requestDate)}
                    </Typography>
                  </View>
                  
                  {/* Check Availability Button */}
                  <View style={styles.actionButtons}>
                    <Button
                      variant="outline"
                      style={{ flex: 1, marginRight: 10 }}
                      onPress={handleCheckAvailability}
                      disabled={checkingAvailability}
                    >
                      {checkingAvailability ? (
                        <ActivityIndicator size="small" color={theme.colors.primary} />
                      ) : (
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Ionicons name="search-outline" size={16} color={theme.colors.primary} />
                          <Typography variant="body" style={{ color: theme.colors.primary, marginLeft: 5 }}>
                            Check Store Availability
                          </Typography>
                        </View>
                      )}
                    </Button>
                    
                    <Button
                      variant="outline"
                      style={{ flex: 1 }}
                      onPress={() => {
                        console.log("Chat with Store Keeper button clicked");
                        handleChatWithStorekeeper();
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="chatbubbles-outline" size={16} color={theme.colors.primary} />
                        <Typography variant="body" style={{ color: theme.colors.primary, marginLeft: 5 }}>
                          Chat with Store Keeper
                        </Typography>
                      </View>
                    </Button>
                  </View>
                </Card>
              </View>
              
              {/* Availability Results Section */}
              {availabilityResult && (
                <ScrollView style={{ maxHeight: '60%' }}>
                <View style={[styles.detailSection, { 
                  backgroundColor: 'rgba(0, 0, 0, 0.03)', 
                  padding: 15, 
                  borderRadius: 10,
                  marginTop: 5,
                  marginBottom: 25
                }]} id="availabilityResults">
                  <Typography variant="h3" style={{ marginBottom: 12 }}>Availability Results</Typography>
                  
                  {/* Availability Banner */}
                  <View style={[
                    styles.availabilityBanner,
                    { 
                      backgroundColor: availabilityResult.isAvailable ? 
                        'rgba(75, 181, 67, 0.2)' : 'rgba(240, 128, 128, 0.2)',
                      borderWidth: 1,
                      borderColor: availabilityResult.isAvailable ? 
                        'rgba(75, 181, 67, 0.6)' : 'rgba(240, 128, 128, 0.6)',
                      marginBottom: 10,
                      padding: 15
                    }
                  ]}>
                    <View style={styles.bannerContent}>
                      <Ionicons 
                        name={availabilityResult.isAvailable ? "checkmark-circle" : "alert-circle"} 
                        size={28} 
                        color={availabilityResult.isAvailable ? '#4BB543' : '#F08080'} 
                      />
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Typography 
                          variant="subtitle" 
                          style={{ 
                            color: availabilityResult.isAvailable ? '#4BB543' : '#F08080',
                            fontWeight: 'bold',
                            marginBottom: 3
                          }}
                        >
                          {availabilityResult.isAvailable 
                            ? `Item Available in Store` 
                            : `Item Not Available in Required Quantity`}
                        </Typography>
                        <Typography variant="body">
                          {availabilityResult.isAvailable 
                            ? `Found ${availabilityResult.totalQuantityAvailable} units of "${availabilityResult.searchTerm}" (using ${availabilityResult.matchType} matching)` 
                            : `Only ${availabilityResult.totalQuantityAvailable} of ${availabilityResult.needed} units available (using ${availabilityResult.matchType} matching)`}
                        </Typography>
                      </View>
                    </View>
                  </View>
                  
                  {/* Chat invitation for unavailable items */}
                  {!availabilityResult.isAvailable && (
                    <TouchableOpacity 
                      style={styles.chatInviteBanner}
                      onPress={() => {
                        console.log("Chat invitation banner clicked");
                          handleChatWithStorekeeper();
                      }}
                    >
                      <Ionicons name="chatbubbles-outline" size={24} color={theme.colors.primary} />
                      <Typography variant="body" style={{ color: theme.colors.primary, marginLeft: 10, flex: 1 }}>
                        Chat with Store Keeper about availability of this item
                      </Typography>
                      <Ionicons name="chevron-forward" size={20} color={theme.colors.primary} />
                    </TouchableOpacity>
                  )}
                  
                  {/* Matching Items List */}
                  {availabilityResult.matchingItems && availabilityResult.matchingItems.length > 0 ? (
                    <>
                      <Typography 
                        variant="subtitle" 
                        style={{ marginTop: 5, marginBottom: 10 }}
                      >
                        Matching Items in Store:
                      </Typography>
                      {availabilityResult.matchingItems.map((item, index) => (
                        <Card key={item.id} style={[styles.detailCard, { marginBottom: 10 }]}>
                          <View style={styles.itemHeader}>
                            <Typography variant="subtitle">Item ID: {item.itemId}</Typography>
                            <View style={[
                              styles.statusBadge,
                              { 
                                backgroundColor: 
                                  item.status === 'New' ? theme.colors.success : 
                                  item.status === 'Used' ? theme.colors.warning :
                                  theme.colors.error
                              }
                            ]}>
                              <Typography variant="caption" style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
                                {item.status}
                              </Typography>
                            </View>
                          </View>
                          
                          <View style={styles.detailRow}>
                            <Typography variant="body" style={styles.detailLabel}>Name:</Typography>
                            <Typography variant="body" style={[styles.detailValue, { fontWeight: 'bold' }]}>
                              {item.itemName}
                            </Typography>
                          </View>
                          
                          <View style={styles.detailRow}>
                            <Typography variant="body" style={styles.detailLabel}>Quantity:</Typography>
                            <Typography variant="body" style={[styles.detailValue, { fontWeight: 'bold' }]}>
                              {item.quantity} units
                            </Typography>
                          </View>
                          
                          <View style={styles.detailRow}>
                            <Typography variant="body" style={styles.detailLabel}>Received Date:</Typography>
                            <Typography variant="body" style={styles.detailValue}>
                              {new Date(item.receivedDate).toLocaleDateString()}
                            </Typography>
                          </View>
                        </Card>
                      ))}
                    </>
                  ) : (
                    <Card style={styles.detailCard}>
                      <View style={{ alignItems: 'center', padding: 15 }}>
                        <Ionicons name="search-outline" size={40} color={theme.colors.textSecondary} />
                        <Typography 
                          variant="body" 
                          style={{ color: theme.colors.textSecondary, marginTop: 10, textAlign: 'center' }}
                        >
                          No matching items found for "{availabilityResult.searchTerm}"
                        </Typography>
                      </View>
                    </Card>
                  )}
                </View>
                </ScrollView>
              )}
              
              {/* Full Description */}
              <View style={styles.detailSection}>
                <Typography variant="h3">Full Description</Typography>
                <Card style={styles.detailCard}>
                  <Typography variant="body" style={styles.descriptionText}>
                    {selectedRequest.description || 'No description provided'}
                  </Typography>
                </Card>
              </View>
              
              {/* Images */}
              {selectedRequest.imageUrls && selectedRequest.imageUrls.length > 0 && (
                <View style={styles.detailSection}>
                  <Typography variant="h3">Attached Images</Typography>
                  <Card style={styles.detailCard}>
                    <Typography variant="caption" style={{ marginBottom: 10, color: theme.colors.textSecondary }}>
                      {selectedRequest.imageUrls.some(url => !url.startsWith('placeholder') && !url.startsWith('failed')) ?
                        'Tap on an image to enlarge and download' :
                        'Images are stored as placeholders due to CORS restrictions'
                      }
                    </Typography>
                    <ScrollView horizontal style={styles.imagesContainer}>
                      {selectedRequest.imageUrls.map((url, index) => (
                        <TouchableOpacity 
                          key={index} 
                          style={styles.imageWrapper}
                          onPress={() => handleImageTap(url, index)}
                        >
                          {url.startsWith('placeholder') || url.startsWith('failed') ? (
                            <View style={styles.placeholderImage}>
                              <Ionicons name="image-outline" size={40} color={theme.colors.textSecondary} />
                              <Typography variant="caption" style={{ color: theme.colors.textSecondary, textAlign: 'center', padding: 5 }}>
                                {url.startsWith('placeholder') ? 'Image Placeholder' : 'Upload Failed'}
                              </Typography>
                              <Typography variant="caption" style={{ color: theme.colors.textSecondary, fontSize: 10, textAlign: 'center' }}>
                                #{index + 1}
                              </Typography>
                            </View>
                          ) : (
                            <View style={styles.imageContainer}>
                              <Image
                                source={{ uri: url }}
                                style={styles.requestImage}
                                resizeMode="cover"
                              />
                              <View style={styles.imageOverlay}>
                                <Ionicons name="eye-outline" size={24} color="#FFFFFF" />
                              </View>
                              <View style={styles.imageNumberBadge}>
                                <Typography variant="caption" style={styles.imageNumberText}>
                                  {index + 1}
                                </Typography>
                              </View>
                            </View>
                          )}
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                    
                    {selectedRequest.imageUrls.every(url => url.startsWith('placeholder') || url.startsWith('failed')) && (
                      <View style={styles.corsInfoBox}>
                        <Ionicons name="information-circle-outline" size={20} color={theme.colors.warning} />
                        <Typography variant="caption" style={{ color: theme.colors.warning, marginLeft: 5, flex: 1 }}>
                          Images are stored as placeholders due to CORS restrictions in the web environment. 
                          The actual images are stored in Firebase Storage and can be viewed in the Firebase Console.
                        </Typography>
                      </View>
                    )}
                  </Card>
                </View>
              )}
              
              {/* Additional Metadata */}
              <View style={styles.detailSection}>
                <Typography variant="h3">Request Metadata</Typography>
                <Card style={styles.detailCard}>
                  <View style={styles.detailRow}>
                    <Typography variant="body" style={styles.detailLabel}>Created:</Typography>
                    <Typography variant="body" style={styles.detailValue}>
                      {selectedRequest.createdAt ? formatDate(selectedRequest.createdAt) : 'Unknown'}
                    </Typography>
                  </View>
                  
                  <View style={styles.detailRow}>
                    <Typography variant="body" style={styles.detailLabel}>Last Updated:</Typography>
                    <Typography variant="body" style={styles.detailValue}>
                      {selectedRequest.updatedAt ? formatDate(selectedRequest.updatedAt) : 'Unknown'}
                    </Typography>
                  </View>
                </Card>
              </View>
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <Button
                variant="outline"
                style={{ flex: 1, marginRight: 10 }}
                onPress={handleCloseModal}
              >
                Close
              </Button>
              
              {availabilityResult && !availabilityResult.isAvailable && (
                <Button
                  variant="primary"
                  style={{ flex: 1 }}
                  onPress={() => {
                    console.log("Footer chat button clicked");
                    handleChatWithStorekeeper();
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="chatbubbles" size={16} color="#FFFFFF" />
                    <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                      Chat with Store Keeper
                    </Typography>
                  </View>
                </Button>
              )}
            </View>
          </View>
        </View>
        
        {/* Image Viewer Modal */}
        <ImageViewerModal />
      </Modal>
    );
  };

  return (
    <View style={styles.tabContent}>
      <View style={styles.tabHeader}>
        <Typography variant="h2">Purchase Requests</Typography>
        <Button 
          variant="outline" 
          style={styles.filterButton}
          onPress={handleRefresh}
        >
          <Ionicons name="refresh-outline" size={16} color={theme.colors.primary} />
          <Typography variant="body" style={{ color: theme.colors.primary, marginLeft: 5 }}>
            Refresh
          </Typography>
        </Button>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Typography variant="body" style={{ marginTop: 10 }}>
            Loading purchase requests...
          </Typography>
        </View>
      ) : error ? (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
          <Typography variant="body" style={{ color: theme.colors.error, marginTop: 10 }}>
            {error}
          </Typography>
          <Button 
            variant="outline" 
            style={{ marginTop: 20 }}
            onPress={handleRefresh}
          >
            Try Again
          </Button>
        </View>
      ) : (
        <FlatList
          data={purchaseRequests}
          renderItem={renderRequestItem}
          keyExtractor={item => item.id}
          style={styles.requestsList}
          ListEmptyComponent={() => (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={48} color={theme.colors.textSecondary} />
              <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10 }}>
                No purchase requests found
              </Typography>
            </View>
          )}
        />
      )}
      
      {/* Details Modal */}
      <RequestDetailsModal />
      
      {/* Chat Modal */}
      {console.log("Rendering Chat Modal section. showChatModal:", showChatModal, "selectedRequest:", !!selectedRequest)}
      {showChatModal && selectedRequest && (
        <Modal
          visible={true}
          animationType="slide"
          transparent={true}
          onRequestClose={handleCloseChatModal}
          hardwareAccelerated={true}
        >
          <View style={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 15,
            zIndex: 1000,
          }}>
            <View style={{ 
              width: '95%', 
              flex: 1,
              maxHeight: '95%',
              backgroundColor: theme.colors.background || '#FFF',
              borderRadius: 15,
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 5 },
              shadowOpacity: 0.3,
              shadowRadius: 5,
              elevation: 10,
            }}>
              <ChatComponent
                theme={theme}
                userRole="Purchasing Team"
                userId={currentUser?.id || `purchasing-${Date.now()}`}
                userName={currentUser?.displayName || 'Purchasing Team'}
                recipientRole="Store Keeper"
                productInfo={{
                  name: selectedRequest.itemName,
                  quantity: selectedRequest.quantity,
                  department: selectedRequest.department,
                  requestDate: selectedRequest.requestDate,
                  description: selectedRequest.description,
                  budgetEstimate: selectedRequest.budgetEstimate,
                  status: selectedRequest.status,
                  requestId: selectedRequest.id
                }}
                requestId={selectedRequest.id}
                onClose={handleCloseChatModal}
              />
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

// Tenders Management Tab Component
const TendersManagementTab = ({ theme, displayToast }) => {
  // State for items from for_supplier collection
  const [supplierItems, setSupplierItems] = useState([]);
  const [loadingSupplierItems, setLoadingSupplierItems] = useState(true);
  const [errorSupplierItems, setErrorSupplierItems] = useState(null);

  // useEffect to load items from for_supplier collection
  useEffect(() => {
    const loadSupplierItems = async () => {
      setLoadingSupplierItems(true);
      setErrorSupplierItems(null);
      try {
        const result = await fetchForSupplierItems();
        if (result.success) {
          setSupplierItems(result.items);
        } else {
          setErrorSupplierItems(result.message || 'Failed to load items for tender.');
          displayToast(false, result.message || 'Failed to load items for tender.');
        }
      } catch (err) {
        console.error("Error in loadSupplierItems useEffect:", err);
        setErrorSupplierItems('An unexpected error occurred while fetching tender items.');
        displayToast(false, 'An unexpected error occurred while fetching tender items.');
      }
      setLoadingSupplierItems(false);
    };

    loadSupplierItems();
  }, [displayToast]); // Added displayToast to dependency array as it's used inside effect

  // Handle toggling the tender item status (live/offline)
  const handleToggleTenderStatus = async (item, newStatus) => {
    try {
      displayToast(true, `Updating status for ${item.itemName}...`, 'info');
      
      const result = await toggleTenderItemStatus(item.id, newStatus);
      
      if (result.success) {
        setSupplierItems(prevItems => 
          prevItems.map(currentItem => 
            currentItem.id === item.id 
              ? { ...currentItem, status: newStatus } 
              : currentItem
          )
        );
        displayToast(true, result.message);
      } else {
        displayToast(false, result.message || 'Failed to update item status');
      }
    } catch (error) {
      console.error('Error in handleToggleTenderStatus:', error);
      displayToast(false, 'An unexpected error occurred while updating item status');
    }
  };

  // Render card for items from for_supplier collection
  const renderSupplierItemCard = ({ item }) => (
    <Card style={[styles.supplierItemCard, { backgroundColor: theme.colors.cardBackground }]}>
      <View style={styles.supplierItemHeader}>
        <Typography variant="subtitle" style={{ color: theme.colors.text, marginBottom: 5, flex: 1 }}>
          Item: {item.itemName}
        </Typography>
        <View style={styles.statusToggleContainer}>
          <Typography variant="caption" style={{ color: theme.colors.textSecondary, marginRight: 8 }}>
            {item.status ? 'Live' : 'Offline'}
          </Typography>
          <Switch
            trackColor={{ false: theme.colors.disabled, true: theme.colors.success }}
            thumbColor={item.status ? theme.colors.primary : '#f4f3f4'}
            ios_backgroundColor="#3e3e3e"
            onValueChange={(newValue) => handleToggleTenderStatus(item, newValue)}
            value={item.status === true} // Ensure boolean comparison
          />
        </View>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons name="cube-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
        <Typography variant="body" style={{ color: theme.colors.textSecondary }}>Needed: {item.quantityNeeded} units (Shortfall: {item.shortfall})</Typography>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
        <Typography variant="body" style={{ color: theme.colors.textSecondary }}>Department: {item.department}</Typography>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons name="id-card-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
        <Typography variant="body" style={{ color: theme.colors.textSecondary }}>Original Request ID: {item.requestId}</Typography>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
        <Typography variant="body" style={{ color: theme.colors.textSecondary }}>Requested On: {item.requestDate ? new Date(item.requestDate).toLocaleDateString() : 'N/A'}</Typography>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons 
          name={item.status ? "checkmark-circle-outline" : "ellipse-outline"} 
          size={16} 
          color={item.status ? theme.colors.success : theme.colors.warning} 
          style={{ marginRight: 5 }} 
        />
        <Typography 
          variant="body" 
          style={{ 
            color: item.status ? theme.colors.success : theme.colors.warning, 
            fontWeight: 'bold' 
          }}
        >
          Status: {item.status ? 'Available for Bidding' : 'Not Available for Bidding'}
        </Typography>
      </View>
      <View style={styles.detailRowSubtle}>
        <Ionicons name="people-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
        <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
          Suppliers Bidding: {item.who_is && item.who_is.length > 0 ? item.who_is.join(', ') : 'None yet'}
        </Typography>
      </View>
    </Card>
  );

  if (loadingSupplierItems) {
    return (
      <View style={[styles.centeredContent, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Typography style={{ marginTop: 10, color: theme.colors.text }}>Loading tender items...</Typography>
      </View>
    );
  }

  if (errorSupplierItems) {
    return (
      <View style={[styles.centeredContent, { backgroundColor: theme.colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Typography style={{ marginTop: 10, color: theme.colors.error, textAlign: 'center' }}>
          {errorSupplierItems}
        </Typography>
        {/* Optional: Add a retry button here */}
      </View>
    );
  }

  return (
    <View style={[styles.tabContent, { backgroundColor: theme.colors.background }]}>
      <Typography variant="h2" style={[styles.subHeader, { color: theme.colors.text }]}>Items Awaiting Tender</Typography>
      {supplierItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={48} color={theme.colors.textSecondary} />
          <Typography style={{color: theme.colors.textSecondary, marginTop: 10}}>No items are currently awaiting tender.</Typography>
        </View>
      ) : (
        <FlatList
          data={supplierItems}
          renderItem={renderSupplierItemCard}
          keyExtractor={(item) => item.id.toString()} // Ensure key is a string
          contentContainerStyle={styles.listContentContainer}
        />
      )}
    </View>
  );
}; // End of TendersManagementTab

// Supplier Bids Tab Component
const SupplierBidsTab = ({ theme, displayToast }) => {
  // State for items from for_supplier collection
  const [supplierItems, setSupplierItems] = useState([]);
  const [loadingSupplierItems, setLoadingSupplierItems] = useState(true);
  const [errorSupplierItems, setErrorSupplierItems] = useState(null);
  
  // useEffect to load items from for_supplier collection
  useEffect(() => {
    const loadSupplierItems = async () => {
      setLoadingSupplierItems(true);
      setErrorSupplierItems(null);
      try {
        const result = await fetchForSupplierItems();
        if (result.success) {
          // Filter items that have suppliers in the who_is array
          const itemsWithBids = result.items.filter(item => 
            item.who_is && Array.isArray(item.who_is) && item.who_is.length > 0
          );
          setSupplierItems(itemsWithBids);
        } else {
          setErrorSupplierItems(result.message || 'Failed to load supplier bids.');
          displayToast(false, result.message || 'Failed to load supplier bids.');
        }
      } catch (err) {
        console.error("Error in loadSupplierItems useEffect:", err);
        setErrorSupplierItems('An unexpected error occurred while fetching supplier bids.');
        displayToast(false, 'An unexpected error occurred while fetching supplier bids.');
      }
      setLoadingSupplierItems(false);
    };

    loadSupplierItems();
  }, [displayToast]);

  // Render card for items with supplier bids
  const renderSupplierBidCard = ({ item }) => {
    // Get the list of suppliers who have bid on this item
    const supplierIds = item.who_is || [];
    
    return (
      <Card style={[styles.supplierItemCard, { backgroundColor: theme.colors.cardBackground }]}>
        <View style={styles.supplierItemHeader}>
          <Typography variant="subtitle" style={{ color: theme.colors.text, marginBottom: 5, flex: 1 }}>
            Item: {item.itemName}
          </Typography>
          <View style={[styles.statusBadge, { 
            backgroundColor: item.status ? theme.colors.success : theme.colors.disabled 
          }]}>
            <Typography variant="caption" style={{ color: '#FFFFFF' }}>
              {item.status ? 'Active' : 'Inactive'}
            </Typography>
          </View>
        </View>
        
        <View style={styles.detailRowSubtle}>
          <Ionicons name="cube-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
          <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
            Needed: {item.quantityNeeded} units (Shortfall: {item.shortfall})
          </Typography>
        </View>
        
        <View style={styles.detailRowSubtle}>
          <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
          <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
            Department: {item.department}
          </Typography>
        </View>
        
        <View style={styles.detailRowSubtle}>
          <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} style={{ marginRight: 5 }} />
          <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
            Requested On: {item.requestDate ? new Date(item.requestDate).toLocaleDateString() : 'N/A'}
          </Typography>
        </View>
        
        <View style={styles.suppliersContainer}>
          <Typography variant="subtitle" style={{ color: theme.colors.text, marginVertical: 10 }}>
            Suppliers Bidding ({supplierIds.length}):
          </Typography>
          
          {supplierIds.map((supplierId, index) => (
            <View key={supplierId} style={styles.supplierItem}>
              <View style={styles.supplierIconContainer}>
                <Ionicons name="person" size={16} color={theme.colors.primary} />
              </View>
              <Typography variant="body" style={{ color: theme.colors.text, flex: 1 }}>
                Supplier ID: {supplierId}
              </Typography>
              <TouchableOpacity 
                style={styles.viewDetailsButton}
                onPress={() => {
                  // You could implement a function to view supplier details or contact them
                  displayToast(true, `Viewing details for supplier ${supplierId}`);
                }}
              >
                <Typography variant="caption" style={{ color: theme.colors.primary }}>
                  View Details
                </Typography>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      </Card>
    );
  };

  if (loadingSupplierItems) {
    return (
      <View style={[styles.centeredContent, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Typography style={{ marginTop: 10, color: theme.colors.text }}>Loading supplier bids...</Typography>
      </View>
    );
  }

  if (errorSupplierItems) {
    return (
      <View style={[styles.centeredContent, { backgroundColor: theme.colors.background }]}>
        <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
        <Typography style={{ marginTop: 10, color: theme.colors.error, textAlign: 'center' }}>
          {errorSupplierItems}
        </Typography>
      </View>
    );
  }

  return (
    <View style={[styles.tabContent, { backgroundColor: theme.colors.background }]}>
      <Typography variant="h2" style={[styles.subHeader, { color: theme.colors.text }]}>Supplier Bids</Typography>
      {supplierItems.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="people-outline" size={48} color={theme.colors.textSecondary} />
          <Typography style={{color: theme.colors.textSecondary, marginTop: 10}}>
            No suppliers have bid on any items yet.
          </Typography>
        </View>
      ) : (
        <FlatList
          data={supplierItems}
          renderItem={renderSupplierBidCard}
          keyExtractor={(item) => item.id.toString()}
          contentContainerStyle={styles.listContentContainer}
        />
      )}
    </View>
  );
}; // End of SupplierBidsTab

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  suppliersContainer: {
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
    paddingTop: 5,
  },
  supplierItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  supplierIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(66, 133, 244, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  viewDetailsButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    backgroundColor: 'rgba(66, 133, 244, 0.1)',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#4CAF50',
  },
  statsContainer: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    marginTop: -20,
    zIndex: 0,
  },
  content: {
    flex: 1,
    paddingHorizontal: 15,
    paddingTop: 10,
  },
  toast: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    backgroundColor: '#333',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 6,
    zIndex: 1000,
  },
  sectionTitle: {
    // fontWeight: 'bold', // Already in Typography h2 variant
    // fontSize: 18, // Already in Typography h2 variant
    // marginBottom: 10,
  },
  supplierItemsList: {
    paddingHorizontal: 15, // Add some padding so cards don't touch edges
  },
  supplierItemCard: {
    marginVertical: 8, // Add vertical margin between cards
    padding: 15,
    // backgroundColor will be set dynamically via theme.colors.cardBackground
  },
  supplierItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusToggleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  tenderItemActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  detailRowSubtle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  // End of styles for supplier items list
  searchContainer: {
    marginBottom: 15,
  },
  tabContent: {
    flex: 1,
  },
  tabHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },
  requestsList: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20, // For better text layout
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    padding: 20,
    margin: 15,
  },
  errorCard: {
    alignItems: 'center',
    padding: 20,
    margin: 15,
    // backgroundColor: theme.colors.errorBackground, // Removed from here
  },
});
export default PurchasingTeam;