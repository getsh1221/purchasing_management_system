import React from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Image
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Typography from '../../../ui/Typography';

const ImageViewerModal = ({ 
  visible, 
  onClose, 
  imageUrl, 
  imageIndex, 
  onDownload, 
  getImageInfo,
  theme 
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.imageModalOverlay}>
        <View style={styles.imageModalContent}>
          <View style={styles.imageModalHeader}>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          
          {imageUrl && !imageUrl.startsWith('placeholder') && !imageUrl.startsWith('failed') ? (
            <View style={styles.enlargedImageContainer}>
              <Image
                source={{ uri: imageUrl }}
                style={styles.enlargedImage}
                resizeMode="contain"
              />
              
              <TouchableOpacity 
                style={styles.downloadButton}
                onPress={() => onDownload(imageUrl)}
              >
                <Ionicons name="download-outline" size={24} color="#FFFFFF" />
                <Typography variant="body" style={styles.downloadButtonText}>
                  Download Image
                </Typography>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.enlargedPlaceholder}>
              <Ionicons name="image-outline" size={80} color="#FFFFFF" />
              <Typography variant="body" style={{ color: '#FFFFFF', marginTop: 20, textAlign: 'center' }}>
                {imageUrl && imageIndex !== null ? 
                  getImageInfo(imageUrl, imageIndex) : 
                  'Image not available for preview'}
              </Typography>
              {imageUrl && imageUrl.startsWith('placeholder') && (
                <Typography variant="caption" style={{ color: '#FFFFFF', marginTop: 20, textAlign: 'center', maxWidth: '80%' }}>
                  This is a placeholder for an image that exists in Firebase Storage but cannot be displayed due to CORS restrictions.
                  The actual image can be viewed in the Firebase Console.
                </Typography>
              )}
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  imageModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    justifyContent: 'center',
    alignItems: 'center'
  },
  imageModalContent: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center'
  },
  imageModalHeader: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 10
  },
  enlargedImageContainer: {
    width: '90%',
    height: '80%',
    justifyContent: 'center',
    alignItems: 'center'
  },
  enlargedImage: {
    width: '100%',
    height: '100%'
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
    position: 'absolute',
    bottom: 20
  },
  downloadButtonText: {
    color: '#FFFFFF',
    marginLeft: 10
  },
  enlargedPlaceholder: {
    width: '80%',
    height: '60%',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    padding: 20
  }
});

export default ImageViewerModal;
