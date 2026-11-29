import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stack } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/hooks/auth-context';
import { GlassPressable } from '@/components/glass-surface';
import { ScreenBack } from '@/components/BackCircle';
import { captureProfilePhoto } from '@/components/ProfilePhotoCapture';
import { storedProfilePhoto } from '@/lib/food-review-clips';
import { trpc } from '@/lib/trpc';

export default function EditProfileScreen() {
  const { user, updateProfile } = useAuth();
  const isCook = (user?.accountRole ?? user?.role) === 'platemaker';
  const [username, setUsername] = useState<string>(user?.username || '');
  const [businessName, setBusinessName] = useState<string>(user?.businessName || '');
  const businessTouched = useRef(false);
  const [email, setEmail] = useState<string>(user?.email || '');
  const [phone, setPhone] = useState<string>(user?.phone ?? '');
  const [bio, setBio] = useState<string>(user?.bio ?? '');
  const [profileImage, setProfileImage] = useState<string>(storedProfilePhoto(user?.profileImage) || '');
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState<boolean>(false);
  const uploadPhoto = trpc.media.uploadProfile.useMutation();

  useEffect(() => {
    const saved = user?.businessName?.trim();
    if (!saved || businessTouched.current) return;
    setBusinessName(saved);
  }, [user?.businessName]);

  const storePhoto = async (source: 'camera' | 'library') => {
    try {
      const captured = await captureProfilePhoto(source);
      if (!captured) return;
      setPreview(`data:${captured.mimeType};base64,${captured.base64}`);
      const uploaded = await uploadPhoto.mutateAsync({
        base64Data: captured.base64,
        mimeType: captured.mimeType,
      });
      setProfileImage(uploaded.uri);
      setPreview(null);
    } catch (error) {
      setPreview(null);
      const message = error instanceof Error ? error.message : 'That photo was not accepted.';
      if (Platform.OS === 'web') window.alert(message);
      else Alert.alert('Profile photo', message);
    }
  };

  const handleCameraPress = () => {
    Alert.alert('Profile Photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => { storePhoto('camera').catch(() => undefined); } },
      { text: 'Choose from Library', onPress: () => { storePhoto('library').catch(() => undefined); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const stored = storedProfilePhoto(profileImage);
      await updateProfile({
        username,
        email,
        phone,
        bio,
        ...(stored ? { profileImage: stored } : {}),
        ...(isCook ? { businessName } : {}),
      });
      const msg = 'Profile updated successfully!';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Success', msg);
      }
    } catch (e) {
      console.error('[EditProfile] save error', e);
      const msg = e instanceof Error && e.message ? e.message : 'Failed to save changes. Please try again.';
      if (Platform.OS === 'web') {
        window.alert(msg);
      } else {
        Alert.alert('Error', msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Edit Profile',
          headerShown: false,
        }}
      />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <ScreenBack fallback="/(tabs)/profile" testID="edit-profile-back" />
          <View style={styles.avatarContainer}>
            {preview || storedProfilePhoto(profileImage) ? (
              <Image
                source={{ uri: preview || storedProfilePhoto(profileImage) || '' }}
                style={styles.avatar}
              />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={42} color={Colors.gray[500]} />
              </View>
            )}
            <GlassPressable testID="camera-button" style={styles.cameraButton} onPress={handleCameraPress}>
              <Ionicons name="camera" size={20} color={Colors.white} />
            </GlassPressable>
          </View>

          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                testID="input-username"
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter username"
                placeholderTextColor={Colors.gray[400]}
              />
            </View>

            {isCook ? (
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Business name</Text>
                <TextInput
                  testID="input-business-name"
                  style={styles.input}
                  value={businessName}
                  onChangeText={(value) => {
                    businessTouched.current = true;
                    setBusinessName(value);
                  }}
                  placeholder="Name on the buyer's payment sheet"
                  placeholderTextColor={Colors.gray[400]}
                  maxLength={80}
                />
                <Text style={styles.hint}>This is the cook on the phone payment sheet and on website checkout. Leave it empty to use your username.</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                testID="input-email"
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="Enter email"
                keyboardType="email-address"
                autoCapitalize="none"
                placeholderTextColor={Colors.gray[400]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Phone Number</Text>
              <TextInput
                testID="input-phone"
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="Enter phone number"
                keyboardType="phone-pad"
                placeholderTextColor={Colors.gray[400]}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Bio</Text>
              <TextInput
                testID="input-bio"
                style={[styles.input, styles.textArea]}
                value={bio}
                onChangeText={setBio}
                placeholder="Tell us about yourself"
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                placeholderTextColor={Colors.gray[400]}
              />
            </View>

            <GlassPressable testID="save-button" style={[styles.saveButton, saving ? { opacity: 0.7 } : null]} onPress={handleSave} disabled={saving}>
              <Ionicons name="save" size={20} color={Colors.white} />
              <Text style={styles.saveButtonText}>{saving ? 'Saving...' : 'Save Changes'}</Text>
            </GlassPressable>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  content: {
    padding: 24,
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 32,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
  },
  avatarFallback: {
    backgroundColor: Colors.gray[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraButton: {
    position: 'absolute',
    bottom: 0,
    right: '35%',
    backgroundColor: Colors.gradient.green,
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.white,
  },
  form: {
    gap: 20,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[700],
  },
  hint: {
    fontSize: 13,
    lineHeight: 18,
    color: Colors.gray[600],
  },
  input: {
    backgroundColor: Colors.gray[50],
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: Colors.gray[900],
  },
  textArea: {
    minHeight: 100,
    paddingTop: 14,
  },
  saveButton: {
    backgroundColor: Colors.gradient.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 12,
  },
  saveButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
});
