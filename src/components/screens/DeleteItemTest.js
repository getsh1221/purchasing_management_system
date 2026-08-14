import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Button, ActivityIndicator, ScrollView } from 'react-native';
import { doc, deleteDoc, getDoc } from 'firebase/firestore';
import { db } from '../../config/firebase';

const DeleteItemTest = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [logs, setLogs] = useState([]);
  const [itemId, setItemId] = useState('QVxgIYoJki8tiwjLW63U'); // The ID that's failing

  const addLog = (message) => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [...prev, { id: Date.now().toString(), message, timestamp }]);
  };

  useEffect(() => {
    addLog('Component initialized');
  }, []);

  const checkItemExists = async () => {
    try {
      setIsLoading(true);
      addLog(`Checking if item exists: ${itemId}`);
      
      const itemRef = doc(db, "StoredItem", itemId);
      const docSnap = await getDoc(itemRef);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        addLog(`Item exists! Name: ${data.itemName}, Quantity: ${data.quantity}`);
        return true;
      } else {
        addLog(`Item does NOT exist in the database`);
        return false;
      }
    } catch (error) {
      addLog(`Error checking item: ${error.message}`);
      console.error('Error checking item:', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteItemDirectly = async () => {
    try {
      setIsLoading(true);
      addLog(`Attempting to delete item directly: ${itemId}`);
      
      // Check if item exists first
      const itemRef = doc(db, "StoredItem", itemId);
      const docSnap = await getDoc(itemRef);
      
      if (!docSnap.exists()) {
        addLog(`Cannot delete: Item does not exist in the database`);
        return;
      }
      
      // Directly use the Firestore deleteDoc function
      await deleteDoc(itemRef);
      addLog(`Item deleted successfully!`);
      
      // Verify deletion
      const verifySnap = await getDoc(itemRef);
      if (!verifySnap.exists()) {
        addLog(`Verification successful: Item no longer exists in the database`);
      } else {
        addLog(`Verification failed: Item still exists in the database`);
      }
    } catch (error) {
      addLog(`Error deleting item: ${error.message}`);
      console.error('Error deleting item:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Delete Item Test</Text>
      <Text style={styles.subtitle}>Item ID: {itemId}</Text>
      
      <View style={styles.buttonContainer}>
        <Button
          title="Check If Item Exists"
          onPress={checkItemExists}
          disabled={isLoading}
          color="#2196F3"
        />
        
        <View style={{ height: 10 }} />
        
        <Button
          title="Delete Item Directly"
          onPress={deleteItemDirectly}
          disabled={isLoading}
          color="#dc3545"
        />
      </View>
      
      {isLoading && (
        <ActivityIndicator size="large" color="#2196F3" style={styles.loader} />
      )}
      
      <View style={styles.logsContainer}>
        <Text style={styles.logsTitle}>Logs:</Text>
        <ScrollView style={styles.logScroll}>
          {logs.map((log) => (
            <View key={log.id} style={styles.logEntry}>
              <Text style={styles.logTime}>{log.timestamp}</Text>
              <Text style={styles.logMessage}>{log.message}</Text>
            </View>
          ))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
    textAlign: 'center',
    color: '#666',
  },
  buttonContainer: {
    marginBottom: 20,
  },
  loader: {
    marginVertical: 20,
  },
  logsContainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
  },
  logsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  logScroll: {
    flex: 1,
  },
  logEntry: {
    flexDirection: 'row',
    marginBottom: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    paddingBottom: 5,
  },
  logTime: {
    color: '#666',
    marginRight: 10,
    fontSize: 12,
  },
  logMessage: {
    flex: 1,
    fontSize: 14,
  },
});

export default DeleteItemTest;
