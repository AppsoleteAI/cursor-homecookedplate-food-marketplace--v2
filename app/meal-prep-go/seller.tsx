import React from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { AreaStoreSwitch } from '@/components/AreaStoreSwitch';
import { titleCase } from '@/lib/title-case';
import { GlassPressable, glassSurface } from '@/components/glass-surface';
import { Redirect, router } from 'expo-router';
import { useReturnHere } from '@/hooks/use-leave-screen';
import { MealPrepScreen } from '@/components/meal-prep/MealPrepScreen';
import { PricedItemCard } from '@/components/PricedItemCard';
import { Colors } from '@/constants/colors';
import { useAuth } from '@/hooks/auth-context';
import { useMealPrep } from '@/hooks/meal-prep-store';
import { evaluatePrepKitchen, laneLabel } from '@/lib/meal-prep-go';
import { useAreaOfferTotal } from '@/hooks/use-area-offer';

export default function MealPrepSellerScreen() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { kitchen, listings, accepting, setAccepting, orders } = useMealPrep();
  const check = evaluatePrepKitchen(kitchen);
  const payout = orders.reduce((sum, order) => sum + order.sellerPayout, 0);
  const openFromStand = useReturnHere('/meal-prep-go/seller');
  const offer = useAreaOfferTotal('meal_prep', listings.map((item) => ({ id: item.id, unitPrice: item.price, quantity: 1 })));

  if (!isLoading && !isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }
  if (!isLoading && user?.role !== 'platemaker' && user?.isAdmin !== true) {
    return <Redirect href="/meal-prep-go" />;
  }

  return (
    <MealPrepScreen title="Your kitchen" subtitle="A weekly menu, separate from single plates." testID="prep-seller">
      <Text style={styles.meta}>{check.ok ? 'Agreement saved. The food rules for this week are yours.' : check.blocks[0]}</Text>
      {check.ok ? (
        <View style={styles.row}>
          <Text style={styles.name}>Accepting this week</Text>
          <AreaStoreSwitch area="meal_prep" value={accepting} onValueChange={setAccepting} />
        </View>
      ) : (
        <Text style={styles.block}>{check.blocks[0]}</Text>
      )}
      <GlassPressable style={styles.button} onPress={() => router.push(openFromStand('/meal-prep-go/list'))} testID="prep-seller-list">
        <Text style={styles.buttonText}>Add a Weekly Item</Text>
      </GlassPressable>
      <GlassPressable onPress={() => router.push(openFromStand('/area-offers', { area: 'meal_prep' }))}>
        <Text style={styles.link}>Offers, 1% to 50% or up to $100</Text>
      </GlassPressable>
      <GlassPressable onPress={() => router.push(openFromStand('/charitable-gifts', { area: 'meal_prep' }))}>
        <Text style={styles.link}>Charitable gifts</Text>
      </GlassPressable>
      <GlassPressable onPress={() => router.push(openFromStand('/meal-prep-go/kitchen'))}>
        <Text style={styles.link}>Edit the weekly kitchen agreement</Text>
      </GlassPressable>
      <Text style={styles.section}>On your menu</Text>
      {listings.length === 0 ? <Text style={styles.meta}>No weekly item yet.</Text> : null}
      {listings.map((item) => (
        <PricedItemCard
          key={item.id}
          listingId={item.id}
          image={item.image}
          title={titleCase(item.name)}
          meta={laneLabel(item.lane)}
          price={`$${offer.lineTotal(item.id, item.price, 1).toFixed(2)}`}
          priceColor="#0E7490"
          onPress={() => router.push(openFromStand('/meal-prep-go/item/[id]', { id: item.id }))}
        />
      ))}
      <Text style={styles.section}>Payout from recorded weeks</Text>
      <Text style={styles.meta}>${payout.toFixed(2)} after the 10% seller fee. This is the same split as the rest of HomeCookedPlate.</Text>
    </MealPrepScreen>
  );
}

const styles = StyleSheet.create({
  meta: { color: Colors.gray[700], lineHeight: 20 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.gray[900] },
  block: { color: '#9F1239', marginTop: 8, lineHeight: 20 },
  button: { ...glassSurface, marginTop: 14, backgroundColor: '#0E7490', borderRadius: 14, paddingVertical: 14, alignItems: 'center'  },
  buttonText: { color: Colors.white, fontWeight: '700' },
  link: { marginTop: 12, color: '#0E7490', fontWeight: '700' },
  section: { marginTop: 18, marginBottom: 8, fontWeight: '700', color: Colors.gray[900] },
  placePhoto: { width: '100%', height: 160, borderRadius: 16, marginBottom: 10, backgroundColor: Colors.gray[200] },
});
