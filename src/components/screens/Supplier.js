import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  Animated,
  Clipboard
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../ui/Typography';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Input from '../ui/Input';
import SelectDropdown from '../ui/SelectDropdown';
import {
  db,
  fetchForSupplierItems,
  fetchSupplierBids,
  addSupplierToTenderItem,
  updateSupplierRequestStatus,
  updateCampusRequestStatus,
  getDoc,
  doc as firestoreDoc
} from '../../config/firebase';

const Supplier = () => {
  const { theme } = useTheme();
  const { currentUser, updateCredentials } = useAuth();
  const user = currentUser;
  
  // State for tenders
  const [tenders, setTenders] = useState([]);
  
  // State for bids
  const [myBids, setMyBids] = useState([]);
  
  // Toast notification state
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // success, error, info
  const fadeAnim = useRef(new Animated.Value(0)).current;
  
  // UI state
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedTender, setSelectedTender] = useState(null);
  const [showTenderModal, setShowTenderModal] = useState(false);
  const [showBidModal, setShowBidModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showBidsHistoryModal, setShowBidsHistoryModal] = useState(false);
  const [showCredentialsModal, setShowCredentialsModal] = useState(false);
  const [activeTab, setActiveTab] = useState('tenders'); // New state for tab navigation
  
  // Bid form state
  const [bidAmount, setBidAmount] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [warranty, setWarranty] = useState('');
  const [bidErrors, setBidErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // Credentials form state
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [credentialErrors, setCredentialErrors] = useState({});
  const [isUpdatingCredentials, setIsUpdatingCredentials] = useState(false);
  
  // Profile state
  const [supplierProfile, setSupplierProfile] = useState({
    name: currentUser?.displayName || 'Supplier Company',
    email: currentUser?.email || 'supplier@example.com',
    phone: '+251 91 234 5678',
    address: 'Addis Ababa, Ethiopia',
    rating: 4.5
  });
  
  // Supplier info modal state
  const [showSupplierModal, setShowSupplierModal] = useState(false);
  const [selectedSupplierInfo, setSelectedSupplierInfo] = useState(null);
  const [isLoadingSupplier, setIsLoadingSupplier] = useState(false);

  // Filter options
  const statusOptions = [
    { label: 'All', value: 'All' },
    { label: 'Open', value: 'Open' },
    { label: 'Closed', value: 'Closed' }
  ];
  
  // Fetch tenders from Firestore on component mount
  const fetchTenders = async () => {
    try {
      const result = await fetchForSupplierItems();
      
      if (result.success) {
        // Filter items where status is true
        const activeTenders = result.items.filter(item => item.status === true);
        
        // Format dates if needed
        const formattedTenders = activeTenders.map(item => ({
          id: item.id,
          ...item,
          description: item.itemName,
          openDate: item.createdAt?.toDate?.() ? item.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          closeDate: item.closeDate?.toDate?.() ? item.closeDate.toDate().toISOString().split('T')[0] : new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0],
          status: 'Open'
        }));
        
        setTenders(formattedTenders);
      } else {
        console.error('Error in fetchForSupplierItems result:', result.message);
        showToast('Failed to load tenders. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error fetching tenders:', error);
      showToast('Failed to load tenders. Please try again.', 'error');
    }
  };
  
  // Fetch bids that the current supplier is part of
  const fetchMyBids = async () => {
    if (!user || !user.id) return;
    
    try {
      const result = await fetchSupplierBids(user.id);
      
      if (result.success) {
        // Format the bids data
        const formattedBids = result.items.map(item => ({
          id: item.id,
          ...item,
          description: item.itemName,
          openDate: item.createdAt?.toDate?.() ? item.createdAt.toDate().toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
          closeDate: item.closeDate?.toDate?.() ? item.closeDate.toDate().toISOString().split('T')[0] : new Date(Date.now() + 7*24*60*60*1000).toISOString().split('T')[0],
          status: item.status === true ? 'Open' : 'Closed',
          bidStatus: 'Pending' // Default status, can be updated later if needed
        }));
        
        setMyBids(formattedBids);
      } else {
        console.error('Error in fetchSupplierBids result:', result.message);
        showToast('Failed to load your bids. Please try again.', 'error');
      }
    } catch (error) {
      console.error('Error fetching supplier bids:', error);
      showToast('Failed to load your bids. Please try again.', 'error');
    }
  };

  useEffect(() => {
    fetchTenders();
    fetchMyBids();
  }, [user?.id]);

  // Calculate statistics
  const getStatistics = () => {
    // Calculate open tenders
    const openTenders = tenders.filter(tender => tender.status === 'Open').length;
    
    // Calculate total bids
    const totalBids = myBids.length;
    
    // Calculate successful bids
    const successfulBids = myBids.filter(bid => bid.status === 'Won').length;
    
    // Calculate success rate
    const successRate = totalBids > 0 ? Math.round((successfulBids / totalBids) * 100) : 0;
    
    return {
      openTenders,
      totalBids,
      successfulBids,
      successRate
    };
  };
  
  const stats = getStatistics();
  
  // Filter tenders based on selected status
  const getFilteredTenders = () => {
    if (filterStatus === 'All') {
      return tenders;
    }
    return tenders.filter(tender => tender.status === filterStatus);
  };
  
  const handleTenderPress = (tender) => {
    setSelectedTender(tender);
    setShowTenderModal(true);
  };
  
  // Check if the current user has already bid on this tender
  const hasAlreadyBid = (tenderId) => {
    if (!user || !user.id) return false;
    
    // Check if the tender is in myBids
    return myBids.some(bid => bid.id === tenderId);
  };
  
  const handleSubmitBid = async () => {
    // Validate bid form
    let errors = {};
    if (!bidAmount.trim()) {
      errors.bidAmount = 'Bid amount is required';
    }
    if (!deliveryTime.trim()) {
      errors.deliveryTime = 'Delivery time is required';
    }
    if (!warranty.trim()) {
      errors.warranty = 'Warranty information is required';
    }
    if (Object.keys(errors).length > 0) {
      setBidErrors(errors);
      return;
    }

    if (!user) {
      Alert.alert('Error', 'You must be logged in to submit a bid');
      return;
    }
    
    // Debug user object
    console.log('User object:', user);
    
    if (!user.id) {
      Alert.alert('Error', 'User ID is missing. Please log out and log in again.');
      return;
    }

    try {
      setIsSubmitting(true);
      const bidData = {
        supplierId: user.id,
        supplierName: user.username || 'Anonymous Supplier',
        amount: bidAmount.replace(/,/g, ''),
        deliveryTime,
        warranty,
        submittedAt: new Date().toISOString(),
        tenderId: selectedTender.id,
        tenderDescription: selectedTender.description
      };

      // Check if user has already bid on this tender
      if (hasAlreadyBid(selectedTender.id)) {
        showToast('You have already bid on this tender!', 'info');
        
        // Close modal and reset form
        setShowBidModal(false);
        setSelectedTender(null);
        setBidAmount('');
        setDeliveryTime('');
        setWarranty('');
        setIsSubmitting(false);
        return;
      }

      // Update the tender document in Firestore to add supplier to who_is array
      const result = await addSupplierToTenderItem(selectedTender.id, user.id);
      
      if (result.success) {
        // Show success toast notification instead of Alert
        showToast('Your bid has been submitted successfully!', 'success');
        
        // Close modal and reset form
        setShowBidModal(false);
        setSelectedTender(null);
        setBidAmount('');
        setDeliveryTime('');
        setWarranty('');
        
        // Refresh my bids to show the newly added bid
        fetchMyBids();
      } else {
        throw new Error(result.message || 'Failed to submit bid');
      }
    } catch (error) {
      console.error('Error submitting bid:', error);
      // Show error toast notification instead of Alert
      showToast('There was a problem submitting your bid. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleUpdateCredentials = async () => {
    // Validate credentials form
    let errors = {};
    
    if (!newUsername.trim() && !newPassword.trim()) {
      errors.general = 'You must update either username or password';
    }
    
    if (newPassword.trim() && newPassword.length < 6) {
      errors.newPassword = 'Password must be at least 6 characters';
    }
    
    if (newPassword.trim() && newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setCredentialErrors(errors);
    
    if (Object.keys(errors).length === 0) {
      setIsUpdatingCredentials(true);
      
      try {
        // Only update fields that have been changed
        const usernameToUpdate = newUsername.trim() ? newUsername : null;
        const passwordToUpdate = newPassword.trim() ? newPassword : null;
        
        const result = await updateCredentials(usernameToUpdate, passwordToUpdate);
        
        if (result.success) {
          Alert.alert('Success', 'Your credentials have been updated successfully');
          setShowCredentialsModal(false);
          resetCredentialsForm();
        } else {
          setCredentialErrors({ general: result.message });
        }
      } catch (error) {
        setCredentialErrors({ general: 'An error occurred while updating credentials' });
        console.error('Credential update error:', error);
      } finally {
        setIsUpdatingCredentials(false);
      }
    }
  };
  
  const resetCredentialsForm = () => {
    setNewUsername('');
    setNewPassword('');
    setConfirmPassword('');
    setCredentialErrors({});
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
  
  const handleBidAmountChange = (value) => {
    // Remove commas for processing
    const numericValue = value.replace(/,/g, '');
    setBidAmount(formatCurrency(numericValue));
  };
  
  const handleAcceptRequest = async (item) => {
    try {
      // Update the request status in for_supplier collection
      const result = await updateSupplierRequestStatus(item.id, 'accepted');
      
      if (result.success) {
        // Update the campus request status
        await updateCampusRequestStatus(item.requestId, 'approved');

        // Add current supplier to who_is array for this tender
        if (user && user.id) {
          await addSupplierToTenderItem(item.id, user.id);
        }
        
        // Update local state
        setTenders(prevTenders => 
          prevTenders.map(tender => 
            tender.id === item.id 
              ? { ...tender, status: 'accepted' } 
              : tender
          )
        );
        
        showToast('Request accepted successfully', 'success');
      } else {
        throw new Error(result.message || 'Failed to accept request');
      }
    } catch (error) {
      console.error('Error accepting request:', error);
      showToast('Failed to accept request. Please try again.', 'error');
    }
  };

  const handleDeclineRequest = async (item) => {
    try {
      // Update the request status in for_supplier collection
      const result = await updateSupplierRequestStatus(item.id, 'declined');
      
      if (result.success) {
        // Update the campus request status
        await updateCampusRequestStatus(item.requestId, 'rejected');
        
        // Update local state
        setTenders(prevTenders => 
          prevTenders.map(tender => 
            tender.id === item.id 
              ? { ...tender, status: 'declined' } 
              : tender
          )
        );
        
        showToast('Request declined successfully', 'success');
      } else {
        throw new Error(result.message || 'Failed to decline request');
      }
    } catch (error) {
      console.error('Error declining request:', error);
      showToast('Failed to decline request. Please try again.', 'error');
    }
  };

  // Fetch supplier info by ID
  const fetchSupplierInfo = async (supplierId) => {
    setIsLoadingSupplier(true);
    setSelectedSupplierInfo(null);
    try {
      const supplierDoc = await getDoc(firestoreDoc(db, 'users', supplierId));
      if (supplierDoc.exists()) {
        setSelectedSupplierInfo({ id: supplierDoc.id, ...supplierDoc.data() });
      } else {
        setSelectedSupplierInfo({ error: 'Supplier not found.' });
      }
    } catch (err) {
      setSelectedSupplierInfo({ error: 'Failed to fetch supplier info.' });
    }
    setIsLoadingSupplier(false);
  };

  // Inline component to render supplier info with copy button
  const SupplierInfoInline = ({ supplierId }) => {
    const [info, setInfo] = useState(null);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
      let mounted = true;
      getSupplierInfo(supplierId).then(data => {
        if (mounted) setInfo(data);
      });
      return () => { mounted = false; };
    }, [supplierId]);

    const handleCopy = () => {
      if (supplierId) {
        if (Clipboard && Clipboard.setString) {
          Clipboard.setString(supplierId);
        } else if (navigator && navigator.clipboard) {
          navigator.clipboard.writeText(supplierId);
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1200);
      }
    };

    if (!supplierId) return null;
    if (!info) return (
      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
          Supplier: {supplierId} (loading...)
        </Typography>
        <TouchableOpacity onPress={handleCopy} style={{ marginLeft: 8 }}>
          <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={16} color={theme.colors.primary} />
        </TouchableOpacity>
      </View>
    );
    return (
      <View style={{ marginTop: 2, marginBottom: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
            {info.displayName || info.username || info.id}
          </Typography>
          <TouchableOpacity onPress={handleCopy} style={{ marginLeft: 8 }}>
            <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={16} color={theme.colors.primary} />
          </TouchableOpacity>
          <Typography variant="caption" style={{ color: theme.colors.textSecondary, marginLeft: 6 }}>
            {copied ? "Copied!" : ""}
          </Typography>
        </View>
        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
          Email: {info.email || 'N/A'}
        </Typography>
        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
          Phone: {info.phone || 'N/A'}
        </Typography>
        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
          Address: {info.address || 'N/A'}
        </Typography>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
          <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
            Supplier ID: {supplierId}
          </Typography>
          <TouchableOpacity onPress={handleCopy} style={{ marginLeft: 8 }}>
            <Ionicons name={copied ? "checkmark-circle" : "copy-outline"} size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  // Calculate suppliers statistics
  const getSuppliersStatistics = (supplierIds = []) => {
    const totalSuppliers = supplierIds.length;
    const acceptedSuppliers = supplierIds.filter(id => {
      const tender = tenders.find(t => t.id === id);
      return tender && tender.status === 'accepted';
    }).length;
    const declinedSuppliers = supplierIds.filter(id => {
      const tender = tenders.find(t => t.id === id);
      return tender && tender.status === 'declined';
    }).length;
    const pendingSuppliers = totalSuppliers - acceptedSuppliers - declinedSuppliers;

    return {
      totalSuppliers,
      acceptedSuppliers,
      declinedSuppliers,
      pendingSuppliers
    };
  };

  // Example usage in your tender details/modal or wherever you list suppliers bidding:
  const renderSuppliersBidding = (supplierIds = []) => (
    <View style={{ marginTop: 10 }}>
      <Typography variant="subtitle" style={{ color: theme.colors.text }}>
        Suppliers Bidding ({supplierIds.length}):
      </Typography>
      {supplierIds.length === 0 && (
        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
          No suppliers yet.
        </Typography>
      )}
      {supplierIds.map((sid, idx) => (
        <View key={sid || idx} style={{ marginBottom: 8, marginLeft: 10 }}>
          <SupplierInfoInline supplierId={sid} />
        </View>
      ))}
    </View>
  );

  const handleSubmitBidOld = async () => {
    // Validate bid form
    let errors = {};
    if (!bidAmount.trim()) {
      errors.bidAmount = 'Bid amount is required';
    }
    if (!deliveryTime.trim()) {
      errors.deliveryTime = 'Delivery time is required';
    }
    if (!warranty.trim()) {
      errors.warranty = 'Warranty information is required';
    }
    if (Object.keys(errors).length > 0) {
      setBidErrors(errors);
      return;
    }

    if (!user) {
      Alert.alert('Error', 'You must be logged in to submit a bid');
      return;
    }
    
    // Debug user object
    console.log('User object:', user);
    
    if (!user.id) {
      Alert.alert('Error', 'User ID is missing. Please log out and log in again.');
      return;
    }

    try {
      setIsSubmitting(true);
      const bidData = {
        supplierId: user.id,
        supplierName: user.username || 'Anonymous Supplier',
        amount: bidAmount.replace(/,/g, ''),
        deliveryTime,
        warranty,
        submittedAt: new Date().toISOString(),
        tenderId: selectedTender.id,
        tenderDescription: selectedTender.description
      };

      // Check if user has already bid on this tender
      if (hasAlreadyBid(selectedTender.id)) {
        showToast('You have already bid on this tender!', 'info');
        
        // Close modal and reset form
        setShowBidModal(false);
        setSelectedTender(null);
        setBidAmount('');
        setDeliveryTime('');
        setWarranty('');
        setIsSubmitting(false);
        return;
      }

      // Update the tender document in Firestore to add supplier to who_is array
      const result = await addSupplierToTenderItem(selectedTender.id, user.id);
      
      if (result.success) {
        // Show success toast notification instead of Alert
        showToast('Your bid has been submitted successfully!', 'success');
        
        // Close modal and reset form
        setShowBidModal(false);
        setSelectedTender(null);
        setBidAmount('');
        setDeliveryTime('');
        setWarranty('');
        
        // Refresh my bids to show the newly added bid
        fetchMyBids();
      } else {
        throw new Error(result.message || 'Failed to submit bid');
      }
    } catch (error) {
      console.error('Error submitting bid:', error);
      // Show error toast notification instead of Alert
      showToast('There was a problem submitting your bid. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleUpdateCredentialsOld = async () => {
    // Validate credentials form
    let errors = {};
    
    if (!newUsername.trim() && !newPassword.trim()) {
      errors.general = 'You must update either username or password';
    }
    
    if (newPassword.trim() && newPassword.length < 6) {
      errors.newPassword = 'Password must be at least 6 characters';
    }
    
    if (newPassword.trim() && newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setCredentialErrors(errors);
    
    if (Object.keys(errors).length === 0) {
      setIsUpdatingCredentials(true);
      
      try {
        // Only update fields that have been changed
        const usernameToUpdate = newUsername.trim() ? newUsername : null;
        const passwordToUpdate = newPassword.trim() ? newPassword : null;
        
        const result = await updateCredentials(usernameToUpdate, passwordToUpdate);
        
        if (result.success) {
          Alert.alert('Success', 'Your credentials have been updated successfully');
          setShowCredentialsModal(false);
          resetCredentialsForm();
        } else {
          setCredentialErrors({ general: result.message });
        }
      } catch (error) {
        setCredentialErrors({ general: 'An error occurred while updating credentials' });
        console.error('Credential update error:', error);
      } finally {
        setIsUpdatingCredentials(false);
      }
    }
  };
  
  const resetCredentialsFormOld = () => {
    setNewUsername('');
    setNewPassword('');
    setConfirmPassword('');
    setCredentialErrors({});
  };
  
  const formatCurrencyOld = (value) => {
    if (!value) return '';
    
    // Remove non-numeric characters except decimal point
    const numericValue = value.replace(/[^0-9.]/g, '');
    
    // Format with commas
    const parts = numericValue.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    
    return parts.join('.');
  };
  
  const handleBidAmountChangeOld = (value) => {
    // Remove commas for processing
    const numericValue = value.replace(/,/g, '');
    setBidAmount(formatCurrency(numericValue));
  };
  
  const handleAcceptRequestOld = async (item) => {
    try {
      // Update the request status in for_supplier collection
      const result = await updateSupplierRequestStatus(item.id, 'accepted');
      
      if (result.success) {
        // Update the campus request status
        await updateCampusRequestStatus(item.requestId, 'approved');

        // Add current supplier to who_is array for this tender
        if (user && user.id) {
          await addSupplierToTenderItem(item.id, user.id);
        }
        
        // Update local state
        setTenders(prevTenders => 
          prevTenders.map(tender => 
            tender.id === item.id 
              ? { ...tender, status: 'accepted' } 
              : tender
          )
        );
        
        showToast('Request accepted successfully', 'success');
      } else {
        throw new Error(result.message || 'Failed to accept request');
      }
    } catch (error) {
      console.error('Error accepting request:', error);
      showToast('Failed to accept request. Please try again.', 'error');
    }
  };

  const handleDeclineRequestOld = async (item) => {
    try {
      // Update the request status in for_supplier collection
      const result = await updateSupplierRequestStatus(item.id, 'declined');
      
      if (result.success) {
        // Update the campus request status
        await updateCampusRequestStatus(item.requestId, 'rejected');
        
        // Update local state
        setTenders(prevTenders => 
          prevTenders.map(tender => 
            tender.id === item.id 
              ? { ...tender, status: 'declined' } 
              : tender
          )
        );
        
        showToast('Request declined successfully', 'success');
      } else {
        throw new Error(result.message || 'Failed to decline request');
      }
    } catch (error) {
      console.error('Error declining request:', error);
      showToast('Failed to decline request. Please try again.', 'error');
    }
  };

  // Fetch supplier info by ID
  const fetchSupplierInfoOld = async (supplierId) => {
    setIsLoadingSupplier(true);
    setSelectedSupplierInfo(null);
    try {
      const supplierDoc = await getDoc(firestoreDoc(db, 'users', supplierId));
      if (supplierDoc.exists()) {
        setSelectedSupplierInfo({ id: supplierDoc.id, ...supplierDoc.data() });
      } else {
        setSelectedSupplierInfo({ error: 'Supplier not found.' });
      }
    } catch (err) {
      setSelectedSupplierInfo({ error: 'Failed to fetch supplier info.' });
    }
    setIsLoadingSupplier(false);
  };

  const renderTenderItem = ({ item }) => {
    const isNew = new Date(item.openDate) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const daysLeft = Math.max(0, Math.ceil((new Date(item.closeDate) - new Date()) / (1000 * 60 * 60 * 24)));
    const isUrgent = daysLeft <= 3 && item.status === 'Open';
    
    return (
      <Card style={[styles.tenderItemCard, { backgroundColor: theme.colors.surface }]}>
        {/* Status Badge */}
        <View 
          style={[
            styles.tenderStatusBadge, 
            { 
              backgroundColor: 
                item.status === 'accepted' ? theme.colors.success :
                item.status === 'declined' ? theme.colors.error :
                item.status === 'Open' ? theme.colors.primary : 
                theme.colors.textSecondary 
            }
          ]}
        >
          <Typography variant="caption" style={{ color: '#FFFFFF', fontWeight: 'bold' }}>
            {item.status}
          </Typography>
        </View>

        <View style={styles.tenderContent}>
          <Typography variant="h3" style={{ color: theme.colors.text, marginBottom: 10 }}>
            {item.itemName}
          </Typography>

          <View style={styles.detailRow}>
            <Ionicons name="cube-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Quantity Needed: {item.quantityNeeded}
            </Typography>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Department: {item.department}
            </Typography>
          </View>

          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Request Date: {new Date(item.requestDate).toLocaleDateString()}
            </Typography>
          </View>

          {/* Action Buttons */}
          {item.status === 'Open' && (
            <View style={styles.actionButtons}>
              <Button
                variant="primary"
                style={[styles.actionButton, { backgroundColor: theme.colors.success }]}
                onPress={() => handleAcceptRequest(item)}
              >
                <View style={styles.buttonContent}>
                  <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
                  <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                    Accept
                  </Typography>
                </View>
              </Button>

              <Button
                variant="primary"
                style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
                onPress={() => handleDeclineRequest(item)}
              >
                <View style={styles.buttonContent}>
                  <Ionicons name="close-circle" size={20} color="#FFFFFF" />
                  <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                    Decline
                  </Typography>
                </View>
              </Button>
            </View>
          )}
        </View>
      </Card>
    );
  };
  
  const renderEmptyTenders = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="document-outline" size={48} color={theme.colors.textSecondary} />
      <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10 }}>
        No tenders found
      </Typography>
    </View>
  );
  
  const renderBidItem = ({ item }) => {
    // Calculate days left until closing date if available
    const today = new Date();
    const closeDate = item.closeDate ? new Date(item.closeDate) : new Date(today.getTime() + 7*24*60*60*1000);
    const daysLeft = Math.ceil((closeDate - today) / (1000 * 60 * 60 * 24));
    const isUrgent = daysLeft <= 2;
    
    return (
      <View style={[styles.bidItem, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.bidHeader}>
          <Typography variant="subtitle" style={{ flex: 1 }}>
            {item.description || item.itemName || 'Tender Item'}
          </Typography>
          <View
            style={[
              styles.statusBadge, 
              { 
                backgroundColor: item.status === 'Open' 
                  ? theme.colors.success
                  : theme.colors.textSecondary 
              }
            ]}
          >
            <Typography variant="caption" style={{ color: '#FFFFFF' }}>
              {item.status}
            </Typography>
          </View>
        </View>
        
        <View style={styles.bidDetails}>
          <View style={styles.bidDetailRow}>
            <Ionicons name="cube-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Quantity: {item.quantity || 'N/A'}
            </Typography>
          </View>
          
          <View style={styles.bidDetailRow}>
            <Ionicons name="business-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Department: {item.department || 'N/A'}
            </Typography>
          </View>
          
          <View style={styles.bidDetailRow}>
            <Ionicons name="calendar-outline" size={16} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
              Bid Date: {item.openDate || new Date().toISOString().split('T')[0]}
            </Typography>
          </View>
          
          <View style={styles.bidDetailRow}>
            <Ionicons 
              name="time-outline" 
              size={16} 
              color={isUrgent ? theme.colors.error : theme.colors.textSecondary} 
            />
            <Typography 
              variant="body" 
              style={{ 
                marginLeft: 5, 
                color: isUrgent ? theme.colors.error : theme.colors.text,
                fontWeight: isUrgent ? 'bold' : 'normal'
              }}
            >
              {item.status === 'Open' 
                ? daysLeft > 0 
                  ? `Closes in ${daysLeft} day${daysLeft > 1 ? 's' : ''}` 
                  : 'Closes today!'
                : `Closed: ${item.closeDate}`
              }
            </Typography>
          </View>
        </View>
        
        <View style={styles.bidStatus}>
          <Ionicons name="checkmark-circle" size={20} color={theme.colors.success} />
          <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.success, fontWeight: 'bold' }}>
            You are bidding on this tender
          </Typography>
        </View>
      </View>
    );
  };
  
  // Function to show toast notification
  const showToast = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setToastVisible(true);
    
    // Animate toast in
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true
    }).start();
    
    // Auto hide after 3 seconds
    setTimeout(() => {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      }).start(() => {
        setToastVisible(false);
      });
    }, 3000);
  };
  
  // Custom Toast component
  const Toast = ({ visible, message, type }) => {
    if (!visible) return null;
    
    // Determine background color based on type
    const backgroundColor = 
      type === 'success' ? '#4CAF50' : 
      type === 'error' ? '#F44336' : 
      '#2196F3'; // info
    
    return (
      <Animated.View 
        style={[
          styles.toast,
          { backgroundColor, opacity: fadeAnim },
          { transform: [{ translateY: fadeAnim.interpolate({
            inputRange: [0, 1],
            outputRange: [20, 0]
          })}]}
        ]}
      >
        <Text style={styles.toastText}>{message}</Text>
        <TouchableOpacity 
          onPress={() => {
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 300,
              useNativeDriver: true
            }).start(() => setToastVisible(false));
          }}
          style={styles.toastDismiss}
        >
          <Text style={styles.toastDismissText}>Dismiss</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };
  
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.backgroundLight }]}>
      {/* Enhanced Header Section */}
      <View style={[styles.header, { backgroundColor: theme.colors.primary }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerLeft}>
            <Typography variant="h1" style={{ color: '#FFFFFF', marginBottom: 5 }}>
          Supplier Dashboard
        </Typography>
            <Typography variant="body" style={{ color: 'rgba(255, 255, 255, 0.8)' }}>
              Welcome back, {supplierProfile.name}
            </Typography>
          </View>
          <View style={styles.headerRight}>
          <TouchableOpacity 
              style={styles.profileButton}
            onPress={() => setShowProfileModal(true)}
          >
              <View style={styles.avatarContainer}>
                <Text style={styles.avatarText}>
                  {supplierProfile.name.charAt(0).toUpperCase()}
                </Text>
              </View>
          </TouchableOpacity>
          </View>
        </View>
      </View>
      
      {/* Statistics Dashboard */}
      <View style={styles.statsContainer}>
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.statIconContainer, { backgroundColor: 'rgba(66, 133, 244, 0.15)' }]}>
              <Ionicons name="document-text" size={24} color="#4285F4" />
            </View>
            <View style={styles.statContent}>
              <Typography variant="h2" style={{ color: theme.colors.text, marginBottom: 4 }}>
                {stats.openTenders}
              </Typography>
              <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                Open Tenders
              </Typography>
            </View>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.statIconContainer, { backgroundColor: 'rgba(15, 157, 88, 0.15)' }]}>
              <Ionicons name="checkmark-circle" size={24} color="#0F9D58" />
            </View>
            <View style={styles.statContent}>
              <Typography variant="h2" style={{ color: theme.colors.text, marginBottom: 4 }}>
                {stats.totalBids}
              </Typography>
              <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                Total Bids
              </Typography>
            </View>
          </View>
        </View>
        
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.statIconContainer, { backgroundColor: 'rgba(244, 180, 0, 0.15)' }]}>
              <Ionicons name="trophy" size={24} color="#F4B400" />
            </View>
            <View style={styles.statContent}>
              <Typography variant="h2" style={{ color: theme.colors.text, marginBottom: 4 }}>
                {stats.successfulBids}
              </Typography>
              <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                Successful Bids
              </Typography>
            </View>
          </View>
          
          <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.statIconContainer, { backgroundColor: 'rgba(219, 68, 55, 0.15)' }]}>
              <Ionicons name="trending-up" size={24} color="#DB4437" />
            </View>
            <View style={styles.statContent}>
              <Typography variant="h2" style={{ color: theme.colors.text, marginBottom: 4 }}>
                {stats.successRate}%
              </Typography>
              <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                Success Rate
              </Typography>
            </View>
          </View>
        </View>
      </View>
      
      {/* Tab Navigation */}
      <View style={styles.tabNavigation}>
          <TouchableOpacity 
          style={[
            styles.tabButton, 
            activeTab === 'tenders' && [
              styles.activeTabButton,
              { borderBottomColor: theme.colors.primary }
            ]
          ]}
          onPress={() => setActiveTab('tenders')}
        >
          <Ionicons 
            name="document-text-outline" 
            size={22} 
            color={activeTab === 'tenders' ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Typography 
            variant="body" 
            style={{ 
              marginLeft: 8,
              color: activeTab === 'tenders' ? theme.colors.primary : theme.colors.textSecondary
            }}
          >
            Tenders
          </Typography>
          </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.tabButton, 
            activeTab === 'bids' && [
              styles.activeTabButton,
              { borderBottomColor: theme.colors.primary }
            ]
          ]}
          onPress={() => setActiveTab('bids')}
        >
          <Ionicons 
            name="briefcase-outline" 
            size={22} 
            color={activeTab === 'bids' ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Typography 
            variant="body" 
            style={{ 
              marginLeft: 8,
              color: activeTab === 'bids' ? theme.colors.primary : theme.colors.textSecondary
            }}
          >
            My Bids
          </Typography>
          <View style={styles.badgeContainer}>
            <View style={[styles.badge, { backgroundColor: theme.colors.primary }]}>
              <Typography variant="caption" style={{ color: '#FFFFFF' }}>
                {myBids.length}
              </Typography>
        </View>
      </View>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[
            styles.tabButton, 
            activeTab === 'profile' && [
              styles.activeTabButton,
              { borderBottomColor: theme.colors.primary }
            ]
          ]}
          onPress={() => setActiveTab('profile')}
        >
          <Ionicons 
            name="person-outline" 
            size={22} 
            color={activeTab === 'profile' ? theme.colors.primary : theme.colors.textSecondary} 
          />
          <Typography 
            variant="body" 
            style={{ 
              marginLeft: 8,
              color: activeTab === 'profile' ? theme.colors.primary : theme.colors.textSecondary
            }}
          >
            Profile
          </Typography>
        </TouchableOpacity>
      </View>
      
      {/* Content based on active tab */}
      <View style={styles.tabContent}>
        {activeTab === 'tenders' && (
          <>
      <View style={styles.filterContainer}>
        <Typography variant="subtitle" style={{ color: theme.colors.text, marginRight: 10 }}>
          Filter by:
        </Typography>
        <SelectDropdown
          data={statusOptions}
          onSelect={item => setFilterStatus(item.value)}
          defaultValue={statusOptions.find(option => option.value === filterStatus)}
          buttonTextAfterSelection={selectedItem => selectedItem.label}
          rowTextForSelection={item => item.label}
          style={{ minWidth: 120 }}
        />
      </View>
      
      <FlatList
        data={getFilteredTenders()}
        renderItem={renderTenderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.tenderList}
              ListEmptyComponent={renderEmptyTenders}
            />
          </>
        )}
        
        {activeTab === 'bids' && (
          <FlatList
            data={myBids}
            renderItem={renderBidItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.bidsList}
            ListEmptyComponent={() => (
              <View style={styles.emptyContainer}>
                <Ionicons name="document-outline" size={48} color={theme.colors.textSecondary} />
                <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10 }}>
                  You haven't submitted any bids yet
                </Typography>
              </View>
            )}
          />
        )}
        
        {activeTab === 'profile' && (
          <ScrollView style={styles.profileScrollView}>
            <Card style={styles.profileCard}>
              <View style={styles.profileHeader}>
                <View style={[styles.profileAvatar, { backgroundColor: theme.colors.primary }]}>
                  <Typography variant="h1" style={{ color: '#FFFFFF' }}>
                    {supplierProfile.name.charAt(0)}
                  </Typography>
                </View>
                <View style={styles.profileInfo}>
                  <Typography variant="h3" style={{ color: theme.colors.text }}>
                    {supplierProfile.name}
                  </Typography>
                  <View style={styles.ratingContainer}>
                    <Ionicons name="star" size={16} color="#FFD700" />
                    <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
                      {supplierProfile.rating.toFixed(1)}
                    </Typography>
                  </View>
                </View>
              </View>
              
              <View style={styles.profileDetails}>
                <View style={styles.profileDetailItem}>
                  <Ionicons name="mail" size={20} color={theme.colors.primary} />
                  <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                    {supplierProfile.email}
                  </Typography>
                </View>
                
                <View style={styles.profileDetailItem}>
                  <Ionicons name="call" size={20} color={theme.colors.primary} />
                  <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                    {supplierProfile.phone}
                  </Typography>
                </View>
                
                <View style={styles.profileDetailItem}>
                  <Ionicons name="location" size={20} color={theme.colors.primary} />
                  <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                    {supplierProfile.address}
                  </Typography>
                </View>
                
                <View style={styles.profileDetailItem}>
                  <Ionicons name="person" size={20} color={theme.colors.primary} />
                  <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                    Username: {currentUser?.username || 'N/A'}
                  </Typography>
                </View>
              </View>
              
              <TouchableOpacity 
                style={styles.updateButtonPrimary}
                onPress={() => setShowCredentialsModal(true)}
              >
                <Ionicons name="key" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                <Text style={styles.updateButtonText}>
                  Update Credentials
                </Text>
              </TouchableOpacity>
            </Card>
            
            <Card style={styles.activityCard}>
              <Typography variant="h3" style={{ color: theme.colors.text, marginBottom: 15 }}>
                Recent Activity
              </Typography>
              
              {myBids.length > 0 ? (
                myBids.slice(0, 3).map((bid, index) => {
                  const tender = tenders.find(t => t.id === bid.tenderId);
                  
                  return (
                    <View key={bid.id} style={styles.activityItem}>
                      <View style={styles.activityIconContainer}>
                        <Ionicons name="document-text" size={20} color={theme.colors.primary} />
                      </View>
                      <View style={styles.activityContent}>
                        <Typography variant="subtitle" style={{ color: theme.colors.text }}>
                          Bid submitted for {tender ? tender.description : bid.tenderId}
                        </Typography>
                        <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                          Amount: ETB {bid.amount} • Status: {bid.status}
                        </Typography>
                      </View>
                    </View>
                  );
                })
              ) : (
                <Typography variant="body" style={{ color: theme.colors.textSecondary, textAlign: 'center' }}>
                  No recent activity
                </Typography>
              )}
            </Card>
          </ScrollView>
        )}
      </View>
      
      {/* Tender Details Modal with enhanced UI */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showTenderModal}
        onRequestClose={() => setShowTenderModal(false)}
      >
        {selectedTender && (
          <View style={styles.modalOverlay}>
            <View style={[styles.enhancedModalView, { backgroundColor: theme.colors.surface }]}>
              <View style={styles.modalHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons name="document-text" size={22} color={theme.colors.primary} style={{ marginRight: 10 }} />
                  <Typography variant="h2" style={{ color: theme.colors.text }}>
                  Tender Details
                </Typography>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowTenderModal(false)}
                  style={[styles.closeButton, { backgroundColor: 'rgba(0, 0, 0, 0.05)' }]}
                >
                  <Ionicons name="close" size={22} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.modalContent}>
                {/* Tender Summary */}
                <View style={styles.tenderSummary}>
                <View style={styles.tenderDetailItem}>
                    <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>Tender ID:</Typography>
                    <Typography variant="body" style={{ fontWeight: 'bold', color: theme.colors.text }}>
                      {selectedTender.id}
                    </Typography>
                </View>
                
                  <View style={styles.tenderStatus}>
                    <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>Status:</Typography>
                  <View 
                    style={[
                        styles.statusBadgeLarge, 
                      { 
                        backgroundColor: selectedTender.status === 'Open' 
                          ? theme.colors.success 
                          : theme.colors.textSecondary 
                      }
                    ]}
                  >
                      <Ionicons 
                        name={selectedTender.status === 'Open' ? 'checkmark-circle' : 'timer'} 
                        size={16} 
                        color="#FFFFFF" 
                      />
                      <Typography variant="caption" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                      {selectedTender.status}
                    </Typography>
                    </View>
                  </View>
                </View>
                
                {/* Tender Details Card */}
                <Card style={styles.detailsCard}>
                  <Typography variant="h3" style={{ marginBottom: 15, color: theme.colors.text }}>
                    Tender Information
                  </Typography>
                  
                  <View style={styles.cardDivider} />
                  
                  <View style={styles.detailsRow}>
                    <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>Description:</Typography>
                    <Typography variant="body" style={{ color: theme.colors.text, flex: 1, textAlign: 'right' }}>
                      {selectedTender.description}
                    </Typography>
                  </View>
                  
                  <View style={styles.cardDivider} />
                  
                  <View style={styles.detailsRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="calendar" size={16} color={theme.colors.primary} style={{ marginRight: 5 }} />
                      <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>
                        Open Date:
                      </Typography>
                    </View>
                    <Typography variant="body" style={{ color: theme.colors.text }}>
                      {selectedTender.openDate}
                    </Typography>
                  </View>
                  
                  <View style={styles.cardDivider} />
                  
                  <View style={styles.detailsRow}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Ionicons name="calendar" size={16} color={theme.colors.primary} style={{ marginRight: 5 }} />
                      <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>
                        Close Date:
                      </Typography>
                    </View>
                    <Typography variant="body" style={{ color: theme.colors.text }}>
                      {selectedTender.closeDate}
                    </Typography>
                  </View>
                </Card>
                
                {/* Bidding Information */}
                <Card style={styles.detailsCard}>
                  <Typography variant="h3" style={{ marginBottom: 10, color: theme.colors.text }}>
                    Bidding Information
                  </Typography>
                  
                  <Typography variant="body" style={{ color: theme.colors.textSecondary, marginBottom: 15 }}>
                    {selectedTender.status === 'Open' 
                      ? 'This tender is open for bidding. Submit your bid before the closing date.'
                      : 'This tender is closed for bidding.'}
                  </Typography>
                  
                  {selectedTender.status === 'Open' && (
                    <View style={styles.bidNowContainer}>
                      <Ionicons name="information-circle" size={20} color={theme.colors.primary} style={{ marginRight: 10 }} />
                      <Typography variant="body" style={{ color: theme.colors.primary, flex: 1 }}>
                        Submit a competitive bid to increase your chances of winning this tender.
                      </Typography>
                    </View>
                  )}
                </Card>
                
                {/* Action Buttons */}
                <View style={styles.tenderActionButtons}>
                  <Button 
                    variant="outline" 
                    style={{ flex: 1, marginRight: 10 }}
                    onPress={() => setShowTenderModal(false)}
                  >
                    Close
                  </Button>
                
                {selectedTender.status === 'Open' && (
                  <Button 
                    variant="primary" 
                      style={{ flex: 1 }}
                      onPress={() => {
                        setShowBidModal(true);
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <Ionicons name="create" size={16} color="#FFFFFF" />
                        <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                    Submit Bid
                        </Typography>
                      </View>
                  </Button>
                )}
                </View>
              </ScrollView>
            </View>
          </View>
        )}
      </Modal>
      
      {/* Bid Submission Modal with enhanced UI */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={showBidModal}
        onRequestClose={() => setShowBidModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.enhancedModalView, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="create" size={22} color={theme.colors.primary} style={{ marginRight: 10 }} />
                <Typography variant="h2" style={{ color: theme.colors.text }}>
                  Submit Your Bid
              </Typography>
              </View>
              <TouchableOpacity 
                onPress={() => setShowBidModal(false)}
                style={[styles.closeButton, { backgroundColor: 'rgba(0, 0, 0, 0.05)' }]}
              >
                <Ionicons name="close" size={22} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalContent}>
              {selectedTender && (
                <View style={styles.bidTenderInfo}>
                  <Typography variant="h3" style={{ marginBottom: 5, color: theme.colors.text }}>
                    Tender Information
                  </Typography>
                  <Typography variant="subtitle" style={{ color: theme.colors.textSecondary, marginBottom: 5 }}>
                    {selectedTender.id}
                  </Typography>
                  <Typography variant="body" style={{ color: theme.colors.text, fontWeight: '500' }}>
                    {selectedTender.description}
                  </Typography>
                  <View style={{ flexDirection: 'row', marginTop: 5 }}>
                    <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                      Closes on {selectedTender.closeDate}
                  </Typography>
                  </View>
                </View>
              )}
              
              <View style={styles.bidFormSection}>
                <Typography variant="h3" style={{ marginBottom: 15, color: theme.colors.text }}>
                  Bid Details
                </Typography>
              
              <Input
                label="Bid Amount (ETB)"
                placeholder="Enter bid amount"
                value={bidAmount}
                onChangeText={handleBidAmountChange}
                keyboardType="numeric"
                error={bidErrors.bidAmount}
                iconLeft="cash-outline"
                  style={{ marginBottom: 15 }}
              />
              
              <Input
                label="Delivery Time"
                placeholder="e.g., 2 weeks, 1 month"
                value={deliveryTime}
                onChangeText={setDeliveryTime}
                error={bidErrors.deliveryTime}
                iconLeft="time-outline"
                  style={{ marginBottom: 15 }}
              />
              
              <Input
                label="Warranty Information"
                placeholder="Enter warranty information"
                value={warranty}
                onChangeText={setWarranty}
                error={bidErrors.warranty}
                iconLeft="shield-checkmark"
                  style={{ marginBottom: 15 }}
              />
                
                <View style={styles.bidInfoContainer}>
                  <Ionicons name="information-circle" size={20} color={theme.colors.info} style={{ marginRight: 10 }} />
                  <Typography variant="caption" style={{ color: theme.colors.text, flex: 1 }}>
                    By submitting this bid, you are committing to deliver the specified items or services within the timeframe provided if your bid is successful.
                  </Typography>
                </View>
              </View>
              
              <View style={styles.bidActionButtons}>
                <Button 
                  variant="outline" 
                  style={{ flex: 1, marginRight: 10 }}
                  onPress={() => setShowBidModal(false)}
                >
                  Cancel
                </Button>
              
              <Button 
                variant="primary" 
                  style={{ flex: 1 }}
                onPress={handleSubmitBid}
              >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                    <Typography variant="body" style={{ color: '#FFFFFF', marginLeft: 5 }}>
                Submit Bid
                    </Typography>
                  </View>
              </Button>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      
      {/* Profile Modal */}
      <Modal
        visible={showProfileModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowProfileModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Typography variant="h2" style={{ color: theme.colors.text }}>
                Supplier Profile
              </Typography>
              <TouchableOpacity onPress={() => setShowProfileModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalScrollContent}>
              <Card style={{ marginBottom: 20 }}>
                <View style={styles.profileHeader}>
                  <View style={[styles.profileAvatar, { backgroundColor: theme.colors.primary }]}>
                    <Typography variant="h1" style={{ color: '#FFFFFF' }}>
                      {supplierProfile.name.charAt(0)}
                    </Typography>
                  </View>
                  <View style={styles.profileInfo}>
                    <Typography variant="h3" style={{ color: theme.colors.text }}>
                      {supplierProfile.name}
                    </Typography>
                    <View style={styles.ratingContainer}>
                      <Ionicons name="star" size={16} color="#FFD700" />
                      <Typography variant="body" style={{ marginLeft: 5, color: theme.colors.text }}>
                        {supplierProfile.rating.toFixed(1)}
                      </Typography>
                    </View>
                  </View>
                </View>
                
                <View style={styles.profileDetails}>
                  <View style={styles.profileDetailItem}>
                    <Ionicons name="mail" size={20} color={theme.colors.primary} />
                    <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                      {supplierProfile.email}
                    </Typography>
                  </View>
                  
                  <View style={styles.profileDetailItem}>
                    <Ionicons name="call" size={20} color={theme.colors.primary} />
                    <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                      {supplierProfile.phone}
                    </Typography>
                  </View>
                  
                  <View style={styles.profileDetailItem}>
                    <Ionicons name="location" size={20} color={theme.colors.primary} />
                    <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                      {supplierProfile.address}
                    </Typography>
                  </View>
                  
                  <View style={styles.profileDetailItem}>
                    <Ionicons name="person" size={20} color={theme.colors.primary} />
                    <Typography variant="body" style={{ marginLeft: 10, color: theme.colors.text }}>
                      Username: {currentUser?.username || 'N/A'}
                    </Typography>
                  </View>
                </View>
              </Card>
              
              <TouchableOpacity 
                style={styles.updateButtonPrimary}
                onPress={() => {
                  setShowCredentialsModal(true);
                  setShowProfileModal(false);
                }}
              >
                <Ionicons name="key" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                <Text style={styles.updateButtonText}>
                  Update Credentials
                </Text>
              </TouchableOpacity>
              
              <Typography variant="h3" style={{ color: theme.colors.text, marginBottom: 10 }}>
                Recent Activity
              </Typography>
              
              <Card style={{ marginBottom: 20 }}>
                <Typography variant="body" style={{ color: theme.colors.text }}>
                  You have {myBids.length} active bid(s).
                </Typography>
              </Card>
            </ScrollView>
          </View>
        </View>
      </Modal>
      
      {/* Bids History Modal */}
      <Modal
        visible={showBidsHistoryModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBidsHistoryModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Typography variant="h2" style={{ color: theme.colors.text }}>
                Submitted Bids
              </Typography>
              <TouchableOpacity onPress={() => setShowBidsHistoryModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            
            <FlatList
              data={myBids}
              renderItem={renderBidItem}
              keyExtractor={item => item.id}
              style={styles.bidsList}
              ListEmptyComponent={() => (
                <View style={styles.emptyContainer}>
                  <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
                    You haven't submitted any bids yet
                  </Typography>
                </View>
              )}
            />
            
            <Button 
              variant="outline" 
              onPress={() => setShowBidsHistoryModal(false)}
              style={styles.closeButton}
            >
              Close
            </Button>
          </View>
        </View>
      </Modal>
      
      {/* Credentials Update Modal */}
      <Modal
        visible={showCredentialsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => {
          setShowCredentialsModal(false);
          resetCredentialsForm();
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface, borderRadius: 15 }]}>
            <View style={[styles.modalHeader, { borderBottomWidth: 1, borderBottomColor: theme.colors.border, paddingBottom: 15 }]}>
              <Typography variant="h2" style={{ color: theme.colors.text }}>
                Update Your Credentials
              </Typography>
              <TouchableOpacity 
                onPress={() => {
                  setShowCredentialsModal(false);
                  resetCredentialsForm();
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close-circle" size={28} color={theme.colors.primary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.modalScrollContent}>
              {credentialErrors.general && (
                <View style={[styles.errorContainer, { backgroundColor: `${theme.colors.error}20` }]}>
                  <Ionicons name="alert-circle" size={20} color={theme.colors.error} style={{ marginRight: 8 }} />
                  <Typography variant="body" style={{ color: theme.colors.error, flex: 1 }}>
                    {credentialErrors.general}
                  </Typography>
                </View>
              )}
              
              <View style={styles.credentialInfoCard}>
                <Ionicons name="information-circle" size={22} color={theme.colors.primary} style={{ marginRight: 10 }} />
                <Typography variant="body" style={{ color: theme.colors.text, flex: 1 }}>
                  Update your username and/or password below. Leave a field blank if you don't want to change it.
                </Typography>
              </View>
              
              <View style={styles.currentCredentialsCard}>
                <View style={styles.cardHeader}>
                  <Ionicons name="person-circle" size={24} color={theme.colors.primary} />
                  <Typography variant="h3" style={{ color: theme.colors.text, marginLeft: 10 }}>
                    Current Credentials
                  </Typography>
                </View>
                
                <View style={styles.credentialItem}>
                  <Typography variant="subtitle" style={{ color: theme.colors.textSecondary, width: 100 }}>
                    Username:
                  </Typography>
                  <Typography variant="body" style={{ color: theme.colors.text, fontWeight: '500' }}>
                    {currentUser?.username || 'N/A'}
                  </Typography>
                </View>
                
                <View style={styles.credentialItem}>
                  <Typography variant="subtitle" style={{ color: theme.colors.textSecondary, width: 100 }}>
                    Password:
                  </Typography>
                  <Typography variant="body" style={{ color: theme.colors.text }}>
                    ••••••••
                  </Typography>
                </View>
              </View>
              
              <View style={styles.updateCredentialsCard}>
                <View style={styles.cardHeader}>
                  <Ionicons name="create" size={24} color={theme.colors.primary} />
                  <Typography variant="h3" style={{ color: theme.colors.text, marginLeft: 10 }}>
                    Update Credentials
                  </Typography>
                </View>
                
                <View style={styles.formGroup}>
                  <Typography variant="subtitle" style={{ color: theme.colors.text, marginBottom: 5 }}>
                    New Username
                  </Typography>
                  <View style={styles.inputWithIcon}>
                    <Ionicons name="at" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                    <Input
                      value={newUsername}
                      onChangeText={setNewUsername}
                      placeholder="Enter new username"
                      error={credentialErrors.newUsername}
                      style={styles.iconInput}
                    />
                  </View>
                </View>
                
                <View style={styles.formGroup}>
                  <Typography variant="subtitle" style={{ color: theme.colors.text, marginBottom: 5 }}>
                    New Password
                  </Typography>
                  <View style={styles.inputWithIcon}>
                    <Ionicons name="lock-closed" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                    <Input
                      value={newPassword}
                      onChangeText={setNewPassword}
                      placeholder="Enter new password"
                      secureTextEntry
                      error={credentialErrors.newPassword}
                      style={styles.iconInput}
                    />
                  </View>
                </View>
                
                <View style={styles.formGroup}>
                  <Typography variant="subtitle" style={{ color: theme.colors.text, marginBottom: 5 }}>
                    Confirm New Password
                  </Typography>
                  <View style={styles.inputWithIcon}>
                    <Ionicons name="shield-checkmark" size={20} color={theme.colors.primary} style={styles.inputIcon} />
                    <Input
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Confirm new password"
                      secureTextEntry
                      error={credentialErrors.confirmPassword}
                      style={styles.iconInput}
                    />
                  </View>
                </View>
                
                {/* Add update button directly in the card for better visibility */}
                <TouchableOpacity 
                  style={[
                    styles.updateButtonInCard,
                    isUpdatingCredentials && styles.updateButtonDisabled
                  ]}
                  onPress={handleUpdateCredentials}
                  disabled={isUpdatingCredentials}
                >
                  <Ionicons name="save" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                  <Text style={styles.updateButtonText}>
                    {/* {isUpdatingCredentials ? "Updating..." : "Update Now"} */}
                    {/* {!isUpdatingCredentials ? "Update Now" : "Updating..."} */}
                    Update
                  </Text>
                </TouchableOpacity>
              </View>
              
              <View style={styles.buttonContainer}>
                <TouchableOpacity 
                  style={[
                    styles.updateButtonPrimary,
                    isUpdatingCredentials && styles.updateButtonDisabled
                  ]}
                  onPress={handleUpdateCredentials}
                  disabled={isUpdatingCredentials}
                >
                  <Ionicons name="save" size={20} color="#FFFFFF" style={styles.buttonIcon} />
                  <Text style={styles.updateButtonText}>
                    {isUpdatingCredentials ? "Updating..." : "Update Credentials"}
                  </Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.cancelButtonSecondary}
                  onPress={() => {
                    setShowCredentialsModal(false);
                    setShowProfileModal(true);
                    resetCredentialsForm();
                  }}
                >
                  <Ionicons name="arrow-back" size={20} color="#4682B4" style={styles.buttonIcon} />
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
      {/* Custom Toast for notifications */}
      <Toast 
        visible={toastVisible} 
        message={toastMessage} 
        type={toastType} 
      />
      
      {/* Supplier Info Modal */}
      <Modal
        visible={showSupplierModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSupplierModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Typography variant="h2" style={{ color: theme.colors.text }}>
                Supplier Info
              </Typography>
              <TouchableOpacity onPress={() => setShowSupplierModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScrollContent}>
              {isLoadingSupplier ? (
                <Typography variant="body">Loading...</Typography>
              ) : selectedSupplierInfo && !selectedSupplierInfo.error ? (
                <>
                  <Typography variant="h3">{selectedSupplierInfo.displayName || selectedSupplierInfo.username}</Typography>
                  <Typography variant="body">Email: {selectedSupplierInfo.email}</Typography>
                  <Typography variant="body">Phone: {selectedSupplierInfo.phone || 'N/A'}</Typography>
                  <Typography variant="body">Address: {selectedSupplierInfo.address || 'N/A'}</Typography>
                  <Typography variant="body">Role: {selectedSupplierInfo.role || 'N/A'}</Typography>
                  {/* Add more fields as needed */}
                </>
              ) : (
                <Typography variant="body" style={{ color: theme.colors.error }}>
                  {selectedSupplierInfo?.error || 'No supplier selected.'}
                </Typography>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  bidDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  bidStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#f0f0f0',
  },
  toast: {
    position: 'absolute',
    bottom: 50,
    left: 20,
    right: 20,
    backgroundColor: '#333',
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    zIndex: 1000,
  },
  toastText: {
    color: 'white',
    fontSize: 16,
    flex: 1,
  },
  toastDismiss: {
    marginLeft: 16,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  toastDismissText: {
    color: 'white',
    fontSize: 14,
  },
  header: {
    padding: 20,
    paddingTop: 40,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileButton: {
    marginLeft: 10,
  },
  avatarContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  statsContainer: {
    padding: 15,
    marginTop: -20,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  statCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 10,
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  statIconContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  statContent: {
    flex: 1,
  },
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
  tabContent: {
    flex: 1,
    padding: 10,
  },
  profileScrollView: {
    padding: 10,
  },
  profileCard: {
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
  },
  activityCard: {
    padding: 20,
    marginBottom: 15,
    borderRadius: 10,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  activityIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(66, 133, 244, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  activityContent: {
    flex: 1,
  },
  tenderList: {
    marginTop: 10,
  },
  tenderItemCard: {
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
  tenderStatusBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderBottomLeftRadius: 10,
    zIndex: 1,
  },
  tenderContent: {
    padding: 15,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  enhancedModalView: {
    width: '90%',
    maxHeight: '80%',
    borderRadius: 15,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    paddingHorizontal: 20,
    paddingVertical: 15,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    padding: 20,
  },
  tenderSummary: {
    paddingBottom: 15,
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  tenderStatus: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
  },
  statusBadgeLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  detailsCard: {
    padding: 15,
    marginBottom: 15,
    borderRadius: 10,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#EEEEEE',
    marginVertical: 10,
  },
  detailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 5,
  },
  bidNowContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(66, 133, 244, 0.1)',
    padding: 15,
    borderRadius: 8,
    marginTop: 10,
  },
  tenderActionButtons: {
    flexDirection: 'row',
    marginVertical: 15,
  },
  bidTenderInfo: {
    padding: 15,
    backgroundColor: 'rgba(0, 0, 0, 0.03)',
    borderRadius: 10,
    marginBottom: 20,
  },
  bidFormSection: {
    marginBottom: 20,
  },
  bidInfoContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(66, 133, 244, 0.1)',
    padding: 15,
    borderRadius: 8,
    marginVertical: 10,
  },
  bidActionButtons: {
    flexDirection: 'row',
    marginVertical: 15,
  },
  errorContainer: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  credentialInfoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F8FF',
    padding: 15,
    borderRadius: 8,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#4682B4',
  },
  currentCredentialsCard: {
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  updateCredentialsCard: {
    height: "80%",
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingBottom: 10,
  },
  credentialItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 10,
    zIndex: 1,
  },
  iconInput: {
    paddingLeft: 40,
    flex: 1,
  },
  buttonContainer: {
    marginTop: 20,
    marginBottom: 20,
  },
  updateButtonPrimary: {
    backgroundColor: '#4682B4',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  updateButtonDisabled: {
    backgroundColor: '#A9A9A9',
    opacity: 0.7,
  },
  updateButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  cancelButtonSecondary: {
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#4682B4',
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButtonText: {
    color: '#4682B4',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  buttonIcon: {
    marginRight: 8,
  },
  updateButtonInCard: {
    backgroundColor: '#4682B4',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
});

export default Supplier;