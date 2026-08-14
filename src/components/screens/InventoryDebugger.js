import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  ScrollView
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fetchStoredItems, deleteStoredItem } from '../../config/firebase';
import { useTheme } from '../../context/ThemeContext';

const InventoryDebugger = () => {
  const { theme } = useTheme();
  const [inventory, setInventory] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [logs, setLogs] = useState([]);
  const [refreshKey, setRefreshKey] = useState(0);

  // Add a log message
  const addLog = (message, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prevLogs => [
      { id: Date.now().toString(), message, timestamp, type },
      ...prevLogs
    ]);
  };

  // Load inventory data
  useEffect(() => {
    loadInventory();
  }, [refreshKey]);

  const loadInventory = async () => {
    try {
      setIsLoading(true);
      addLog('Loading inventory data...');
      
      const result = await fetchStoredItems();
      
      if (result.success) {
        addLog(`Successfully loaded ${result.items.length} items`, 'success');
        setInventory(result.items);
      } else {
        addLog(`Failed to load inventory: ${result.message}`, 'error');
      }
    } catch (error) {
      addLog(`Error loading inventory: ${error.message}`, 'error');
      console.error('Error loading inventory:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle item selection
  const handleItemPress = (item) => {
    setSelectedItem(item);
    addLog(`Selected item: ${item.itemName} (ID: ${item.id})`);
  };

  // Handle delete item
  const handleDeleteItem = async (id) => {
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
              setIsDeleting(true);
              addLog(`Attempting to delete item with ID: ${id}...`);
              
              // Delete from Firebase
              const result = await deleteStoredItem(id);
              
              if (result.success) {
                addLog(`Successfully deleted item with ID: ${id}`, 'success');
                setInventory(prevInventory => prevInventory.filter(item => item.id !== id));
                setSelectedItem(null);
              } else {
                addLog(`Failed to delete item: ${result.message}`, 'error');
                Alert.alert('Delete Failed', result.message || 'Failed to delete item');
              }
            } catch (error) {
              const errorMsg = error.toString();
              addLog(`Error deleting item: ${errorMsg}`, 'error');
              console.error('Error deleting item:', error);
              Alert.alert('Error', `An error occurred while deleting the item: ${errorMsg}`);
            } finally {
              setIsDeleting(false);
            }
          }
        }
      ]
    );
  };

  // Refresh inventory
  const handleRefresh = () => {
    setRefreshKey(prevKey => prevKey + 1);
    addLog('Manually refreshing inventory...');
  };

  // Clear logs
  const handleClearLogs = () => {
    setLogs([]);
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Inventory Debugger</Text>
        <TouchableOpacity 
          style={[styles.refreshButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleRefresh}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Ionicons name="refresh" size={20} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={[styles.inventoryContainer, { borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Inventory Items</Text>
          
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={{ marginTop: 10, color: theme.colors.text }}>Loading inventory...</Text>
            </View>
          ) : inventory.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cube-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={{ marginTop: 10, color: theme.colors.textSecondary }}>No items found</Text>
            </View>
          ) : (
            <FlatList
              data={inventory}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity 
                  style={[
                    styles.itemCard, 
                    { 
                      backgroundColor: selectedItem?.id === item.id ? theme.colors.primaryLight : theme.colors.surface,
                      borderColor: theme.colors.border 
                    }
                  ]}
                  onPress={() => handleItemPress(item)}
                >
                  <View style={styles.itemHeader}>
                    <Text style={[styles.itemName, { color: theme.colors.text }]}>{item.itemName}</Text>
                    <View style={[styles.statusBadge, { backgroundColor: item.status === 'New' ? '#4CAF50' : '#2196F3' }]}>
                      <Text style={styles.statusText}>{item.status}</Text>
                    </View>
                  </View>
                  
                  <View style={styles.itemDetails}>
                    <Text style={[styles.itemDetail, { color: theme.colors.textSecondary }]}>
                      ID: <Text style={{ color: theme.colors.text }}>{item.id}</Text>
                    </Text>
                    <Text style={[styles.itemDetail, { color: theme.colors.textSecondary }]}>
                      Quantity: <Text style={{ color: theme.colors.text }}>{item.quantity}</Text>
                    </Text>
                  </View>
                </TouchableOpacity>
              )}
              contentContainerStyle={styles.listContent}
            />
          )}
        </View>

        <View style={[styles.detailsContainer, { borderColor: theme.colors.border }]}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Selected Item</Text>
          
          {selectedItem ? (
            <View style={styles.selectedItemContainer}>
              <View style={styles.selectedItemHeader}>
                <Text style={[styles.selectedItemName, { color: theme.colors.text }]}>{selectedItem.itemName}</Text>
                <TouchableOpacity 
                  style={[styles.deleteButton, { backgroundColor: theme.colors.error }]}
                  onPress={() => handleDeleteItem(selectedItem.id)}
                  disabled={isDeleting}
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="trash" size={16} color="#FFFFFF" />
                      <Text style={styles.deleteButtonText}>Delete</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
              
              <ScrollView style={styles.detailsScroll}>
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>ID:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>{selectedItem.id}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Name:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>{selectedItem.itemName}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Quantity:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>{selectedItem.quantity}</Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Status:</Text>
                  <View style={[styles.statusBadge, { backgroundColor: selectedItem.status === 'New' ? '#4CAF50' : '#2196F3' }]}>
                    <Text style={styles.statusText}>{selectedItem.status}</Text>
                  </View>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Created:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {selectedItem.createdAt ? new Date(selectedItem.createdAt).toLocaleString() : 'N/A'}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Updated:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {selectedItem.updatedAt ? new Date(selectedItem.updatedAt).toLocaleString() : 'N/A'}
                  </Text>
                </View>
                
                <View style={styles.detailRow}>
                  <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Received Date:</Text>
                  <Text style={[styles.detailValue, { color: theme.colors.text }]}>
                    {selectedItem.receivedDate ? new Date(selectedItem.receivedDate).toLocaleDateString() : 'N/A'}
                  </Text>
                </View>
              </ScrollView>
            </View>
          ) : (
            <View style={styles.noSelectionContainer}>
              <Ionicons name="information-circle-outline" size={48} color={theme.colors.textSecondary} />
              <Text style={{ marginTop: 10, color: theme.colors.textSecondary }}>No item selected</Text>
            </View>
          )}
        </View>
      </View>

      <View style={[styles.logsContainer, { borderColor: theme.colors.border }]}>
        <View style={styles.logsHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Debug Logs</Text>
          <TouchableOpacity 
            style={[styles.clearButton, { borderColor: theme.colors.border }]}
            onPress={handleClearLogs}
          >
            <Text style={{ color: theme.colors.text }}>Clear</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.logsScroll}>
          {logs.length === 0 ? (
            <Text style={{ color: theme.colors.textSecondary, textAlign: 'center', marginTop: 10 }}>No logs yet</Text>
          ) : (
            logs.map(log => (
              <View key={log.id} style={styles.logEntry}>
                <Text style={[styles.logTimestamp, { color: theme.colors.textSecondary }]}>{log.timestamp}</Text>
                <Text style={[
                  styles.logMessage, 
                  { 
                    color: log.type === 'error' ? theme.colors.error : 
                           log.type === 'success' ? theme.colors.success : 
                           theme.colors.text 
                  }
                ]}>
                  {log.message}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    flex: 1,
    flexDirection: 'row',
    marginBottom: 16,
  },
  inventoryContainer: {
    flex: 1,
    marginRight: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  detailsContainer: {
    flex: 1,
    marginLeft: 8,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  listContent: {
    paddingBottom: 12,
  },
  itemCard: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemName: {
    fontSize: 16,
    fontWeight: 'bold',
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
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  itemDetail: {
    fontSize: 14,
  },
  selectedItemContainer: {
    flex: 1,
  },
  selectedItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  selectedItemName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    marginLeft: 4,
    fontSize: 14,
  },
  detailsScroll: {
    flex: 1,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 12,
    alignItems: 'center',
  },
  detailLabel: {
    width: 100,
    fontSize: 14,
  },
  detailValue: {
    flex: 1,
    fontSize: 14,
  },
  noSelectionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logsContainer: {
    height: 200,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
  },
  logsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clearButton: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderWidth: 1,
    borderRadius: 4,
  },
  logsScroll: {
    flex: 1,
  },
  logEntry: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  logTimestamp: {
    fontSize: 12,
    marginRight: 8,
  },
  logMessage: {
    flex: 1,
    fontSize: 12,
  },
});

export default InventoryDebugger;
