import React, { useState } from 'react';
import { View, Text, Button, Alert, StyleSheet } from 'react-native';
import { deleteStoredItem } from '../../config/firebase';

const TestDeleteItem = () => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [result, setResult] = useState(null);

  // Test item ID - replace with an actual item ID from your database
  const testItemId = 'REPLACE_WITH_ACTUAL_ITEM_ID';

  const handleTestDelete = async () => {
    try {
      setIsDeleting(true);
      setResult(null);
      
      console.log('Attempting to delete item with ID:', testItemId);
      
      // Call the delete function directly
      const deleteResult = await deleteStoredItem(testItemId);
      
      console.log('Delete result:', deleteResult);
      setResult(deleteResult);
      
      if (deleteResult.success) {
        Alert.alert('Success', 'Item deleted successfully');
      } else {
        Alert.alert('Error', deleteResult.message || 'Failed to delete item');
      }
    } catch (error) {
      console.error('Error in test delete:', error);
      setResult({ success: false, error: error.toString() });
      Alert.alert('Error', 'An unexpected error occurred: ' + error.toString());
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Test Delete Item Functionality</Text>
      <Text style={styles.subtitle}>Item ID: {testItemId}</Text>
      
      <Button
        title={isDeleting ? 'Deleting...' : 'Test Delete Item'}
        onPress={handleTestDelete}
        disabled={isDeleting}
        color="#dc3545"
      />
      
      {result && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultTitle}>Result:</Text>
          <Text style={[styles.resultText, { color: result.success ? 'green' : 'red' }]}>
            {result.success ? 'Success' : 'Failed'}
          </Text>
          {result.message && (
            <Text style={styles.resultMessage}>{result.message}</Text>
          )}
          {result.error && (
            <Text style={styles.errorText}>{result.error}</Text>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
  },
  resultContainer: {
    marginTop: 30,
    padding: 15,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    width: '100%',
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  resultText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  resultMessage: {
    marginTop: 5,
    fontSize: 14,
  },
  errorText: {
    marginTop: 10,
    color: 'red',
    fontSize: 14,
  },
});

export default TestDeleteItem;
