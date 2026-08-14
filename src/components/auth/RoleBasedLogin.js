import React, { useState, useEffect, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Alert, 
  ActivityIndicator,
  Image,
  Dimensions,
  StatusBar,
  ImageBackground,
  Animated,
  SafeAreaView,
  KeyboardAvoidingView,
  Platform,
  ScrollView
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Typography from '../ui/Typography';

const { width, height } = Dimensions.get('window');

/**
 * Role-based login component for different actors in the system
 * @param {Object} props - Component props
 * @param {string} props.role - The role to authenticate for (e.g., 'supplier', 'campus requester')
 * @param {Function} props.onLoginSuccess - Function to call after successful login
 * @param {Function} props.onCancel - Function to call when user cancels login
 */
const RoleBasedLogin = ({ role, onLoginSuccess, onCancel, navigation }) => {
  const { theme } = useTheme();
  const { login, loading, error } = useAuth();
  
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const inputSlideAnim = useRef(new Animated.Value(100)).current;
  const buttonScaleAnim = useRef(new Animated.Value(1)).current;

  // Clear any previous errors when role changes
  useEffect(() => {
    setLoginError('');
  }, [role]);

  // Update error message when auth context error changes
  useEffect(() => {
    if (error) {
      setLoginError(error);
    }
  }, [error]);
  
  // Animate elements when component mounts
  useEffect(() => {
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

  const togglePasswordVisibility = () => {
    setPasswordVisible(!passwordVisible);
  };

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setLoginError('Username and password are required');
      return;
    }

    // Animate button press
    Animated.sequence([
      Animated.timing(buttonScaleAnim, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScaleAnim, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();

    try {
      const result = await login(username, password, role);
      
      if (result.success) {
        setLoginError('');
        if (onLoginSuccess) {
          onLoginSuccess();
        }
      } else {
        setLoginError(result.message || 'Invalid credentials');
      }
    } catch (err) {
      setLoginError('Login failed. Please try again.');
      console.error('Login error:', err);
    }
  };

  // Navigate to supplier application form
  const handleBecomeSupplier = () => {
    navigation.navigate('SupplierApplicationForm');
  };

  // Format role name for display
  const formatRoleName = (roleName) => {
    if (!roleName) return '';
    
    // Replace hyphens and underscores with spaces
    const nameWithSpaces = roleName.replace(/[-_]/g, ' ');
    
    // Capitalize each word
    return nameWithSpaces
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <StatusBar barStyle="light-content" />
      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardAvoidView}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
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
            <Typography 
              variant="h2" 
              style={[styles.title, { color: theme.colors.text }]}
            >
              {formatRoleName(role)} Login
            </Typography>
            
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              Enter your credentials to continue
            </Text>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Username</Text>
              <View style={styles.inputWithIcon}>
                <Ionicons name="person-outline" size={22} color={theme.colors.primary} style={styles.inputIcon} />
                <Input
                  placeholder="Enter your username"
                  value={username}
                  onChangeText={setUsername}
                  containerStyle={styles.inputContainer}
                  inputStyle={[styles.input, { color: theme.colors.text }]}
                  error={loginError ? ' ' : undefined}
                />
              </View>
            </View>
            
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Password</Text>
              <View style={styles.inputWithIcon}>
                <Ionicons name="lock-closed-outline" size={22} color={theme.colors.primary} style={styles.inputIcon} />
                <Input
                  placeholder="Enter your password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!passwordVisible}
                  containerStyle={styles.inputContainer}
                  inputStyle={[styles.input, { color: theme.colors.text }]}
                  error={loginError}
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
            
            {loginError ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={18} color={theme.colors.error} style={styles.errorIcon} />
                <Text style={[styles.errorText, { color: theme.colors.error }]}>{loginError}</Text>
              </View>
            ) : null}
            
            <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
              <View style={styles.buttonContainer}>
                <Button
                  variant="primary"
                  onPress={handleLogin}
                  isLoading={loading}
                  style={[styles.loginButton, { backgroundColor: theme.colors.primary }]}
                  textStyle={styles.buttonText}
                  loadingColor="#FFFFFF"
                >
                  <View style={styles.buttonContent}>
                    <Text style={styles.buttonText}>Login</Text>
                    {!loading && <Ionicons name="arrow-forward" size={20} color="#FFFFFF" style={styles.buttonIcon} />}
                  </View>
                </Button>
                
                {onCancel && (
                  <Button
                    variant="outline"
                    onPress={onCancel}
                    style={[styles.cancelButton, { borderColor: theme.colors.border }]}
                    textStyle={{ color: theme.colors.text }}
                  >
                    Cancel
                  </Button>
                )}
              </View>
            </Animated.View>
            
            {role === 'supplier' && (
              <View style={styles.becomeSupplierContainer}>
                <View style={styles.dividerContainer}>
                  <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
                  <Text style={[styles.orText, { color: theme.colors.textSecondary }]}>or</Text>
                  <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
                </View>
                <Button
                  variant="secondary"
                  onPress={handleBecomeSupplier}
                  style={[styles.becomeSupplierButton, { backgroundColor: theme.colors.surface, borderColor: theme.colors.primary }]}
                  textStyle={{ color: theme.colors.primary }}
                >
                  <View style={styles.buttonContent}>
                    <Ionicons name="business-outline" size={20} color={theme.colors.primary} style={{ marginRight: 8 }} />
                    <Text style={{ color: theme.colors.primary, fontWeight: 'bold' }}>Become a Supplier</Text>
                  </View>
                </Button>
              </View>
            )}
          </Animated.View>
        </ScrollView>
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
  scrollContent: {
    flexGrow: 1,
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
  inputContainer: {
    flex: 1,
    marginBottom: 0,
  },
  input: {
    height: 55,
    borderRadius: 12,
    paddingLeft: 45,
    fontSize: 16,
  },
  eyeIconContainer: {
    padding: 10,
    position: 'absolute',
    right: 5,
    zIndex: 1,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingHorizontal: 10,
  },
  errorIcon: {
    marginRight: 8,
  },
  errorText: {
    fontSize: 14,
  },
  buttonContainer: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  buttonIcon: {
    marginLeft: 8,
  },
  loginButton: {
    flex: 1,
    marginRight: 8,
    height: 55,
    borderRadius: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  cancelButton: {
    flex: 1,
    marginLeft: 8,
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
  },
  becomeSupplierContainer: {
    marginTop: 10,
    alignItems: 'center',
    width: '100%',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    marginBottom: 20,
  },
  divider: {
    flex: 1,
    height: 1,
  },
  orText: {
    marginHorizontal: 15,
    fontSize: 16,
  },
  becomeSupplierButton: {
    width: '100%',
    height: 55,
    borderRadius: 12,
    borderWidth: 1,
  },
});

export default RoleBasedLogin;
