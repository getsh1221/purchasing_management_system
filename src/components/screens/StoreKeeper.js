import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Modal,
  TextInput,
  ScrollView,
  Alert,
  Platform,
  ActivityIndicator,
  Animated,
  Image,
  Badge
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import SelectDropdown from '../ui/SelectDropdown';
import { 
  registerStoredItem, 
  fetchStoredItems, 
  updateStoredItem,
  deleteStoredItem,
  sendMessageRTDB, 
  getMessagesRTDB, 
  subscribeToMessagesRTDB,
  rtdb,
  db
} from '../../config/firebase';
import { doc, deleteDoc, getDoc } from 'firebase/firestore';
import { getDatabase, ref as databaseRef, get } from "firebase/database";
import { useAuth } from '../../context/AuthContext';
import ChatComponent from './chat/ChatComponent';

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

const StoreKeeper = () => {
  const { theme } = useTheme();
  const { currentUser } = useAuth();
  const themeStyles = useCallback(() => createStyleSheet(theme), [theme])();
  
  // Tab state
  const [activeTab, setActiveTab] = useState('register');
  
  // Register/Edit item form state
  const [itemId, setItemId] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [qualityStatus, setQualityStatus] = useState(null);
  const [receivedDate, setReceivedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [formErrors, setFormErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingItemId, setEditingItemId] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);
  
  // Inventory state
  const [inventory, setInventory] = useState([]);
  const [filteredInventory, setFilteredInventory] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('All');
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [showItemModal, setShowItemModal] = useState(false);
  
  // Success and error states
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [showErrorToast, setShowErrorToast] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [toastOpacity] = useState(new Animated.Value(0));
  
  // Toast state (unified toast system)
  const [toastType, setToastType] = useState('success');
  const [showToast, setShowToast] = useState(false);  
  const [toastMessage, setToastMessage] = useState('');
  
  // Chat-related state
  const [chats, setChats] = useState([]);
  const [unreadChats, setUnreadChats] = useState(0);
  const [selectedChat, setSelectedChat] = useState(null);
  const [showChatModal, setShowChatModal] = useState(false);
  const [newMessage, setNewMessage] = useState('');
  
  // Quality status options
  const qualityOptions = [
    { label: 'New', value: 'New' },
    { label: 'Used', value: 'Used' },
    { label: 'Refurbished', value: 'Refurbished' },
    { label: 'Damaged', value: 'Damaged' },
    { label: 'Expired', value: 'Expired' },
    { label: 'Verified', value: 'Verified' },
    { label: 'Rejected', value: 'Rejected' }
  ];
  
  // Floating action button visibility state
  const [showFab, setShowFab] = useState(false);
  
  // Show/hide FAB when scrolling in inventory tab
  useEffect(() => {
    setShowFab(activeTab === 'inventory');
  }, [activeTab]);
  
  // Tab configuration
  const tabsConfig = [
    { id: 'inventory', label: 'Inventory', icon: 'cube-outline', badgeCount: 0 },
    { id: 'register', label: 'Register Item', icon: 'add-circle-outline', badgeCount: 0 },
    { id: 'chats', label: 'Chats', icon: 'chatbubbles-outline', badgeCount: unreadChats }
  ];
  
  // Fetch inventory data from Firebase when the component mounts or when activeTab changes to 'inventory'
  useEffect(() => {
    if (activeTab === 'inventory') {
      loadInventoryData();
    }
  }, [activeTab]);
  
  // Load inventory data from Firebase
  const loadInventoryData = async () => {
    try {
      setIsLoading(true);
      const result = await fetchStoredItems();
      
      if (result.success) {
        // Format the data for display
        const formattedItems = result.items.map(item => ({
          id: item.id,
          name: item.itemName,
          quantity: item.quantity,
          status: item.status,
          date: item.receivedDate ? new Date(item.receivedDate).toLocaleDateString() : 'N/A',
          createdAt: item.createdAt,
          updatedAt: item.updatedAt,
          rawData: item // Store the raw data for modal display
        }));
        
        setInventory(formattedItems);
        setFilteredInventory(formattedItems);
      } else {
        displayToast(false, result.message || 'Failed to fetch inventory data');
      }
    } catch (error) {
      console.error('Error loading inventory:', error);
      displayToast(false, 'An error occurred while loading inventory data');
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };
  
  // Handle pull-to-refresh
  const handleRefresh = () => {
    setRefreshing(true);
    loadInventoryData();
  };
  
  // Handle quantity input to only allow numeric values
  const handleQuantityChange = (text) => {
    // Only allow numeric input
    if (text === '' || /^\d+$/.test(text)) {
      setQuantity(text);
    }
  };
  
  // Date picker functions
  const onChangeDate = (event, selectedDate) => {
    const currentDate = selectedDate || receivedDate;
    setShowDatePicker(Platform.OS === 'ios');
    setReceivedDate(currentDate);
  };
  
  const showDatepicker = () => {
    setShowDatePicker(true);
  };
  
  // Form validation
  const validateForm = () => {
    let errors = {};
    
    if (!itemName.trim()) {
      errors.itemName = 'Item name is required';
    }
    
    if (!quantity.trim()) {
      errors.quantity = 'Quantity is required';
    } else if (isNaN(quantity) || parseInt(quantity) <= 0) {
      errors.quantity = 'Quantity must be a positive number';
    }
    
    if (!qualityStatus) {
      errors.qualityStatus = 'Quality status is required';
    }
    
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };
  
  // Show toast message - consolidated function for toast notifications
  const displayToast = (isSuccess, message) => {
    // Set toast state
    setToastType(isSuccess ? 'success' : 'error');
    setToastMessage(message);
    setShowToast(true);
    
    // Legacy toast state (for compatibility)
    if (isSuccess) {
      setSuccessMessage(message);
      setShowSuccessToast(true);
    } else {
      setErrorMessage(message);
      setShowErrorToast(true);
    }
    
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
      
      // Legacy toast state (for compatibility)
      if (isSuccess) {
        setShowSuccessToast(false);
      } else {
        setShowErrorToast(false);
      }
    });
  };
  
  const handleRegisterItem = async () => {
    if (validateForm()) {
      try {
        setIsSubmitting(true);
        
        // Generate a random ID if not provided
        const newId = itemId || 'ITM' + Math.floor(Math.random() * 10000).toString().padStart(3, '0');
        
        const itemData = {
          itemId: newId,
          itemName: itemName,
          quantity: parseInt(quantity),
          status: qualityStatus,
          receivedDate: receivedDate
        };
        
        // Save to Firebase
        const result = await registerStoredItem(itemData);
        
        if (result.success) {
          // Add to local state for immediate UI update if we're in the inventory tab
          if (activeTab === 'inventory') {
            const newItem = {
              id: result.itemId,
              name: itemName,
              quantity: parseInt(quantity),
              status: qualityStatus,
              date: receivedDate.toLocaleDateString(),
              rawData: result.item
            };
            
            setInventory(prevInventory => [newItem, ...prevInventory]);
            setFilteredInventory(prevFiltered => [newItem, ...prevFiltered]);
          }
          
          // Reset form
          resetForm();
          
          // Show success message
          displayToast(true, 'Item registered successfully!');
        } else {
          displayToast(false, result.message || 'Failed to register item');
        }
      } catch (error) {
        console.error('Error registering item:', error);
        displayToast(false, 'An unexpected error occurred while registering the item');
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  const handleItemPress = (item) => {
    setSelectedItem(item);
    setShowItemModal(true);
  };
  
  const handleDeleteItem = (id) => {
    // Log the item ID for debugging
    console.log('Delete requested for item ID:', id);
    
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSubmitting(true);
              console.log('Delete confirmed for item ID:', id);
              
              // DIRECT APPROACH: Use Firestore functions directly instead of our custom function
              const itemRef = doc(db, "StoredItem", id);
              
              // Check if the document exists first
              const docSnap = await getDoc(itemRef);
              console.log('Document exists check:', docSnap.exists());
              
              if (!docSnap.exists()) {
                console.error('Document does not exist:', id);
                displayToast(false, 'Item not found in the database');
                setIsSubmitting(false);
                return;
              }
              
              // Delete the document directly
              await deleteDoc(itemRef);
              console.log('Document deleted successfully');
              
              // Remove from local state
              setInventory(prevInventory => prevInventory.filter(item => item.id !== id));
              setFilteredInventory(prevFiltered => prevFiltered.filter(item => item.id !== id));
              setShowItemModal(false);
              displayToast(true, 'Item deleted successfully');
            } catch (error) {
              console.error('Error deleting item:', error);
              displayToast(false, 'An error occurred while deleting the item: ' + error.message);
            } finally {
              setIsSubmitting(false);
            }
          }
        }
      ]
    );
  };
  
  // Open edit modal with item data
  const handleEditItem = (item) => {
    // Populate form with item data
    setEditingItemId(item.id);
    setItemId(item.id);
    setItemName(item.name);
    setQuantity(item.quantity.toString());
    setQualityStatus(item.status);
    
    // Parse the date string to a Date object if it's a string
    if (typeof item.date === 'string') {
      try {
        setReceivedDate(new Date(item.date));
      } catch (e) {
        setReceivedDate(new Date());
      }
    } else if (item.rawData && item.rawData.receivedDate) {
      try {
        setReceivedDate(new Date(item.rawData.receivedDate));
      } catch (e) {
        setReceivedDate(new Date());
      }
    }
    
    setIsEditMode(true);
    setShowEditModal(true);
    setShowItemModal(false);
  };
  
  // Save edited item
  const handleSaveEdit = async () => {
    if (validateForm()) {
      try {
        setIsSubmitting(true);
        
        const itemData = {
          itemName: itemName,
          quantity: parseInt(quantity),
          status: qualityStatus,
          receivedDate: receivedDate
        };
        
        // Update in Firebase
        const result = await updateStoredItem(editingItemId, itemData);
        
        if (result.success) {
          // Update local state
          const updatedItem = {
            id: editingItemId,
            name: itemName,
            quantity: parseInt(quantity),
            status: qualityStatus,
            date: receivedDate.toLocaleDateString(),
            rawData: result.item
          };
          
          setInventory(prevInventory => 
            prevInventory.map(item => 
              item.id === editingItemId ? updatedItem : item
            )
          );
          
          setFilteredInventory(prevFiltered => 
            prevFiltered.map(item => 
              item.id === editingItemId ? updatedItem : item
            )
          );
          
          // Reset form and close modal
          resetForm();
          setShowEditModal(false);
          setIsEditMode(false);
          
          // Show success message
          displayToast(true, 'Item updated successfully!');
        } else {
          displayToast(false, result.message || 'Failed to update item');
        }
      } catch (error) {
        console.error('Error updating item:', error);
        displayToast(false, 'An unexpected error occurred while updating the item');
      } finally {
        setIsSubmitting(false);
      }
    }
  };
  
  // Reset form fields
  const resetForm = () => {
    setItemId('');
    setItemName('');
    setQuantity('');
    setQualityStatus(null);
    setReceivedDate(new Date());
    setEditingItemId(null);
    setFormErrors({});
  };
  
  // Filter inventory based on search query and status filter
  const filterInventory = () => {
    let filtered = inventory;
    
    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter(item => 
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.id.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    // Apply status filter
    if (filterStatus !== 'All') {
      filtered = filtered.filter(item => item.status === filterStatus);
    }
    
    setFilteredInventory(filtered);
    setShowFilterModal(false);
  };
  
  // Reset filters
  const resetFilters = () => {
    setSearchQuery('');
    setFilterStatus('All');
    setFilteredInventory(inventory);
    setShowFilterModal(false);
  };
  
  // Subscribe to all chat messages for the store keeper
  useEffect(() => {
    // Function to fetch all chats
    const fetchChats = async () => {
      try {
        console.log("Fetching chats for StoreKeeper");
        // Get all message threads from the RTDB
        const allChats = [];
        
        // In RTDB, messages are stored at /messages/requestId
        // We need to query the root 'messages' node to get all conversations
        const messagesPath = 'messages';
        
        // First, we'll fetch all message threads
        const messagesRef = databaseRef(rtdb, messagesPath);
        try {
          const chatThreadsSnap = await get(messagesRef);
          
          if (chatThreadsSnap.exists()) {
            const chatThreads = chatThreadsSnap.val();
            
            // For each thread (requestId)
            for (const requestId in chatThreads) {
              // Get the messages for this thread
              const result = await getMessagesRTDB(requestId);
              
              if (result.success && result.messages.length > 0) {
                // Sort by timestamp (newest first)
                const sortedMessages = result.messages.sort((a, b) => 
                  (b.createdAt || 0) - (a.createdAt || 0)
                );
                
                // Get the latest message
                const latestMessage = sortedMessages[0];
                
                // Check if this message has product info
                const productInfo = latestMessage.relatedProduct || null;
                
                // Create chat object
                allChats.push({
                  id: requestId,
                  lastMessage: latestMessage.text,
                  timestamp: latestMessage.timestamp,
                  sender: latestMessage.senderName,
                  senderRole: latestMessage.senderRole,
                  unread: latestMessage.senderRole !== 'Store Keeper',
                  product: productInfo,
                  messages: []  // Initialize with an empty messages array
                });
              }
            }
            
            // Sort chats by timestamp (newest first)
            allChats.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            
            // Update state
            setChats(allChats);
            
            // Count unread messages
            const unreadCount = allChats.filter(chat => chat.unread).length;
            setUnreadChats(unreadCount);
          } else {
            console.log("No chat threads found");
          }
        } catch (error) {
          console.error('Error fetching chat threads:', error);
        }
      } catch (error) {
        console.error('Error fetching chats:', error);
      }
    };
    
    // Initial fetch
    fetchChats();
    
    // Set up listener for new messages in any thread
    // This is a simplified approach; in a real app you might want more specific listeners
    const unsubscribe = subscribeToMessagesRTDB('all', () => {
      // When any new messages arrive, update the chat list
      fetchChats();
    });
    
    // Clean up
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);
  
  // Handle chat selection
  const handleSelectChat = (chat) => {
    // Make sure the chat has a messages array
    const chatWithMessages = {
      ...chat,
      messages: chat.messages || []
    };
    
    setSelectedChat(chatWithMessages);
    setShowChatModal(true);
    
    // Mark chat as read
    setChats(prevChats => 
      prevChats.map(c => 
        c.id === chat.id 
          ? { ...c, unread: false } 
          : c
      )
    );
    
    // Update unread count
    setUnreadChats(prevCount => Math.max(0, prevCount - 1));
  };
  
  // Close chat modal
  const handleCloseChatModal = () => {
    setShowChatModal(false);
  };
  
  // Calculate stats for the dashboard
  const calculateStats = () => {
    // Statistics based on inventory items
    const totalItems = inventory.length;
    const lowStockItems = inventory.filter(item => parseInt(item.quantity) < 10).length;
    
    return [
      { 
        value: totalItems.toString(), 
        label: 'Total Items', 
        icon: 'cube', 
        iconColor: '#4285F4',
        iconBackgroundColor: 'rgba(66, 133, 244, 0.15)'
      },
      { 
        value: lowStockItems.toString(), 
        label: 'Low Stock', 
        icon: 'alert-circle', 
        iconColor: '#DB4437',
        iconBackgroundColor: 'rgba(219, 68, 55, 0.15)'
      }
    ];
  };
  
  // Render the appropriate tab content based on the active tab
  const renderTabContent = () => {
    switch (activeTab) {
      case 'inventory':
        return renderInventoryTab();
      case 'register':
        return renderRegisterTab();
      case 'chats':
        return renderChatsTab();
      default:
        return renderInventoryTab();
    }
  };
  
  // Render chats tab
  const renderChatsTab = () => {
    return (
      <View style={themeStyles.tabContent}>
        <Typography variant="h2" style={{ marginBottom: 15 }}>Purchasing Team Chats</Typography>
        
        {chats.length === 0 ? (
          <Card style={themeStyles.emptyCard}>
            <Ionicons name="chatbubbles-outline" size={48} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10, textAlign: 'center' }}>
              No chat messages yet
            </Typography>
          </Card>
        ) : (
          <FlatList
            data={chats}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const formattedTime = new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
              const formattedDate = new Date(item.timestamp).toLocaleDateString();
              
              return (
                <StatusCard
                  title={item.senderName || 'Unknown'}
                  description={item.lastMessage}
                  badges={[
                    { label: item.senderRole, color: theme.colors.primary }
                  ]}
                  detailItems={[
                    { 
                      icon: 'time-outline', 
                      text: `${formattedDate} at ${formattedTime}` 
                    }
                  ]}
                  actions={[
                    { 
                      icon: 'chatbubbles-outline', 
                      label: 'Open Chat', 
                      primary: true, 
                      onPress: () => handleSelectChat(item)
                    }
                  ]}
                  onPress={() => handleSelectChat(item)}
                />
              );
            }}
            contentContainerStyle={themeStyles.chatsList}
          />
        )}
        
        {selectedChat && (
          <View style={[themeStyles.chatContainer, { borderColor: theme.colors.border }]}>
            <View style={[themeStyles.chatHeader, { borderBottomColor: theme.colors.border }]}>
              <Typography variant="h3">
                {selectedChat.senderName}
              </Typography>
              <TouchableOpacity onPress={handleCloseChatModal}>
                <Ionicons name="close-circle" size={24} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={themeStyles.messagesContainer}>
              {selectedChat.product && (
                <View style={themeStyles.productInfo}>
                  <Typography variant="caption" style={{ color: theme.colors.textSecondary }}>
                    Regarding: {selectedChat.product.name} (Qty: {selectedChat.product.quantity})
                  </Typography>
                </View>
              )}
              {selectedChat.messages && selectedChat.messages.length > 0 ? (
                selectedChat.messages.map((message, index) => (
                  <View 
                    key={index} 
                    style={[
                      themeStyles.messageItem, 
                      message.senderRole === "Store Keeper" ? themeStyles.sentMessage : themeStyles.receivedMessage,
                    ]}
                  >
                    <Typography 
                      variant="body" 
                      style={[
                        themeStyles.messageText, 
                        { 
                          color: message.senderRole === "Store Keeper" ? '#FFFFFF' : theme.colors.text 
                        }
                      ]}
                    >
                      {message.text}
                    </Typography>
                    <Typography 
                      variant="caption" 
                      style={[
                        themeStyles.messageTime,
                        { 
                          color: message.senderRole === "Store Keeper" ? 'rgba(255,255,255,0.7)' : theme.colors.textSecondary 
                        }
                      ]}
                    >
                      {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Typography>
                  </View>
                ))
              ) : (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
                    No message history found. Start a conversation!
                  </Typography>
                </View>
              )}
            </ScrollView>
            
            <View style={themeStyles.messageForm}>
              <TextInput
                style={[
                  themeStyles.messageInput, 
                  { 
                    borderColor: theme.colors.border,
                    color: theme.colors.text,
                    backgroundColor: theme.colors.surface
                  }
                ]}
                placeholder="Type a message..."
                placeholderTextColor={theme.colors.textSecondary}
                value={newMessage}
                onChangeText={setNewMessage}
              />
              <Button 
                onPress={() => {
                  if (newMessage.trim() && selectedChat) {
                    sendMessageRTDB({
                      requestId: selectedChat.id,
                      text: newMessage,
                      senderId: currentUser?.id || 'storekeeper1',
                      senderName: currentUser?.username || 'Store Keeper',
                      senderRole: 'Store Keeper'
                    });
                    setNewMessage('');
                  }
                }}
                style={{ backgroundColor: theme.colors.primary }}
                disabled={!newMessage.trim()}
              >
                <Ionicons name="send" size={18} color="#FFFFFF" />
              </Button>
            </View>
          </View>
        )}
      </View>
    );
  };
  
  // Render register tab
  const renderRegisterTab = () => {
    return (
      <ScrollView style={themeStyles.tabContent} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <Card style={themeStyles.formCard}>
            <Typography variant="h2" style={themeStyles.formTitle}>
            Register New Item
            </Typography>
            
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Item ID (Optional)
            </Typography>
            <Input
              placeholder="Enter item ID or leave blank to auto-generate"
              value={itemId}
              onChangeText={setItemId}
              style={{ borderColor: theme.colors.border }}
            />
          </View>
            
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Item Name
            </Typography>
            <Input
              placeholder="Enter item name"
              value={itemName}
              onChangeText={setItemName}
              error={formErrors.itemName}
              style={{ borderColor: formErrors.itemName ? theme.colors.error : theme.colors.border }}
            />
            {formErrors.itemName && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.itemName}
              </Typography>
            )}
          </View>
          
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Quantity
            </Typography>
            <Input
              placeholder="Enter quantity"
              value={quantity}
              onChangeText={handleQuantityChange}
              keyboardType="numeric"
              error={formErrors.quantity}
              style={{ borderColor: formErrors.quantity ? theme.colors.error : theme.colors.border }}
            />
            {formErrors.quantity && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.quantity}
              </Typography>
            )}
          </View>
          
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Quality Status
            </Typography>
            <SelectDropdown
              data={qualityOptions}
              onSelect={(selectedItem) => setQualityStatus(selectedItem.value)}
              defaultButtonText="Select quality status"
              buttonStyle={{
                width: '100%',
                borderRadius: 8,
                borderWidth: 1,
                borderColor: formErrors.qualityStatus ? theme.colors.error : theme.colors.border,
                backgroundColor: theme.colors.surface,
              }}
              buttonTextStyle={{
                textAlign: 'left',
                fontSize: 16,
                color: qualityStatus ? theme.colors.text : theme.colors.textSecondary,
              }}
              renderDropdownIcon={() => (
                <Ionicons name="chevron-down" size={18} color={theme.colors.textSecondary} />
              )}
              dropdownStyle={{ borderRadius: 8 }}
              rowStyle={{ borderBottomWidth: 1, borderBottomColor: theme.colors.border }}
              rowTextStyle={{ color: theme.colors.text }}
              selectedRowStyle={{ backgroundColor: theme.colors.backgroundLight }}
              selectedRowTextStyle={{ color: theme.colors.primary }}
              renderButtonText={(selectedItem) => selectedItem.label}
            />
            {formErrors.qualityStatus && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.qualityStatus}
              </Typography>
            )}
          </View>
            
            <View style={themeStyles.dateContainer}>
              <Typography variant="body" style={themeStyles.label}>
                Received Date
              </Typography>
              <TouchableOpacity 
                onPress={showDatepicker} 
                style={[
                  themeStyles.datePickerButton, 
                { borderColor: theme.colors.border }
                ]}
              >
              <Ionicons name="calendar-outline" size={20} color={theme.colors.textSecondary} />
              <Typography variant="body" style={themeStyles.datePickerText}>
                  {receivedDate.toLocaleDateString()}
              </Typography>
              </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={receivedDate}
                mode="date"
                display="default"
                onChange={onChangeDate}
              />
            )}
          </View>
            
            <Button 
              variant="primary"
              onPress={handleRegisterItem}
            loading={isSubmitting}
              disabled={isSubmitting}
            style={themeStyles.registerButton}
          >
            Register Item
            </Button>
          </Card>
      </ScrollView>
    );
  };
      
  // Quick add item from inventory tab
  const handleQuickAdd = () => {
    resetForm();
    setIsEditMode(false);
    setActiveTab('register');
  };
  
  // Render inventory tab
  const renderInventoryTab = () => {
    return (
      <View style={themeStyles.tabContent}>
        <View style={themeStyles.searchContainer}>
          <View style={[
            themeStyles.searchBar, 
            { 
              borderColor: theme.colors.border,
              backgroundColor: theme.colors.surface
            }
          ]}>
            <Ionicons name="search" size={20} color={theme.colors.textSecondary} />
            <TextInput
              style={[themeStyles.searchInput, { color: theme.colors.text }]}
              placeholder="Search inventory..."
              placeholderTextColor={theme.colors.textSecondary}
              value={searchQuery}
              onChangeText={(text) => {
                setSearchQuery(text);
                if (text === '') {
                  setFilteredInventory(inventory);
                } else {
                  filterInventory();
                }
              }}
            />
          </View>
          
          <TouchableOpacity
            style={[
              themeStyles.filterButton,
              { backgroundColor: theme.colors.primary }
            ]}
            onPress={() => setShowFilterModal(true)}
          >
            <Ionicons name="options-outline" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
        
        {isLoading ? (
          <View style={themeStyles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
            <Typography variant="body" style={{ marginTop: 10 }}>
              Loading inventory...
            </Typography>
          </View>
        ) : filteredInventory.length === 0 ? (
          <View style={themeStyles.emptyContainer}>
            <Ionicons name="cube-outline" size={48} color={theme.colors.textSecondary} />
            <Typography variant="body" style={{ color: theme.colors.textSecondary, marginTop: 10, textAlign: 'center' }}>
              No items found in inventory
            </Typography>
            {searchQuery !== '' && (
              <Button
                variant="outline"
                onPress={() => {
                  setSearchQuery('');
                  setFilteredInventory(inventory);
                }}
                style={{ marginTop: 15 }}
              >
                Clear Search
              </Button>
            )}
          </View>
        ) : (
          <FlatList
            data={filteredInventory}
            keyExtractor={(item) => item.id}
            contentContainerStyle={themeStyles.listContent}
            refreshing={refreshing}
            onRefresh={handleRefresh}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => handleItemPress(item)}>
                <View
                  style={[
                    themeStyles.inventoryItem,
                    { 
                      backgroundColor: theme.colors.surface,
                      borderColor: theme.colors.border
                    }
                  ]}
                >
                  <View style={themeStyles.itemHeader}>
                    <Typography variant="h3" style={{ color: theme.colors.text }}>
                      {item.name}
                    </Typography>
                    <View 
                      style={[
                        themeStyles.statusBadge, 
                        { backgroundColor: getStatusColor(item.status, theme) }
                      ]}
                    >
                      <Typography variant="caption" style={themeStyles.statusText}>
                        {item.status}
                      </Typography>
                    </View>
                  </View>
                  
                  <View style={themeStyles.itemDetails}>
                    <View style={themeStyles.detailRow}>
                      <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
                        ID:
                      </Typography>
                      <Typography variant="body" style={{ marginLeft: 5 }}>
                        {item.id}
                      </Typography>
                    </View>
                    
                    <View style={themeStyles.detailRow}>
                      <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
                        Quantity:
                      </Typography>
                      <Typography variant="body" style={{ marginLeft: 5 }}>
                        {item.quantity}
                      </Typography>
                    </View>
                    
                    <View style={themeStyles.detailRow}>
                      <Typography variant="body" style={{ color: theme.colors.textSecondary }}>
                        Received:
                      </Typography>
                      <Typography variant="body" style={{ marginLeft: 5 }}>
                        {item.date}
                      </Typography>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            )}
          />
        )}
        
        {/* Filter Modal */}
        <Modal
          visible={showFilterModal}
          transparent={true}
          animationType="fade"
          onRequestClose={() => setShowFilterModal(false)}
        >
          <View style={themeStyles.centeredView}>
            <View style={[themeStyles.modalView, { backgroundColor: theme.colors.surface }]}>
              <Typography variant="h2" style={themeStyles.modalTitle}>
                Filter Inventory
              </Typography>
              
              <View style={themeStyles.sortOptions}>
                <Typography variant="subtitle" style={{ marginBottom: 10 }}>
                  Filter by Status:
                </Typography>
                
                {['All', 'New', 'Used', 'Refurbished', 'Damaged', 'Expired', 'Verified', 'Rejected'].map((status) => (
                  <TouchableOpacity
                    key={status}
                    style={[
                      themeStyles.sortOption,
                      filterStatus === status && [
                        themeStyles.selectedSortOption,
                        { backgroundColor: theme.colors.primaryLight }
                      ]
                    ]}
                    onPress={() => setFilterStatus(status)}
                  >
                    <Typography 
                      variant="body" 
                      style={{
                        color:
                          filterStatus === status
                            ? theme.colors.primary
                            : theme.colors.text
                      }}
                    >
                      {status}
                    </Typography>
                  </TouchableOpacity>
                ))}
              </View>
              
              <View style={{ flexDirection: 'row' }}>
                <Button
                  variant="outline"
                  onPress={resetFilters}
                  style={{ flex: 1, marginRight: 10 }}
                >
                  Reset
                </Button>
                <Button
                  variant="primary"
                  onPress={filterInventory}
                  style={{ flex: 1 }}
                >
                  Apply
                </Button>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    );
  };
  
  const handleUpdateQuantity = (item) => {
    Alert.prompt(
      'Update Quantity',
      `Enter new quantity for ${item.name}:`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Update',
          onPress: async (newQuantity) => {
            if (!newQuantity || isNaN(newQuantity) || parseInt(newQuantity) < 0) {
              displayToast(false, 'Please enter a valid quantity');
              return;
            }
            try {
              setIsSubmitting(true);
              const itemData = {
                itemName: item.name,
                quantity: parseInt(newQuantity),
                status: item.status,
                receivedDate: item.rawData?.receivedDate || new Date(),
              };
              const result = await updateStoredItem(item.id, itemData);
              if (result.success) {
                // Update local state
                const updatedItem = {
                  ...item,
                  quantity: parseInt(newQuantity),
                  rawData: result.item
                };
                setInventory(prev => prev.map(i => i.id === item.id ? updatedItem : i));
                setFilteredInventory(prev => prev.map(i => i.id === item.id ? updatedItem : i));
                setSelectedItem(updatedItem);
                displayToast(true, 'Quantity updated successfully!');
              } else {
                displayToast(false, result.message || 'Failed to update quantity');
              }
            } catch (error) {
              displayToast(false, 'An error occurred while updating quantity');
            } finally {
              setIsSubmitting(false);
            }
          },
        },
      ],
      'plain-text',
      String(item.quantity)
    );
  };
  
  return (
    <View style={[themeStyles.container, { backgroundColor: theme.colors.backgroundLight }]}>
      {/* Enhanced Header */}
      <AppHeader
        title="Store Keeper Portal"
        subtitle={`Welcome, ${currentUser?.username || 'User'}`}
        userName={currentUser?.username || 'User'}
        onProfilePress={() => {/* Handle profile press */}}
        rightComponent={
          <TouchableOpacity style={themeStyles.notificationButton}>
            <Ionicons name="notifications" size={24} color="#FFFFFF" />
            {unreadChats > 0 && (
              <View style={[themeStyles.badge, { backgroundColor: theme.colors.error }]}>
                <Text style={themeStyles.badgeText}>{unreadChats}</Text>
              </View>
            )}
          </TouchableOpacity>
        }
      />
      
      {/* Statistics Dashboard */}
      <View style={themeStyles.statsContainer}>
        <StatsRow stats={calculateStats()} />
        <StatsRow 
          stats={[
            { 
              value: chats.length.toString(), 
              label: 'Open Chats', 
              icon: 'chatbubbles', 
              iconColor: '#F4B400',
              iconBackgroundColor: 'rgba(244, 180, 0, 0.15)'
            },
            { 
              value: unreadChats.toString(), 
              label: 'Unread Messages', 
              icon: 'mail-unread', 
              iconColor: '#DB4437',
              iconBackgroundColor: 'rgba(219, 68, 55, 0.15)'
            }
          ]} 
        />
      </View>
      
      {/* Tab Navigation */}
      <TabNavigation
        tabs={tabsConfig}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
      
      {/* Tab Content */}
      <View style={themeStyles.content}>
        {renderTabContent()}
      </View>
      
      {/* Toast Notification */}
      {showToast && (
        <Animated.View
          style={[
            themeStyles.toast,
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
      
      {/* Item Detail Modal */}
      <EnhancedModal
        visible={showItemModal}
        title="Item Details"
        icon="cube"
        onClose={() => setShowItemModal(false)}
        footer={
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Button 
              onPress={() => handleEditItem(selectedItem)} 
              style={{ flex: 1, marginRight: 10, backgroundColor: theme.colors.warning }}
              disabled={isSubmitting}
            >
              <Text style={{ color: '#FFFFFF' }}>Edit</Text>
            </Button>
            <Button 
              onPress={() => setShowItemModal(false)} 
              style={{ flex: 1, backgroundColor: theme.colors.primary }}
              disabled={isSubmitting}
            >
              <Text style={{ color: '#FFFFFF' }}>Close</Text>
            </Button>
          </View>
        }
      >
        {selectedItem && (
          <View style={themeStyles.itemDetails}>
            <View style={themeStyles.itemDetailRow}>
              <Typography variant="subtitle">ID:</Typography>
              <Typography variant="body">{selectedItem.id}</Typography>
            </View>
            
            <View style={themeStyles.itemDetailRow}>
              <Typography variant="subtitle">Name:</Typography>
              <Typography variant="body">{selectedItem.name}</Typography>
            </View>
            
            <View style={themeStyles.itemDetailRow}>
              <Typography variant="subtitle">Quantity:</Typography>
              <Typography variant="body">{selectedItem.quantity}</Typography>
            </View>
            
            <View style={themeStyles.itemDetailRow}>
              <Typography variant="subtitle">Status:</Typography>
              <View 
                style={[
                  themeStyles.statusBadge, 
                  { 
                    backgroundColor: getStatusColor(selectedItem.status, theme)
                  }
                ]}
              >
                <Typography variant="caption" style={{ color: '#FFFFFF' }}>
                  {selectedItem.status}
                </Typography>
              </View>
            </View>
            
            <View style={themeStyles.itemDetailRow}>
              <Typography variant="subtitle">Received Date:</Typography>
              <Typography variant="body">{selectedItem.date}</Typography>
            </View>
          </View>
        )}
      </EnhancedModal>
      
      {/* Edit Item Modal */}
      <EnhancedModal
        visible={showEditModal}
        title="Edit Inventory Item"
        icon="create"
        onClose={() => {
          setShowEditModal(false);
          resetForm();
          setIsEditMode(false);
        }}
        footer={
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Button 
              onPress={() => {
                setShowEditModal(false);
                resetForm();
                setIsEditMode(false);
              }} 
              style={{ flex: 1, marginRight: 10, backgroundColor: theme.colors.textSecondary }}
              disabled={isSubmitting}
            >
              <Text style={{ color: '#FFFFFF' }}>Cancel</Text>
            </Button>
            
            <Button 
              onPress={handleSaveEdit} 
              style={{ flex: 1, backgroundColor: theme.colors.success }}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={{ color: '#FFFFFF' }}>Save Changes</Text>
              )}
            </Button>
          </View>
        }
      >
        <View style={themeStyles.formContainer}>
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Item ID
            </Typography>
            <Input
              placeholder="Item ID"
              value={itemId}
              editable={false} // ID should not be editable
              style={{ borderColor: theme.colors.border, backgroundColor: theme.colors.backgroundLight }}
            />
          </View>
            
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Item Name
            </Typography>
            <Input
              placeholder="Enter item name"
              value={itemName}
              onChangeText={setItemName}
              error={formErrors.itemName}
              style={{ borderColor: formErrors.itemName ? theme.colors.error : theme.colors.border }}
            />
            {formErrors.itemName && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.itemName}
              </Typography>
            )}
          </View>
          
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Quantity
            </Typography>
            <Input
              placeholder="Enter quantity"
              value={quantity}
              onChangeText={handleQuantityChange}
              keyboardType="numeric"
              error={formErrors.quantity}
              style={{ borderColor: formErrors.quantity ? theme.colors.error : theme.colors.border }}
            />
            {formErrors.quantity && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.quantity}
              </Typography>
            )}
          </View>
          
          <View style={{ marginBottom: 20 }}>
            <Typography variant="body" style={themeStyles.label}>
              Quality Status
            </Typography>
            <SelectDropdown
              data={qualityOptions}
              onSelect={(selectedItem) => setQualityStatus(selectedItem.value)}
              defaultButtonText="Select quality status"
              defaultValue={qualityStatus}
              buttonStyle={{
                width: '100%',
                borderRadius: 8,
                borderWidth: 1,
                borderColor: formErrors.qualityStatus ? theme.colors.error : theme.colors.border,
                backgroundColor: theme.colors.surface,
              }}
              buttonTextStyle={{
                textAlign: 'left',
                fontSize: 16,
                color: qualityStatus ? theme.colors.text : theme.colors.textSecondary,
              }}
              renderDropdownIcon={() => (
                <Ionicons name="chevron-down" size={18} color={theme.colors.textSecondary} />
              )}
              dropdownStyle={{ borderRadius: 8 }}
              rowStyle={{ borderBottomWidth: 1, borderBottomColor: theme.colors.border }}
              rowTextStyle={{ color: theme.colors.text }}
              selectedRowStyle={{ backgroundColor: theme.colors.backgroundLight }}
              selectedRowTextStyle={{ color: theme.colors.primary }}
              renderButtonText={(selectedItem) => selectedItem.label}
            />
            {formErrors.qualityStatus && (
              <Typography variant="caption" style={{ color: theme.colors.error, marginTop: 5 }}>
                {formErrors.qualityStatus}
              </Typography>
            )}
          </View>
            
          <View style={themeStyles.dateContainer}>
            <Typography variant="body" style={themeStyles.label}>
              Received Date
            </Typography>
            <TouchableOpacity 
              onPress={showDatepicker} 
              style={[
                themeStyles.datePickerButton, 
                { borderColor: theme.colors.border }
              ]}
            >
              <Ionicons name="calendar-outline" size={20} color={theme.colors.textSecondary} />
              <Typography variant="body" style={themeStyles.datePickerText}>
                {receivedDate.toLocaleDateString()}
              </Typography>
            </TouchableOpacity>
            {showDatePicker && (
              <DateTimePicker
                value={receivedDate}
                mode="date"
                display="default"
                onChange={onChangeDate}
              />
            )}
          </View>
        </View>
      </EnhancedModal>
      
      {/* Chat Modal */}
      <EnhancedModal
        visible={showChatModal}
        title={`Chat with ${selectedChat?.senderName || 'Purchasing Team'}`}
        icon="chatbubbles"
        onClose={handleCloseChatModal}
        contentContainerStyle={{ padding: 0 }}
      >
        {selectedChat && (
          <ChatComponent
            theme={theme}
            userRole="Store Keeper"
            userId={currentUser?.id || 'storekeeper1'}
            userName={currentUser?.username || 'Store Keeper'}
            recipientRole="Purchasing Team"
            recipientName={selectedChat.senderName || "Purchasing Team"}
            productInfo={selectedChat.product}
            requestId={selectedChat.id}
            onClose={handleCloseChatModal}
          />
        )}
      </EnhancedModal>
    </View>
  );
};

// Helper function to get color based on status
const getStatusColor = (status, theme) => {
  switch (status) {
    case 'New':
      return theme.colors.success;
    case 'Used':
      return theme.colors.warning;
    case 'Refurbished':
      return theme.colors.info;
    case 'Damaged':
      return theme.colors.error;
    case 'Expired':
      return '#FF6B6B'; // Custom red
    case 'Verified':
      return '#4CAF50'; // Custom green
    case 'Rejected':
      return '#9C27B0'; // Custom purple
    default:
      return theme.colors.textSecondary;
  }
};

// Fix: Styles that depend on theme should be created dynamically
const createStyleSheet = (theme) => StyleSheet.create({
  notificationBadge: {
    backgroundColor: theme.colors.error,
    width: 18,
    height: 18,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'absolute',
    top: -5,
    right: -10,
  },
  unreadBadge: {
    backgroundColor: theme.colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  badge: {
    backgroundColor: theme.colors.error,
    borderRadius: 12,
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  notificationButton: {
    padding: 5,
  },
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomWidth: 2,
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  formCard: {
    padding: 20,
    marginBottom: 20,
  },
  formTitle: {
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    marginBottom: 8,
    fontWeight: '500',
  },
  dateContainer: {
    marginBottom: 20,
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 50,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
  datePickerText: {
    marginLeft: 10,
    fontSize: 16,
  },
  registerButton: {
    marginTop: 10,
  },
  searchContainer: {
    flexDirection: 'row',
    paddingHorizontal: 15,
    paddingVertical: 10,
    alignItems: 'center',
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    marginLeft: 10,
    fontSize: 16,
  },
  filterButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 10,
  },
  inventoryItem: {
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  itemDetails: {
    marginTop: 5,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
  },
  listContent: {
    padding: 15,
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
  centeredView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    width: '85%',
    borderRadius: 10,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    marginBottom: 20,
    textAlign: 'center',
  },
  sortOptions: {
    marginBottom: 20,
  },
  sortOption: {
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedSortOption: {
    borderRadius: 8,
  },
  itemDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  toast: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
    padding: 15,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000,
  },
  chatsList: {
    padding: 15,
  },
  chatContainer: {
    flex: 1,
    padding: 15,
  },
  chatHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 10,
  },
  messagesContainer: {
    flex: 1,
  },
  messageItem: {
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  sentMessage: {
    backgroundColor: '#DCF8C6',
  },
  receivedMessage: {
    backgroundColor: '#FFFFFF',
  },
  messageText: {
    marginBottom: 5,
  },
  messageTime: {
    alignSelf: 'flex-end',
  },
  messageForm: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
  },
  messageInput: {
    flex: 1,
    padding: 10,
  },
  productInfo: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 5,
    marginBottom: 10,
  },
  content: {
    flex: 1,
  },
  statsContainer: {
    padding: 20,
  },
  emptyCard: {
    padding: 40,
    justifyContent: 'center',
    alignItems: 'center',
  }
});

const styles = {};

export default StoreKeeper;