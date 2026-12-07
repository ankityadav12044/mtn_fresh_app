import React, { useMemo, useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  Platform,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCart } from '@/context/CartContext';
import { ProductCard } from '@/components/common/ProductCard';
import { FloatingCartBar } from '@/components/common/FloatingCartBar';
import {
  DISCOVERY_COLLECTIONS_DATA,
  AppProduct,
  SUMMER_SPECIALS_PRODUCTS,
  CHECK_THIS_OUT_PRODUCTS,
} from '@/constants/products';
import {
  fetchProductsByTitle,
  fetchBestSellingProducts,
  fetchSummerSpecials,
  fetchCheckThisOutProducts,
  getCachedBestSellingProducts,
  getCachedProductsByTitle,
  getCachedSummerSpecials,
  getCachedCheckThisOut,
  clearHomeApiCache,
  DASHBOARD_BASE_URL,
} from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function CollectionDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();
  const params = useLocalSearchParams<{ id?: string; title?: string; flag?: string }>();

  const collectionId = params.id || 'df_pooja_fruits';
  const collection = useMemo(() => {
    if (collectionId === 'best_selling' || collectionId.startsWith('best_selling_title')) {
      return {
        id: collectionId,
        title: params.title || 'Best Selling Items',
        subtitle: 'Most loved essentials & daily customer favorites',
        headerTag: '🔥 CUSTOMER FAVORITES & TOP PICKS',
        bannerImage: `${DASHBOARD_BASE_URL}api/uploads/20260926022129.png`,
        bgGradient: ['#FEF2F2', '#FEE2E2'] as const,
        borderColor: '#FECACA',
        themeColor: '#DC2626',
        products: [],
      };
    }
    return (
      DISCOVERY_COLLECTIONS_DATA[collectionId] ||
      DISCOVERY_COLLECTIONS_DATA.df_pooja_fruits
    );
  }, [collectionId, params.title]);

  const flagMap: Record<string, string> = useMemo(() => ({
    best_selling_title1: 'btitle1',
    best_selling_title2: 'btitle2',
    best_selling_title3: 'btitle3',
    best_selling_title4: 'btitle4',
    best_selling_title5: 'btitle5',
    best_selling_title6: 'btitle6',
    df_pooja_fruits: 'dtitle1',
    df_pooja_veg: 'dtitle2',
    df_daily_essentials: 'dtitle3',
    df_milk_dairy: 'dtitle4',
    df_dairy_breakfast: 'dtitle4',
    df_meat_fish: 'dtitle5',
    df_dry_fruits: 'dtitle6',
    summer_specials: 'title1',
    check_this_out: 'title2',
    everyday_essentials: 'title3',
    ready_to_eat: 'title4',
    special_deals: 'title5',
    dbi_special_deals: 'title5',
    trending_picks: 'title6',
  }), []);

  const initialProducts = useMemo(() => {
    if (params.flag) {
      const cached = getCachedProductsByTitle(params.flag);
      if (cached) return cached;
    }
    if (collectionId === 'best_selling') {
      return getCachedBestSellingProducts();
    }
    if (collectionId === 'summer_specials') {
      return getCachedSummerSpecials() || getCachedProductsByTitle('title1') || [];
    }
    if (collectionId === 'check_this_out') {
      return getCachedCheckThisOut() || getCachedProductsByTitle('title2') || [];
    }
    const flag = params.flag || flagMap[collectionId];
    if (flag) {
      return getCachedProductsByTitle(flag);
    }
    return null;
  }, [collectionId, flagMap, params.flag]);

  const [liveProducts, setLiveProducts] = useState<AppProduct[] | null>(initialProducts);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async (force = false) => {
    if (collectionId === 'best_selling') {
      const items = await fetchBestSellingProducts();
      setLiveProducts(items || []);
      return;
    }

    if (collectionId === 'summer_specials') {
      const items = await fetchSummerSpecials();
      setLiveProducts(items || []);
      return;
    }

    if (collectionId === 'check_this_out') {
      const items = await fetchCheckThisOutProducts();
      setLiveProducts(items || []);
      return;
    }

    const flag = params.flag || flagMap[collectionId];
    if (flag) {
      const items = await fetchProductsByTitle(flag, undefined, force);
      setLiveProducts(items || []);
    }
  }, [collectionId, flagMap, params.flag]);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      clearHomeApiCache();
      await loadData(true);
    } finally {
      setRefreshing(false);
    }
  }, [loadData]);

  const handleBack = () => {
    router.back();
  };

  const handleSearch = () => {
    router.push('/search');
  };

  const handleCart = () => {
    router.push('/cart');
  };

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Navigation Header */}
      <View style={[styles.headerBar, { paddingTop: Math.max(insets.top, 12) + 6 }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleBack}
          style={styles.headerIconBtn}
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {params.title || collection.title}
          </Text>
          <Text style={styles.headerSubtitle}>
            {(liveProducts || collection.products).length} Products Available
          </Text>
        </View>

        <View style={styles.rightActions}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleSearch}
            style={styles.headerIconBtn}
          >
            <Ionicons name="search" size={20} color="#0F172A" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleCart}
            style={styles.headerIconBtn}
          >
            <Ionicons name="cart-outline" size={22} color="#0F172A" />
            {totalCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {totalCount > 99 ? '99+' : totalCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content Area - Virtualized FlatList for 60 FPS Smooth Slide-in */}
      <FlatList
        data={liveProducts !== null ? liveProducts : collection.products}
        keyExtractor={(item) => `collection_item_${item.id}`}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#065F46']}
            tintColor="#065F46"
          />
        }
        renderItem={({ item }) => (
          <ProductCard
            product={item}
            variant="category"
          />
        )}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={false}
        ListHeaderComponent={
          <LinearGradient
            colors={collection.bgGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[styles.heroBanner, { borderColor: collection.borderColor }]}
          >
            <Text style={[styles.heroTitle, { color: collection.themeColor }]}>
              {collection.title}
            </Text>
            <Text style={styles.heroSubtitle}>{collection.subtitle}</Text>
          </LinearGradient>
        }
        ListEmptyComponent={
          <View style={{ width: '100%', paddingVertical: 40, alignItems: 'center' }}>
            <Ionicons name="basket-outline" size={48} color="#94A3B8" />
            <Text style={{ marginTop: 10, color: '#64748B', fontSize: 14, fontWeight: '600' }}>
              No products available in this collection yet.
            </Text>
          </View>
        }
        ListFooterComponent={<View style={{ height: 100 }} />}
      />

      {/* Floating Cart Bar */}
      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 10,
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  headerTitleContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
    fontWeight: '500',
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#065F46',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
  },
  heroBanner: {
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
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  columnWrapper: {
    justifyContent: 'space-between',
    marginBottom: 10,
  },
});
