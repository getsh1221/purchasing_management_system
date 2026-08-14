import React from 'react';
import { Modal, View, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import Typography from './Typography';

const EnhancedModal = ({
  visible,
  title,
  icon,
  onClose,
  children,
  footer,
  style,
  contentContainerStyle
}) => {
  const { theme } = useTheme();

  return (
    <Modal
      animationType="slide"
      transparent={true}
      visible={visible}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View 
          style={[
            styles.modalView, 
            { backgroundColor: theme.colors.surface },
            style
          ]}
        >
          <View style={[
            styles.modalHeader,
            { borderBottomColor: theme.colors.border }
          ]}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {icon && (
                <Ionicons 
                  name={icon} 
                  size={22} 
                  color={theme.colors.primary} 
                  style={{ marginRight: 10 }} 
                />
              )}
              <Typography variant="h2" style={{ color: theme.colors.text }}>
                {title}
              </Typography>
            </View>
            <TouchableOpacity 
              onPress={onClose}
              style={[
                styles.closeButton, 
                { backgroundColor: 'rgba(0, 0, 0, 0.05)' }
              ]}
            >
              <Ionicons name="close" size={22} color={theme.colors.text} />
            </TouchableOpacity>
          </View>
          
          <ScrollView 
            style={[styles.modalContent, contentContainerStyle]}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
          
          {footer && (
            <View style={[
              styles.modalFooter,
              { borderTopColor: theme.colors.border }
            ]}>
              {footer}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

// Usage example:
/*
const [showModal, setShowModal] = useState(false);

<EnhancedModal
  visible={showModal}
  title="Tender Details"
  icon="document-text"
  onClose={() => setShowModal(false)}
  footer={
    <View style={{ flexDirection: 'row' }}>
      <Button 
        variant="outline" 
        style={{ flex: 1, marginRight: 10 }}
        onPress={() => setShowModal(false)}
      >
        Close
      </Button>
      
      <Button 
        variant="primary" 
        style={{ flex: 1 }}
        onPress={handleSubmit}
      >
        Submit
      </Button>
    </View>
  }
>
  <View>
    <Text>Modal content goes here</Text>
  </View>
</EnhancedModal>
*/

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalView: {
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
    maxHeight: '70%',
  },
  modalFooter: {
    padding: 20,
    borderTopWidth: 1,
  },
});

export default EnhancedModal; 