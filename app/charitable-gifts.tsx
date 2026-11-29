import React, { useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, Stack, useLocalSearchParams } from 'expo-router';
import { BackCircle } from '@/components/BackCircle';
import { CharitableChip } from '@/components/CharitableChip';
import { GlassPressable, glassSurface } from '@/components/glass-surface';
import { Colors, monoGradients, pagePastel } from '@/constants/colors';
import { producedCost } from '@/backend/lib/fees';
import { GIFT_AREAS, GIFT_AREA_LABEL, RECIPIENTS, RECIPIENT_LABEL, type GiftArea, type GiftRecipient, type OfferArea } from '@/backend/lib/gift-areas';
import { useAuth } from '@/hooks/auth-context';
import { useReplaceBack } from '@/hooks/use-leave-screen';
import { trpc } from '@/lib/trpc';

function areaFromParam(value: string | string[] | undefined): GiftArea {
  const raw = Array.isArray(value) ? value[0] : value;
  return GIFT_AREAS.includes(raw as GiftArea) ? raw as GiftArea : 'home';
}

function laneArea(area: GiftArea): OfferArea {
  if (area === 'home') return 'farm';
  return area;
}

const SECTION_TONE: Record<GiftArea, { fill: string; border: string; ink: string; detail: string }> = {
  home: { fill: '#FFFBEB', border: '#FDE68A', ink: '#CA8A04', detail: 'Cooked plates set aside.' },
  farm: { fill: '#F0FDF4', border: '#BBF7D0', ink: '#166534', detail: 'Farm goods set aside.' },
  meal_prep: { fill: '#ECFEFF', border: '#A5F3FC', ink: '#0E7490', detail: 'Prep portions set aside.' },
  food_truck: { fill: '#FFF7ED', border: '#FDBA74', ink: '#C2410C', detail: 'Truck items set aside.' },
  catering: { fill: '#F5F3FF', border: '#DDD6FE', ink: '#6D28D9', detail: 'Catering portions set aside.' },
  sit_down: { fill: '#FFFBEB', border: '#FDE68A', ink: '#92400E', detail: 'Restaurant portions set aside.' },
};

export default function CharitableGiftsScreen() {
  const params = useLocalSearchParams<{ area?: string }>();
  const { isAuthenticated, isLoading, user } = useAuth();
  const leave = useReplaceBack('/(tabs)/create-meal');
  const utils = trpc.useUtils();
  const [area, setArea] = useState<GiftArea>(areaFromParam(params.area));
  const [listingId, setListingId] = useState('');
  const [itemName, setItemName] = useState('');
  const [quantityText, setQuantityText] = useState('1');
  const [recipient, setRecipient] = useState<GiftRecipient>('unhoused');
  const [producedOn, setProducedOn] = useState('');
  const [ingredientText, setIngredientText] = useState('');
  const [packagingText, setPackagingText] = useState('');
  const [claimText, setClaimText] = useState<Record<string, string>>({});
  const isMaker = user?.role === 'platemaker';
  const isTaker = user?.role === 'platetaker';

  const openGifts = trpc.charitable.listOpen.useQuery(undefined, { enabled: isAuthenticated, retry: false });
  const mine = trpc.charitable.listMine.useQuery(undefined, { enabled: isMaker, retry: false });
  const ownPlates = trpc.meals.myMeals.useQuery({ summary: true }, { enabled: isMaker && area === 'home' });
  const ownLane = trpc.areaOffers.myItems.useQuery({ area: laneArea(area) }, { enabled: isMaker && area !== 'home' });
  const refreshLists = () => {
    mine.refetch();
    openGifts.refetch();
    utils.charitable.openListings.invalidate();
  };
  const save = trpc.charitable.save.useMutation({ onSuccess: refreshLists });
  const claim = trpc.charitable.claim.useMutation({ onSuccess: refreshLists });

  const offerings = useMemo(() => {
    if (area === 'home') {
      return (ownPlates.data || []).map((meal) => ({ id: meal.id, name: meal.name }));
    }
    return (ownLane.data || []).map((item) => ({ id: item.id, name: item.name }));
  }, [area, ownLane.data, ownPlates.data]);

  const costPreview = useMemo(() => {
    const ingredients = Number(ingredientText);
    const packaging = Number(packagingText);
    if (!Number.isFinite(ingredients) || !Number.isFinite(packaging)) return null;
    try {
      return producedCost(ingredients, packaging);
    } catch {
      return null;
    }
  }, [ingredientText, packagingText]);

  const sectionGifts = (openGifts.data || []).filter((gift) => gift.area === area);
  const register = (mine.data || []).filter((gift) => gift.area === area && !gift.isSample);

  if (!isLoading && !isAuthenticated) return <Redirect href="/(auth)/login" />;

  const chooseArea = (next: GiftArea) => {
    setArea(next);
    setListingId('');
  };

  const saveGift = async () => {
    const quantity = Number(quantityText);
    const ingredientCost = Number(ingredientText);
    const packagingCost = Number(packagingText);
    if (itemName.trim().length < 2 || !Number.isInteger(quantity) || quantity < 1) {
      Alert.alert('Gift', 'Name the food and enter how many portions you are setting aside.');
      return;
    }
    if (!producedOn || costPreview == null) {
      Alert.alert('Gift', 'Enter the date and the ingredient and packaging cost.');
      return;
    }
    try {
      await save.mutateAsync({
        area,
        itemName: itemName.trim(),
        quantity,
        recipient,
        producedOn,
        ingredientCost,
        packagingCost,
        listingId: listingId || undefined,
      });
      setItemName('');
      setListingId('');
      setQuantityText('1');
      setIngredientText('');
      setPackagingText('');
      Alert.alert('Gift logged', 'This portion is not charged. No card is used.');
    } catch (error) {
      Alert.alert('Gift', error instanceof Error ? error.message : 'The gift could not be saved.');
    }
  };

  const takePortion = async (giftId: string) => {
    const quantity = Number(claimText[giftId] || '1');
    if (!Number.isInteger(quantity) || quantity < 1) {
      Alert.alert('Portion', 'Enter how many portions you are taking.');
      return;
    }
    try {
      const taken = await claim.mutateAsync({ giftId, quantity });
      Alert.alert('Portion recorded', `${taken.quantity} portion${taken.quantity === 1 ? '' : 's'} recorded. Nothing was charged.`);
    } catch (error) {
      Alert.alert('Portion', error instanceof Error ? error.message : 'The portion could not be recorded.');
    }
  };

  const tone = SECTION_TONE[area];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <Stack.Screen options={{ title: 'Charitable gifts', headerShown: false }} />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={monoGradients.green} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
          <BackCircle tone="light" onPress={leave} testID="charitable-gifts-back" />
          <Text style={styles.title}>Charitable gifts</Text>
          <Text style={styles.lead}>
            A PlateMaker can set aside food for unhoused people, elders, or children. The portion is not sold. No card is charged. The register keeps the date, the quantity, who it is for, and what the ingredients and packaging cost. This screen is not a donation receipt, and it does not calculate a deduction.
          </Text>
        </LinearGradient>

        <View style={styles.body}>
          {GIFT_AREAS.map((name) => {
            const section = SECTION_TONE[name];
            const portions = (openGifts.data || []).filter((gift) => gift.area === name).reduce((sum, gift) => sum + gift.remaining, 0);
            const selected = area === name;
            return (
              <GlassPressable
                key={name}
                style={[styles.sectionCard, { backgroundColor: section.fill, borderColor: selected ? section.ink : section.border, borderWidth: selected ? 2 : 1 }]}
                onPress={() => chooseArea(name)}
                testID={`gift-section-${name}`}
              >
                <Text style={[styles.sectionKicker, { color: section.ink }]}>{GIFT_AREA_LABEL[name]}</Text>
                <Text style={styles.sectionDetail}>{section.detail}</Text>
                <Text style={styles.sectionCount}>{portions === 0 ? 'None set aside' : `${portions} portion${portions === 1 ? '' : 's'}`}</Text>
              </GlassPressable>
            );
          })}

          {isMaker ? (
            <>
              <Text style={styles.label}>Who it is for</Text>
              <View style={styles.row}>
                {RECIPIENTS.map((name) => (
                  <GlassPressable key={name} style={[styles.chip, recipient === name && { backgroundColor: tone.ink }]} onPress={() => setRecipient(name)}>
                    <Text style={[styles.chipText, recipient === name && styles.chipTextOn]}>{RECIPIENT_LABEL[name]}</Text>
                  </GlassPressable>
                ))}
              </View>
              <Text style={styles.label}>Offering</Text>
              <Text style={styles.meta}>Pick one of your {GIFT_AREA_LABEL[area]} listings to put the Charitable chip on it. A name with no listing stays on this screen.</Text>
              <View style={styles.row}>
                {offerings.map((offering) => (
                  <GlassPressable
                    key={offering.id}
                    style={[styles.chip, listingId === offering.id && { backgroundColor: tone.ink }]}
                    onPress={() => {
                      setListingId(offering.id);
                      setItemName(offering.name);
                    }}
                    testID={`gift-offering-${offering.id}`}
                  >
                    <Text style={[styles.chipText, listingId === offering.id && styles.chipTextOn]}>{offering.name}</Text>
                  </GlassPressable>
                ))}
              </View>
              <TextInput value={itemName} onChangeText={setItemName} placeholder="Food item" placeholderTextColor={Colors.gray[400]} style={styles.input} testID="gift-name" />
              <TextInput value={quantityText} onChangeText={(text) => setQuantityText(text.replace(/[^0-9]/g, ''))} placeholder="Portions" placeholderTextColor={Colors.gray[400]} keyboardType="number-pad" style={styles.input} />
              <TextInput value={producedOn} onChangeText={setProducedOn} placeholder="Date YYYY-MM-DD" placeholderTextColor={Colors.gray[400]} style={styles.input} />
              <TextInput value={ingredientText} onChangeText={(text) => setIngredientText(text.replace(/[^0-9.]/g, ''))} placeholder="Ingredient cost" placeholderTextColor={Colors.gray[400]} keyboardType="decimal-pad" style={styles.input} />
              <TextInput value={packagingText} onChangeText={(text) => setPackagingText(text.replace(/[^0-9.]/g, ''))} placeholder="Packaging cost" placeholderTextColor={Colors.gray[400]} keyboardType="decimal-pad" style={styles.input} />
              <Text style={styles.meta}>{costPreview == null ? 'Cost is ingredients plus packaging.' : `Cost to produce $${costPreview.toFixed(2)}.`}</Text>
              <GlassPressable style={styles.button} onPress={saveGift} testID="gift-save">
                <Text style={styles.buttonText}>Log this gift</Text>
              </GlassPressable>
              <Text style={styles.label}>Your register</Text>
              {register.length === 0 ? <Text style={styles.meta}>Nothing set aside in {GIFT_AREA_LABEL[area]} yet.</Text> : null}
              {register.map((gift) => (
                <View key={gift.id} style={styles.card}>
                  {gift.listingId ? <CharitableChip /> : null}
                  <Text style={styles.item}>{gift.itemName}</Text>
                  <Text style={styles.meta}>
                    {GIFT_AREA_LABEL[gift.area as GiftArea] || gift.area} · {RECIPIENT_LABEL[gift.recipient as GiftRecipient] || gift.recipient} · {gift.producedOn}
                  </Text>
                  <Text style={styles.meta}>{gift.remaining} of {gift.quantity} left. Cost ${Number(gift.producedCost ?? 0).toFixed(2)}.</Text>
                </View>
              ))}
            </>
          ) : null}

          <Text style={styles.label}>{GIFT_AREA_LABEL[area]}</Text>
          {sectionGifts.length === 0 ? <Text style={styles.meta}>No {GIFT_AREA_LABEL[area]} portions are set aside right now.</Text> : null}
          {sectionGifts.map((gift) => (
            <View key={gift.id} style={styles.card}>
              {gift.isSample ? <Text style={styles.sample}>Sample</Text> : gift.listingId ? <CharitableChip /> : null}
              <Text style={styles.item}>{gift.itemName}</Text>
              <Text style={styles.meta}>
                {gift.isSample ? 'Sample' : gift.cookName} · {RECIPIENT_LABEL[gift.recipient as GiftRecipient] || gift.recipient}
                {gift.producedOn ? ` · ${gift.producedOn}` : ''}
              </Text>
              <Text style={styles.meta}>
                {gift.isSample ? 'No payment. A sample portion cannot be taken.' : `${gift.remaining} left. No payment.`}
              </Text>
              {isTaker && !gift.isSample ? (
                <>
                  <TextInput
                    value={claimText[gift.id] ?? '1'}
                    onChangeText={(text) => setClaimText((prev) => ({ ...prev, [gift.id]: text.replace(/[^0-9]/g, '') }))}
                    placeholder="Portions"
                    placeholderTextColor={Colors.gray[400]}
                    keyboardType="number-pad"
                    style={styles.input}
                  />
                  <GlassPressable style={styles.button} onPress={() => takePortion(gift.id)} testID={`gift-claim-${gift.id}`}>
                    <Text style={styles.buttonText}>Take this portion</Text>
                  </GlassPressable>
                </>
              ) : null}
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: pagePastel.green },
  content: { paddingBottom: 40 },
  hero: { ...glassSurface, padding: 20, paddingBottom: 24, borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  title: { color: Colors.white, fontSize: 32, fontWeight: '700' },
  lead: { color: '#ECFDF5', fontSize: 16, lineHeight: 22, marginTop: 8 },
  body: { padding: 16 },
  sectionCard: { ...glassSurface, borderRadius: 16, padding: 16, marginBottom: 8 },
  sectionKicker: { fontSize: 12, fontWeight: '700' },
  sectionDetail: { color: Colors.gray[900], fontSize: 16, fontWeight: '700', marginTop: 4 },
  sectionCount: { color: Colors.gray[600], fontSize: 14, marginTop: 4 },
  label: { marginTop: 16, marginBottom: 8, fontWeight: '700', color: Colors.gray[900] },
  meta: { color: Colors.gray[700], lineHeight: 20, marginTop: 4 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.white, marginBottom: 8 },
  chipText: { color: Colors.gray[800], fontWeight: '600' },
  chipTextOn: { color: Colors.white },
  input: { backgroundColor: Colors.white, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, marginTop: 8, color: Colors.gray[900] },
  button: { marginTop: 12, backgroundColor: monoGradients.green[0], borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: Colors.white, fontWeight: '700' },
  card: { marginTop: 12, backgroundColor: Colors.white, borderRadius: 16, padding: 14 },
  item: { fontWeight: '700', color: Colors.gray[900], marginTop: 4 },
  sample: { alignSelf: 'flex-start', backgroundColor: Colors.gray[800], color: Colors.white, fontWeight: '700', fontSize: 12, borderRadius: 20, overflow: 'hidden', paddingHorizontal: 10, paddingVertical: 4 },
});
