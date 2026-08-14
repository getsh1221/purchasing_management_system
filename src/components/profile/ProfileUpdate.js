import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { Ionicons } from '@expo/vector-icons';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Typography from '../ui/Typography';

const ProfileUpdate = () => {
  const { theme } = useTheme();
  const { currentUser, updateCredentials } = useAuth();

  const [newUsername, setNewUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (newUsername && newUsername.length < 4) {
      newErrors.newUsername = 'Username must be at least 4 characters';
    }

    if (newPassword) {
      if (newPassword.length < 8) {
        newErrors.newPassword = 'Password must be at least 8 characters';
      }
      if (newPassword !== confirmNewPassword) {
        newErrors.confirmNewPassword = 'Passwords do not match';
      }
    }

    if (!currentPassword) {
      newErrors.currentPassword = 'Current password is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleUpdateCredentials = async () => {
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const result = await updateCredentials(
        newUsername || undefined,
        newPassword || undefined,
        currentPassword
      );

      if (result.success) {
        Alert.alert('Success', 'Your credentials have been updated successfully');
        // Clear form
        setNewUsername('');
        setCurrentPassword('');
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        Alert.alert('Error', result.message || 'Failed to update credentials');
      }
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Ionicons name="person-circle" size={40} color={theme.colors.primary} />
          <View style={styles.headerText}>
            <Typography variant="h2" style={{ color: theme.colors.text }}>
              Profile Settings
            </Typography>
            <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>
              Update your login credentials
            </Typography>
          </View>
        </View>

        <View style={styles.currentInfo}>
          <Typography variant="h3" style={{ color: theme.colors.text, marginBottom: 10 }}>
            Current Information
          </Typography>
          <View style={styles.infoRow}>
            <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>
              Username:
            </Typography>
            <Typography variant="body" style={{ color: theme.colors.text }}>
              {currentUser?.username}
            </Typography>
          </View>
          <View style={styles.infoRow}>
            <Typography variant="subtitle" style={{ color: theme.colors.textSecondary }}>
              Role:
            </Typography>
            <Typography variant="body" style={{ color: theme.colors.text }}>
              {currentUser?.role}
            </Typography>
          </View>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Typography variant="subtitle" style={{ color: theme.colors.text }}>
              New Username (optional)
            </Typography>
            <View style={styles.inputWithIcon}>
              <Ionicons name="person-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <Input
                value={newUsername}
                onChangeText={setNewUsername}
                placeholder="Enter new username"
                error={errors.newUsername}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Typography variant="subtitle" style={{ color: theme.colors.text }}>
              Current Password
            </Typography>
            <View style={styles.inputWithIcon}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <Input
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                secureTextEntry={!showCurrentPassword}
                error={errors.currentPassword}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowCurrentPassword(!showCurrentPassword)}
              >
                <Ionicons
                  name={showCurrentPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Typography variant="subtitle" style={{ color: theme.colors.text }}>
              New Password (optional)
            </Typography>
            <View style={styles.inputWithIcon}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <Input
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Enter new password"
                secureTextEntry={!showNewPassword}
                error={errors.newPassword}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowNewPassword(!showNewPassword)}
              >
                <Ionicons
                  name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Typography variant="subtitle" style={{ color: theme.colors.text }}>
              Confirm New Password
            </Typography>
            <View style={styles.inputWithIcon}>
              <Ionicons name="lock-closed-outline" size={20} color={theme.colors.primary} style={styles.inputIcon} />
              <Input
                value={confirmNewPassword}
                onChangeText={setConfirmNewPassword}
                placeholder="Confirm new password"
                secureTextEntry={!showConfirmPassword}
                error={errors.confirmNewPassword}
              />
              <TouchableOpacity
                style={styles.eyeIcon}
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={theme.colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* <Button
            title="Update Credentials"
            onPress={handleUpdateCredentials}
            loading={isSubmitting}
            style={styles.updateButton}
          /> */}
          <Button
            onPress={handleUpdateCredentials}
            style={styles.updateButton}
          >
            <Text>Update Credentials</Text>
          </Button>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 30,
  },
  headerText: {
    marginLeft: 15,
  },
  currentInfo: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    padding: 15,
    borderRadius: 10,
    marginBottom: 30,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  form: {
    flex: 1,
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    marginTop: 8,
  },
  inputIcon: {
    position: 'absolute',
    left: 12,
    zIndex: 1,
  },
  eyeIcon: {
    position: 'absolute',
    right: 12,
    zIndex: 1,
  },
  updateButton: {
    marginTop: 10,
  },
});

export default ProfileUpdate; 