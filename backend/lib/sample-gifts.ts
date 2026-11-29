import { GIFT_AREAS, type GiftArea, type GiftRecipient } from './gift-areas';

/** One sample gift leaves a section for every this many real gifts in that section. */
export const REAL_GIFTS_PER_SAMPLE_REMOVAL = 10;

export type SampleGift = {
  id: string;
  area: GiftArea;
  itemName: string;
  recipient: GiftRecipient;
  isSample: true;
};

/** Catalog order. The last gift in a section is the one that leaves first. */
const SAMPLE_GIFTS: SampleGift[] = [
  { id: 'sample-gift-home-1', area: 'home', itemName: 'Vegetable rice plate', recipient: 'unhoused', isSample: true },
  { id: 'sample-gift-home-2', area: 'home', itemName: 'Bean soup with bread', recipient: 'elders', isSample: true },
  { id: 'sample-gift-farm-1', area: 'farm', itemName: 'Half-bushel of apples', recipient: 'children', isSample: true },
  { id: 'sample-gift-farm-2', area: 'farm', itemName: 'Dozen pasture eggs', recipient: 'elders', isSample: true },
  { id: 'sample-gift-meal-prep-1', area: 'meal_prep', itemName: 'Lemon herb chicken plate', recipient: 'unhoused', isSample: true },
  { id: 'sample-gift-meal-prep-2', area: 'meal_prep', itemName: 'Beef and rice bowl', recipient: 'children', isSample: true },
  { id: 'sample-gift-food-truck-1', area: 'food_truck', itemName: 'Al pastor tacos', recipient: 'unhoused', isSample: true },
  { id: 'sample-gift-food-truck-2', area: 'food_truck', itemName: 'Tofu rice bowl', recipient: 'elders', isSample: true },
  { id: 'sample-gift-catering-1', area: 'catering', itemName: 'Boxed grain bowl', recipient: 'children', isSample: true },
  { id: 'sample-gift-catering-2', area: 'catering', itemName: 'Sandwich portion', recipient: 'unhoused', isSample: true },
  { id: 'sample-gift-sit-down-1', area: 'sit_down', itemName: 'Morning bun', recipient: 'elders', isSample: true },
  { id: 'sample-gift-sit-down-2', area: 'sit_down', itemName: 'Plain yogurt cup', recipient: 'children', isSample: true },
];

export function isSampleGiftId(id: string): boolean {
  return SAMPLE_GIFTS.some((gift) => gift.id === id);
}

/**
 * Samples stay in catalog order. The last sample in that section is removed first.
 * 0–9 real gifts keep both. 10 real gifts remove one. 20 real gifts remove both.
 */
export function visibleSampleGifts(area: GiftArea, realGifts: number): SampleGift[] {
  const catalog = SAMPLE_GIFTS.filter((gift) => gift.area === area);
  const drop = Math.floor(Math.max(0, realGifts) / REAL_GIFTS_PER_SAMPLE_REMOVAL);
  const keep = Math.max(0, catalog.length - drop);
  return catalog.slice(0, keep);
}

export function visibleSamplesForCounts(counts: Map<string, number>): SampleGift[] {
  return GIFT_AREAS.flatMap((area) => visibleSampleGifts(area, counts.get(area) ?? 0));
}
