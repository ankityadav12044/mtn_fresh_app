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
import {
  fetchGroceryKitchenSubCategories,
  TitleSubCategoryItem,
} from '@/services/api';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_PADDING = 16;
const GRID_GAP = 10;
const TILE_WIDTH = (SCREEN_WIDTH - GRID_PADDING * 2 - GRID_GAP * 3) / 4;

const GroceryKitchenComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('grocery_kitchen');
  const [subCategories, setSubCategories] = useState<TitleSubCategoryItem[]>([]);
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    fetchGroceryKitchenSubCategories().then((items) => {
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

  const handleSeeAll = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push({
      pathname: '/subcategory-view-all',
      params: { type: 'grocery_kitchen', title: headerInfo.title || 'Grocery & Kitchen' },
    });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  const handleTilePress = (item: TitleSubCategoryItem) => {
    router.push({
      pathname: '/(tabs)/category',
      params: {
        categoryId: item.underCategory || '1',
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
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Grocery & Kitchen'}</Text>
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
            key={`gk_${item.id}`}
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

export const GroceryKitchen = React.memo(GroceryKitchenComponent);

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  leftHeader: {
    flex: 1,
    paddingRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    fontWeight: '500',
  },
  seeAllBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: GRID_PADDING,
    gap: GRID_GAP,
  },
  tile: {
    width: TILE_WIDTH,
    alignItems: 'center',
    marginBottom: 6,
  },
  imageBox: {
    width: TILE_WIDTH,
    height: TILE_WIDTH,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tileImage: {
    width: '100%',
    height: '100%',
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 14,
  },
});
