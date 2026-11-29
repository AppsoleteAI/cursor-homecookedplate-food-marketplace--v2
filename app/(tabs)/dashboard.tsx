import React, { useMemo, useState, useRef } from 'react';
import { GlassPressable, glassSurface } from '@/components/glass-surface';
import { SellerOnly } from '@/components/RoleGuard';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { Colors, inAppHeaderBand, monoGradients, pagePastel } from '@/constants/colors';
import { GradientButton } from '@/components/GradientButton';


import { Redirect, router, type Href } from 'expo-router';
import { openFoodHandling } from '@/components/FoodHandlingLink';
import { useOrders } from '@/hooks/orders-context';
import { useAuth } from '@/hooks/auth-context';
import { useGuestRole } from '@/hooks/use-guest-role';
import * as WebBrowser from 'expo-web-browser';
import { trpc } from '@/lib/trpc';
import { TrialCountdownNotice } from '@/components/TrialCountdownNotice';
import { FoodHandlingNotice } from '@/components/FoodHandlingNotice';
import { DeliveryFeeCard } from '@/components/DeliveryFeeCard';
import { GetGpsCard } from '@/components/GetGpsCard';
import { ScrollJumps } from '@/components/ScrollJumps';
import { CharitableChip } from '@/components/CharitableChip';
import { FoodImage } from '@/components/FoodImage';
import { useCharitableListing } from '@/hooks/use-charitable-listings';
import { GuestLimit } from '@/components/GuestLimit';

const DASHBOARD_RETURN = '/(tabs)/dashboard';

function openDashboardSection(pathname: string, params?: Record<string, string>) {
  router.push({
    pathname,
    params: { returnTo: DASHBOARD_RETURN, ...params },
  } as Href);
}

export default function DashboardScreen() {
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);
  const [headerHeight, setHeaderHeight] = useState<number>(inAppHeaderBand.minHeight);
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollView>(null);
  const { activeOrdersCount, todayEarnings, weekEarnings, totalReviews, orders, refresh, loadError } = useOrders();
  const { user, isAuthenticated } = useAuth();
  const charitable = useCharitableListing();
  const guestRole = useGuestRole();

  // CRITICAL SECURITY: Only call backend procedure if user is platemaker
  // This prevents API calls from platetakers and ensures frontend never attempts to fetch data for non-platemakers
  const dashboardStats = trpc.platemaker.getDashboardStats.useQuery(undefined, {
    enabled: user?.role === 'platemaker' && !!user?.id,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: 60_000,
  });

  // Get availability status
  const availabilityStatus = trpc.platemaker.getAvailability.useQuery(undefined, {
    enabled: user?.role === 'platemaker' && !!user?.id,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  const myMeals = trpc.meals.myMeals.useQuery(undefined, {
    enabled: user?.role === 'platemaker' && !!user?.id,
    refetchOnWindowFocus: false,
    staleTime: 60_000,
  });
  const connect = trpc.payments.getConnectAccountStatus.useQuery(undefined, {
    enabled: user?.role === 'platemaker' && !!user?.id,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    staleTime: 5 * 60_000,
  });

  // Toggle availability mutation
  const unpublishMeal = trpc.meals.unpublish.useMutation({
    onSuccess: () => {
      myMeals.refetch();
    },
    onError: (error) => {
      Alert.alert('Unpublish', error.message);
    },
  });

  const toggleAvailability = trpc.platemaker.toggleAvailability.useMutation({
    onSuccess: (_data, variables) => {
      availabilityStatus.refetch();
      Alert.alert(
        'Availability Updated',
        variables.available
          ? 'You are now accepting new orders'
          : 'You are no longer accepting new orders. Existing orders will continue.'
      );
    },
    onError: (error) => {
      Alert.alert('Error', error.message || 'Failed to update availability status');
    },
  });

  // Use backend stats if available (take-home values), fallback to frontend calculations
  const stats = useMemo(() => {
    const todayTakeHome = dashboardStats.data?.todayTakeHome ?? todayEarnings;
    const weekTakeHome = dashboardStats.data?.weekTakeHome ?? weekEarnings;

    return {
      todayEarnings: todayTakeHome,
      weekEarnings: weekTakeHome,
      activeOrders: activeOrdersCount,
      totalReviews: totalReviews,
      todayRevenue: dashboardStats.data?.todayRevenue,
      weekRevenue: dashboardStats.data?.weekRevenue,
    };
  }, [todayEarnings, weekEarnings, activeOrdersCount, totalReviews, dashboardStats.data]);

  // Security: Never render earnings data if user role is not platemaker (guard should prevent this, but add defensive check)
  if (!isAuthenticated && guestRole === undefined) return null;
  if (isAuthenticated ? user?.role !== 'platemaker' : guestRole !== 'platemaker') {
    return <Redirect href="/(tabs)/(home)/home" />;
  }
  if (!isAuthenticated) return <GuestLimit screen="dashboard" />;

  const availabilityKnown = availabilityStatus.isSuccess && typeof availabilityStatus.data?.available === 'boolean';
  const acceptingOrders = availabilityKnown ? availabilityStatus.data.available === true : false;

  const pickImage = async () => {
    const ImagePicker = await import('expo-image-picker');
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setUploadedImages([...uploadedImages, result.assets[0].uri]);
      Alert.alert('On this screen only', 'This photo is not saved. After you publish, add freshness photos on the plate details page.');
    }
  };

  const takePhoto = async () => {
    const ImagePicker = await import('expo-image-picker');
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 1,
    });

    if (!result.canceled) {
      setUploadedImages([...uploadedImages, result.assets[0].uri]);
      Alert.alert('On this screen only', 'This photo is not saved. After you publish, add freshness photos on the plate details page.');
    }
  };

  return (
    <SellerOnly>
      <View style={styles.container}>
        <View style={[styles.staticHeader, { top: insets.top }]}>
          <LinearGradient
            colors={monoGradients.green}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.headerGradient}
            onLayout={(e) => {
              const h = e.nativeEvent.layout.height ?? 0;
              if (h !== headerHeight) {
                setHeaderHeight(h);
              }
            }}
          >

              <View style={styles.header}>
                <Text style={styles.title}>PlateMaker Dashboard</Text>
                <Text style={styles.subtitle}>Manage your meals and orders</Text>
              </View>

          </LinearGradient>
        </View>

        <ScrollView
          ref={scrollRef}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + headerHeight + 12 }]}
        >
        {typeof user?.trialCountdownDays === 'number' && (
          <TrialCountdownNotice daysLeft={user.trialCountdownDays} />
        )}

        {/* Availability Toggle */}
        <View style={styles.availabilityCard}>
          <View style={styles.availabilityHeader}>
            <Ionicons 
              name={acceptingOrders ? "checkmark-circle" : "close-circle"} 
              size={24} 
              color={acceptingOrders ? Colors.gradient.green : Colors.gray[500]} 
            />
            <Text style={styles.availabilityTitle}>Available For Orders</Text>
            <Switch
              value={acceptingOrders}
              onValueChange={(value) => {
                toggleAvailability.mutate({ available: value });
              }}
              disabled={!availabilityKnown || toggleAvailability.isPending}
              trackColor={{ false: Colors.gray[300], true: Colors.gradient.green }}
              thumbColor={Colors.white}
            />
          </View>
          <Text style={styles.availabilitySubtext}>
            {availabilityStatus.isError
              ? (availabilityStatus.error?.message || 'Availability could not be loaded. The switch stays off until this check finishes.')
              : !availabilityKnown
                ? 'Checking whether you are accepting orders.'
                : acceptingOrders
                  ? 'You are currently accepting new orders'
                  : 'New orders will be blocked until you toggle this back on'}
          </Text>
        </View>

        {loadError ? (
          <Text testID="kitchen-load-error" style={styles.availabilitySubtext}>{loadError}</Text>
        ) : null}

        <GetGpsCard />

        <DeliveryFeeCard />

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your plates</Text>
          {(myMeals.data || []).length === 0 ? (
            <Text style={styles.uploadDescription}>No plates yet.</Text>
          ) : (myMeals.data || []).map((meal) => (
            <View key={meal.id} style={styles.orderCard}>
              <View style={styles.orderDetails}>
                <Text style={styles.orderName}>{meal.name}</Text>
                {charitable(meal.id) ? <CharitableChip /> : null}
                <Text style={styles.orderStatus}>{meal.published ? 'On the menu' : 'Unpublished'}</Text>
              </View>
              {meal.published ? (
                <GlassPressable
                  onPress={() => unpublishMeal.mutate({ mealId: meal.id })}
                  disabled={unpublishMeal.isPending}
                >
                  <Text style={styles.viewAll}>Unpublish</Text>
                </GlassPressable>
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.statsGrid}>
          <GlassPressable style={styles.statCard} testID="card-today-earnings" onPress={() => openDashboardSection('/finance/today')}>
            <Ionicons name="cash-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>${stats.todayEarnings.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Today&apos;s Earnings</Text>
          </GlassPressable>
          <GlassPressable style={styles.statCard} testID="card-week-earnings" onPress={() => openDashboardSection('/finance/periods')}>
            <Ionicons name="trending-up-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>${stats.weekEarnings.toFixed(2)}</Text>
            <Text style={styles.statLabel}>This Week</Text>
          </GlassPressable>
          <GlassPressable style={styles.statCard} testID="card-earnings-breakdown" onPress={() => openDashboardSection('/finance/earnings')}>
            <Ionicons name="receipt-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>${(dashboardStats.data?.takeHome ?? 0).toFixed(2)}</Text>
            <Text style={styles.statLabel}>Earnings Breakdown</Text>
          </GlassPressable>
          <GlassPressable style={styles.statCard} testID="card-active-orders" onPress={() => {
            try {
              openDashboardSection('/active-orders');
            } catch (error) {
              console.error('[dashboard] Error navigating to active orders:', error);
            }
          }}>
            <Ionicons name="cube-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>{stats.activeOrders}</Text>
            <Text style={styles.statLabel}>Active Orders</Text>
          </GlassPressable>
          <GlassPressable style={styles.statCard} testID="card-payout-responsibility" onPress={() => openDashboardSection('/payout-responsibility')}>
            <Ionicons name="time-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>{connect.data?.payoutsEnabled ? 'On' : 'Set up'}</Text>
            <Text style={styles.statLabel}>Stripe payouts</Text>
          </GlassPressable>
          <GlassPressable style={styles.statCard} testID="card-reviews" onPress={() => openDashboardSection('/reviews-dashboard')}>
            <Ionicons name="star-outline" size={24} color={Colors.gradient.green} />
            <Text style={styles.statValue}>{stats.totalReviews}</Text>
            <Text style={styles.statLabel}>Reviews</Text>
          </GlassPressable>
        </View>

        <GlassPressable
          style={styles.farmStandCard}
          onPress={() => openDashboardSection('/kitchen-permit')}
          testID="dashboard-kitchen-permit"
        >
          <Text style={styles.farmStandTitle}>Home kitchen agreement</Text>
          <Text style={styles.farmStandText}>
            A cooked plate stays off the menu until the home-kitchen agreement is saved, including the commissary acknowledgement.
          </Text>
        </GlassPressable>

        <GlassPressable
          style={styles.farmStandCard}
          onPress={() => openDashboardSection('/farm-grown-basket/seller')}
          testID="dashboard-farm-stand"
        >
          <Text style={styles.farmStandTitle}>FarmGrownBasket stand</Text>
          <Text style={styles.farmStandText}>
            List produce, CSA shares, and cottage foods. Farm checkout is separate from cooked plates. Save the farm agreement before a farm good goes live.
          </Text>
        </GlassPressable>

        <GlassPressable
          style={styles.truckStandCard}
          onPress={() => openDashboardSection('/food-truck-popup/seller')}
          testID="dashboard-food-truck"
        >
          <Text style={styles.farmStandTitle}>FoodTruckPopup</Text>
          <Text style={styles.farmStandText}>
            Mark the service window open, list the truck menu, and take order-ahead pickup. Save the truck agreement before an item goes live.
          </Text>
        </GlassPressable>

        <GlassPressable
          style={styles.caterStandCard}
          onPress={() => openDashboardSection('/cater-event-deliver/seller')}
          testID="dashboard-cater-event"
        >
          <Text style={styles.farmStandTitle}>CaterEventDeliver</Text>
          <Text style={styles.farmStandText}>
            List per-person packages, accept group drop-offs, and see catering payouts. Save the catering agreement before a package goes live.
          </Text>
        </GlassPressable>

        <Pressable
          style={styles.handlingStandCard}
          onPress={() => openFoodHandling(DASHBOARD_RETURN)}
          testID="dashboard-food-handling"
        >
          <Text style={styles.handlingStandTitle}>Food handling</Text>
          <Text style={styles.handlingStandText}>
            Clean, separate, cook, and chill. Cold food stays at or below 41°F. Hot food stays at or above 135°F. Poultry is 165°F.
          </Text>
        </Pressable>

        <GlassPressable
          style={styles.clipsStandCard}
          onPress={() => router.push('/food-review-clips' as Href)}
          testID="dashboard-food-review-clips"
        >
          <Text style={styles.farmStandTitle}>FoodReviewClips</Text>
          <Text style={styles.farmStandText}>
            Watch 9:16 POV food clips and react with smile, heart, and star. Premium members can post a 20 second clip.
          </Text>
        </GlassPressable>

        <GlassPressable
          style={styles.sitStandCard}
          onPress={() => openDashboardSection('/sit-down-delicious/seller')}
          testID="dashboard-sit-down"
        >
          <Text style={styles.farmStandTitle}>SitDownDelicious</Text>
          <Text style={styles.farmStandText}>
            Open the dining room or a ghost kitchen, list the menu, and take sit-down or takeout orders. A ghost kitchen is pickup or takeout and has no dining room. Save the restaurant agreement before an item goes live.
          </Text>
        </GlassPressable>

        <GlassPressable
          style={styles.prepStandCard}
          onPress={() => openDashboardSection('/meal-prep-go/seller')}
          testID="dashboard-meal-prep"
        >
          <Text style={styles.farmStandTitle}>MealPrepGo</Text>
          <Text style={styles.farmStandText}>
            List a weekly menu of heat-and-eat meals, cook-at-home kits, and add-ons. Save the weekly kitchen agreement before an item goes live. These orders are separate from single plates.
          </Text>
        </GlassPressable>

        {user && !user.foodSafetyAcknowledged && (
          <View style={styles.foodSafetyBanner}>
            <View style={styles.foodSafetyBannerHeader}>
              <Ionicons name="warning" size={24} color={Colors.gradient.orange} />
              <Text style={styles.foodSafetyBannerTitle}>Food Safety Acknowledgment Required</Text>
            </View>
            <Text style={styles.foodSafetyBannerText}>
              We recommend every Platemaker review{' '}
              <Text
                style={styles.foodSafetyBannerLink}
                onPress={() => WebBrowser.openBrowserAsync('https://cottagefoodlaws.com')}
              >
                cottagefoodlaws.com
              </Text>
              {' '}and do your due diligence to meet all food safety requirements from your local, county, state and federal laws before selling food items. You must acknowledge this requirement before publishing meals. Temperatures, gloves, and containers are on Food handling.
            </Text>
            <Text style={[styles.foodSafetyBannerText, { marginTop: 8, fontSize: 11, fontStyle: 'italic' }]}>
              HomeCookedPlate is not affiliated or in partnership with cottagefoodlaws.com.
            </Text>
            <Text
              style={[styles.foodSafetyBannerLink, { marginBottom: 12 }]}
              onPress={() => openDashboardSection('/kitchen-rules')}
            >
              Kitchen rules for cooked plates and commissary kitchens
            </Text>
            <GlassPressable
              style={styles.foodSafetyBannerButton}
              onPress={() => router.push('/(tabs)/profile')}
            >
              <Text style={styles.foodSafetyBannerButtonText}>Acknowledge Now</Text>
            </GlassPressable>
          </View>
        )}

        <View style={styles.uploadSection}>
          <Text style={styles.sectionTitle}>Document Ingredients</Text>
          <Text style={styles.uploadDescription}>
            Add photos and track ingredient freshness with receipt or expiration dates
          </Text>

          <View style={styles.uploadButtons}>
            <GlassPressable style={styles.uploadButton} onPress={pickImage}>
              <Ionicons name="cloud-upload-outline" size={24} color={Colors.gradient.green} />
              <Text style={styles.uploadButtonText}>Choose from Gallery</Text>
            </GlassPressable>
            <GlassPressable style={styles.uploadButton} onPress={takePhoto}>
              <Ionicons name="camera-outline" size={24} color={Colors.gradient.green} />
              <Text style={styles.uploadButtonText}>Take Photo</Text>
            </GlassPressable>
          </View>

          {uploadedImages.length > 0 && (
            <View style={styles.imagePreview}>
              <Text style={styles.previewTitle}>Recent Uploads</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.imageScroll}
              >
                {uploadedImages.map((uri, index) => (
                  <FoodImage key={index} source={{ uri }} style={styles.previewImage} />
                ))}
              </ScrollView>
            </View>
          )}

          <View style={{ marginTop: 16 }}>
            <Text style={styles.sectionTitle}>Category, ingredients, and freshness</Text>
            <Text style={styles.uploadDescription}>Name, price, prep time, and one photo start the plate. Category and ingredients put it on the menu. Photos here are not saved.</Text>
            <View style={{ marginTop: 12 }}>
              <GradientButton
                title="Add details"
                onPress={() => {
                  const latest = myMeals.data?.[0];
                  if (latest) {
                    openDashboardSection('/meal-details', { id: latest.id });
                    return;
                  }
                  router.push('/(tabs)/create-meal');
                }}
                baseColor="green"
                testID="add-meal-details"
              />
            </View>
            <View style={{ marginTop: 10 }}>
              <GradientButton
                title="Area offers"
                onPress={() => openDashboardSection('/area-offers')}
                baseColor="green"
                testID="dashboard-area-offers"
              />
            </View>
            <View style={{ marginTop: 10 }}>
              <GradientButton
                title="Charitable gifts"
                onPress={() => openDashboardSection('/charitable-gifts')}
                baseColor="green"
                testID="dashboard-charitable-gifts"
              />
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Active Orders</Text>
            <GlassPressable onPress={refresh}>
              <Text style={styles.viewAll}>Refresh</Text>
            </GlassPressable>
          </View>

          <FoodHandlingNotice inset testID="dashboard-orders-food-handling" />
          {orders.filter(o => o.status !== 'completed').map(order => (
            <GlassPressable key={order.id} style={styles.orderCard} onPress={() => openDashboardSection('/order/[id]', { id: order.id })}>
              <FoodImage source={{ uri: order.mealImage }} style={styles.orderImage} />
              <View style={styles.orderDetails}>
                <Text style={styles.orderName}>{order.mealName}</Text>
                <Text style={styles.orderQuantity}>Quantity: {order.quantity}</Text>
                <Text style={styles.orderStatus}>Status: {order.status}</Text>
              </View>
              <Text style={styles.orderPrice}>${order.totalPrice.toFixed(2)}</Text>
            </GlassPressable>
          ))}
        </View>

        <View style={styles.addMealButton} testID="create-meal-cta">
          <GradientButton
            title="Create New Meal"
            onPress={() => router.push('/(tabs)/create-meal')}
            baseColor="green"
            testID="create-new-meal"
          />
        </View>
        </ScrollView>
        <ScrollJumps scrollRef={scrollRef} testID="dashboard" />
      </View>
    </SellerOnly>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: pagePastel.green,
  },
  staticHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  headerGradient: {
    paddingHorizontal: inAppHeaderBand.paddingHorizontal,
    paddingTop: inAppHeaderBand.paddingTop,
    paddingBottom: inAppHeaderBand.paddingBottom,
    minHeight: inAppHeaderBand.minHeight,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    ...glassSurface,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  header: {
    paddingTop: 0,
    paddingBottom: 0,
  },
  title: {
    fontSize: inAppHeaderBand.titleSize,
    fontWeight: '700',
    color: Colors.white,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: inAppHeaderBand.subtitleSize,
    color: Colors.white,
    opacity: 0.9,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    marginBottom: 24,
  },
  statCard: {
    width: '48%',
    backgroundColor: Colors.white,
    borderRadius: 16,
    padding: 16,
    paddingLeft: 26,
    margin: '1%',
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.gray[900],
    marginVertical: 8,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.gray[600],
    textAlign: 'center',
  },
  farmStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  farmStandTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 6,
  },
  farmStandText: {
    fontSize: 14,
    lineHeight: 20,
    color: Colors.gray[700],
  },
  truckStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
  },
  caterStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  handlingStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: Colors.blue[50],
    borderWidth: 1,
    borderColor: Colors.blue[200],
  },
  handlingStandTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.blue[700],
  },
  handlingStandText: {
    fontSize: 14,
    color: Colors.blue[600],
    marginTop: 6,
    lineHeight: 20,
  },
  clipsStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  sitStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  prepStandCard: {
    marginHorizontal: 24,
    marginBottom: 16,
    padding: 16,
    paddingLeft: 26,
    borderRadius: 16,
    backgroundColor: '#ECFEFF',
    borderWidth: 1,
    borderColor: '#A5F3FC',
  },
  uploadSection: {
    marginHorizontal: 24,
    marginBottom: 32,
    padding: 20,
    backgroundColor: Colors.gray[50],
    borderRadius: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 8,
  },
  uploadDescription: {
    fontSize: 14,
    color: Colors.gray[600],
    marginBottom: 16,
  },
  uploadButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  uploadButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.white,
    paddingVertical: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.gray[200],
    borderStyle: 'dashed',
  },
  expChip: {
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignSelf: 'stretch',
  },
  expChipText: {
    color: Colors.gray[700],
    fontSize: 12,
    fontWeight: '600',
  },
  uploadButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[700],
  },
  imagePreview: {
    marginTop: 20,
  },
  previewTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[700],
    marginBottom: 12,
  },
  imageScroll: {
    gap: 12,
  },
  previewImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginRight: 12,
  },
  section: {
    marginHorizontal: 24,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  viewAll: {
    fontSize: 14,
    color: Colors.gradient.green,
    fontWeight: '600',
  },
  orderCard: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  orderImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  orderDetails: {
    flex: 1,
  },
  orderName: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
    marginBottom: 4,
  },
  orderQuantity: {
    fontSize: 14,
    color: Colors.gray[600],
    marginBottom: 2,
  },
  orderStatus: {
    fontSize: 14,
    color: Colors.gradient.green,
    fontWeight: '600',
  },
  orderPrice: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.gradient.green,
  },
  addMealButton: {
    marginHorizontal: 24,
    marginBottom: 24,
  },
  foodSafetyBanner: {
    marginHorizontal: 24,
    marginBottom: 24,
    backgroundColor: Colors.gradient.orange + '10',
    borderWidth: 2,
    borderColor: Colors.gradient.orange,
    borderRadius: 16,
    padding: 16,
  },
  foodSafetyBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  foodSafetyBannerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
    flex: 1,
  },
  foodSafetyBannerText: {
    fontSize: 14,
    color: Colors.gray[700],
    lineHeight: 20,
    marginBottom: 16,
  },
  foodSafetyBannerLink: {
    color: Colors.gradient.green,
    textDecorationLine: 'underline',
    fontWeight: '600',
  },
  foodSafetyBannerButton: {
    backgroundColor: Colors.gradient.orange,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  foodSafetyBannerButtonText: {
    color: Colors.white,
    fontSize: 16,
    fontWeight: '600',
  },
  availabilityCard: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 24,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    borderWidth: 1,
    borderColor: Colors.gray[200],
  },
  availabilityHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  availabilityTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.gray[900],
  },
  availabilitySubtext: {
    marginTop: 8,
    fontSize: 12,
    color: Colors.gray[600],
  },
});