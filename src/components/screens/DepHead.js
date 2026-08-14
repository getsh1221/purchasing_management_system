import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TextInput, 
  TouchableOpacity, 
  Alert, 
  Platform, 
  ScrollView,
  KeyboardAvoidingView,
  Modal,
  Image,
  ActivityIndicator,
  Animated,
  FlatList
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { submitPurchaseRequest, updateStoredItem } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

// Import our new UI components
import { 
  AppHeader, 
  StatCard, 
  StatsRow, 
  TabNavigation,
  StatusCard, 
  EnhancedModal,
  Typography,
  Card,
  Button,
  Input
} from '../ui';

const DepHead = ({ navigation, department, user }) => {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  // Get the exact root value from the user profile with fallback to Computer Science Department
  const exactRoot = currentUser?.root || user?.root || department || 'Computer Science Department';
  console.log('User exact root value:', exactRoot);
  
  // Form state
  const [activeTab, setActiveTab] = useState('newRequest');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [description, setDescription] = useState('');
  const [departmentValue, setDepartmentValue] = useState(exactRoot);
  const [budgetEstimate, setBudgetEstimate] = useState('');
  const [date, setDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [errors, setErrors] = useState({});
  const [images, setImages] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Track request history - will be populated from Firebase
  const [requestHistory, setRequestHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  
  // State for index message from Firebase
  const [indexMessage, setIndexMessage] = useState(null);
  
  // State for request details modal
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  
  // State for edit mode
  const [isEditing, setIsEditing] = useState(false);
  const [editRequestId, setEditRequestId] = useState(null);

  // Function to fetch department-specific requests
  useEffect(() => {
    const fetchDepartmentHistory = async () => {
      setIsLoadingHistory(true);
      setHistoryError(null);
      setIndexMessage(null);
      
      try {
        // Import the fetchDepartmentRequests function
        const { fetchDepartmentRequests } = require('../../config/firebase');
        
        // Use the exact root value for the query
        const result = await fetchDepartmentRequests(exactRoot);
        
        if (result.success) {
          setRequestHistory(result.requests);
          console.log(`Loaded ${result.requests.length} requests for department: ${exactRoot}`);
          
          // If there's an index message, store it
          if (result.indexMessage) {
            setIndexMessage(result.indexMessage);
          }
        } else {
          setHistoryError(result.message || 'Failed to load request history');
          console.error('Error loading department history:', result.message);
          
          // If there's an index URL, store it for the admin
          if (result.indexUrl) {
            console.log('Index URL for admin:', result.indexUrl);
          }
        }
      } catch (error) {
        setHistoryError('An error occurred while loading your request history');
        console.error('Error in fetchDepartmentHistory:', error);
      } finally {
        setIsLoadingHistory(false);
      }
    };
    
    // Call the function to fetch department-specific requests
    fetchDepartmentHistory();
  }, [exactRoot]); // Re-fetch when exactRoot changes
  
  // Toast notification state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // success or error
  const [toastOpacity] = useState(new Animated.Value(0));
  const [requestId, setRequestId] = useState('');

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
    { id: 'newRequest', label: 'New Request', icon: 'add-circle-outline', badgeCount: 0 },
    { id: 'history', label: 'Request History', icon: 'time-outline', badgeCount: 0 }
  ];

  // Department options - now dynamically includes the user's department
  const departments = [
    { label: 'IT Department', value: 'it' },
    { label: 'Computer Science Department', value: 'computer_science' },
    { label: 'Finance Department', value: 'finance' },
    { label: 'Human Resources', value: 'hr' },
    { label: 'Operations', value: 'operations' },
    { label: 'Library', value: 'library' },
    { label: 'Administration', value: 'admin' }
  ];
  
  // Get the department label from the user's department
  const getDepartmentLabel = (deptValue) => {
    // If the value is already a full department name (like from root), return it directly
    if (typeof deptValue === 'string' && deptValue.includes('Department')) {
      return deptValue;
    }
    
    // Otherwise look up the code in our departments array
    const dept = departments.find(d => d.value === deptValue || d.label === deptValue);
    return dept ? dept.label : deptValue;
  };

  // Calculate stats for the dashboard
  const calculateStats = () => {
    const approvedCount = requestHistory.filter(req => req.status === 'Approved').length;
    const pendingCount = requestHistory.filter(req => req.status === 'Pending').length;
    
    return [
      { 
        value: approvedCount.toString(), 
        label: 'Approved', 
        icon: 'checkmark-circle', 
        iconColor: '#4CAF50',
        iconBackgroundColor: 'rgba(76, 175, 80, 0.15)'
      },
      { 
        value: pendingCount.toString(), 
        label: 'Pending', 
        icon: 'time', 
        iconColor: '#FFC107',
        iconBackgroundColor: 'rgba(255, 193, 7, 0.15)'
      }
    ];
  };

  const onChangeDate = (event, selectedDate) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(Platform.OS === 'ios');
    setDate(currentDate);
  };

  const showDatepicker = () => {
    setShowDatePicker(true);
  };

  const validateForm = () => {
    let newErrors = {};
    if (!itemName.trim()) {
      newErrors.itemName = 'Item Name is required';
    }
    
    if (!quantity.trim()) {
      newErrors.quantity = 'Quantity is required';
    } else if (isNaN(quantity) || parseInt(quantity) <= 0) {
      newErrors.quantity = 'Quantity must be a positive number';
    }
    
    if (!description.trim()) {
      newErrors.description = 'Description is required';
    }
    
    // Department is pre-filled from user profile, so no validation needed
    // The departmentValue is always set from the user's department
    
    if (!budgetEstimate.trim()) {
      newErrors.budgetEstimate = 'Budget Estimate is required';
    } else if (isNaN(budgetEstimate.replace(/,/g, ''))) {
      newErrors.budgetEstimate = 'Budget must be a valid number';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (validateForm()) {
      setIsSubmitting(true);
      
      try {
        const exactRoot = currentUser?.root || user?.root || 'Computer Science Department';
        const requestData = {
          itemName,
          quantity: parseInt(quantity),
          description,
          department: exactRoot,
          departmentName: exactRoot,
          budgetEstimate: budgetEstimate.replace(/,/g, ''),
          requestDate: date.toISOString(),
          senderId: currentUser?.id || user?.id,
          senderName: currentUser?.username || user?.username,
          senderRoot: exactRoot,
        };

        let result;
        if (isEditing && editRequestId) {
          // Update existing request
          result = await updateStoredItem(editRequestId, requestData);
          if (result.success) {
            setRequestHistory(prev =>
              prev.map(req => req.id === editRequestId ? { ...req, ...requestData } : req)
            );
            displayToast(true, `Request ${editRequestId} updated successfully!`);
          } else {
            displayToast(false, result.message || 'Failed to update request');
          }
        } else {
          // Submit new request
          result = await submitPurchaseRequest(requestData, images);
          if (result.success) {
            setRequestId(result.requestId);
            const newRequest = {
              id: result.requestId,
              itemName,
              quantity: parseInt(quantity),
              status: 'Pending',
              date: new Date().toISOString().split('T')[0],
              department: departmentValue,
              departmentName: getDepartmentLabel(departmentValue)
            };
            setRequestHistory([newRequest, ...requestHistory]);
            setItemName('');
            setQuantity('');
            setDescription('');
            setBudgetEstimate('');
            setDate(new Date());
            setErrors({});
            setImages([]);
            displayToast(true, `Request ${result.requestId} submitted successfully!`);
          } else {
            displayToast(false, result.message || 'Failed to submit request');
          }
        }
        setIsEditing(false);
        setEditRequestId(null);
      } catch (error) {
        console.error('Error submitting/updating request:', error);
        displayToast(false, 'An unexpected error occurred. Please try again.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const formatCurrency = (value) => {
    if (!value) return '';
    
    // Remove non-numeric characters except decimal point
    const numericValue = value.replace(/[^0-9.]/g, '');
    
    // Format with commas
    const parts = numericValue.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    return parts.join('.');
  };

  const handleBudgetChange = (value) => {
    // Remove commas for processing
    const numericValue = value.replace(/,/g, '');
    setBudgetEstimate(formatCurrency(numericValue));
  };

  // Image picker functionality
  const pickImage = async () => {
    // Request permission to access the media library
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    
    if (status !== 'granted') {
      Alert.alert('Permission Denied', 'Sorry, we need camera roll permissions to upload images.');
      return;
    }

    // Launch the image library
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets && result.assets.length > 0) {
      setImages([...images, result.assets[0]]);
    }
  };

  // Remove an image from the selected images
  const removeImage = (index) => {
    const newImages = [...images];
    newImages.splice(index, 1);
    setImages(newImages);
  };

  // Render tabs
  const renderTabContent = () => {
    switch (activeTab) {
      case 'newRequest':
        return renderNewRequestTab();
      case 'history':
        return renderHistoryTab();
      default:
        return renderNewRequestTab();
    }
  };

  // Render new request tab
  const renderNewRequestTab = () => {
    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        <Card style={styles.formCard}>
          <Typography variant="h2" style={styles.formTitle}>
            New Purchase Request
          </Typography>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Item Name
            </Typography>
            <Input
              placeholder="Enter item name"
              value={itemName}
              onChangeText={setItemName}
              error={errors.itemName}
              style={{ borderColor: errors.itemName ? theme.colors.error : theme.colors.border }}
            />
            {errors.itemName && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {errors.itemName}
              </Typography>
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Quantity
            </Typography>
            <Input
              placeholder="Enter quantity"
              value={quantity}
              onChangeText={setQuantity}
              keyboardType="numeric"
              error={errors.quantity}
              style={{ borderColor: errors.quantity ? theme.colors.error : theme.colors.border }}
            />
            {errors.quantity && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {errors.quantity}
              </Typography>
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Department
            </Typography>
            <View style={[
              styles.dropdownContainer, 
              { borderColor: theme.colors.primary, backgroundColor: 'rgba(66, 133, 244, 0.1)' }
            ]}>
              <View style={styles.dropdownButton}>
                <Typography 
                  style={{ 
                    color: theme.colors.text,
                    fontWeight: 'bold'
                  }}
                >
                  {getDepartmentLabel(departmentValue)}
                </Typography>
                <View style={styles.departmentBadge}>
                  <Typography style={{ color: '#FFFFFF', fontSize: 12 }}>
                    Fixed
                  </Typography>
                </View>
              </View>
            </View>
            {errors.department && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {errors.department}
              </Typography>
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Budget Estimate (ETB)
            </Typography>
            <Input
              placeholder="Enter budget estimate"
              value={budgetEstimate}
              onChangeText={handleBudgetChange}
              keyboardType="numeric"
              error={errors.budgetEstimate}
              style={{ borderColor: errors.budgetEstimate ? theme.colors.error : theme.colors.border }}
            />
            {errors.budgetEstimate && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {errors.budgetEstimate}
              </Typography>
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Request Date
            </Typography>
            <TouchableOpacity 
              onPress={showDatepicker} 
              style={[
                styles.datePickerButton, 
                { borderColor: theme.colors.border }
              ]}
            >
              <Ionicons name="calendar-outline" size={20} color={theme.colors.textSecondary} />
              <Typography variant="body" style={{ marginLeft: 10 }}>
                {date.toLocaleDateString()}
              </Typography>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={date}
                mode="date"
                display="default"
                onChange={onChangeDate}
                minimumDate={new Date()}
              />
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Description
            </Typography>
            <TextInput
              style={[
                styles.textArea,
                { 
                  borderColor: errors.description ? theme.colors.error : theme.colors.border,
                  backgroundColor: theme.colors.surface,
                  color: theme.colors.text
                }
              ]}
              placeholder="Enter detailed description"
              placeholderTextColor={theme.colors.textSecondary}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
            {errors.description && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {errors.description}
              </Typography>
            )}
          </View>
          
          <View style={styles.formGroup}>
            <Typography variant="body" style={styles.label}>
              Attach Images (Optional)
            </Typography>
            <View style={styles.imagesContainer}>
              {images.map((image, index) => (
                <View key={index} style={styles.imageContainer}>
                  <Image source={{ uri: image.uri }} style={styles.image} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => removeImage(index)}
                  >
                    <Ionicons name="close-circle" size={24} color={theme.colors.error} />
                  </TouchableOpacity>
                </View>
              ))}
              
              {images.length < 5 && (
                <TouchableOpacity style={styles.addImageButton} onPress={pickImage}>
                  <Ionicons name="add" size={40} color={theme.colors.primary} />
                </TouchableOpacity>
              )}
            </View>
          </View>
          
          <Button 
            onPress={handleSubmit}
            loading={isSubmitting}
            disabled={isSubmitting}
            style={{ backgroundColor: theme.colors.primary }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '600' }}>
              Submit Request
            </Text>
          </Button>
        </Card>
      </ScrollView>
    );
  };
  
  // Render history tab
  const renderHistoryTab = () => {
    // Render a single request card
    const renderRequestCard = (item) => (
      <StatusCard
        id={item.id}
        title={item.itemName}
        description={`Quantity: ${item.quantity}`}
        status={item.status}
        statusColor={
          item.status === 'Approved' ? '#4CAF50' :
          item.status === 'Rejected' ? '#F44336' : 
          '#FFC107'
        }
        detailItems={[
          { 
            icon: 'calendar-outline', 
            text: `Requested: ${new Date(item.requestDate || item.createdAt).toLocaleDateString()}` 
          },
          {
            icon: 'cash-outline',
            text: `Budget: ${item.budgetEstimate ? `$${item.budgetEstimate}` : 'N/A'}`
          }
        ]}
        actions={[
          { 
            icon: 'eye-outline', 
            label: 'View Details', 
            onPress: () => showRequestDetails(item)
          },
          {
            icon: 'create-outline',
            label: 'Update Request',
            onPress: () => handleEditRequest(item)
          }
        ]}
        onPress={() => showRequestDetails(item)}
      />
    );

    // Function to show request details
    const showRequestDetails = (item) => {
      setSelectedRequest(item);
      setDetailsModalVisible(true);
    };

    // Render loading state
    if (isLoadingHistory) {
      return (
        <View style={styles.tabContent}>
          <Typography variant="h2" style={styles.sectionTitle}>
            {exactRoot} Request History
          </Typography>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Typography variant="body" style={styles.loadingText}>
              Loading your request history...
            </Typography>
          </View>
        </View>
      );
    }

    // Render error state
    if (historyError) {
      return (
        <View style={styles.tabContent}>
          <Typography variant="h2" style={styles.sectionTitle}>
            {exactRoot} Request History
          </Typography>
          <Card style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={48} color={theme.colors.error} />
            <Typography variant="body" style={styles.errorText}>
              {historyError}
            </Typography>
            <Button 
              label="Try Again" 
              onPress={() => {
                // Re-fetch the department history
                const { fetchDepartmentRequests } = require('../../config/firebase');
                fetchDepartmentRequests(exactRoot).then(result => {
                  if (result.success) {
                    setRequestHistory(result.requests);
                    setHistoryError(null);
                  } else {
                    setHistoryError(result.message || 'Failed to load request history');
                  }
                }).catch(error => {
                  setHistoryError('An error occurred while loading your request history');
                  console.error('Error in retry fetchDepartmentHistory:', error);
                });
              }}
              style={{ marginTop: 16 }}
            />
          </Card>
        </View>
      );
    }

    // Render empty state
    if (requestHistory.length === 0) {
      return (
        <View style={styles.tabContent}>
          <Typography variant="h2" style={styles.sectionTitle}>
            {exactRoot} Request History
          </Typography>
          <Card style={styles.emptyCard}>
            <Ionicons name="document-outline" size={48} color={theme.colors.textSecondary} />
            <Typography variant="body" style={styles.emptyText}>
              No request history found for {exactRoot}.
            </Typography>
          </Card>
        </View>
      );
    }

    // Render success state with data
    return (
      <View style={styles.tabContent}>
        <Typography variant="h2" style={styles.sectionTitle}>
          {exactRoot} Request History
        </Typography>
        
        {indexMessage && (
          <View style={styles.indexMessageContainer}>
            <Typography variant="caption" style={styles.indexMessageText}>
              {indexMessage}
            </Typography>
          </View>
        )}
        
        <FlatList
          data={requestHistory}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => renderRequestCard(item)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.requestsList}
        />
      </View>
    );
  };

  // Function to handle editing a request
  const handleEditRequest = (request) => {
    setItemName(request.itemName || '');
    setQuantity(request.quantity ? String(request.quantity) : '');
    setDescription(request.description || '');
    setDepartmentValue(request.department || exactRoot);
    setBudgetEstimate(request.budgetEstimate ? String(request.budgetEstimate) : '');
    setDate(request.requestDate ? new Date(request.requestDate) : new Date());
    setImages(request.imageUrls ? request.imageUrls.map(url => ({ uri: url })) : []);
    setIsEditing(true);
    setEditRequestId(request.id);
    setActiveTab('newRequest');
    setDetailsModalVisible(false);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundLight }]}>
      {/* Enhanced Header with Department */}
      <AppHeader
        title={`${getDepartmentLabel(departmentValue)} Portal`}
        subtitle={`Welcome, ${currentUser?.displayName || user?.username || 'User'}`}
        userName={currentUser?.displayName || user?.username || 'User'}
        onProfilePress={() => {/* Handle profile press */}}
      />
      
      {/* Statistics Dashboard */}
      <View style={styles.statsContainer}>
        <StatsRow stats={calculateStats()} />
        <StatsRow 
          stats={[
            { 
              value: (requestHistory.length).toString(), 
              label: 'Total Requests', 
              icon: 'document-text', 
              iconColor: '#2196F3',
              iconBackgroundColor: 'rgba(33, 150, 243, 0.15)'
            },
            { 
              value: requestHistory.filter(req => req.status === 'Rejected').length.toString(), 
              label: 'Rejected', 
              icon: 'close-circle', 
              iconColor: '#F44336',
              iconBackgroundColor: 'rgba(244, 67, 54, 0.15)'
            }
          ]} 
        />
      </View>
      
      {/* Tab Navigation */}
      <TabNavigation
        tabs={tabsConfig}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        style={{ backgroundColor: theme.colors.background }}
      />
      
      {/* Tab Content */}
      <View style={styles.content}>
        {renderTabContent()}
      </View>
      
      {/* Request Details Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={detailsModalVisible}
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Typography variant="h2" style={styles.modalTitle}>Request Details</Typography>
              <TouchableOpacity onPress={() => setDetailsModalVisible(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            {selectedRequest && (
              <ScrollView style={styles.modalBody}>
                {/* Request ID */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Request ID</Typography>
                  <Typography variant="body" style={styles.detailValue}>{selectedRequest.id}</Typography>
                </View>
                
                {/* Item Name */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Item</Typography>
                  <Typography variant="body" style={styles.detailValue}>{selectedRequest.itemName}</Typography>
                </View>
                
                {/* Quantity */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Quantity</Typography>
                  <Typography variant="body" style={styles.detailValue}>{selectedRequest.quantity}</Typography>
                </View>
                
                {/* Budget */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Budget Estimate</Typography>
                  <Typography variant="body" style={styles.detailValue}>
                    ${selectedRequest.budgetEstimate || 'N/A'}
                  </Typography>
                </View>
                
                {/* Status */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Status</Typography>
                  <View style={[styles.statusBadge, { 
                    backgroundColor: 
                      selectedRequest.status === 'Approved' ? 'rgba(76, 175, 80, 0.1)' :
                      selectedRequest.status === 'Rejected' ? 'rgba(244, 67, 54, 0.1)' : 
                      'rgba(255, 193, 7, 0.1)'
                  }]}>
                    <Typography variant="body" style={{
                      color: 
                        selectedRequest.status === 'Approved' ? '#4CAF50' :
                        selectedRequest.status === 'Rejected' ? '#F44336' : 
                        '#FFC107',
                      fontWeight: '500'
                    }}>
                      {selectedRequest.status}
                    </Typography>
                  </View>
                </View>
                
                {/* Date */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Request Date</Typography>
                  <Typography variant="body" style={styles.detailValue}>
                    {new Date(selectedRequest.requestDate || selectedRequest.createdAt).toLocaleDateString()}
                  </Typography>
                </View>
                
                {/* Department */}
                <View style={styles.detailRow}>
                  <Typography variant="caption" style={styles.detailLabel}>Department</Typography>
                  <Typography variant="body" style={styles.detailValue}>
                    {selectedRequest.departmentName || selectedRequest.department || exactRoot}
                  </Typography>
                </View>
                
                {/* Description */}
                {selectedRequest.description && (
                  <View style={styles.detailRow}>
                    <Typography variant="caption" style={styles.detailLabel}>Description</Typography>
                    <Typography variant="body" style={styles.detailValue}>
                      {selectedRequest.description}
                    </Typography>
                  </View>
                )}
                
                {/* Images */}
                {selectedRequest.imageUrls && selectedRequest.imageUrls.length > 0 && (
                  <View style={styles.imagesContainer}>
                    <Typography variant="caption" style={styles.detailLabel}>Attached Images</Typography>
                    <View style={styles.imageGrid}>
                      {selectedRequest.imageUrls.map((url, index) => (
                        <View key={index} style={styles.imageWrapper}>
                          <Image 
                            source={{ uri: url.startsWith('placeholder') ? 
                              'https://via.placeholder.com/100x100?text=Image' : url }}
                            style={styles.requestImage}
                            resizeMode="cover"
                          />
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </ScrollView>
            )}
            
            <View style={styles.modalFooter}>
              <Button 
                label="Edit" 
                onPress={() => handleEditRequest(selectedRequest)}
                style={{ backgroundColor: theme.colors.primary, marginRight: 10 }}
                labelStyle={{ color: '#fff' }}
              />
              <Button 
                label="Close" 
                onPress={() => setDetailsModalVisible(false)}
                style={{ backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}
                labelStyle={{ color: theme.colors.text }}
              />
            </View>
          </View>
        </View>
      </Modal>
      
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

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  departmentBadge: {
    backgroundColor: '#4285F4',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  tabContent: {
    flex: 1,
    padding: 15,
  },
  sectionTitle: {
    marginBottom: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 16,
    textAlign: 'center',
  },
  errorCard: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  errorText: {
    marginTop: 10,
    textAlign: 'center',
    color: '#F44336',
  },
  emptyCard: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
  },
  emptyText: {
    marginTop: 10,
    textAlign: 'center',
    color: '#757575',
  },
  requestsList: {
    paddingBottom: 20,
  },
  statsContainer: {
    paddingHorizontal: 15,
    paddingBottom: 15,
    marginTop: -20,
    zIndex: 0,
  },
  content: {
    flex: 1,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxHeight: '90%',
    borderRadius: 8,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 5,
  },
  modalBody: {
    padding: 15,
    maxHeight: 500,
  },
  modalFooter: {
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#e0e0e0',
    alignItems: 'flex-end',
    flexDirection: 'row',
  },
  // Detail view styles
  detailRow: {
    marginBottom: 15,
  },
  detailLabel: {
    fontSize: 12,
    color: '#757575',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 4,
    alignSelf: 'flex-start',
  },
  imagesContainer: {
    marginTop: 10,
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  imageWrapper: {
    width: '30%',
    aspectRatio: 1,
    margin: '1.5%',
    borderRadius: 4,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  requestImage: {
    width: '100%',
    height: '100%',
  },
  indexMessageContainer: {
    padding: 8,
    marginBottom: 10,
    backgroundColor: 'rgba(255, 193, 7, 0.1)',
    borderRadius: 4,
    borderLeftWidth: 3,
    borderLeftColor: '#FFC107',
  },
  indexMessageText: {
    color: '#795548',
    fontSize: 12,
    padding: 15,
  },
  formCard: {
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
  },
  formTitle: {
    marginBottom: 20,
    textAlign: 'center',
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    marginBottom: 8,
    fontWeight: '500',
  },
  dropdownContainer: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  dropdownButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderRadius: 8,
  },
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  imagesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginVertical: 10,
  },
  imageContainer: {
    width: 100,
    height: 100,
    borderRadius: 8,
    marginRight: 10,
    marginBottom: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  removeImageButton: {
    position: 'absolute',
    top: 5,
    right: 5,
    backgroundColor: 'rgba(0,0,0,0.5)',
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  addImageButton: {
    width: 100,
    height: 100,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.05)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CCCCCC',
    marginBottom: 10,
  },
  historyContainer: {
    flex: 1,
  },
  historyTitle: {
    marginBottom: 15,
  },
  emptyCard: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  requestsList: {
    paddingBottom: 20,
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
});

export default DepHead;