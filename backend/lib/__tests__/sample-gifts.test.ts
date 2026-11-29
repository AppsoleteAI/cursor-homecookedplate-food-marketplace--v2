import { GIFT_AREAS } from '../gift-areas';
import { isSampleGiftId, visibleSampleGifts, visibleSamplesForCounts } from '../sample-gifts';

describe('visibleSampleGifts', () => {
  it('keeps both samples when a section has no real gifts', () => {
    expect(visibleSampleGifts('home', 0).map((gift) => gift.itemName)).toEqual([
      'Vegetable rice plate',
      'Bean soup with bread',
    ]);
  });

  it('keeps both samples through nine real gifts', () => {
    expect(visibleSampleGifts('farm', 9)).toHaveLength(2);
  });

  it('removes the second sample at ten real gifts', () => {
    const left = visibleSampleGifts('meal_prep', 10);
    expect(left.map((gift) => gift.itemName)).toEqual(['Lemon herb chicken plate']);
  });

  it('removes both samples at twenty real gifts', () => {
    expect(visibleSampleGifts('food_truck', 20)).toEqual([]);
  });

  it('counts each section on its own', () => {
    const counts = new Map<string, number>([['farm', 20]]);
    const visible = visibleSamplesForCounts(counts);
    expect(visible.some((gift) => gift.area === 'farm')).toBe(false);
    expect(visible.filter((gift) => gift.area === 'home')).toHaveLength(2);
    expect(new Set(visible.map((gift) => gift.area)).size).toBe(GIFT_AREAS.length - 1);
  });

  it('rejects a sample id as a claimable gift id', () => {
    expect(isSampleGiftId('sample-gift-sit-down-2')).toBe(true);
    expect(isSampleGiftId('00000000-0000-4000-8000-000000000000')).toBe(false);
  });
});
