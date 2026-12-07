import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchTitle1SubCategories,
  fetchFreshVegetablesSubCategories,
  fetchFreshFruitsSubCategories,
  fetchGroceryKitchenSubCategories,
  fetchEatTodaySubCategories,
  fetchSupperDealsSubCategories,
  fetchCategories,
  getCachedCategories,
  getCachedTitle1SubCategories,
  getCachedFreshVegetablesSubCategories,
  getCachedFreshFruitsSubCategories,
  getCachedGroceryKitchenSubCategories,
  getCachedEatTodaySubCategories,
  getCachedSupperDealsSubCategories,
  TitleSubCategoryItem,
} from '@/services/api';
import { IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
// 4-column layout matching the user's screenshot
const HORIZONTAL_PADDING = 16;
const GAP = 10;
const TILE_SIZE = Math.floor((SCREEN_WIDTH - (HORIZONTAL_PADDING * 2) - (GAP * 3)) / 4);

const DEFAULT_VEG_SUBCATEGORIES: TitleSubCategoryItem[] = [
  {
    id: '1',
    name: 'Leafy Greens',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930113750.webp',
  },
  {
    id: '2',
    name: 'Root Vegetables',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114453.webp',
  },
  {
    id: '3',
    name: 'Gourds & Pumpkins',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114936.webp',
  },
  {
    id: '4',
    name: 'Beans & Peas',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930115959.webp',
  },
  {
    id: '13',
    name: 'Organic Root...',
    underCategory: '3',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001092319.webp',
  },
  {
    id: '15',
    name: 'Onion & Garlic',
    underCategory: '4',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001093808.webp',
  },
  {
    id: '16',
    name: 'Potato & Roots',
    underCategory: '4',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001094542.webp',
  },
  {
    id: '17',
    name: 'Tomato & Chili',
    underCategory: '4',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001102146.webp',
  },
];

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

const DEFAULT_DEALS_SUBCATEGORIES: TitleSubCategoryItem[] = [
  {
    id: '1',
    name: 'Leafy Greens',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930113750.webp',
  },
  {
    id: '2',
    name: 'Root Vegetables',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114453.webp',
  },
  {
    id: '3',
    name: 'Gourds & Pumpkins',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114936.webp',
  },
  {
    id: '5',
    name: 'Exotic Veggies',
    underCategory: '1',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930120322.webp',
  },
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
];

const DEFAULT_CATEGORY_ITEMS: TitleSubCategoryItem[] = [
  {
    id: 'vegetables',
    name: 'Vegetables',
    underCategory: 'vegetables',
    image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'dairy',
    name: 'Dairy & Bread',
    underCategory: 'dairy',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'fruits',
    name: 'Fresh Fruits',
    underCategory: 'fruits',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'snacks',
    name: 'Munchies',
    underCategory: 'snacks',
    image: 'https://images.unsplash.com/photo-1566478989037-eec170784d0b?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'drinks',
    name: 'Cold Drinks',
    underCategory: 'drinks',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'staples',
    name: 'Atta & Dal',
    underCategory: 'staples',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'instant',
    name: 'Instant Food',
    underCategory: 'instant',
    image: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=400&q=80',
  },
  {
    id: 'oils',
    name: 'Oil & Ghee',
    underCategory: 'oils',
    image: 'https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=400&q=80',
  },
];

interface SubCategoryViewAllScreenProps {
  defaultType?: 'vegetables' | 'fruits' | 'deals' | 'categories';
}

export default function SubCategoryViewAllScreen({ defaultType }: SubCategoryViewAllScreenProps = {}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: string; title?: string }>();

  const type = params.type || defaultType || 'vegetables';

  const pageTitle = React.useMemo(() => {
    if (params.title && params.title.trim()) return params.title.trim();
    if (type === 'categories') return 'Shop by Categories';
    if (type === 'deals') return 'Best Discount Deals';
    if (type === 'fruits') return 'Fresh Fruits';
    if (type === 'grocery_kitchen') return 'Grocery & Kitchen';
    if (type === 'eat_today') return 'What’ll you eat today?';
    if (type === 'supper_deals') return 'Supper Deals';
    return 'Fresh Vegetables';
  }, [params.title, type]);

  const initialItems = React.useMemo(() => {
    if (type === 'categories') return DEFAULT_CATEGORY_ITEMS;
    if (type === 'deals') return DEFAULT_DEALS_SUBCATEGORIES;
    if (type === 'fruits') return DEFAULT_FRUIT_SUBCATEGORIES;
    return DEFAULT_VEG_SUBCATEGORIES;
  }, [type]);

  const heroConfig = React.useMemo(() => {
    if (type === 'categories') {
      return {
        headerTag: '🛒 ALL CATEGORIES',
        title: 'Shop by Categories',
        subtitle: 'Explore our complete range of fresh groceries, farm veggies, fruits & daily essentials',
        themeColor: '#059669',
        titleColor: '#047857',
        bgGradient: ['#F0FDF4', '#DCFCE7'] as const,
        borderColor: '#BBF7D0',
      };
    }
    if (type === 'deals') {
      return {
        headerTag: '🔥 MEGA SAVINGS',
        title: 'Best Discount Deals',
        subtitle: 'Handpicked mega deals across top grocery & fresh categories',
        themeColor: '#D97706',
        titleColor: '#B45309',
        bgGradient: ['#FFFBEB', '#FEF3C7'] as const,
        borderColor: '#FDE68A',
      };
    }
    if (type === 'fruits') {
      return {
        headerTag: '🍎 SWEET & JUICY',
        title: 'Fresh Fruits',
        subtitle: 'Naturally sweet, farm-picked seasonal & exotic fresh fruits',
        themeColor: '#E11D48',
        titleColor: '#BE123C',
        bgGradient: ['#FFF1F2', '#FFE4E6'] as const,
        borderColor: '#FECDD3',
      };
    }
    if (type === 'grocery_kitchen') {
      return {
        headerTag: '🍳 PANTRY & KITCHEN',
        title: 'Grocery & Kitchen',
        subtitle: 'Essential pantry items, kitchen staples & everyday groceries',
        themeColor: '#0284C7',
        titleColor: '#0369A1',
        bgGradient: ['#F0F9FF', '#E0F2FE'] as const,
        borderColor: '#BAE6FD',
      };
    }
    if (type === 'eat_today') {
      return {
        headerTag: '🍲 DAILY MEALS',
        title: 'What’ll you eat today?',
        subtitle: 'Ready-to-cook meal ideas, fresh ingredients & easy recipes',
        themeColor: '#7C3AED',
        titleColor: '#6D28D9',
        bgGradient: ['#FAF5FF', '#F3E8FF'] as const,
        borderColor: '#E9D5FF',
      };
    }
    if (type === 'supper_deals') {
      return {
        headerTag: '⚡ SUPPER DEALS',
        title: 'Supper Deals',
        subtitle: 'Super value deals & irresistible discounts on subcategories',
        themeColor: '#EA580C',
        titleColor: '#C2410C',
        bgGradient: ['#FFF7ED', '#FFEDD5'] as const,
        borderColor: '#FED7AA',
      };
    }
    return {
      headerTag: '🥦 100% FARM FRESH',
      title: 'Fresh Vegetables',
      subtitle: 'Crisp, green & farm-fresh veggies handpicked daily for you',
      themeColor: '#059669',
      titleColor: '#047857',
      bgGradient: ['#F0FDF4', '#DCFCE7'] as const,
      borderColor: '#BBF7D0',
    };
  }, [type]);

  const initialSubCategories = React.useMemo(() => {
    if (type === 'categories') {
      const cached = getCachedCategories();
      if (cached && cached.length > 0) {
        return cached.map((c) => ({
          id: c.id,
          name: c.name,
          image: c.image,
          underCategory: c.id,
        }));
      }
      return DEFAULT_CATEGORY_ITEMS;
    }
    if (type === 'deals') {
      const cached = getCachedTitle1SubCategories();
      return (cached && cached.length > 0) ? cached : DEFAULT_DEALS_SUBCATEGORIES;
    }
    if (type === 'fruits') {
      const cached = getCachedFreshFruitsSubCategories();
      return (cached && cached.length > 0) ? cached : DEFAULT_FRUIT_SUBCATEGORIES;
    }
    if (type === 'grocery_kitchen') {
      const cached = getCachedGroceryKitchenSubCategories();
      return (cached && cached.length > 0) ? cached : [];
    }
    if (type === 'eat_today') {
      const cached = getCachedEatTodaySubCategories();
      return (cached && cached.length > 0) ? cached : [];
    }
    if (type === 'supper_deals') {
      const cached = getCachedSupperDealsSubCategories();
      return (cached && cached.length > 0) ? cached : [];
    }
    const cached = getCachedFreshVegetablesSubCategories();
    return (cached && cached.length > 0) ? cached : DEFAULT_VEG_SUBCATEGORIES;
  }, [type]);

  const [subCategories, setSubCategories] = useState<TitleSubCategoryItem[]>(initialSubCategories);

  useEffect(() => {
    let isMounted = true;

    if (type === 'categories') {
      fetchCategories().then((cats) => {
        if (isMounted && cats && cats.length > 0) {
          setSubCategories(
            cats.map((c) => ({
              id: c.id,
              name: c.name,
              image: c.image,
              underCategory: c.id,
            }))
          );
        }
      });
      return () => {
        isMounted = false;
      };
    }

    let fetcher = fetchFreshVegetablesSubCategories();
    if (type === 'deals') {
      fetcher = fetchTitle1SubCategories();
    } else if (type === 'fruits') {
      fetcher = fetchFreshFruitsSubCategories();
    } else if (type === 'grocery_kitchen') {
      fetcher = fetchGroceryKitchenSubCategories();
    } else if (type === 'eat_today') {
      fetcher = fetchEatTodaySubCategories();
    } else if (type === 'supper_deals') {
      fetcher = fetchSupperDealsSubCategories();
    }

    fetcher.then((items) => {
      if (isMounted && items && items.length > 0) {
        setSubCategories(items);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [type]);

  const handleBack = () => {
    router.back();
  };

  const handleTilePress = (item: TitleSubCategoryItem) => {
    if (type === 'categories') {
      router.push({
        pathname: '/(tabs)/category',
        params: {
          categoryId: item.underCategory || item.id,
          ...(IS_FRUIT_MANDI ? { initial: '', reset: '', _ts: String(Date.now()) } : {}),
        },
      });
      return;
    }

    router.push({
      pathname: '/(tabs)/category',
      params: {
        categoryId: item.underCategory || (type === 'fruits' ? '2' : '1'),
        subCategoryId: item.id,
        ...(IS_FRUIT_MANDI ? { initial: '', reset: '', _ts: String(Date.now()) } : {}),
      },
    });
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header Bar matching user's screenshot */}
      <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleBack}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color="#374151" />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {pageTitle}
        </Text>
      </View>

      {/* 4-column Grid */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, 24) + 24 },
        ]}
      >
        {/* Collection Hero Banner matching screenshot */}
        <LinearGradient
          colors={heroConfig.bgGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.heroBanner, { borderColor: heroConfig.borderColor }]}
        >
          <Text style={[styles.heroTitle, { color: heroConfig.titleColor }]}>
            {heroConfig.title}
          </Text>
          <Text style={styles.heroSubtitle}>{heroConfig.subtitle}</Text>
        </LinearGradient>

        <View style={styles.gridContainer}>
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
              <Text style={styles.tileName} numberOfLines={2}>
                {item.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    elevation: 2,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  backBtn: {
    paddingRight: 16,
    paddingVertical: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#374151',
    letterSpacing: -0.3,
  },
  scrollContent: {
    paddingTop: 14,
  },
  heroBanner: {
    marginHorizontal: HORIZONTAL_PADDING,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.2,
    marginBottom: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 17,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: HORIZONTAL_PADDING,
    gap: GAP,
  },
  tile: {
    width: TILE_SIZE,
    alignItems: 'center',
    marginBottom: 16,
  },
  imageBox: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 0,
    borderWidth: 0,
    borderColor: 'transparent',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  tileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 14,
  },
  tileName: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 15,
    paddingHorizontal: 2,
  },
});
