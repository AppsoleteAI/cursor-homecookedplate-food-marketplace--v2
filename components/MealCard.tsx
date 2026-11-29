import React, { useState } from 'react';
import { titleCase } from '@/lib/title-case';
import {
  View,
  Text,
  StyleSheet,
} from 'react-native';
import { GlassBadge, GlassPressable, glassSurface } from '@/components/glass-surface';
import { FoodImage } from '@/components/FoodImage';
import { firstPlatePhoto } from '@/lib/food-review-clips';
import { LinearGradient } from 'expo-linear-gradient';
import { Star, Clock, Tag, Percent, Gift } from 'lucide-react-native';
import { Meal } from '@/types';
import { chargedPlateBase, offerIsCurrent } from '@/backend/lib/fees';
import { CharitableChip } from '@/components/CharitableChip';
import { Colors, monoGradients } from '@/constants/colors';
import { useCharitableListing } from '@/hooks/use-charitable-listings';
import { router } from 'expo-router';
import type { Href } from 'expo-router';
interface MealCardProps {
  meal: Meal;
  onPress?: () => void;
  sizeVariant?: 'grid' | 'featured';
}

function cardInset(width: number, inset: number) {
  if (width <= 0) return inset;
  return (inset + width * 0.05) / 1.1;
}

export const MealCard: React.FC<MealCardProps> = ({ meal, onPress, sizeVariant = 'grid' }) => {
  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      router.push(`/meal/${meal.id}`);
    }
  };

  const shownRating = Number.isFinite(Number(meal.rating)) ? Number(meal.rating) : 0;

  const getPromoIcon = () => {
    if (!meal.promotionalOffer) return null;
    switch (meal.promotionalOffer.type) {
      case 'percentage':
        return Percent;
      case 'buy-x-get-y':
        return Gift;
      case 'fixed-amount':
        return Tag;
      case 'free-item':
        return Gift;
      default:
        return Tag;
    }
  };

  const getPromoText = () => {
    if (!meal.promotionalOffer) return '';
    const offer = meal.promotionalOffer;
    switch (offer.type) {
      case 'percentage':
        return `${offer.discountPercentage}% OFF`;
      case 'fixed-amount':
        return `${offer.discountAmount} OFF`;
      case 'buy-x-get-y':
        return `Buy ${offer.buyQuantity} Get ${offer.getQuantity}`;
      case 'free-item':
        return `Free ${offer.freeItemName}`;
      default:
        return '';
    }
  };

  const listPrice = meal.price;
  const salePrice = chargedPlateBase(listPrice, 1, meal.promotionalOffer);
  const charitable = useCharitableListing();
  const isPromoActive = Boolean(meal.promotionalOffer && offerIsCurrent(meal.promotionalOffer));

  const PromoIcon = getPromoIcon();
  const [cardWidth, setCardWidth] = useState(0);
  const inset = cardInset(cardWidth, 22);

  return (
    <GlassPressable
      style={[
        styles.container,
        sizeVariant === 'featured' ? styles.containerFeatured : styles.containerGrid,
      ]}
      onLayout={(event) => {
        const next = event.nativeEvent.layout.width;
        setCardWidth((current) => (current === next ? current : next));
      }}
      onPress={handlePress}
      testID={`meal-card-${meal.id}`}
    >
      <View style={styles.clip}>
      {meal.images && meal.images.length > 0 ? (
        <FoodImage source={{ uri: firstPlatePhoto(meal.images) }} style={[styles.image, sizeVariant === 'featured' ? styles.imageFeatured : styles.imageGrid]} />
      ) : (
        <View style={[styles.image, sizeVariant === 'featured' ? styles.imageFeatured : styles.imageGrid, styles.imagePlaceholder]}>
          <Text style={styles.imagePlaceholderText}>No Image</Text>
        </View>
      )}
      {meal.isSample && (
        <GlassBadge style={[styles.featuredBadge, { left: inset }]}>
          <Text style={styles.featuredText}>Sample</Text>
        </GlassBadge>
      )}
      {meal.featured && !meal.isSample && (
        <GlassBadge style={[styles.featuredBadge, { left: inset }]}>
          <Text style={styles.featuredText}>Featured</Text>
        </GlassBadge>
      )}
      {!meal.featured && !meal.isSample && meal.rating >= 4.5 && (meal.reviewCount || 0) >= 3 && (
        <GlassBadge style={[styles.featuredBadge, { left: inset }]}>
          <Text style={styles.featuredText}>Popular</Text>
        </GlassBadge>
      )}
      <GlassBadge style={[styles.timeBadge, sizeVariant === 'featured' ? styles.timeBadgeFeatured : styles.timeBadgeGrid, { left: inset }]}>
        <Clock size={12} color={Colors.gray[900]} />
        <Text style={styles.timeBadgeText}>{meal.preparationTime} min</Text>
      </GlassBadge>
      {isPromoActive && PromoIcon && (
        <GlassBadge style={styles.promoBadge}>
          <PromoIcon size={12} color={Colors.white} />
          <Text style={styles.promoText}>{getPromoText()}</Text>
        </GlassBadge>
      )}
      <View style={[styles.content, { paddingLeft: inset }]}>
        <Text style={styles.name} numberOfLines={1}>
          {titleCase(meal.name)}
        </Text>
        <Text style={styles.plateMaker} numberOfLines={1}>
          {meal.plateMakerName}
        </Text>
        {!meal.isSample && charitable(meal.id) ? <CharitableChip /> : null}
        {meal.canOrder === false ? (
          <Text style={styles.lookOnly}>Look only until you are within 20 miles</Text>
        ) : null}
        {(meal.dietaryOptions?.length ?? 0) > 0 && (
          <View style={styles.dietRow}>
            {meal.dietaryOptions.slice(0, 2).map((option) => (
              <GlassBadge key={option} style={styles.dietChip}>
                <Text style={styles.dietChipText} numberOfLines={1}>{option}</Text>
              </GlassBadge>
            ))}
          </View>
        )}
        <View style={styles.info}>
          <GlassPressable
            style={styles.rating}
            onPress={() => {
              const href = `/reviews/${meal.id}` as const;
              const next: Href = `/meal/${meal.id}` as const;
              router.push({ pathname: href, params: { next } } as any);
            }}
            testID={`open-reviews-${meal.id}`}
          >
            <Star size={14} color={Colors.gradient.yellow} fill={Colors.gradient.yellow} />
            <Text style={styles.ratingText}>{shownRating.toFixed(1)}</Text>
            <Text style={styles.reviewCount}>({meal.reviewCount ?? 0})</Text>
          </GlassPressable>
        </View>
        <View style={styles.priceRow}>
          <LinearGradient
            colors={monoGradients.gold}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.priceGradient}
          >
            <Text style={styles.price}>${salePrice.toFixed(2)}</Text>
          </LinearGradient>
          {isPromoActive && meal.promotionalOffer && (
            <GlassBadge style={styles.promoTag}>
              <Text style={styles.promoTagText}>PROMO</Text>
            </GlassBadge>
          )}
        </View>
      </View>
      </View>
    </GlassPressable>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.gray[200],
    ...glassSurface,
  },
  clip: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  containerGrid: {
    width: '48%',
  },
  containerFeatured: {
    width: '88%',
    minWidth: '88%',
  },
  image: {
    width: '100%',
    backgroundColor: Colors.gray[200],
  },
  imageGrid: {
    height: 120,
  },
  imageFeatured: {
    height: 160,
  },
  imagePlaceholder: {
    backgroundColor: Colors.gray[200],
    alignItems: 'center',
    justifyContent: 'center',
  },
  imagePlaceholderText: {
    fontSize: 12,
    color: Colors.gray[500],
    fontWeight: '500',
  },
  featuredBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    backgroundColor: Colors.gradient.orange,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 20,
  },
  featuredText: {
    color: Colors.white,
    fontSize: 12,
    fontWeight: '600',
  },
  content: {
    padding: 16,
    paddingLeft: 26,
    backgroundColor: Colors.white,
  },
  dietRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  dietChip: {
    backgroundColor: Colors.gray[100],
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: '48%',
  },
  dietChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.gray[700],
  },
  timeBadge: {
    position: 'absolute',
    left: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.white,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  timeBadgeGrid: {
    top: 88,
  },
  timeBadgeFeatured: {
    top: 124,
  },
  timeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.gray[900],
  },
  name: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.gray[900],
    marginBottom: 4,
    letterSpacing: -0.2,
  },
  lookOnly: {
    color: Colors.gray[700],
    fontSize: 12,
    marginTop: 4,
  },
  plateMaker: {
    fontSize: 13,
    color: Colors.gray[600],
    marginBottom: 10,
    fontWeight: '500',
  },
  info: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ratingText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.gray[900],
    letterSpacing: -0.1,
  },
  reviewCount: {
    fontSize: 12,
    color: Colors.gray[500],
    fontWeight: '500',
  },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginRight: 8,
  },
  timeText: {
    fontSize: 12,
    color: Colors.gray[600],
    fontWeight: '500',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceGradient: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  price: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.white,
    letterSpacing: 0.5,
  },
  promoBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: Colors.gradient.green,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  promoText: {
    color: Colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  promoTag: {
    backgroundColor: Colors.gradient.green + '20',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  promoTagText: {
    color: Colors.gradient.green,
    fontSize: 10,
    fontWeight: '700',
  },
});