import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  Image, 
  ScrollView, 
  TextInput, 
  TouchableOpacity, 
  Modal,
  FlatList,
  Platform,
  Animated,
  ActivityIndicator,
  Alert,
  BlurView
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import img from '../../../assets/logo.png';
import { fetchCampusRequestsForAds, submitTenderInterest } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';

const AdvertisementsScreen = () => {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  // For backward compatibility, also define user as currentUser
  const user = currentUser;
  const [searchText, setSearchText] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [advertisements, setAdvertisements] = useState([]);
  const [showInterestModal, setShowInterestModal] = useState(false);
  const [selectedAd, setSelectedAd] = useState(null);
  const [interestData, setInterestData] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    taxId: '',
    licenseNumber: '',
    yearsInBusiness: '',
    previousExperience: '',
    proposedPrice: '',
    estimatedDeliveryTime: '',
    message: ''
  });
  const [submitting, setSubmitting] = useState(false);
  
  // Toast notification state
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // success or error
  const [toastOpacity] = useState(new Animated.Value(0));
  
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
  
  // Filter states
  const [dateRange, setDateRange] = useState({ start: null, end: null });
  const [showStartDatePicker, setShowStartDatePicker] = useState(false);
  const [showEndDatePicker, setShowEndDatePicker] = useState(false);
  const [amountRange, setAmountRange] = useState({ min: '', max: '' });
  const [selectedCategories, setSelectedCategories] = useState([]);
  
  // Animation value for filter button
  const animatedValue = useState(new Animated.Value(1))[0];
  
  // Categories for filter
  const categories = [
    'Tenders', 
    'Events', 
    'Announcements', 
    'Promotions', 
    'News'
  ];

  // Fetch campus requests for advertisements
  useEffect(() => {
    const fetchAdvertisements = async () => {
      setLoading(true);
      try {
        const result = await fetchCampusRequestsForAds();
        if (result.success) {
          setAdvertisements(result.requests);
        } else {
          console.error('Failed to fetch advertisements:', result.message);
          Alert.alert('Error', 'Failed to load advertisements');
        }
      } catch (error) {
        console.error('Error fetching advertisements:', error);
        Alert.alert('Error', 'An unexpected error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchAdvertisements();
  }, []);

  // Apply filters to the advertisements
  const filteredAdvertisements = advertisements.filter(ad => {
    // Text search filter
    const textMatch = ad.title.toLowerCase().includes(searchText.toLowerCase()) || 
                     ad.description.toLowerCase().includes(searchText.toLowerCase());
    
    // Date range filter
    const adDate = new Date(ad.date);
    const dateMatch = (dateRange.start ? adDate >= dateRange.start : true) && 
                     (dateRange.end ? adDate <= dateRange.end : true);
    
    // Amount range filter
    const minAmountMatch = amountRange.min ? ad.amount >= parseFloat(amountRange.min) : true;
    const maxAmountMatch = amountRange.max ? ad.amount <= parseFloat(amountRange.max) : true;
    
    // Category filter
    const categoryMatch = selectedCategories.length === 0 || selectedCategories.includes(ad.category);
    
    return textMatch && dateMatch && minAmountMatch && maxAmountMatch && categoryMatch;
  });

  // Handle date picker changes
  const onChangeStartDate = (event, selectedDate) => {
    const currentDate = selectedDate || dateRange.start;
    setShowStartDatePicker(Platform.OS === 'ios');
    setDateRange(prev => ({ ...prev, start: currentDate }));
    
    // Add filter chip for start date
    if (selectedDate && !activeFilters.some(f => f.type === 'startDate')) {
      addFilterChip('startDate', `From: ${selectedDate.toLocaleDateString()}`);
    } else if (selectedDate) {
      updateFilterChip('startDate', `From: ${selectedDate.toLocaleDateString()}`);
    }
  };

  const onChangeEndDate = (event, selectedDate) => {
    const currentDate = selectedDate || dateRange.end;
    setShowEndDatePicker(Platform.OS === 'ios');
    setDateRange(prev => ({ ...prev, end: currentDate }));
    
    // Add filter chip for end date
    if (selectedDate && !activeFilters.some(f => f.type === 'endDate')) {
      addFilterChip('endDate', `To: ${selectedDate.toLocaleDateString()}`);
    } else if (selectedDate) {
      updateFilterChip('endDate', `To: ${selectedDate.toLocaleDateString()}`);
    }
  };

  // Handle category selection
  const toggleCategory = (category) => {
    setSelectedCategories(prev => {
      if (prev.includes(category)) {
        // Remove the category
        const newCategories = prev.filter(c => c !== category);
        
        // Remove the filter chip
        removeFilterChip('category-' + category);
        
        return newCategories;
      } else {
        // Add the category
        const newCategories = [...prev, category];
        
        // Add filter chip for category
        addFilterChip('category-' + category, category);
        
        return newCategories;
      }
    });
  };

  // Handle amount range changes
  const handleMinAmountChange = (value) => {
    setAmountRange(prev => ({ ...prev, min: value }));
    
    if (value && !activeFilters.some(f => f.type === 'minAmount')) {
      addFilterChip('minAmount', `Min: ETB ${value}`);
    } else if (value) {
      updateFilterChip('minAmount', `Min: ETB ${value}`);
    } else {
      removeFilterChip('minAmount');
    }
  };

  const handleMaxAmountChange = (value) => {
    setAmountRange(prev => ({ ...prev, max: value }));
    
    if (value && !activeFilters.some(f => f.type === 'maxAmount')) {
      addFilterChip('maxAmount', `Max: ETB ${value}`);
    } else if (value) {
      updateFilterChip('maxAmount', `Max: ETB ${value}`);
    } else {
      removeFilterChip('maxAmount');
    }
  };

  // Filter chip management
  const addFilterChip = (type, label) => {
    setActiveFilters(prev => [...prev, { type, label }]);
  };

  const updateFilterChip = (type, label) => {
    setActiveFilters(prev => 
      prev.map(filter => filter.type === type ? { ...filter, label } : filter)
    );
  };

  const removeFilterChip = (type) => {
    setActiveFilters(prev => prev.filter(filter => filter.type !== type));
    
    // Reset the corresponding filter
    if (type === 'startDate') {
      setDateRange(prev => ({ ...prev, start: null }));
    } else if (type === 'endDate') {
      setDateRange(prev => ({ ...prev, end: null }));
    } else if (type === 'minAmount') {
      setAmountRange(prev => ({ ...prev, min: '' }));
    } else if (type === 'maxAmount') {
      setAmountRange(prev => ({ ...prev, max: '' }));
    } else if (type.startsWith('category-')) {
      const category = type.replace('category-', '');
      setSelectedCategories(prev => prev.filter(c => c !== category));
    }
  };

  // Clear all filters
  const clearAllFilters = () => {
    setSearchText('');
    setDateRange({ start: null, end: null });
    setAmountRange({ min: '', max: '' });
    setSelectedCategories([]);
    setActiveFilters([]);
  };

  // Apply filter animation
  useEffect(() => {
    const hasFilters = activeFilters.length > 0;
    
    Animated.timing(animatedValue, {
      toValue: hasFilters ? 1.1 : 1,
      duration: 300,
      useNativeDriver: true
    }).start();
  }, [activeFilters.length]);

  // Handle interest submission
  const handleSubmitInterest = async () => {
    if (!selectedAd) return;
    
    // Validate form
    if (!interestData.name || !interestData.email || !interestData.phone) {
      Alert.alert('Missing Information', 'Please fill in all required fields (name, email, and phone number)');
      return;
    }
    
    // Show submission in progress
    setSubmitting(true);
    console.log('📝 Starting submission process for advertisement interest', { adId: selectedAd.id });
    
    // Display submission status in the modal
    const submissionStatusElement = document.getElementById('submission-status');
    if (submissionStatusElement) {
      submissionStatusElement.textContent = 'Submitting your interest...';
    }
    
    try {
      // Prepare data for submission
      // Log the user object to debug
      console.log('👤 Current user data:', currentUser);
      
      const supplierData = {
        ...interestData,
        // Use the user's id (document ID) as the supplierId
        supplierId: currentUser?.id || 'anonymous',
        supplierName: currentUser?.username || interestData.name,
        submittedAt: new Date().toISOString()
      };
      
      // Additional debugging
      console.log('📝 Supplier ID being used:', supplierData.supplierId);
      
      console.log('📤 Sending interest data to server', { 
        adTitle: selectedAd.title,
        supplierName: supplierData.supplierName,
        supplierId: supplierData.supplierId 
      });
      
      // Submit the interest form
      const result = await submitTenderInterest(selectedAd.id, supplierData);
      console.log('📬 Received response from server', { success: result.success, message: result.message });
      
      if (result.success) {
        // Success case
        console.log('✅ Interest submission successful', { applicationId: result.applicationId });
        
        // Show success toast notification
        displayToast(true, 'Your interest has been submitted successfully!');
        
        // Close modal and reset form
        setShowInterestModal(false);
        setInterestData({
          name: '',
          email: '',
          phone: '',
          companyName: '',
          taxId: '',
          licenseNumber: '',
          yearsInBusiness: '',
          previousExperience: '',
          proposedPrice: '',
          estimatedDeliveryTime: '',
          message: ''
        });
        setSelectedAd(null);
      } else {
        // Handle different error cases
        console.warn('❌ Interest submission failed', { reason: result.message });
        
        // Check for duplicate submission
        if (result.isDuplicate) {
          console.log('⚠️ Duplicate submission detected');
          displayToast(false, 'You have already submitted interest for this advertisement.');
          setShowInterestModal(false);
          return;
        }
        
        // Check for specific non-active supplier message
        if (result.message && result.message.includes('Only active suppliers can submit interest')) {
          Alert.alert(
            '⚠️ Submission Blocked',
            `${result.message}\n\nYour supplier account must be in 'Active' status to submit interest in advertisements.\n\nWould you like to go to the Contact/About page for assistance with your account status?`,
            [
              {
                text: 'Not Now',
                style: 'cancel',
                onPress: () => {
                  console.log('User declined to visit Contact page');
                  setShowInterestModal(false); // Close modal on cancel
                }
              },
              {
                text: 'Contact Support',
                onPress: () => {
                  // TODO: Implement navigation to the actual Contact/About screen
                  // Example: navigation.navigate('ContactScreen');
                  console.log('User chose to navigate to Contact/About page');
                  setShowInterestModal(false); // Close current modal
                  
                  // Placeholder for navigation - replace with your app's navigation logic
                  Alert.alert(
                    'Support Information', 
                    'Please contact our support team at support@woldiachurch.org or visit the About page in the app menu for assistance with your supplier account status.'
                  );
                }
              }
            ],
            { cancelable: false }
          );
        } else if (result.message && result.message.includes('Supplier not found')) {
          // Handle case where supplier account doesn't exist
          Alert.alert(
            '❌ Account Error',
            'Your supplier account could not be found. Please ensure you are logged in with a valid supplier account.',
            [{ text: 'OK', onPress: () => setShowInterestModal(false) }]
          );
        } else {
          // Generic error case
          Alert.alert(
            '❌ Submission Failed', 
            `${result.message || 'Failed to submit interest. Please try again later.'}\n\nIf this problem persists, please contact support.`,
            [{ text: 'OK', onPress: () => console.log('Error alert closed') }]
          );
        }
      }
    } catch (error) {
      // Handle unexpected errors
      console.error('❌ Unexpected error during submission:', error);
      Alert.alert(
        '❌ System Error',
        'An unexpected error occurred while processing your submission. Please try again later or contact support if the problem persists.',
        [{ text: 'OK', onPress: () => console.log('Error alert closed') }]
      );
    } finally {
      // Always reset the submitting state
      setSubmitting(false);
      console.log('🏁 Submission process completed');
    }
  };
  
  // Handle opening interest modal
  const handleOpenInterestModal = (ad) => {
    if (ad.status !== 'approved') {
      Alert.alert('Notice', 'This advertisement is not yet approved for applications.');
      return;
    }
    
    // Check if user is logged in
    if (!currentUser || !currentUser.id) {
      console.log('❌ User not logged in or missing ID');
      Alert.alert(
        '⚠️ Authentication Required',
        'You must be logged in to submit interest in advertisements.',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Login', 
            onPress: () => {
              // TODO: Navigate to login screen
              // Example: navigation.navigate('Login', { returnTo: 'Advertisements' });
              console.log('User should be redirected to login screen');
              Alert.alert('Login Required', 'Please log in to continue.');
            } 
          }
        ]
      );
      return;
    }
    
    // Log complete user information for debugging
    console.log('👤 User attempting to open interest modal:', JSON.stringify(currentUser, null, 2));
    
    // Removed strict role check - allow any logged in user to submit interest
    
    setSelectedAd(ad);
    setShowInterestModal(true);
    
    // Pre-fill form with user data
    setInterestData(prev => ({
      ...prev,
      name: currentUser.username || '',
      email: currentUser.email || '',
      // Add a debug field to help track submission source
      _debug: `Submitted by user ID: ${currentUser.id}`
    }));
  };
  
  // Render advertisement card
  const renderAdvertisementCard = ({ item }) => {
    const isApproved = item.status === 'approved';
    
    return (
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        {/* Status indicator */}
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
        
        {/* Blurred overlay for non-approved items */}
        <View style={styles.cardImageContainer}>
          <Image 
            source={{ uri: item.imageUrl }} 
            style={styles.cardImage} 
            defaultSource={require('../../../assets/logo.png')}
          />
          {!isApproved && (
            <View style={styles.blurOverlay}>
              <Text style={styles.pendingText}>Under Review</Text>
            </View>
          )}
        </View>
        
        <View style={styles.cardContent}>
          <View style={styles.cardHeader}>
            <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{item.title}</Text>
            <View style={[styles.categoryBadge, { backgroundColor: getCategoryColor(item.category) }]}>
              <Text style={styles.categoryText}>{item.category}</Text>
            </View>
          </View>
          
          <View style={styles.cardDetails}>
            <View style={styles.detailItem}>
              <Ionicons name="calendar-outline" size={16} color={theme.colors.primary} />
              <Text style={[styles.cardDetail, { color: theme.colors.text }]}>{formatDate(item.date)}</Text>
            </View>
            <View style={styles.detailItem}>
              <Ionicons name="cash-outline" size={16} color={theme.colors.primary} />
              <Text style={[styles.cardDetail, { color: theme.colors.text }]}>ETB {item.amount.toLocaleString()}</Text>
            </View>
            {item.department && (
              <View style={styles.detailItem}>
                <Ionicons name="business-outline" size={16} color={theme.colors.primary} />
                <Text style={[styles.cardDetail, { color: theme.colors.text }]}>{item.department}</Text>
              </View>
            )}
            {item.quantity && (
              <View style={styles.detailItem}>
                <Ionicons name="cube-outline" size={16} color={theme.colors.primary} />
                <Text style={[styles.cardDetail, { color: theme.colors.text }]}>Qty: {item.quantity}</Text>
              </View>
            )}
          </View>
          
          <Text style={[styles.cardDescription, { color: theme.colors.text }]}>{item.description}</Text>
          
          <TouchableOpacity 
            style={[
              styles.viewMoreButton, 
              { 
                backgroundColor: isApproved ? theme.colors.primary : '#aaaaaa',
                opacity: isApproved ? 1 : 0.7
              }
            ]}
            onPress={() => handleOpenInterestModal(item)}
            disabled={!isApproved}
          >
            <Text style={styles.viewMoreText}>
              {isApproved ? 'Submit Interest' : 'Pending Approval'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Helper function to get category color
  const getCategoryColor = (category) => {
    switch(category) {
      case 'Tenders': return '#4CAF50';
      case 'Events': return '#2196F3';
      case 'Announcements': return '#FF9800';
      case 'Promotions': return '#9C27B0';
      case 'News': return '#F44336';
      default: return '#757575';
    }
  };

  // Helper function to get status color
  const getStatusColor = (status) => {
    switch(status) {
      case 'approved': return '#4CAF50'; // Green for approved
      case 'rejected': return '#F44336'; // Red for rejected
      case 'pending': return '#FF9800'; // Orange for pending
      default: return '#757575'; // Grey for other statuses
    }
  };

  // Helper function to format date
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Search and Filter Bar */}
      <View style={[styles.searchFilterBar, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={20} color={theme.colors.textSecondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.colors.text }]}
            placeholder="Search advertisements..."
            placeholderTextColor={theme.colors.textSecondary}
            value={searchText}
            onChangeText={setSearchText}
          />
          {searchText.length > 0 && (
            <TouchableOpacity onPress={() => setSearchText('')}>
              <Ionicons name="close-circle" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        
        <Animated.View style={{ transform: [{ scale: animatedValue }] }}>
          <TouchableOpacity 
            style={[styles.filterButton, { backgroundColor: activeFilters.length > 0 ? theme.colors.primary : theme.colors.surface }]}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons 
              name="filter" 
              size={20} 
              color={activeFilters.length > 0 ? '#FFFFFF' : theme.colors.primary} 
            />
          </TouchableOpacity>
        </Animated.View>
      </View>
      
      {/* Active Filters */}
      {activeFilters.length > 0 && (
        <View style={styles.activeFiltersContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersScrollContent}
          >
            {activeFilters.map((filter, index) => (
              <View key={index} style={[styles.filterChip, { backgroundColor: theme.colors.primary + '20' }]}>
                <Text style={[styles.filterChipText, { color: theme.colors.primary }]}>{filter.label}</Text>
                <TouchableOpacity onPress={() => removeFilterChip(filter.type)}>
                  <Ionicons name="close-circle" size={18} color={theme.colors.primary} />
                </TouchableOpacity>
              </View>
            ))}
            
            <TouchableOpacity 
              style={[styles.clearAllButton, { borderColor: theme.colors.primary }]}
              onPress={clearAllFilters}
            >
              <Text style={[styles.clearAllText, { color: theme.colors.primary }]}>Clear All</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
      
      {/* Loading Indicator */}
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={[styles.loadingText, { color: theme.colors.text }]}>
            Loading advertisements...
          </Text>
        </View>
      ) : (
        /* Advertisement List */
        <FlatList
          data={filteredAdvertisements}
          renderItem={renderAdvertisementCard}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="alert-circle-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                {searchText || activeFilters.length > 0 
                  ? 'No advertisements match your search criteria'
                  : 'No advertisements available'}
              </Text>
            </View>
          }
        />
      )}
      
      {/* Filter Modal */}
      <Modal
        visible={showFilterModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilterModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Filter Advertisements</Text>
              <TouchableOpacity onPress={() => setShowFilterModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalContent}>
              {/* Date Range Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: theme.colors.text }]}>Date Range</Text>
                
                <View style={styles.dateRangeContainer}>
                  <TouchableOpacity 
                    style={[styles.datePickerButton, { borderColor: theme.colors.border }]}
                    onPress={() => setShowStartDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
                    <Text style={[styles.datePickerText, { color: theme.colors.text }]}>
                      {dateRange.start ? formatDate(dateRange.start) : 'Start Date'}
                    </Text>
                  </TouchableOpacity>
                  
                  <Text style={[styles.dateRangeSeparator, { color: theme.colors.textSecondary }]}>to</Text>
                  
                  <TouchableOpacity 
                    style={[styles.datePickerButton, { borderColor: theme.colors.border }]}
                    onPress={() => setShowEndDatePicker(true)}
                  >
                    <Ionicons name="calendar-outline" size={20} color={theme.colors.primary} />
                    <Text style={[styles.datePickerText, { color: theme.colors.text }]}>
                      {dateRange.end ? formatDate(dateRange.end) : 'End Date'}
                    </Text>
                  </TouchableOpacity>
                </View>
                
                {showStartDatePicker && (
                  <DateTimePicker
                    value={dateRange.start || new Date()}
                    mode="date"
                    display="default"
                    onChange={onChangeStartDate}
                  />
                )}
                
                {showEndDatePicker && (
                  <DateTimePicker
                    value={dateRange.end || new Date()}
                    mode="date"
                    display="default"
                    onChange={onChangeEndDate}
                  />
                )}
              </View>
              
              {/* Amount Range Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: theme.colors.text }]}>Budget Amount (ETB)</Text>
                
                <View style={styles.amountRangeContainer}>
                  <View style={[styles.amountInputContainer, { borderColor: theme.colors.border }]}>
                    <Text style={[styles.amountInputLabel, { color: theme.colors.textSecondary }]}>Min</Text>
                    <TextInput
                      style={[styles.amountInput, { color: theme.colors.text }]}
                      placeholder="0"
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      value={amountRange.min}
                      onChangeText={handleMinAmountChange}
                    />
                  </View>
                  
                  <Text style={[styles.amountRangeSeparator, { color: theme.colors.textSecondary }]}>-</Text>
                  
                  <View style={[styles.amountInputContainer, { borderColor: theme.colors.border }]}>
                    <Text style={[styles.amountInputLabel, { color: theme.colors.textSecondary }]}>Max</Text>
                    <TextInput
                      style={[styles.amountInput, { color: theme.colors.text }]}
                      placeholder="Any"
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      value={amountRange.max}
                      onChangeText={handleMaxAmountChange}
                    />
                  </View>
                </View>
              </View>
              
              {/* Category Filter */}
              <View style={styles.filterSection}>
                <Text style={[styles.filterSectionTitle, { color: theme.colors.text }]}>Categories</Text>
                
                <View style={styles.categoriesContainer}>
                  {categories.map((category, index) => (
                    <TouchableOpacity 
                      key={index}
                      style={[
                        styles.categoryChip, 
                        { 
                          backgroundColor: selectedCategories.includes(category) 
                            ? getCategoryColor(category) 
                            : theme.colors.surface,
                          borderColor: getCategoryColor(category)
                        }
                      ]}
                      onPress={() => toggleCategory(category)}
                    >
                      <Text 
                        style={[
                          styles.categoryChipText, 
                          { 
                            color: selectedCategories.includes(category) 
                              ? '#FFFFFF' 
                              : getCategoryColor(category) 
                          }
                        ]}
                      >
                        {category}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.clearFiltersButton, { borderColor: theme.colors.primary }]}
                onPress={() => {
                  clearAllFilters();
                  setShowFilterModal(false);
                }}
              >
                <Text style={[styles.clearFiltersText, { color: theme.colors.primary }]}>Clear All</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.applyFiltersButton, { backgroundColor: theme.colors.primary }]}
                onPress={() => setShowFilterModal(false)}
              >
                <Text style={styles.applyFiltersText}>Apply Filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      
      {/* Interest Submission Modal */}
      <Modal
        visible={showInterestModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowInterestModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Submit Interest</Text>
              <TouchableOpacity onPress={() => setShowInterestModal(false)} disabled={submitting}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalContent}>
              {selectedAd && (
                <View style={styles.selectedAdContainer}>
                  <Text style={[styles.selectedAdTitle, { color: theme.colors.text }]}>
                    {selectedAd.title}
                  </Text>
                  <Text style={[styles.selectedAdDetail, { color: theme.colors.textSecondary }]}>
                    Department: {selectedAd.department}
                  </Text>
                  <Text style={[styles.selectedAdDetail, { color: theme.colors.textSecondary }]}>
                    Budget: ETB {selectedAd.amount.toLocaleString()}
                  </Text>
                  <Text style={[styles.selectedAdDetail, { color: theme.colors.textSecondary }]}>
                    Quantity: {selectedAd.quantity}
                  </Text>
                </View>
              )}
              
              <View style={styles.formContainer}>
                {/* Section: Contact Information */}
                <View style={styles.formSection}>
                  <Text style={[styles.formSectionTitle, { color: theme.colors.primary }]}>Contact Information</Text>
                  
                  <View style={styles.formField}>
                    <Text style={[styles.formLabel, { color: theme.colors.text }]}>Full Name *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                      placeholder="Your full name"
                      placeholderTextColor={theme.colors.textSecondary}
                      value={interestData.name}
                      onChangeText={(text) => setInterestData(prev => ({ ...prev, name: text }))}
                      editable={!submitting}
                    />
                  </View>
                  
                  <View style={styles.formRow}>
                    <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Email *</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="Your email address"
                        placeholderTextColor={theme.colors.textSecondary}
                        keyboardType="email-address"
                        value={interestData.email}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, email: text }))}
                        editable={!submitting}
                      />
                    </View>
                    
                    <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Phone *</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="Your phone number"
                        placeholderTextColor={theme.colors.textSecondary}
                        keyboardType="phone-pad"
                        value={interestData.phone}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, phone: text }))}
                        editable={!submitting}
                      />
                    </View>
                  </View>
                </View>
                
                {/* Section: Company Information */}
                <View style={styles.formSection}>
                  <Text style={[styles.formSectionTitle, { color: theme.colors.primary }]}>Company Information</Text>
                  
                  <View style={styles.formField}>
                    <Text style={[styles.formLabel, { color: theme.colors.text }]}>Company Name *</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                      placeholder="Your company or business name"
                      placeholderTextColor={theme.colors.textSecondary}
                      value={interestData.companyName}
                      onChangeText={(text) => setInterestData(prev => ({ ...prev, companyName: text }))}
                      editable={!submitting}
                    />
                  </View>
                  
                  <View style={styles.formRow}>
                    <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Tax ID / TIN</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="Company tax ID number"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={interestData.taxId}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, taxId: text }))}
                        editable={!submitting}
                      />
                    </View>
                    
                    <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Business License #</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="License number"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={interestData.licenseNumber}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, licenseNumber: text }))}
                        editable={!submitting}
                      />
                    </View>
                  </View>
                  
                  <View style={styles.formField}>
                    <Text style={[styles.formLabel, { color: theme.colors.text }]}>Years in Business</Text>
                    <TextInput
                      style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                      placeholder="How long has your company been operating?"
                      placeholderTextColor={theme.colors.textSecondary}
                      keyboardType="numeric"
                      value={interestData.yearsInBusiness}
                      onChangeText={(text) => setInterestData(prev => ({ ...prev, yearsInBusiness: text }))}
                      editable={!submitting}
                    />
                  </View>
                </View>
                
                {/* Section: Proposal Details */}
                <View style={styles.formSection}>
                  <Text style={[styles.formSectionTitle, { color: theme.colors.primary }]}>Proposal Details</Text>
                  
                  <View style={styles.formField}>
                    <Text style={[styles.formLabel, { color: theme.colors.text }]}>Previous Similar Experience</Text>
                    <TextInput
                      style={[styles.formTextArea, { borderColor: theme.colors.border, color: theme.colors.text }]}
                      placeholder="Describe your previous experience with similar projects or contracts"
                      placeholderTextColor={theme.colors.textSecondary}
                      multiline
                      numberOfLines={3}
                      textAlignVertical="top"
                      value={interestData.previousExperience}
                      onChangeText={(text) => setInterestData(prev => ({ ...prev, previousExperience: text }))}
                      editable={!submitting}
                    />
                  </View>
                  
                  <View style={styles.formRow}>
                    <View style={[styles.formField, { flex: 1, marginRight: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Proposed Price (ETB)</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="Your proposed price"
                        placeholderTextColor={theme.colors.textSecondary}
                        keyboardType="numeric"
                        value={interestData.proposedPrice}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, proposedPrice: text }))}
                        editable={!submitting}
                      />
                    </View>
                    
                    <View style={[styles.formField, { flex: 1, marginLeft: 8 }]}>
                      <Text style={[styles.formLabel, { color: theme.colors.text }]}>Estimated Delivery Time</Text>
                      <TextInput
                        style={[styles.formInput, { borderColor: theme.colors.border, color: theme.colors.text }]}
                        placeholder="e.g., 2 weeks, 1 month"
                        placeholderTextColor={theme.colors.textSecondary}
                        value={interestData.estimatedDeliveryTime}
                        onChangeText={(text) => setInterestData(prev => ({ ...prev, estimatedDeliveryTime: text }))}
                        editable={!submitting}
                      />
                    </View>
                  </View>
                  
                  <View style={styles.formField}>
                    <Text style={[styles.formLabel, { color: theme.colors.text }]}>Additional Comments</Text>
                    <TextInput
                      style={[styles.formTextArea, { borderColor: theme.colors.border, color: theme.colors.text }]}
                      placeholder="Any additional information or comments about your interest"
                      placeholderTextColor={theme.colors.textSecondary}
                      multiline
                      numberOfLines={4}
                      textAlignVertical="top"
                      value={interestData.message}
                      onChangeText={(text) => setInterestData(prev => ({ ...prev, message: text }))}
                      editable={!submitting}
                    />
                  </View>
                </View>
              </View>
            </ScrollView>
            
            <View style={styles.modalFooter}>
              <TouchableOpacity 
                style={[styles.cancelButton, { borderColor: theme.colors.primary }]}
                onPress={() => setShowInterestModal(false)}
                disabled={submitting}
              >
                <Text style={[styles.cancelButtonText, { color: theme.colors.primary }]}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[
                  styles.submitButton, 
                  { 
                    backgroundColor: theme.colors.primary,
                    opacity: submitting ? 0.7 : 1
                  }
                ]}
                onPress={handleSubmitInterest}
                disabled={submitting}
              >
                {submitting ? (
                  <View style={styles.submittingContainer}>
                    <ActivityIndicator size="small" color="#FFFFFF" />
                    <Text style={styles.submittingText}>Submitting...</Text>
                  </View>
                ) : (
                  <Text style={styles.submitButtonText}>Submit Interest</Text>
                )}
              </TouchableOpacity>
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
              backgroundColor: toastType === 'success' ? '#4CAF50' : '#F44336',
              opacity: toastOpacity 
            }
          ]}
        >
          <Ionicons 
            name={toastType === 'success' ? 'checkmark-circle' : 'alert-circle'} 
            size={24} 
            color="#FFFFFF" 
          />
          <Text style={{ color: '#FFFFFF', marginLeft: 10, flex: 1, fontWeight: 'bold' }}>
            {toastMessage}
          </Text>
        </Animated.View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchFilterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  searchContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginRight: 10,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 16,
    padding: 8,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  activeFiltersContainer: {
    marginHorizontal: 16,
    marginTop: 8,
  },
  filtersScrollContent: {
    paddingVertical: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
  },
  filterChipText: {
    fontSize: 14,
    marginRight: 4,
  },
  clearAllButton: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearAllText: {
    fontSize: 14,
  },
  listContent: {
    padding: 16,
  },
  // Loading container
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
  },
  // Card styles
  card: {
    borderRadius: 12,
    overflow: 'hidden',
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    position: 'relative', // For absolute positioning of status badge
  },
  statusBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    zIndex: 10,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  cardImageContainer: {
    position: 'relative',
    width: '100%',
    height: 160,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  blurOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  pendingText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FF9800',
    textAlign: 'center',
    padding: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 5,
  },
  cardContent: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
    marginRight: 8,
  },
  categoryBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  categoryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  cardDetails: {
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  cardDetail: {
    fontSize: 14,
    marginLeft: 4,
  },
  cardDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  viewMoreButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 4,
    alignItems: 'center',
  },
  viewMoreText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  submittingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submittingText: {
    color: '#FFFFFF',
    marginLeft: 8,
    fontWeight: 'bold',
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
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyText: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContent: {
    padding: 16,
  },
  filterSection: {
    marginBottom: 24,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  dateRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    borderWidth: 1,
    borderRadius: 4,
    flex: 1,
  },
  datePickerText: {
    marginLeft: 8,
    fontSize: 14,
  },
  dateRangeSeparator: {
    marginHorizontal: 8,
  },
  amountRangeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  amountInputContainer: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 4,
    padding: 8,
  },
  amountInputLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  amountInput: {
    fontSize: 14,
  },
  amountRangeSeparator: {
    marginHorizontal: 8,
  },
  categoriesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryChip: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
    margin: 4,
  },
  categoryChipText: {
    fontSize: 14,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
  },
  clearFiltersButton: {
    borderWidth: 1,
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearFiltersText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  applyFiltersButton: {
    borderRadius: 4,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyFiltersText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
  // Interest submission modal styles
  selectedAdContainer: {
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  selectedAdTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  selectedAdDetail: {
    fontSize: 14,
    marginBottom: 4,
  },
  formContainer: {
    marginTop: 16,
  },
  formSection: {
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    paddingBottom: 16,
  },
  formSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  formField: {
    marginBottom: 16,
  },
  formLabel: {
    fontSize: 14,
    marginBottom: 4,
    fontWeight: 'bold',
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
  },
  formTextArea: {
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 14,
    minHeight: 100,
  },
  cancelButton: {
    borderWidth: 1,
    borderRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  submitButton: {
    borderRadius: 4,
    paddingVertical: 10,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: 'bold',
  },
});

export default AdvertisementsScreen;