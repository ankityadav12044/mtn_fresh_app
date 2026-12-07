import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { fetchTitle1SubCategories, TitleSubCategoryItem } from '@/services/api';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TILE_SIZE = (SCREEN_WIDTH - 32 - 12) / 4;

const DEFAULT_TITLE1_SUBCATEGORIES: TitleSubCategoryItem[] = [
  {
    id: '1',
    name: 'Leafy Greens',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930113750.webp',
    discountTag: '35% OFF',
    offerText: 'Up to 35% OFF',
  },
  {
    id: '2',
    name: 'Root Vegetables',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114453.webp',
    discountTag: '40% OFF',
    offerText: 'Up to 40% OFF',
  },
  {
    id: '3',
    name: 'Gourds & Pumpkins',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114936.webp',
    discountTag: '30% OFF',
    offerText: 'Up to 30% OFF',
  },
  {
    id: '5',
    name: 'Exotic Veggies',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930120322.webp',
    discountTag: '25% OFF',
    offerText: 'Up to 25% OFF',
  },
  {
    id: '6',
    name: 'Citrus Fruits',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930033209.webp',
    discountTag: '45% OFF',
    offerText: 'Up to 45% OFF',
  },
  {
    id: '7',
    name: 'Tropical Fruits',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035142.webp',
    discountTag: '30% OFF',
    offerText: 'Up to 30% OFF',
  },
  {
    id: '8',
    name: 'Berries',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035430.webp',
    discountTag: '20% OFF',
    offerText: 'Up to 20% OFF',
  },
  {
    id: '10',
    name: 'Apples & Pears',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930040227.webp',
    discountTag: '35% OFF',
    offerText: 'Up to 35% OFF',
  },
];

const FeaturedDealsComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('best_discount');
  const [subCategories, setSubCategories] = useState<TitleSubCategoryItem[]>([]);

  // Fetch live Title 1 Subcategories from backend database
  useEffect(() => {
    let isMounted = true;
    fetchTitle1SubCategories().then((items) => {
      if (!isMounted) return;
      if (Array.isArray(items) && items.length > 0) {
        // Render complete 4-column rows (e.g., 8 items) to ensure clean grid aesthetics
        const displayCount = Math.floor(items.length / 4) * 4;
        setSubCategories(items.slice(0, displayCount > 0 ? displayCount : items.length));
      } else {
        setSubCategories([]);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const isNavigatingRef = useRef(false);

  const handleSeeAll = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push({
      pathname: '/subcategory-view-all',
      params: { type: 'deals', title: headerInfo.title || 'Best Discount Deals' },
    });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  const handleSubCategoryPress = (item: TitleSubCategoryItem) => {
    router.push({
      pathname: '/(tabs)/category',
      params: {
        categoryId: item.underCategory,
        subCategoryId: item.id,
      },
    });
  };

  if (subCategories.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <View>
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Best Discount Deals'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>{headerInfo.subtitle}</Text>
          ) : null}
        </View>

        {/* See All Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSeeAll}
          style={styles.seeAllBtn}
        >
          <Ionicons name="chevron-forward" size={20} color="#374151" />
        </TouchableOpacity>
      </View>

      {/* 4-column Grid */}
      <View style={styles.grid}>
        {subCategories.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.82}
            onPress={() => handleSubCategoryPress(item)}
            style={styles.tile}
          >
            <View style={styles.imageBox}>
              <Image
                source={{ uri: item.image }}
                style={styles.tileImage}
                resizeMode="cover"
                fadeDuration={0}
              />
            </View>
            <Text style={styles.tileName} numberOfLines={2}>
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export const FeaturedDeals = React.memo(FeaturedDealsComponent);

const styles = StyleSheet.create({
  container: {
    paddingTop: 16,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  seeAllBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    gap: 4,
  },
  tile: {
    width: TILE_SIZE,
    alignItems: 'center',
    marginBottom: 12,
  },
  imageBox: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
    overflow: 'hidden',
    marginBottom: 6,
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileName: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    lineHeight: 14,
  },
});
