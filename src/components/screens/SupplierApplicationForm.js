import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ScrollView, Image, Button, Platform, Modal, ActivityIndicator } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import * as ImagePicker from 'expo-image-picker';
import { db } from '../../config/firebase';
import { collection, addDoc, serverTimestamp, deleteDoc, doc, getDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';

const SupplierApplicationForm = ({ navigation }) => {
  const { theme } = useTheme();
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [businessType, setBusinessType] = useState('');
  const [address, setAddress] = useState('');
  const [businessPhoto, setBusinessPhoto] = useState(null);
  const [errors, setErrors] = useState({});
  const [role, setRole] = useState('supplier');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSubmittedApplication, setHasSubmittedApplication] = useState(false);
  const [pendingApplication, setPendingApplication] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [generatedCredentials, setGeneratedCredentials] = useState({
    username: '',
    password: ''
  });
  const [focusedField, setFocusedField] = useState(null);

  // Define focus and blur handlers
  const handleFocus = (field) => {
    setFocusedField(field);
  };

  const handleBlur = () => {
    setFocusedField(null);
  };

  // Check for existing application on component mount
  useEffect(() => {
    checkExistingApplication();
  }, []);

  // Generate random credentials when application is created
  const generateCredentials = (email) => {
    const emailPrefix = email.split('@')[0];
    const randomSuffix = Math.random().toString(36).substring(2, 8);
    const appUsername = `${emailPrefix}${randomSuffix}`.toLowerCase();

    // Generate a random password (8 characters, mix of letters and numbers)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let appPassword = '';
    for (let i = 0; i < 8; i++) {
      appPassword += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return { appUsername, appPassword };
  };

  // Check if user has already submitted an application
  const checkExistingApplication = async () => {
    try {
      const userId = await AsyncStorage.getItem('userId'); // Or however you identify the user uniquely
      if (!userId) return;

      const docRef = doc(db, 'supplierApplications', userId); // Assuming doc ID is userId
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        const appData = docSnap.data();
        setPendingApplication({ id: docSnap.id, ...appData });
        setHasSubmittedApplication(true);

        if (appData.status === 'Approved') {
          setGeneratedCredentials({
            username: appData.username,
            password: appData.password,
          });
          setModalVisible(true); // Show credentials modal only if approved
        }
      } else {
        setHasSubmittedApplication(false);
      }
    } catch (error) {
      console.error('Error checking existing application:', error);
      Alert.alert('Error', 'Could not check application status.');
    }
  };

  // Save application data to AsyncStorage
  const saveApplicationToStorage = async (applicationData) => {
    try {
      await AsyncStorage.setItem('supplierApplicationData', JSON.stringify(applicationData));
      
      // Generate and save credentials
      const credentials = generateCredentials(applicationData.email);
      await AsyncStorage.setItem('supplierCredentials', JSON.stringify(credentials));
      setGeneratedCredentials(credentials);
      
      setHasSubmittedApplication(true);
      setPendingApplication(applicationData);
    } catch (error) {
      console.error("Error saving application data:", error);
    }
  };

  // Clear application data from AsyncStorage
  const clearApplicationData = async () => {
    try {
      await AsyncStorage.removeItem('supplierApplicationData');
      await AsyncStorage.removeItem('supplierCredentials');
      setHasSubmittedApplication(false);
      setPendingApplication(null);
    } catch (error) {
      console.error("Error clearing application data:", error);
    }
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
      base64: true, // Request base64 data
    });

    console.log('Image picked');

    if (!result.canceled) {
      setBusinessPhoto(result.assets[0]);
    }
  };

  const handleSubmit = async () => {
    let newErrors = {};
    if (!companyName) newErrors.companyName = 'Company Name is required';
    if (!contactPerson) newErrors.contactPerson = 'Contact Person is required';
    if (!email) newErrors.email = 'Email is required';
    if (!phoneNumber) newErrors.phoneNumber = 'Phone Number is required';
    if (!businessType) newErrors.businessType = 'Business Type is required';
    if (!address) newErrors.address = 'Address is required';
    if (!businessPhoto) newErrors.businessPhoto = 'Business Photo is required';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setIsSubmitting(true);

    try {
      // Save form data to Firestore
      const supplierApplicationsRef = collection(db, "supplierApplications");
      
      // Create application data object
      const applicationData = {
        companyName,
        contactPerson,
        email,
        phoneNumber,
        businessType,
        address,
        // Store image metadata instead of the full base64 string to keep the document size small
        businessPhotoMetadata: {
          width: businessPhoto.width,
          height: businessPhoto.height,
          type: businessPhoto.type,
          fileName: businessPhoto.fileName || `${Date.now()}_photo.jpg`,
        },
        status: 'Pending', // Initial status of the application
        createdAt: serverTimestamp(),
        submittedAt: new Date().toISOString(),
      };
      
      // Add the document to Firestore
      const docRef = await addDoc(supplierApplicationsRef, applicationData);
      
      console.log('Supplier Application submitted with ID:', docRef.id);
      
      // Store image in a separate collection
      let imageDocId = null;
      if (businessPhoto.base64) {
        const imagesRef = collection(db, "supplierApplicationImages");
        const imageDocRef = await addDoc(imagesRef, {
          applicationId: docRef.id,
          base64Data: `data:image/jpeg;base64,${businessPhoto.base64}`,
          createdAt: serverTimestamp()
        });
        imageDocId = imageDocRef.id;
      }

      // Save application data to local storage
      const applicationStorageData = {
        applicationId: docRef.id,
        imageDocId: imageDocId,
        ...applicationData,
        submittedAt: new Date().toISOString(),
        businessPhotoUri: businessPhoto.uri,
      };
      
      // Remove base64 data before storing to localStorage to save space
      delete applicationStorageData.businessPhotoMetadata;
      
      await saveApplicationToStorage(applicationStorageData);

      const { appUsername, appPassword } = generateCredentials(email);
      await addDoc(collection(db, 'supplierCredentials'), {
        applicationId: docRef.id,
        username: appUsername,
        password: appPassword,
      });

      Alert.alert(
        'Application Submitted',
        'Your application to become a supplier has been submitted successfully.',
        [{ text: 'OK' }]
      );
      
      // Reset form after submission
      resetForm();
    } catch (error) {
      console.error("Error submitting application: ", error);
      Alert.alert(
        'Submission Error',
        'There was an error submitting your application. Please try again.',
        [{ text: 'OK' }]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form fields
  const resetForm = () => {
    setCompanyName('');
    setContactPerson('');
    setEmail('');
    setPhoneNumber('');
    setBusinessType('');
    setAddress('');
    setBusinessPhoto(null);
    setErrors({});
  };

  // Cancel application
  const handleCancelApplication = async () => {
    Alert.alert(
      'Cancel Application',
      'Are you sure you want to cancel your supplier application? This action cannot be undone.',
      [
        { text: 'No', style: 'cancel' },
        { 
          text: 'Yes, Cancel Application', 
          style: 'destructive',
          onPress: async () => {
            try {
              if (pendingApplication && pendingApplication.applicationId) {
                // Delete application from Firestore
                await deleteDoc(doc(db, "supplierApplications", pendingApplication.applicationId));
                
                // Delete image document if it exists
                if (pendingApplication.imageDocId) {
                  await deleteDoc(doc(db, "supplierApplicationImages", pendingApplication.imageDocId));
                }
                
                // Clear application data from local storage
                await clearApplicationData();
                
                Alert.alert(
                  'Application Cancelled',
                  'Your supplier application has been cancelled successfully.',
                  [{ text: 'OK' }]
                );
              }
            } catch (error) {
              console.error("Error cancelling application:", error);
              Alert.alert(
                'Error',
                'There was an error cancelling your application. Please try again.',
                [{ text: 'OK' }]
              );
            }
          }
        }
      ]
    );
  };

  // Render pending application view
  const renderPendingApplication = () => {
    if (!pendingApplication) return null;

    const { status, companyName, createdAt } = pendingApplication;
    let statusColor = theme.colors.warning; // Default for Pending
    let statusIcon = 'hourglass-outline';
    let statusText = 'Pending Review';

    if (status === 'Approved') {
      statusColor = theme.colors.success;
      statusIcon = 'checkmark-circle-outline';
      statusText = 'Application Approved!';
    } else if (status === 'Rejected') {
      statusColor = theme.colors.error;
      statusIcon = 'close-circle-outline';
      statusText = 'Application Rejected';
    } else if (status === 'Under Review') {
      statusColor = theme.colors.info; // Assuming you have an info color
      statusIcon = 'search-circle-outline';
      statusText = 'Under Review';
    }

    return (
      <View style={[styles.pendingContainer, { backgroundColor: theme.colors.surface }]}>
        <Ionicons name={statusIcon} size={80} color={statusColor} style={{ marginBottom: 20 }} />
        <Text style={[styles.pendingTitle, { color: theme.colors.text }]}>{statusText}</Text>
        <Text style={[styles.pendingSubtitle, { color: theme.colors.textMuted }]}>
          Thank you for submitting your application for {companyName}.
        </Text>
        {createdAt && (
          <Text style={[styles.pendingDate, { color: theme.colors.textMuted }]}>
            Submitted on: {new Date(createdAt.seconds * 1000).toLocaleDateString()}
          </Text>
        )}

        {status === 'Pending' && (
          <Text style={[styles.pendingInfo, { color: theme.colors.text }]}>
            Your application is currently pending review by our team. We will notify you once a decision has been made. You can check back here for status updates.
          </Text>
        )}
        {status === 'Under Review' && (
          <Text style={[styles.pendingInfo, { color: theme.colors.text }]}>
            Your application is actively being reviewed. We appreciate your patience.
          </Text>
        )}
        {status === 'Rejected' && (
          <Text style={[styles.pendingInfo, { color: theme.colors.error }]}>
            We regret to inform you that your application was not approved at this time. Please contact support for more information if needed.
          </Text>
        )}
        {status === 'Approved' && (
          <View style={{ alignItems: 'center', marginTop: 20 }}>
            <Text style={[styles.pendingInfo, { color: theme.colors.success, textAlign: 'center' }]}>
              Congratulations! Your supplier account is ready. Use the credentials shown to log in.
            </Text>
            <TouchableOpacity
              style={[styles.loginButton, { backgroundColor: theme.colors.primary }]} 
              onPress={() => {
                setModalVisible(false); // Close credentials modal if open
                navigation.navigate('SupplierLogin'); // Navigate to login screen
              }}
            >
              <Ionicons name="log-in-outline" size={22} color={theme.colors.buttonText || 'white'} style={styles.buttonIcon} />
              <Text style={[styles.loginButtonText, { color: theme.colors.buttonText || 'white' }]}>Proceed to Login</Text>
            </TouchableOpacity>
          </View>
        )}
        
        {/* Button to manually check status or refresh - Optional */}
        <TouchableOpacity 
          style={[styles.refreshButton, { borderColor: theme.colors.primary }]} 
          onPress={checkExistingApplication}
          disabled={isSubmitting} // You might need an isCheckingStatus state
        >
          <Ionicons name="refresh-outline" size={20} color={theme.colors.primary} style={styles.buttonIcon} />
          <Text style={[styles.refreshButtonText, { color: theme.colors.primary }]}>Refresh Status</Text>
        </TouchableOpacity>

      </View>
    );
  };

  // Main render method
  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.contentContainer}
      keyboardShouldPersistTaps="handled"
    >
      {hasSubmittedApplication ? (
        // Show pending application view
        renderPendingApplication()
      ) : (
        // Show application form
        <>
          <View style={styles.formHeader}>
            <Text style={[styles.title, { color: theme.colors.text }]}>Supplier Application</Text>
            <Text style={[styles.subtitle, { color: theme.colors.textMuted || theme.colors.text }]}>
              Fill in the details to join our network of suppliers.
            </Text>
          </View>

          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Company Details</Text>
            
            <View style={styles.inputGroup}>
              <Ionicons name="business-outline" size={20} color={focusedField === 'companyName' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  { 
                    borderColor: focusedField === 'companyName' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.companyName && styles.inputError
                ]}
                placeholder="Company Name"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={companyName}
                onChangeText={setCompanyName}
                onFocus={() => handleFocus('companyName')}
                onBlur={handleBlur}
              />
            </View>
            {errors.companyName && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.companyName}</Text>}

            <View style={styles.inputGroup}>
              <Ionicons name="briefcase-outline" size={20} color={focusedField === 'businessType' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  { 
                    borderColor: focusedField === 'businessType' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.businessType && styles.inputError
                ]}
                placeholder="Type of Business (e.g., Retail, Wholesale)"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={businessType}
                onChangeText={setBusinessType}
                onFocus={() => handleFocus('businessType')}
                onBlur={handleBlur}
              />
            </View>
            {errors.businessType && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.businessType}</Text>}
          </View>

          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Contact Information</Text>
            <View style={styles.inputGroup}>
              <Ionicons name="person-outline" size={20} color={focusedField === 'contactPerson' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  { 
                    borderColor: focusedField === 'contactPerson' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.contactPerson && styles.inputError
                ]}
                placeholder="Contact Person's Full Name"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={contactPerson}
                onChangeText={setContactPerson}
                onFocus={() => handleFocus('contactPerson')}
                onBlur={handleBlur}
              />
            </View>
            {errors.contactPerson && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.contactPerson}</Text>}

            <View style={styles.inputGroup}>
              <Ionicons name="mail-outline" size={20} color={focusedField === 'email' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  { 
                    borderColor: focusedField === 'email' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.email && styles.inputError
                ]}
                placeholder="Email Address"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                onFocus={() => handleFocus('email')}
                onBlur={handleBlur}
              />
            </View>
            {errors.email && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.email}</Text>}

            <View style={styles.inputGroup}>
              <Ionicons name="call-outline" size={20} color={focusedField === 'phoneNumber' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  { 
                    borderColor: focusedField === 'phoneNumber' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.phoneNumber && styles.inputError
                ]}
                placeholder="Phone Number"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                keyboardType="phone-pad"
                onFocus={() => handleFocus('phoneNumber')}
                onBlur={handleBlur}
              />
            </View>
            {errors.phoneNumber && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.phoneNumber}</Text>}
          </View>

          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Business Address</Text>
            <View style={styles.inputGroup}>
              <Ionicons name="location-outline" size={20} color={focusedField === 'address' ? theme.colors.primary : theme.colors.icon} style={styles.inputIcon} />
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { 
                    borderColor: focusedField === 'address' ? theme.colors.primary : theme.colors.border,
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text
                  },
                  errors.address && styles.inputError
                ]}
                placeholder="Full Business Address"
                placeholderTextColor={theme.colors.placeholder || '#888'}
                value={address}
                onChangeText={setAddress}
                multiline
                numberOfLines={3}
                onFocus={() => handleFocus('address')}
                onBlur={handleBlur}
              />
            </View>
            {errors.address && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.address}</Text>}
          </View>

          <View style={styles.formSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Business Photo</Text>
            <TouchableOpacity style={[styles.photoButton, { backgroundColor: theme.colors.secondary || theme.colors.primary }]} onPress={pickImage}>
              <Ionicons name="camera-outline" size={22} color={theme.colors.buttonText || 'white'} style={styles.buttonIcon} />
              <Text style={[styles.photoButtonText, { color: theme.colors.buttonText || 'white' }]}>
                {businessPhoto ? 'Change Photo' : 'Upload Business Photo'}
              </Text>
            </TouchableOpacity>
            {businessPhoto && (
              <View style={styles.imagePreviewContainer}>
                <Image source={{ uri: businessPhoto.uri }} style={styles.businessPhoto} />
                <TouchableOpacity onPress={() => setBusinessPhoto(null)} style={styles.removeImageButton}>
                  <Ionicons name="close-circle" size={24} color={theme.colors.error} />
                </TouchableOpacity>
              </View>
            )}
             {errors.businessPhoto && <Text style={styles.errorText}><Ionicons name="alert-circle-outline" size={14} color={theme.colors.error} /> {errors.businessPhoto}</Text>}
          </View>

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
              <ActivityIndicator size="small" color={theme.colors.buttonText || 'white'} />
            ) : (
              <Text style={[styles.submitButtonText, { color: theme.colors.buttonText || 'white' }]}>Submit Application</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
              style={styles.loginLink} 
              onPress={() => navigation.navigate('SupplierLogin')} // Assuming 'SupplierLogin' is your route name
            >
              <Text style={[styles.loginLinkText, { color: theme.colors.primary }]}>
                Already have an account? Login
              </Text>
            </TouchableOpacity>
        </>
      )}
      {/* ... (keep Modal for credentials as it is) ... */}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingVertical: 25,
  },
  formHeader: {
    marginBottom: 30,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  formSection: {
    marginBottom: 25,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 15,
  },
  inputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 12, // Spacing for error message
  },
  inputIcon: {
    paddingHorizontal: 12,
  },
  input: {
    flex: 1,
    height: 50,
    paddingVertical: 10,
    paddingRight: 15, // Ensure space from right edge
    fontSize: 16,
    borderLeftWidth: 1, // Separator for icon
    borderLeftColor: '#eee', // Light separator color
  },
  textArea: {
    height: 100, // Taller for multiline
    textAlignVertical: 'top', // Align text to top for multiline
    paddingTop: 15,
  },
  inputError: {
    borderColor: '#D32F2F', // A standard error red
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 13,
    marginBottom: 10,
    marginLeft: 5, // Align with input field generally
    flexDirection: 'row', // To align icon and text
    alignItems: 'center',
  },
  photoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    marginBottom: 15,
    elevation: 2, // Subtle shadow for Android
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  buttonIcon: {
    marginRight: 10,
  },
  photoButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  imagePreviewContainer: {
    position: 'relative',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 15,
  },
  businessPhoto: {
    width: 150,
    height: 150,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  removeImageButton: {
    position: 'absolute',
    top: -10,
    right: Platform.OS === 'ios' ? '25%' : '20%', // Adjust for better positioning
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderRadius: 15,
    padding: 2,
  },
  submitButton: {
    paddingVertical: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  submitButtonText: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loginLink: {
    marginTop: 25,
    alignItems: 'center',
  },
  loginLinkText: {
    fontSize: 15,
    textDecorationLine: 'underline',
  },
  pendingContainer: {
    flex: 1, // Ensure it takes full screen
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderRadius: 10, // Added for consistency if you use a card-like surface
  },
  pendingTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    textAlign: 'center',
  },
  pendingSubtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  pendingDate: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    fontStyle: 'italic',
  },
  pendingInfo: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 25,
    lineHeight: 22,
  },
  loginButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 8,
    marginTop: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  refreshButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 25,
    borderRadius: 8,
    borderWidth: 1.5,
    marginTop: 30,
  },
  refreshButtonText: {
    fontSize: 15,
    fontWeight: '500',
  },
});

export default SupplierApplicationForm;