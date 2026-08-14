import React, { useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Modal, Portal, TextInput, Button } from 'react-native-paper';
import Typography from '../../ui/Typography';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '../../../config/firebase';
import Toast from 'react-native-toast-message';

const CreateTenderModal = ({ visible, onDismiss, theme }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    requirements: '',
    deadline: '',
    budget: '',
    status: 'Open',
    createdAt: new Date(),
  });

  const handleSubmit = async () => {
    try {
      setLoading(true);
      const tendersRef = collection(db, 'tenders');
      await addDoc(tendersRef, formData);
      Toast.show({
        type: 'success',
        text1: 'Success',
        text2: 'Tender created successfully',
      });
      onDismiss();
    } catch (error) {
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Portal>
      <Modal
        visible={visible}
        onDismiss={onDismiss}
        contentContainerStyle={[styles.modal, { backgroundColor: theme.colors.background }]}
      >
        <Typography variant="h2" style={styles.title}>Create New Tender</Typography>
        <ScrollView style={styles.scrollView}>
          <TextInput
            label="Tender Title"
            value={formData.title}
            onChangeText={(text) => setFormData({ ...formData, title: text })}
            mode="outlined"
            style={styles.input}
          />
          <TextInput
            label="Description"
            value={formData.description}
            onChangeText={(text) => setFormData({ ...formData, description: text })}
            mode="outlined"
            multiline
            numberOfLines={4}
            style={styles.input}
          />
          <TextInput
            label="Requirements"
            value={formData.requirements}
            onChangeText={(text) => setFormData({ ...formData, requirements: text })}
            mode="outlined"
            multiline
            numberOfLines={4}
            style={styles.input}
          />
          <TextInput
            label="Deadline"
            value={formData.deadline}
            onChangeText={(text) => setFormData({ ...formData, deadline: text })}
            mode="outlined"
            style={styles.input}
            placeholder="YYYY-MM-DD"
          />
          <TextInput
            label="Budget (ETB)"
            value={formData.budget}
            onChangeText={(text) => setFormData({ ...formData, budget: text })}
            mode="outlined"
            style={styles.input}
            keyboardType="numeric"
          />
        </ScrollView>
        <View style={styles.buttonContainer}>
          <Button
            mode="outlined"
            onPress={onDismiss}
            style={styles.button}
          >
            Cancel
          </Button>
          <Button
            mode="contained"
            onPress={handleSubmit}
            style={styles.button}
            loading={loading}
            disabled={loading}
          >
            Create Tender
          </Button>
        </View>
      </Modal>
    </Portal>
  );
};

const styles = StyleSheet.create({
  modal: {
    margin: 20,
    padding: 20,
    borderRadius: 8,
    maxHeight: '80%',
  },
  title: {
    marginBottom: 20,
  },
  scrollView: {
    marginBottom: 20,
  },
  input: {
    marginBottom: 15,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  button: {
    minWidth: 120,
  },
});

export default CreateTenderModal;
