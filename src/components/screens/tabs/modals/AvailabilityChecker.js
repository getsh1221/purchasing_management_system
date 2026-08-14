import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput
} from 'react-native';
import Typography from '../../../ui/Typography';
import Card from '../../../ui/Card';
import Button from '../../../ui/Button';
import { checkItemAvailability } from '../../../../config/firebase';

const AvailabilityChecker = ({ theme }) => {
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleCheck = async () => {
    if (!itemName.trim()) {
      Alert.alert('Error', 'Please enter an item name');
      return;
    }

    if (!quantity.trim() || isNaN(parseInt(quantity))) {
      Alert.alert('Error', 'Please enter a valid quantity');
      return;
    }

    try {
      setChecking(true);
      setResult(null);
      setError(null);
      
      console.log(`Checking availability for: ${itemName}, Quantity: ${quantity}`);
      
      const availabilityResult = await checkItemAvailability(itemName, parseInt(quantity));
      
      console.log('Availability check result:', availabilityResult);
      
      if (availabilityResult.success) {
        setResult(availabilityResult);
        
        // Also show in alert for immediate feedback
        Alert.alert(
          availabilityResult.isAvailable ? 'Item Available' : 'Item Not Available',
          availabilityResult.message,
          [{ text: 'OK' }]
        );
      } else {
        setError(availabilityResult.message || 'Failed to check availability');
        Alert.alert('Error', availabilityResult.message || 'Failed to check availability');
      }
    } catch (err) {
      console.error('Error checking availability:', err);
      setError('An unexpected error occurred');
      Alert.alert('Error', 'An unexpected error occurred while checking availability');
    } finally {
      setChecking(false);
    }
  };

  return (
    <Card style={styles.container}>
      <Typography variant="h2" style={styles.title}>Availability Checker</Typography>
      
      <View style={styles.inputContainer}>
        <Typography variant="body">Item Name:</Typography>
        <TextInput
          style={[styles.input, { borderColor: theme.colors.border }]}
          value={itemName}
          onChangeText={setItemName}
          placeholder="Enter item name"
        />
      </View>
      
      <View style={styles.inputContainer}>
        <Typography variant="body">Quantity:</Typography>
        <TextInput
          style={[styles.input, { borderColor: theme.colors.border }]}
          value={quantity}
          onChangeText={setQuantity}
          placeholder="Enter quantity"
          keyboardType="numeric"
        />
      </View>
      
      <Button
        variant="primary"
        onPress={handleCheck}
        disabled={checking}
        style={styles.button}
      >
        {checking ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Typography variant="body" style={{ color: '#FFFFFF' }}>
            Check Availability
          </Typography>
        )}
      </Button>
      
      {result && (
        <View style={[
          styles.resultContainer,
          { 
            backgroundColor: result.isAvailable 
              ? 'rgba(75, 181, 67, 0.1)' 
              : 'rgba(240, 128, 128, 0.1)',
            borderColor: result.isAvailable
              ? 'rgba(75, 181, 67, 0.5)'
              : 'rgba(240, 128, 128, 0.5)'
          }
        ]}>
          <Typography 
            variant="h3" 
            style={{ 
              color: result.isAvailable ? '#4BB543' : '#F08080',
              marginBottom: 10
            }}
          >
            {result.isAvailable ? 'Item Available' : 'Item Not Available'}
          </Typography>
          
          <Typography variant="body" style={{ marginBottom: 10 }}>
            {result.message}
          </Typography>
          
          <View style={styles.detailsContainer}>
            <View style={styles.detailRow}>
              <Typography variant="body" style={styles.detailLabel}>Requested:</Typography>
              <Typography variant="body" style={styles.detailValue}>{result.quantityNeeded}</Typography>
            </View>
            
            <View style={styles.detailRow}>
              <Typography variant="body" style={styles.detailLabel}>Available:</Typography>
              <Typography variant="body" style={styles.detailValue}>{result.quantityAvailable}</Typography>
            </View>
          </View>
          
          {result.matchingItems && result.matchingItems.length > 0 && (
            <View style={styles.matchingItemsContainer}>
              <Typography variant="h3" style={{ marginBottom: 10, marginTop: 10 }}>
                Matching Items ({result.matchingItems.length})
              </Typography>
              
              {result.matchingItems.map((item, index) => (
                <View key={index} style={styles.matchingItemCard}>
                  <Typography variant="body" style={{ fontWeight: 'bold' }}>
                    {item.itemName}
                  </Typography>
                  <Typography variant="body">
                    Quantity: {item.quantity}
                  </Typography>
                  <Typography variant="body">
                    Status: {item.status || 'Unknown'}
                  </Typography>
                </View>
              ))}
            </View>
          )}
        </View>
      )}
      
      {error && (
        <View style={styles.errorContainer}>
          <Typography variant="body" style={{ color: theme.colors.error }}>
            {error}
          </Typography>
        </View>
      )}
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 15,
    marginBottom: 15
  },
  title: {
    marginBottom: 15
  },
  inputContainer: {
    marginBottom: 15
  },
  input: {
    height: 40,
    borderWidth: 1,
    borderRadius: 5,
    marginTop: 5,
    paddingHorizontal: 10
  },
  button: {
    marginBottom: 15
  },
  resultContainer: {
    padding: 15,
    borderRadius: 5,
    borderWidth: 1,
    marginTop: 15
  },
  detailsContainer: {
    marginTop: 10
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5
  },
  detailLabel: {
    fontWeight: 'bold'
  },
  detailValue: {
    textAlign: 'right'
  },
  matchingItemsContainer: {
    marginTop: 10
  },
  matchingItemCard: {
    padding: 10,
    borderWidth: 1,
    borderColor: '#EEEEEE',
    borderRadius: 5,
    marginBottom: 10
  },
  errorContainer: {
    marginTop: 15,
    padding: 10,
    backgroundColor: 'rgba(255, 0, 0, 0.1)',
    borderRadius: 5
  }
});

export default AvailabilityChecker;
