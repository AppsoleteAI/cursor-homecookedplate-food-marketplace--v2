import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  Alert,
  Platform,
  Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { openFoodHandling } from '@/components/FoodHandlingLink';
import { Colors, monoGradients, pagePastel } from '@/constants/colors';
import { screenName } from '@/lib/title-case';
import { useAuth } from '@/hooks/auth-context';
import { GuestLimit } from '@/components/GuestLimit';
import { LinearGradient } from 'expo-linear-gradient';
import { captureProfilePhoto, type CapturedPhoto } from '@/components/ProfilePhotoCapture';
import { storedProfilePhoto } from '@/lib/food-review-clips';
import * as WebBrowser from 'expo-web-browser';
import { trpc } from '@/lib/trpc';
import { GlassPressable } from '@/components/glass-surface';
import { ScrollJumps } from '@/components/ScrollJumps';
import { GetGpsCard } from '@/components/GetGpsCard';

const PROFILE_RETURN = '/(tabs)/profile';

function openFromProfile(pathname: string, params?: Record<string, string>) {
  router.push({
    pathname,
    params: { returnTo: PROFILE_RETURN, ...params },
  } as Href);
}

function savedProfilePhoto(uri?: string | null): string | null {
  return storedProfilePhoto(uri);
}

function tell(message: string) {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') window.alert(message);
    return;
  }
  Alert.alert('Profile photo', message);
}

export default function ProfileScreen() {
  const { user, isAuthenticated, logout, updateProfile, setOrderingAsBuyer } = useAuth();
  const accountRole = user?.accountRole ?? user?.role;
  const orderingAsBuyer = user?.orderingAsBuyer === true;
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const uploadPhoto = trpc.media.uploadProfile.useMutation();
  const utils = trpc.useUtils();
  const updateProfileMutation = trpc.auth.updateProfile.useMutation({
    onSuccess: () => {
      utils.auth.me.invalidate();
      Alert.alert('Success', 'Food safety acknowledgment updated');
    },
  });

  const handleAcknowledgmentUpdate = async (acknowledged: boolean) => {
    if (!user || accountRole !== 'platemaker') return;
    try {
      await updateProfileMutation.mutateAsync({
        foodSafetyAcknowledged: acknowledged,
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update acknowledgment';
      Alert.alert('Error', errorMessage);
    }
  };

  const handleLogout = () => {
    if (Platform.OS === 'web') {
      const confirmed = typeof window !== 'undefined' && window.confirm('Are you sure you want to logout?');
      if (confirmed) {
        logout().then(() => router.replace('/(auth)/login'));
      }
      return;
    }

    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const membershipTier = user?.membershipTier || 'free';
  const adminRole = user?.adminRole ?? (user?.isAdmin ? 'main' : null);
  const scrollRef = useRef<ScrollView>(null);

  const menuItems: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    onPress: () => void;
    subtitle?: string;
    disabled?: boolean;
  }[] = [
    {
      icon: 'star-outline',
      title: 'Membership',
      onPress: () => openFromProfile('/membership'),
      subtitle: membershipTier === 'premium' ? 'Premium Member' : 'Free Member',
    },
    {
      icon: 'videocam-outline',
      title: 'FoodReviewClips',
      subtitle: '9:16 food clips · smile, heart, star',
      onPress: () => openFromProfile('/food-review-clips'),
    },
    {
      icon: 'person-outline',
      title: 'Edit Profile',
      onPress: () => openFromProfile('/edit-profile'),
    },
    {
      icon: 'notifications-outline',
      title: 'Notifications',
      onPress: () => openFromProfile('/notifications'),
    },
    {
      icon: 'shield-checkmark-outline',
      title: 'Privacy & Security',
      onPress: () => openFromProfile('/privacy-security'),
    },
    {
      icon: 'document-text-outline',
      title: 'Legal & Safety',
      onPress: () => openFromProfile('/legal'),
    },
    {
      icon: 'thermometer-outline',
      title: 'Food Handling',
      subtitle: 'Clean, separate, cook, and chill',
      onPress: () => openFoodHandling(PROFILE_RETURN),
    },
    ...(accountRole === 'platemaker'
      ? [{
          icon: 'restaurant-outline' as const,
          title: 'Kitchen Rules',
          onPress: () => openFromProfile('/kitchen-rules'),
        }]
      : []),
    {
      icon: 'heart-outline',
      title: 'Charitable gifts',
      subtitle: 'Unhoused people, elders, and children',
      onPress: () => openFromProfile('/charitable-gifts'),
    },
    ...(accountRole === 'platemaker'
      ? [{
          icon: 'pricetag-outline' as const,
          title: 'Area offers',
          subtitle: '1% to 50% off, or up to $100 off',
          onPress: () => openFromProfile('/area-offers'),
        }]
      : []),
    {
      icon: 'home-outline',
      title: 'Home Kitchens',
      subtitle: 'Plates cooked near you',
      onPress: () => openFromProfile('/(tabs)/(home)/home'),
    },
    {
      icon: 'leaf-outline',
      title: 'FarmGrownBasket',
      subtitle: 'Farms, gardens, and pickup',
      onPress: () => openFromProfile('/farm-grown-basket'),
    },
    {
      icon: 'nutrition-outline',
      title: 'MealPrepGo',
      subtitle: 'Meals built for the week',
      onPress: () => openFromProfile('/meal-prep-go'),
    },
    {
      icon: 'people-outline',
      title: 'CaterEventDeliver',
      subtitle: 'Group drop-off for offices and events',
      onPress: () => openFromProfile('/cater-event-deliver'),
    },
    {
      icon: 'bus-outline',
      title: 'FoodTruckPopup',
      subtitle: 'Order ahead for the service window',
      onPress: () => openFromProfile('/food-truck-popup'),
    },
    {
      icon: 'cafe-outline',
      title: 'SitDownDelicious',
      subtitle: 'Independent sit-down shops, takeout, and ghost kitchens',
      onPress: () => openFromProfile('/sit-down-delicious'),
    },
    {
      icon: 'help-circle-outline',
      title: 'Help & Support',
      onPress: () => openFromProfile('/help-support'),
    },
    {
      icon: 'settings-outline',
      title: 'Settings',
      onPress: () => openFromProfile('/settings'),
    },
    {
      icon: 'checkmark-circle-outline',
      title: 'Moderator',
      subtitle: 'Messages, notes, comments, and reports',
      disabled: !adminRole,
      onPress: () => openFromProfile('/admin-moderator'),
    },
    {
      icon: 'shield-outline',
      title: 'Admin',
      subtitle: adminRole === 'main'
        ? 'Main admin'
        : adminRole === 'monitor'
          ? 'Monitor admin'
          : 'Only admins have access',
      disabled: !adminRole,
      onPress: () => {
        if (adminRole === 'main') openFromProfile('/admin-dashboard');
        if (adminRole === 'monitor') openFromProfile('/admin-monitor');
      },
    },
  ];

  const photo = localPreview || savedProfilePhoto(user?.profileImage);

  const saveCameraPhoto = async (captured: CapturedPhoto | null) => {
    if (!captured) return;
    setLocalPreview(`data:${captured.mimeType};base64,${captured.base64}`);
    setSavingPhoto(true);
    try {
      const uploaded = await uploadPhoto.mutateAsync({
        base64Data: captured.base64,
        mimeType: captured.mimeType,
      });
      await updateProfile({ profileImage: uploaded.uri });
      setLocalPreview(null);
      await utils.auth.me.invalidate();
    } catch (error) {
      setLocalPreview(null);
      const message = error instanceof Error ? error.message : 'That photo was not accepted.';
      tell(message);
    } finally {
      setSavingPhoto(false);
    }
  };

  const chooseProfilePhoto = () => {
    Alert.alert('Profile photo', 'Choose an option', [
      { text: 'Take Photo', onPress: () => { captureProfilePhoto('camera').then(saveCameraPhoto).catch(() => tell('The camera did not open.')); } },
      { text: 'Choose from Library', onPress: () => { captureProfilePhoto('library').then(saveCameraPhoto).catch(() => tell('The photo library did not open.')); } },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  if (!isAuthenticated) {
    return <GuestLimit screen="profile" />;
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView ref={scrollRef} showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <View style={styles.avatarWrap}>
            {photo ? (
              <Image source={{ uri: photo }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Ionicons name="person" size={42} color={Colors.gray[500]} />
              </View>
            )}
            <GlassPressable
              testID="profile-camera"
              style={styles.cameraButton}
              onPress={chooseProfilePhoto}
              disabled={savingPhoto}
              accessibilityLabel="Choose a profile photo"
            >
              <Ionicons name="camera" size={18} color={Colors.white} />
            </GlassPressable>
          </View>
          <Text style={styles.name}>{screenName(user?.username)}</Text>
          {accountRole === 'platemaker' ? (
            <Text style={styles.email} testID="profile-business-name">
              {user?.businessName?.trim()
                ? user.businessName.trim()
                : 'Payment sheet uses your username until a business name is saved.'}
            </Text>
          ) : null}
          <Text style={styles.email}>{user?.email || 'guest@example.com'}</Text>
          {user?.accountCode ? (
            <Text style={styles.email} testID="account-code">
              {accountRole === 'platemaker' ? 'PlateMaker' : 'PlateTaker'} ID {user.accountCode}
            </Text>
          ) : null}
          <View style={[styles.roleTag, { 
            backgroundColor: accountRole === 'platemaker' ? Colors.gradient.green : Colors.gradient.yellow,
            borderWidth: 2,
            borderColor: accountRole === 'platemaker' ? Colors.gradient.yellow : Colors.gradient.green,
          }]}>
            <Text style={styles.roleText}>
              {accountRole === 'platemaker' ? 'platemaker' : 'platetaker'}
            </Text>
          </View>
          {accountRole === 'platemaker' ? (
            <View style={styles.orderSwitch}>
              <View style={styles.orderSwitchText}>
                <Text style={styles.orderSwitchTitle}>Order food</Text>
                <Text style={styles.orderSwitchSubtitle}>
                  {orderingAsBuyer
                    ? 'Ordering is on. Home, cart, and checkout follow a PlateTaker. Turn this off to cook again.'
                    : 'Turn this on to order from other cooks. Your account stays a PlateMaker.'}
                </Text>
              </View>
              <Switch
                testID="order-as-buyer"
                value={orderingAsBuyer}
                onValueChange={(on) => {
                  setOrderingAsBuyer(on).then(() => {
                    router.push(on ? '/(tabs)/(home)/home' : '/(tabs)/dashboard');
                  });
                }}
                trackColor={{ false: Colors.gray[300], true: Colors.gradient.green }}
                thumbColor={Colors.white}
                accessibilityLabel="Order food as a PlateTaker"
              />
            </View>
          ) : null}
          
          {/* Membership Badge */}
          <View style={styles.membershipBadgeContainer}>
            <LinearGradient
              colors={membershipTier === 'premium' ? monoGradients.gold : [Colors.gray[400], Colors.gray[500]]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.membershipBadge}
            >
              <Ionicons
                name={membershipTier === 'premium' ? 'diamond' : 'person'}
                size={16}
                color={Colors.white}
              />
              <Text style={styles.membershipText}>
                {membershipTier === 'premium' ? 'Premium' : 'Free'}
              </Text>
            </LinearGradient>
          </View>
        </View>


        {accountRole === 'platemaker' ? <GetGpsCard /> : null}

        <View style={styles.menuContainer}>
          {menuItems.map((item, index) => (
            <GlassPressable
              key={index}
              style={[styles.menuItem, item.disabled && styles.menuItemDisabled]}
              onPress={item.onPress}
              disabled={item.disabled}
              accessibilityState={{ disabled: Boolean(item.disabled) }}
            >
              <View style={styles.menuItemLeft}>
                <Ionicons name={item.icon} size={22} color={item.disabled ? Colors.gray[400] : Colors.gray[600]} />
                <View style={styles.menuItemTextContainer}>
                  <Text style={[styles.menuItemText, item.disabled && styles.menuItemTextDisabled]}>{item.title}</Text>
                  {item.subtitle ? <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text> : null}
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.gray[400]} />
            </GlassPressable>
          ))}
        </View>

        {accountRole === 'platemaker' && (
          <View style={styles.foodSafetySection}>
            <View style={styles.foodSafetyHeader}>
              <Ionicons name="shield-checkmark" size={24} color={Colors.gradient.green} />
              <Text style={styles.foodSafetyTitle}>Food Safety Acknowledgment</Text>
            </View>
            <View style={styles.foodSafetyContent}>
              <Text style={styles.foodSafetyDescription}>
                We recommend every Platemaker review{' '}
                <Text
                  style={styles.foodSafetyLink}
                  onPress={() => WebBrowser.openBrowserAsync('https://cottagefoodlaws.com')}
                >
                  cottagefoodlaws.com
                </Text>
                {' '}and do your due diligence to meet all food safety requirements from your local, county, state and federal laws before selling food items on the HomeCookedPlate App.
              </Text>
              <Text style={[styles.foodSafetyDescription, { marginTop: 8, fontSize: 11, fontStyle: 'italic' }]}>
                HomeCookedPlate is not affiliated or in partnership with cottagefoodlaws.com.
              </Text>
              <Text
                style={[styles.foodSafetyLink, { marginTop: 8 }]}
                onPress={() => openFromProfile('/kitchen-rules')}
              >
                Kitchen rules for cooked plates, MEHKO, and commissary kitchens
              </Text>
              <View style={styles.acknowledgmentStatusContainer}>
                <View style={styles.acknowledgmentStatusRow}>
                  <Ionicons
                    name={user?.foodSafetyAcknowledged ? "checkmark-circle" : "close-circle"}
                    size={24}
                    color={user?.foodSafetyAcknowledged ? Colors.gradient.green : Colors.gradient.orange}
                  />
                  <Text style={styles.acknowledgmentStatusText}>
                    Status: {user?.foodSafetyAcknowledged ? 'Acknowledged' : 'Not Acknowledged'}
                  </Text>
                </View>
                {!user?.foodSafetyAcknowledged && (
                  <GlassPressable
                    style={styles.acknowledgmentButton}
                    onPress={() => handleAcknowledgmentUpdate(true)}
                    disabled={updateProfileMutation.isPending}
                  >
                    <Text style={styles.acknowledgmentButtonText}>
                      {updateProfileMutation.isPending ? 'Updating...' : 'Acknowledge Now'}
                    </Text>
                  </GlassPressable>
                )}
              </View>
              <View style={styles.acknowledgmentDisclaimerBox}>
                <Text style={styles.acknowledgmentDisclaimerText}>
                  I understand that HomeCookedPlate does not allow anyone to violate their local, county, state and/or federal food laws on the HomeCookedPlate App.
                </Text>
              </View>
            </View>
          </View>
        )}

        <GlassPressable testID="logout-button" style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={Colors.gradient.red} />
          <Text style={styles.logoutText}>Logout</Text>
        </GlassPressable>
      </ScrollView>
      <ScrollJumps scrollRef={scrollRef} testID="profile" />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: pagePastel.gold,
  },
  scrollContent: {
    paddingBottom: 108,
  },
  menuItemDisabled: {
    opacity: 0.45,
  },
  menuItemTextDisabled: {
    color: Colors.gray[500],
  },
  header: {
    alignItems: 'center',
    paddingVertical: 32,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[100],
  },
  avatarWrap: {
    width: 100,
    height: 100,
    marginBottom: 16,
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gray[200],
  },
  cameraButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.gradient.green,
    borderWidth: 2,
    borderColor: Colors.white,
  },
  guestCard: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 12,
  },
  guestCopy: {
    fontSize: 16,
    lineHeight: 22,
    color: Colors.gray[700],
    marginBottom: 8,
  },
  guestButton: {
    backgroundColor: Colors.gray[900],
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  guestButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '700',
  },
  guestQuiet: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  guestQuietText: {
    color: Colors.gray[800],
    fontSize: 16,
    fontWeight: '600',
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 4,
  },
  email: {
    fontSize: 16,
    color: Colors.gray[600],
    marginBottom: 12,
  },
  roleTag: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
  },
  orderSwitch: {
    alignSelf: 'stretch',
    marginTop: 16,
    marginHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  orderSwitchText: {
    flex: 1,
  },
  orderSwitchTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  orderSwitchSubtitle: {
    fontSize: 13,
    color: Colors.gray[600],
    marginTop: 4,
  },
  roleText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '600',
  },
  menuContainer: {
    paddingVertical: 16,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray[50],
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flex: 1,
  },
  menuItemTextContainer: {
    flex: 1,
  },
  menuItemText: {
    fontSize: 16,
    color: Colors.gray[900],
  },
  menuItemSubtitle: {
    fontSize: 13,
    color: Colors.gray[600],
    marginTop: 2,
  },
  membershipBadgeContainer: {
    marginTop: 12,
  },
  membershipBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
  },
  membershipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.white,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginHorizontal: 24,
    marginVertical: 32,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.gradient.red,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gradient.red,
  },
  foodSafetySection: {
    marginHorizontal: 24,
    marginVertical: 24,
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  foodSafetyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  foodSafetyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  foodSafetyContent: {
    gap: 16,
  },
  foodSafetyDescription: {
    fontSize: 14,
    color: Colors.gray[700],
    lineHeight: 20,
  },
  foodSafetyLink: {
    color: Colors.gradient.green,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  acknowledgmentStatusContainer: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  acknowledgmentStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  acknowledgmentStatusText: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  acknowledgmentButton: {
    backgroundColor: Colors.gradient.green,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  acknowledgmentButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  acknowledgmentDisclaimerBox: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray[300],
    borderRadius: 8,
    padding: 12,
  },
  acknowledgmentDisclaimerText: {
    fontSize: 13,
    color: Colors.gray[700],
    lineHeight: 18,
    fontStyle: 'italic',
  },
});