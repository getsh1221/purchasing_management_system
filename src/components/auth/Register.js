import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons } from '@expo/vector-icons';


const Register = ({ navigation }) => {
  const { theme } = useTheme();
  
  // Basic account information
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  
  // Company information
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  
  // Business details
  const [taxId, setTaxId] = useState('');
  const [businessLicense, setBusinessLicense] = useState('');
  const [yearsInBusiness, setYearsInBusiness] = useState('');
  const [businessType, setBusinessType] = useState('');
  
  // Additional information
  const [specialization, setSpecialization] = useState('');
  const [previousExperience, setPreviousExperience] = useState('');
  
  // Form validation
  const [errors, setErrors] = useState({});
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Validate the current step
  const validateCurrentStep = () => {
    const newErrors = {};
    
    if (currentStep === 1) {
      // Validate account information
      if (!username.trim()) newErrors.username = 'Username is required';
      if (!password) newErrors.password = 'Password is required';
      if (password.length < 8) newErrors.password = 'Password must be at least 8 characters';
      if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match';
    } 
    else if (currentStep === 2) {
      // Validate company information
      if (!companyName.trim()) newErrors.companyName = 'Company name is required';
      if (!email.trim()) newErrors.email = 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) newErrors.email = 'Invalid email format';
      if (!phone.trim()) newErrors.phone = 'Phone number is required';
      if (!address.trim()) newErrors.address = 'Address is required';
    }
    else if (currentStep === 3) {
      // Validate business details
      if (!taxId.trim()) newErrors.taxId = 'Tax ID is required';
      if (!businessLicense.trim()) newErrors.businessLicense = 'Business license number is required';
      if (!yearsInBusiness.trim()) newErrors.yearsInBusiness = 'Years in business is required';
      if (!businessType.trim()) newErrors.businessType = 'Business type is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Handle next step
  const handleNextStep = () => {
    if (validateCurrentStep()) {
      setCurrentStep(currentStep + 1);
    }
  };

  // Handle previous step
  const handlePrevStep = () => {
    setCurrentStep(currentStep - 1);
  };

  // Handle form submission
  const handleRegister = async () => {
    if (!validateCurrentStep()) return;
    
    setIsSubmitting(true);
    
    try {
      // Here you would call your API to register the supplier
      console.log('Registering supplier with data:', { 
        username, 
        password,
        companyName,
        email,
        phone,
        address,
        taxId,
        businessLicense,
        yearsInBusiness,
        businessType,
        specialization,
        previousExperience
      });
      
      // Simulate API call
      setTimeout(() => {
        Alert.alert(
          'Registration Successful',
          'Your supplier account has been created and is pending approval. You will be notified once your account is approved.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
        setIsSubmitting(false);
      }, 1500);
    } catch (error) {
      console.error('Registration error:', error);
      Alert.alert('Registration Failed', 'An error occurred during registration. Please try again.');
      setIsSubmitting(false);
    }
  };

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const toggleConfirmPasswordVisibility = () => {
    setConfirmPasswordVisible(!confirmPasswordVisible);
  };

  // Render error message for a field
  const renderError = (fieldName) => {
    if (errors[fieldName]) {
      return <Text style={styles.errorText}>{errors[fieldName]}</Text>;
    }
    return null;
  };

  // Render step indicator
  const renderStepIndicator = () => {
    return (
      <View style={styles.stepIndicatorContainer}>
        {[1, 2, 3, 4].map((step) => (
          <View 
            key={step} 
            style={[
              styles.stepDot, 
              currentStep === step ? styles.activeDot : {},
              currentStep > step ? styles.completedDot : {},
              { 
                backgroundColor: currentStep === step 
                  ? theme.colors.primary 
                  : currentStep > step 
                    ? theme.colors.success 
                    : theme.colors.border 
              }
            ]}
          >
            {currentStep > step && (
              <Ionicons name="checkmark" size={12} color="white" />
            )}
          </View>
        ))}
        <View style={styles.stepLine} />
      </View>
    );
  };

  // Render step 1: Account Information
  const renderStep1 = () => {
    return (
      <View style={styles.formStep}>
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Account Information
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          Create your login credentials
        </Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Username</Text>
          <TextInput
            style={[
              styles.input, 
              errors.username && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.username ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter username"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={username}
            onChangeText={setUsername}
          />
          {renderError('username')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput, 
                errors.password && styles.inputError,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: errors.password ? theme.colors.error : theme.colors.border,
                  color: theme.colors.text
                }
              ]}
              placeholder="Enter password"
              placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!passwordVisible}
            />
            <TouchableOpacity style={styles.eyeIconContainer} onPress={togglePasswordVisibility}>
              <Ionicons
                name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color={theme.colors.icon}
              />
            </TouchableOpacity>
          </View>
          {renderError('password')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Confirm Password</Text>
          <View style={styles.passwordContainer}>
            <TextInput
              style={[
                styles.passwordInput, 
                errors.confirmPassword && styles.inputError,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: errors.confirmPassword ? theme.colors.error : theme.colors.border,
                  color: theme.colors.text
                }
              ]}
              placeholder="Confirm password"
              placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!confirmPasswordVisible}
            />
            <TouchableOpacity style={styles.eyeIconContainer} onPress={toggleConfirmPasswordVisibility}>
              <Ionicons
                name={confirmPasswordVisible ? 'eye-off-outline' : 'eye-outline'}
                size={24}
                color={theme.colors.icon}
              />
            </TouchableOpacity>
          </View>
          {renderError('confirmPassword')}
        </View>
      </View>
    );
  };

  // Render step 2: Company Information
  const renderStep2 = () => {
    return (
      <View style={styles.formStep}>
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Company Information
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          Tell us about your company
        </Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Company Name</Text>
          <TextInput
            style={[
              styles.input, 
              errors.companyName && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.companyName ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter company name"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={companyName}
            onChangeText={setCompanyName}
          />
          {renderError('companyName')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Email Address</Text>
          <TextInput
            style={[
              styles.input, 
              errors.email && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.email ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter email address"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          {renderError('email')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Phone Number</Text>
          <TextInput
            style={[
              styles.input, 
              errors.phone && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.phone ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter phone number"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />
          {renderError('phone')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Business Address</Text>
          <TextInput
            style={[
              styles.input, 
              errors.address && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.address ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter business address"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={address}
            onChangeText={setAddress}
          />
          {renderError('address')}
        </View>
      </View>
    );
  };

  // Render step 3: Business Details
  const renderStep3 = () => {
    return (
      <View style={styles.formStep}>
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Business Details
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          Provide your business credentials
        </Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Tax ID / TIN</Text>
          <TextInput
            style={[
              styles.input, 
              errors.taxId && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.taxId ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter tax identification number"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={taxId}
            onChangeText={setTaxId}
          />
          {renderError('taxId')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Business License Number</Text>
          <TextInput
            style={[
              styles.input, 
              errors.businessLicense && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.businessLicense ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Enter business license number"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={businessLicense}
            onChangeText={setBusinessLicense}
          />
          {renderError('businessLicense')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Years in Business</Text>
          <TextInput
            style={[
              styles.input, 
              errors.yearsInBusiness && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.yearsInBusiness ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="How many years in business?"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={yearsInBusiness}
            onChangeText={setYearsInBusiness}
            keyboardType="numeric"
          />
          {renderError('yearsInBusiness')}
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Business Type</Text>
          <TextInput
            style={[
              styles.input, 
              errors.businessType && styles.inputError,
              {
                backgroundColor: theme.colors.surface,
                borderColor: errors.businessType ? theme.colors.error : theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="E.g., Corporation, LLC, Partnership"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={businessType}
            onChangeText={setBusinessType}
          />
          {renderError('businessType')}
        </View>
      </View>
    );
  };

  // Render step 4: Additional Information
  const renderStep4 = () => {
    return (
      <View style={styles.formStep}>
        <Text style={[styles.stepTitle, { color: theme.colors.text }]}>
          Additional Information
        </Text>
        <Text style={[styles.stepDescription, { color: theme.colors.textSecondary }]}>
          Tell us more about your expertise
        </Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Specialization</Text>
          <TextInput
            style={[
              styles.input, 
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="What products/services do you specialize in?"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={specialization}
            onChangeText={setSpecialization}
          />
        </View>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.inputLabel, { color: theme.colors.text }]}>Previous Experience</Text>
          <TextInput
            style={[
              styles.textArea, 
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text
              }
            ]}
            placeholder="Describe your relevant experience and past projects"
            placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
            value={previousExperience}
            onChangeText={setPreviousExperience}
            multiline={true}
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
        
        <View style={styles.termsContainer}>
          <Ionicons
            name="information-circle-outline"
            size={20}
            color={theme.colors.textSecondary}
            style={styles.infoIcon}
          />
          <Text style={[styles.termsText, { color: theme.colors.textSecondary }]}>
            By registering, you agree to our Terms of Service and Privacy Policy. Your information will be reviewed by our team.
          </Text>
        </View>
      </View>
    );
  };

  // Render the current step
  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1();
      case 2:
        return renderStep2();
      case 3:
        return renderStep3();
      case 4:
        return renderStep4();
      default:
        return null;
    }
  };

  // Render navigation buttons
  const renderNavButtons = () => {
    return (
      <View style={styles.navButtons}>
        {currentStep > 1 && (
          <TouchableOpacity
            style={[styles.backButton, { borderColor: theme.colors.border }]}
            onPress={handlePrevStep}
            disabled={isSubmitting}
          >
            <Text style={[styles.backButtonText, { color: theme.colors.text }]}>Back</Text>
          </TouchableOpacity>
        )}
        
        {currentStep < 4 ? (
          <TouchableOpacity
            style={[styles.nextButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleNextStep}
            disabled={isSubmitting}
          >
            <Text style={styles.nextButtonText}>Next</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[
              styles.submitButton, 
              { backgroundColor: isSubmitting ? theme.colors.disabled : theme.colors.primary }
            ]}
            onPress={handleRegister}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <Text style={styles.submitButtonText}>Submitting...</Text>
            ) : (
              <Text style={styles.submitButtonText}>Submit Application</Text>
            )}
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={{ flex: 1 }}
    >
      <ScrollView 
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        contentContainerStyle={styles.contentContainer}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={[styles.title, { color: theme.colors.text }]}>Supplier Registration</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Join our network of trusted suppliers
          </Text>
        </View>
        
        {renderStepIndicator()}
        {renderCurrentStep()}
        {renderNavButtons()}
        
        <TouchableOpacity 
          style={styles.loginLink} 
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={[styles.linkText, { color: theme.colors.primary }]}>
            Already have an account? Login
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  appName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 50,
    backgroundColor: 'white',
    borderRadius: 5,
    paddingHorizontal: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  passwordContainer: {
    flexDirection: 'row', // To align TextInput and Icon horizontally
    alignItems: 'center',
    width: '100%',
    marginBottom: 10,
  },
  passwordInput: {
    flex: 1, // Take up most of the space
    height: 50,
    backgroundColor: 'white',
    borderRadius: 5,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  eyeIconContainer: {
    padding: 10, // Add some padding for touch area
    marginLeft: -45, // Adjust position to overlay on TextInput
  },
  button: {
    width: '100%',
    height: 50,
    backgroundColor: '#007AFF',
    borderRadius: 5,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  linkText: {
    color: '#007AFF',
    marginTop: 15,
  },
});

export default Register;