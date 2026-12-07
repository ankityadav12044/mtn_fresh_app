import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Dimensions,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { fetchCategories } from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = (SCREEN_WIDTH - 32) / 4;

export interface CategoryItemData {
  id: string;
  name: string;
  image: string;
  targetCategoryTabId?: string;
}

export const CATEGORIES_DATA: CategoryItemData[] = [];

interface CategoryCardProps {
  cat: CategoryItemData;
  index: number;
  itemWidth: number;
  onPress: (cat: CategoryItemData) => void;
}

// Creative "Ripple Halo" Category Card (Static position, pulsing border ripple)
const CategoryCard: React.FC<CategoryCardProps> = ({ cat, index, itemWidth, onPress }) => {
  // Ripple Animation: Expanding radar wave from the border
  const rippleScale = useRef(new Animated.Value(1)).current;
  const rippleOpacity = useRef(new Animated.Value(0.75)).current;

  // Tap scale bounce
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Visible Expanding Ripple Wave Animation (Radar Pulse from border)
    const rippleLoop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(rippleScale, {
            toValue: 1.25,
            duration: 1200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(rippleOpacity, {
            toValue: 0,
            duration: 1200,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]),
        // Reset instantly
        Animated.parallel([
          Animated.timing(rippleScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(rippleOpacity, {
            toValue: 0.75,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
        Animated.delay(600),
      ])
    );

    // Staggered timing for an organic wave across columns
    const delay = (index % (IS_FRUIT_MANDI ? 3 : 4)) * 220;
    const startTimer = setTimeout(() => {
      rippleLoop.start();
    }, delay);

    return () => {
      clearTimeout(startTimer);
      rippleLoop.stop();
    };
  }, [rippleScale, rippleOpacity, index]);

  const handlePressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.92,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 4,
      tension: 50,
      useNativeDriver: true,
    }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={() => onPress(cat)}
      style={[styles.categoryItem, { width: itemWidth }]}
    >
      <Animated.View
        style={[
          styles.ringWrapper,
          {
            transform: [
              { scale: pressScale },
            ],
          },
        ]}
      >
        {/* ANIMATION: Visible Expanding Ripple Halo Wave */}
        <Animated.View
          style={[
            styles.rippleWave,
            {
              transform: [{ scale: rippleScale }],
              opacity: rippleOpacity,
            },
          ]}
        />

        {/* Outer Glowing Border Ring with Emerald Gradient Tint */}
        <View style={styles.glowRing}>
          {/* Inner Clean Card with Image */}
          <View style={styles.innerCircle}>
            <Image
              source={{ uri: cat.image }}
              style={styles.categoryImg}
              resizeMode="cover"
              fadeDuration={0}
            />
          </View>
        </View>
      </Animated.View>

      {/* Category Name */}
      <Text
        style={[
          styles.categoryLabel,
          IS_FRUIT_MANDI && styles.categoryLabelFruitMandi,
        ]}
        numberOfLines={IS_FRUIT_MANDI ? 2 : 1}
      >
        {cat.name}
      </Text>
    </TouchableOpacity>
  );
};

interface ShopByCategoryProps {
  onCategoryPress?: (category: CategoryItemData) => void;
}

const ShopByCategoryComponent: React.FC<ShopByCategoryProps> = ({ onCategoryPress }) => {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const [categories, setCategories] = useState<CategoryItemData[]>([]);
  const isNavigatingRef = useRef(false);
  const itemWidth = IS_FRUIT_MANDI ? Math.floor((windowWidth - 32) / 3) : ITEM_WIDTH;

  useEffect(() => {
    let isMounted = true;
    fetchCategories().then((cats) => {
      if (isMounted && cats && cats.length > 0) {
        setCategories(
          cats.map((c) => ({
            id: c.id,
            name: c.name,
            image: c.image,
            targetCategoryTabId: c.id,
          }))
        );
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  if (categories.length === 0) return null;

  const handlePress = (cat: CategoryItemData) => {
    if (onCategoryPress) {
      onCategoryPress(cat);
    } else {
      router.push({
        pathname: '/(tabs)/category',
        params: {
          categoryId: cat.targetCategoryTabId || cat.id,
          ...(IS_FRUIT_MANDI ? { initial: '', reset: '', _ts: String(Date.now()) } : {}),
        },
      });
    }
  };

  const handleViewAll = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push({
      pathname: '/categories-view-all',
      params: { type: 'categories', title: 'Shop by Categories' },
    });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  return (
    <View style={styles.container}>
      {/* Section Header: Shop by Categories (Left) & See all (Right) */}
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <View style={styles.titleIconBox}>
            <Ionicons name="grid" size={15} color="#065F46" />
          </View>
          <Text style={styles.sectionTitle}>Shop by Categories</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleViewAll}
          style={styles.seeAllBtn}
        >
          <Ionicons name="chevron-forward" size={20} color="#374151" />
        </TouchableOpacity>
      </View>

      {/* 3-Column Grid for Fruit Mandi (2 rows x 3 = max 6 on Home Screen) / 4-Column Grid otherwise */}
      <View
        style={[
          styles.gridContainer,
          IS_FRUIT_MANDI && styles.gridContainerFruitMandi,
        ]}
      >
        {categories.slice(0, IS_FRUIT_MANDI ? 6 : 8).map((cat, index) => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            index={index}
            itemWidth={itemWidth}
            onPress={handlePress}
          />
        ))}
      </View>
    </View>
  );
};

export const ShopByCategory = React.memo(ShopByCategoryComponent);

const styles = StyleSheet.create({
  container: {
    paddingTop: 18,
    paddingBottom: 14,
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 0,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  titleIconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#111827',
  },
  seeAllBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 16,
  },
  gridContainerFruitMandi: {
    justifyContent: 'flex-start',
  },
  categoryItem: {
    width: ITEM_WIDTH,
    alignItems: 'center',
  },
  ringWrapper: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  // Visible Expanding Ripple Wave
  rippleWave: {
    position: 'absolute',
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 1.5,
    borderColor: '#34D399',
    backgroundColor: 'rgba(52, 211, 153, 0.10)',
  },
  // Outer Soft Ring with Light Border & Rich Drop Shadow
  glowRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  innerCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  categoryImg: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
  },
  categoryLabel: {
    marginTop: 8,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  categoryLabelFruitMandi: {
    paddingHorizontal: 4,
    lineHeight: 16,
  },
});
