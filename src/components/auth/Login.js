import React, { useState, useRef, useEffect } from 'react';
import { 
  View, 
  Text, 
  TextInput, 
  TouchableOpacity, 
  StyleSheet, 
  Image, 
  Alert, 
  Dimensions, 
  StatusBar, 
  ImageBackground,
  Animated,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import SelectDropdown from 'react-native-select-dropdown';

const { width, height } = Dimensions.get('window');

const Login = () => {
  const { theme } = useTheme();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [selectedRole, setSelectedRole] = useState(null);
  const navigation = useNavigation();
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const inputSlideAnim = useRef(new Animated.Value(100)).current;
  
  useEffect(() => {
    // Animate elements when component mounts
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(inputSlideAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      })
    ]).start();
  }, []);


  const handleLogin = () => {
    // Validate inputs
    if (!username.trim() || !password.trim() || !selectedRole) {
      Alert.alert(
        'Missing Information',
        'Please enter username, password and select your role',
        [{ text: 'OK' }]
      );
      return;
    }
    
    // Check for hardcoded credentials "1234" for both username and password
    if (username === '1234' && password === '1234') {
      // Animate button press
      Animated.sequence([
        Animated.timing(scaleAnim, {
          toValue: 0.95,
          duration: 100,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 100,
          useNativeDriver: true,
        }),
      ]).start(() => {
        console.log('Login Successful');
        navigation.navigate(selectedRole.title || 'Department Head');
      });
    } else {
      // Incorrect credentials - show an alert
      Alert.alert(
        'Login Failed',
        'Incorrect username or password. Please use "1234" for both.',
        [{ text: 'OK' }]
      );
      console.log('Login Failed');
    }
  };

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const roles = [
    { title: 'Campus Police', icon: 'shield-account' },
    { title: 'Department Head', icon: 'account-tie' },
    { title: 'Cafeteria', icon: 'food-fork-drink' },
    { title: 'Procurement', icon: 'shopping' },
    { title: 'Administration', icon: 'office-building' },
  ];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidView}
      >
        {/* Hero Section with Gradient Overlay */}
        <View style={styles.heroContainer}>
          <ImageBackground 
            source={require('../../../assets/logo.png')} 
            style={styles.heroBg}
            resizeMode="contain"
            imageStyle={styles.heroBgImage}
          >
            <View style={[styles.heroGradient, { backgroundColor: theme.colors.primary }]}>
              <View style={styles.heroContent}>
                <Animated.View style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }]
                }}>
                  <Image 
                    source={require('../../../assets/logo.png')} 
                    style={styles.logo} 
                    resizeMode="contain"
                  />
                </Animated.View>
                
                <Animated.View style={{
                  opacity: fadeAnim,
                  transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
                }}>
                  <Text style={styles.heroTitle}>Woldia University</Text>
                  <Text style={styles.heroSubtitle}>Procurement Management System</Text>
                </Animated.View>
              </View>
            </View>
          </ImageBackground>
        </View>

        {/* Login Form Section */}
        <Animated.View 
          style={[
            styles.formContainer, 
            { 
              backgroundColor: theme.colors.surface,
              opacity: fadeAnim,
              transform: [{ translateY: inputSlideAnim }]
            }
          ]}
        >
          <Text style={[styles.title, { color: theme.colors.text }]}>Welcome Back</Text>
          <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
            Sign in to continue to your account
          </Text>
          
          {/* Role Selection */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Select Your Role</Text>
            <SelectDropdown
              data={roles}
              onSelect={(selectedItem, index) => {
                console.log(selectedItem, index);
                setSelectedRole(selectedItem);
              }}
              defaultButtonText="Select your role"
              buttonTextAfterSelection={(selectedItem) => selectedItem.title}
              renderButton={(selectedItem, isOpened) => {
                return (
                  <View style={[styles.dropdownButtonStyle, { 
                    borderColor: theme.colors.border,
                    backgroundColor: theme.colors.background
                  }]}>
                    {selectedItem && (
                      <MaterialCommunityIcons name={selectedItem.icon} size={22} color={theme.colors.primary} style={styles.dropdownButtonIconStyle} />
                    )}
                    <Text style={[styles.dropdownButtonTxtStyle, { color: theme.colors.text }]}>
                      {(selectedItem && selectedItem.title) || 'Select your role'}
                    </Text>
                    <Ionicons 
                      name={isOpened ? 'chevron-up' : 'chevron-down'} 
                      size={22} 
                      color={theme.colors.primary} 
                      style={styles.dropdownButtonArrowStyle} 
                    />
                  </View>
                );
              }}
              renderItem={(item, index, isSelected) => {
                return (
                  <View style={[
                    styles.dropdownItemStyle, 
                    isSelected && { backgroundColor: theme.colors.primary + '20' }
                  ]}>
                    <MaterialCommunityIcons 
                      name={item.icon} 
                      size={22} 
                      color={theme.colors.primary} 
                      style={styles.dropdownItemIconStyle} 
                    />
                    <Text style={[styles.dropdownItemTxtStyle, { color: theme.colors.text }]}>
                      {item.title}
                    </Text>
                  </View>
                );
              }}
              showsVerticalScrollIndicator={false}
              dropdownStyle={[styles.dropdownMenuStyle, { backgroundColor: theme.colors.background }]}
            />
          </View>

          {/* Username Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Username</Text>
            <View style={styles.inputWithIcon}>
              <Ionicons name="person-outline" size={22} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  color: theme.colors.text
                }]}
                placeholder="Enter your username"
                placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
                value={username}
                onChangeText={setUsername}
              />
            </View>
          </View>
          
          {/* Password Input */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Password</Text>
            <View style={styles.inputWithIcon}>
              <Ionicons name="lock-closed-outline" size={22} color={theme.colors.primary} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, {
                  backgroundColor: theme.colors.background,
                  borderColor: theme.colors.border,
                  color: theme.colors.text
                }]}
                placeholder="Enter your password"
                placeholderTextColor={theme.isDarkMode ? '#888' : '#666'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!passwordVisible}
              />
              <TouchableOpacity style={styles.eyeIconContainer} onPress={togglePasswordVisibility}>
                <Ionicons
                  name={passwordVisible ? 'eye-off-outline' : 'eye-outline'}
                  size={22}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>
          
          <TouchableOpacity style={styles.forgotPasswordContainer}>
            <Text style={[styles.forgotPasswordText, { color: theme.colors.primary }]}>
              Forgot Password?
            </Text>
          </TouchableOpacity>
          
          <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
            <TouchableOpacity
              style={[styles.button, { backgroundColor: theme.colors.primary }]}
              onPress={handleLogin}
              activeOpacity={0.8}
            >
              <Text style={styles.buttonText}>Sign In</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" style={styles.buttonIcon} />
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.footerTextContainer}>
            <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
              Don't have an account?
            </Text>
            <TouchableOpacity>
              <Text style={[styles.linkText, { color: theme.colors.primary }]}>
                Contact Admin
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keyboardAvoidView: {
    flex: 1,
  },
  heroContainer: {
    height: height * 0.35,
    overflow: 'hidden',
  },
  heroBg: {
    width: '100%',
    height: '100%',
  },
  heroBgImage: {
    opacity: 0.2,
  },
  heroGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroContent: {
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  logo: {
    width: 100,
    height: 100,
    marginBottom: 15,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: 18,
    color: '#FFFFFF',
    textAlign: 'center',
    marginTop: 5,
    opacity: 0.9,
  },
  formContainer: {
    flex: 1,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    marginTop: -30,
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 20,
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 25,
    textAlign: 'center',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
    fontWeight: '500',
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  inputIcon: {
    position: 'absolute',
    left: 15,
    zIndex: 1,
  },
  input: {
    flex: 1,
    height: 55,
    borderRadius: 12,
    paddingHorizontal: 45,
    borderWidth: 1,
    fontSize: 16,
  },
  eyeIconContainer: {
    padding: 10,
    position: 'absolute',
    right: 5,
  },
  forgotPasswordContainer: {
    alignSelf: 'flex-end',
    marginBottom: 25,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '500',
  },
  button: {
    width: '100%',
    height: 55,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonIcon: {
    marginLeft: 8,
  },
  footerTextContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 14,
    marginRight: 5,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  
  // Dropdown styles
  dropdownButtonStyle: {
    width: '100%',
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20
  },
  dropdownButtonTxtStyle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: '#151E26',
  },
  dropdownButtonArrowStyle: {
    fontSize: 28,
  },
  dropdownButtonIconStyle: {
    fontSize: 28,
    marginRight: 8,
  },
  dropdownMenuStyle: {
    backgroundColor: '#E9ECEF',
    borderRadius: 8,
  },
  dropdownItemStyle: {
    width: '100%',
    flexDirection: 'row',
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dropdownItemTxtStyle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '500',
    color: '#151E26',
  },
  dropdownItemIconStyle: {
    fontSize: 28,
    marginRight: 8,
  },



});

export default Login; 