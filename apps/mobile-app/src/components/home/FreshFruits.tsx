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
import { fetchFreshFruitsSubCategories, TitleSubCategoryItem } from '@/services/api';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TILE_SIZE = (SCREEN_WIDTH - 32 - 12) / 4;

const DEFAULT_FRUIT_SUBCATEGORIES: TitleSubCategoryItem[] = [
  {
    id: '6',
    name: 'Citrus Fruits',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930033209.webp',
  },
  {
    id: '7',
    name: 'Tropical Fruits',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035142.webp',
  },
  {
    id: '8',
    name: 'Berries',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035430.webp',
  },
  {
    id: '9',
    name: 'Seasonal Fruits',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035817.webp',
  },
  {
    id: '10',
    name: 'Apples & Pears',
    underCategory: '2',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930040227.webp',
  },
  {
    id: '12',
    name: 'Organic Fruits',
    underCategory: '3',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001083340.webp',
  },
  {
    id: '18',
    name: 'CASHEW',
    underCategory: '4',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260924023737.webp',
  },
  {
    id: '17',
    name: 'Tomato & Chili',
    underCategory: '4',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001102146.webp',
  },
];

const FreshFruitsComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('fresh_fruits');
  const [subCategories, setSubCategories] = useState<TitleSubCategoryItem[]>([]);

  useEffect(() => {
    let isMounted = true;
    fetchFreshFruitsSubCategories().then((items) => {
      if (!isMounted) return;
      if (Array.isArray(items) && items.length > 0) {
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
      params: { type: 'fruits', title: headerInfo.title || 'Fresh Fruits' },
    });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  const handleTilePress = (item: TitleSubCategoryItem) => {
    // Navigates to exact category location with subcategory filter applied
    router.push({
      pathname: '/(tabs)/category',
      params: {
        categoryId: item.underCategory || '2',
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
        <View style={styles.leftHeader}>
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Fresh Fruits'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>{headerInfo.subtitle}</Text>
          ) : null}
        </View>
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
            onPress={() => handleTilePress(item)}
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
            <Text style={styles.tileLabel} numberOfLines={2}>
              {item.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
};

export const FreshFruits = React.memo(FreshFruitsComponent);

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
  leftHeader: {
    flex: 1,
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#111827',
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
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
    marginBottom: 10,
  },
  imageBox: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 12,
    backgroundColor: '#FFFBEB',
    overflow: 'hidden',
    marginBottom: 6,
    borderWidth: 0,
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    lineHeight: 14,
  },
});
