import React, { useRef, useEffect, useState, useCallback, memo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  StatusBar,
  SafeAreaView,
  Image,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../config/firebase';

const { width, height } = Dimensions.get('window');

// Separate FeedbackModal component
const FeedbackModal = memo(({ 
  visible, 
  onClose, 
  onSubmit, 
  isSubmitting, 
  submitStatus,
  theme 
}) => {
  const [subject, setSubject] = useState('');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = useCallback(() => {
    onSubmit(subject, feedback);
  }, [subject, feedback, onSubmit]);

  const handleClose = useCallback(() => {
    if (!isSubmitting) {
      setSubject('');
      setFeedback('');
      onClose();
    }
  }, [isSubmitting, onClose]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.modalOverlay}
      >
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Send Feedback</Text>
            <TouchableOpacity 
              onPress={handleClose}
              disabled={isSubmitting}
            >
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <TextInput
            style={[styles.input, { 
              backgroundColor: theme.colors.background,
              color: theme.colors.text,
              borderColor: theme.colors.border
            }]}
            placeholder="Subject"
            placeholderTextColor={theme.colors.textSecondary}
            value={subject}
            onChangeText={setSubject}
            editable={!isSubmitting}
          />

          <TextInput
            style={[styles.input, styles.textArea, { 
              backgroundColor: theme.colors.background,
              color: theme.colors.text,
              borderColor: theme.colors.border
            }]}
            placeholder="Your feedback message"
            placeholderTextColor={theme.colors.textSecondary}
            value={feedback}
            onChangeText={setFeedback}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            editable={!isSubmitting}
          />

          <TouchableOpacity
            style={[
              styles.submitButton, 
              { 
                backgroundColor: theme.colors.primary,
                opacity: isSubmitting ? 0.7 : 1
              }
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : submitStatus === 'success' ? (
              <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
            ) : submitStatus === 'error' ? (
              <Ionicons name="alert-circle" size={24} color="#FFFFFF" />
            ) : (
              <Text style={styles.submitButtonText}>Submit Feedback</Text>
            )}
          </TouchableOpacity>

          {submitStatus === 'success' && (
            <Text style={[styles.statusText, { color: '#4CAF50' }]}>
              Feedback submitted successfully!
            </Text>
          )}
          {submitStatus === 'error' && (
            <Text style={[styles.statusText, { color: '#F44336' }]}>
              Failed to submit feedback. Please try again.
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

const HelpScreen = () => {
  const { theme } = useTheme();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  
  const [isFeedbackModalVisible, setIsFeedbackModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      })
    ]).start();
  }, []);

  const handleSubmitFeedback = useCallback(async (subject, feedback) => {
    if (!subject.trim() || !feedback.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitStatus(null);

      if (!db) {
        throw new Error('Database connection not available');
      }

      const feedbackRef = collection(db, 'user_feedback');
      await addDoc(feedbackRef, {
        subject: subject.trim(),
        message: feedback.trim(),
        createdAt: serverTimestamp(),
        status: 'pending',
        read: false
      });

      setSubmitStatus('success');
      Alert.alert('Success', 'Thank you for your feedback!');
      
      setTimeout(() => {
        setIsFeedbackModalVisible(false);
        setSubmitStatus(null);
      }, 1500);

    } catch (error) {
      console.error('Error submitting feedback:', error);
      setSubmitStatus('error');
      
      let errorMessage = 'Failed to submit feedback. Please try again.';
      if (error.message.includes('not available')) {
        errorMessage = 'Unable to connect to the server. Please check your internet connection.';
      }
      
      Alert.alert('Error', errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  }, []);

  const openFeedbackModal = useCallback(() => {
    setSubmitStatus(null);
    setIsFeedbackModalVisible(true);
  }, []);

  const closeFeedbackModal = useCallback(() => {
    if (!isSubmitting) {
      setSubmitStatus(null);
      setIsFeedbackModalVisible(false);
    }
  }, [isSubmitting]);

  // FAQ items with icons
  const faqItems = [
    { 
      id: '1', 
      question: 'How do I submit a purchase request?', 
      answer: 'Navigate to the Department Head screen from the drawer menu and fill out the Purchase Request Form.',
      icon: 'document-text',
      color: '#4CAF50'
    },
    { 
      id: '2', 
      question: 'How do I check the status of my request?', 
      answer: 'Currently, request status tracking is under development. Please check with the relevant department head for updates.',
      icon: 'help-circle',
      color: '#2196F3'
    },
    { 
      id: '3', 
      question: 'How do I register as a supplier?', 
      answer: 'Navigate to the Supplier Registration section and complete the application form with your business details.',
      icon: 'business',
      color: '#FF9800'
    },
    { 
      id: '4', 
      question: 'How can I view active tenders?', 
      answer: 'Active tenders can be viewed from the Tenders section accessible from the Quick Access menu on the Home screen.',
      icon: 'newspaper',
      color: '#9C27B0'
    },
  ];

  // Support channels
  const supportChannels = [
    { id: '1', title: 'Email', value: 'support@procurementsystem.com', icon: 'mail', color: '#4CAF50' },
    { id: '2', title: 'Phone', value: '+251 900 000 000', icon: 'call', color: '#2196F3' },
    { id: '3', title: 'Live Chat', value: 'Available 9AM-5PM', icon: 'chatbubbles', color: '#FF9800' },
  ];
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section */}
        <View style={[styles.headerContainer, { backgroundColor: theme.colors.primary }]}>
          <Animated.View style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }}>
            <Text style={styles.headerTitle}>Help & Support</Text>
            <Text style={styles.headerSubtitle}>We're here to assist you</Text>
          </Animated.View>
        </View>

        {/* FAQ Section */}
        <Animated.View 
          style={[styles.sectionContainer, 
            { backgroundColor: theme.colors.surface, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Frequently Asked Questions
            </Text>
            <TouchableOpacity>
              <Ionicons name="information-circle" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          
          {faqItems.map((item, index) => (
            <Animated.View 
              key={item.id} 
              style={[styles.faqItem, { backgroundColor: theme.colors.background }]}
            >
              <View style={[styles.faqIconContainer, { backgroundColor: item.color + '20' }]}>
                <Ionicons name={item.icon} size={24} color={item.color} />
              </View>
              <View style={styles.faqContent}>
                <Text style={[styles.faqQuestion, { color: theme.colors.text }]}>{item.question}</Text>
                <Text style={[styles.faqAnswer, { color: theme.colors.textSecondary }]}>{item.answer}</Text>
              </View>
            </Animated.View>
          ))}
        </Animated.View>

        {/* Contact Support Section */}
        <Animated.View 
          style={[styles.sectionContainer, 
            { backgroundColor: theme.colors.surface, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Contact Support
            </Text>
            <TouchableOpacity>
              <Ionicons name="headset" size={24} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.supportChannelsContainer}>
            {supportChannels.map((channel) => (
              <TouchableOpacity 
                key={channel.id} 
                style={[styles.supportCard, { backgroundColor: theme.colors.background }]}
              >
                <View style={[styles.supportIconContainer, { backgroundColor: channel.color + '20' }]}>
                  <Ionicons name={channel.icon} size={24} color={channel.color} />
                </View>
                <Text style={[styles.supportTitle, { color: theme.colors.textSecondary }]}>{channel.title}</Text>
                <Text style={[styles.supportValue, { color: theme.colors.text }]}>{channel.value}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* Help Resources Section */}
        <Animated.View 
          style={[styles.sectionContainer, 
            { backgroundColor: theme.colors.surface, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }
          ]}
        >
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Help Resources
            </Text>
            <TouchableOpacity>
              <Text style={[styles.seeAllText, { color: theme.colors.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.resourcesGrid}>
            <TouchableOpacity style={[styles.resourceItem, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.resourceIconContainer, { backgroundColor: '#4CAF50' + '20' }]}>
                <Ionicons name="book" size={28} color="#4CAF50" />
              </View>
              <Text style={[styles.resourceText, { color: theme.colors.text }]}>User Manual</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.resourceItem, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.resourceIconContainer, { backgroundColor: '#2196F3' + '20' }]}>
                <Ionicons name="videocam" size={28} color="#2196F3" />
              </View>
              <Text style={[styles.resourceText, { color: theme.colors.text }]}>Video Tutorials</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.resourceItem, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.resourceIconContainer, { backgroundColor: '#FF9800' + '20' }]}>
                <Ionicons name="school" size={28} color="#FF9800" />
              </View>
              <Text style={[styles.resourceText, { color: theme.colors.text }]}>Training</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={[styles.resourceItem, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.resourceIconContainer, { backgroundColor: '#9C27B0' + '20' }]}>
                <Ionicons name="help-buoy" size={28} color="#9C27B0" />
              </View>
              <Text style={[styles.resourceText, { color: theme.colors.text }]}>Support Ticket</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
      
      {/* Floating Help Button */}
      <TouchableOpacity 
        style={[styles.fab, { backgroundColor: theme.colors.primary }]}
        activeOpacity={0.8}
        onPress={openFeedbackModal}
      >
        <Ionicons name="chatbubble-ellipses" size={24} color="#FFFFFF" />
      </TouchableOpacity>

      <FeedbackModal
        visible={isFeedbackModalVisible}
        onClose={closeFeedbackModal}
        onSubmit={handleSubmitFeedback}
        isSubmitting={isSubmitting}
        submitStatus={submitStatus}
        theme={theme}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  headerContainer: {
    padding: 25,
    paddingTop: 40,
    paddingBottom: 40,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
    marginBottom: 5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  sectionContainer: {
    marginHorizontal: 16,
    marginBottom: 20,
    borderRadius: 16,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  faqItem: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  faqIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  faqContent: {
    flex: 1,
  },
  faqQuestion: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
  },
  faqAnswer: {
    fontSize: 14,
    lineHeight: 20,
  },
  supportChannelsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  supportCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  supportIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  supportTitle: {
    fontSize: 14,
    marginBottom: 4,
  },
  supportValue: {
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
  },
  resourcesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  resourceItem: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  resourceIconContainer: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  resourceText: {
    fontSize: 15,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: width * 0.9,
    maxHeight: height * 0.8,
    borderRadius: 15,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  textArea: {
    height: 120,
    paddingTop: 12,
  },
  submitButton: {
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  submitButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  statusText: {
    textAlign: 'center',
    marginTop: 10,
    fontSize: 14,
    fontWeight: '500',
  },
});

export default HelpScreen;