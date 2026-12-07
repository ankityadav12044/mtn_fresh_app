import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  View,
  Animated,
  Text,
  TouchableOpacity,
  StatusBar,
  Platform,
  RefreshControl,
  Image,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { getBannerTheme, subscribeBannerTheme } from '@/services/bannerTheme';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAddress } from '@/context/AddressContext';
import { clearHomeApiCache } from '@/services/api';
import {
  HeroHeaderContainer,
  StickyHeader,
  ShopByCategory,
  FeaturedDeals,
  ExploreBanners,
  RecentlyViewed,
  VegBanners,
  FreshVegetables,
  FreshFruits,
  FruitBanners,
  SummerSpecials,
  CheckThisOut,
  VegFruitBanners,
  EverydayEssentials,
  ReadyToEat,
  SpecialDeals,
  TrendingPicks,
  GroceryKitchen,
  EatToday,
  SupperDeals,
  DiscoverNewFinds,
  CategoryItemData,
  LocationSelectModal,
  BestSellingProducts,
  FlashSaleSection,
  ProductCard,
} from '@/components';
import { OfferStrip } from '@/components/home/OfferStrip';
import {
  fetchStorefrontDisplaySettings,
  StorefrontDisplaySettings,
  fetchAllProductsApi,
} from '@/services/api';
import { AppProduct } from '@/constants/products';
import { IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { refreshAddresses } = useAddress();
  const [activeTabCategory, setActiveTabCategory] = useState<string>('Vegetables');
  const [isLocationModalVisible, setLocationModalVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [stickyHeaderHeight, setStickyHeaderHeight] = useState(0);
  const [fmHasMainBanner, setFmHasMainBanner] = useState(false);
  const shouldForceSolidHeader = IS_FRUIT_MANDI && !fmHasMainBanner;
  const shouldForceSolidHeaderRef = useRef(shouldForceSolidHeader);
  shouldForceSolidHeaderRef.current = shouldForceSolidHeader;

  // Storefront layout mode (Single Title vs Category Shelves) & products
  const [storefrontSettings, setStorefrontSettings] = useState<StorefrontDisplaySettings | null>(null);
  const [allProducts, setAllProducts] = useState<AppProduct[]>([]);

  useEffect(() => {
    let isMounted = true;
    fetchStorefrontDisplaySettings().then((settings) => {
      if (isMounted && settings) {
        setStorefrontSettings(settings);
      }
    });
    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  useEffect(() => {
    if (storefrontSettings?.display_mode === 'single_title') {
      let isMounted = true;
      fetchAllProductsApi().then((prods) => {
        if (isMounted && prods && prods.length > 0) {
          setAllProducts(prods);
        }
      });
      return () => {
        isMounted = false;
      };
    }
  }, [storefrontSettings?.display_mode, refreshKey]);

  // Progressive home page lazy loading stages (keeps JS thread 60fps & prevents Android navigation bar freeze)
  const [loadStage, setLoadStage] = useState(1);

  useEffect(() => {
    const runWhenIdle = (task: () => void) => {
      if (typeof requestIdleCallback !== 'undefined') {
        requestIdleCallback(task);
      } else {
        requestAnimationFrame(task);
      }
    };

    // Stage 2: Preload next-in-line deal & veg sections right after above-the-fold renders
    const t1 = setTimeout(() => {
      runWhenIdle(() => {
        setLoadStage((prev) => Math.max(prev, 2));
      });
    }, 80);

    // Stage 3: Smoothly mount remaining lower sections in background
    const t2 = setTimeout(() => {
      runWhenIdle(() => {
        setLoadStage((prev) => Math.max(prev, 3));
      });
    }, 220);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Height of sticky header with search bar (so refresh indicator rests below search bar)
  const headerSpacerHeight = Math.max(120, insets.top + 104);

  // Animated scroll value for high performance 60fps transitions
  const scrollY = useRef(new Animated.Value(0)).current;
  const isScrolledRef = useRef(false);

  // Pull-to-refresh handler: clears all API caches, refreshes address, re-mounts all sections with fresh DB data
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      setLoadStage(3); // ensure all tiers stay mounted during pull-to-refresh
      // 1. Clear all in-memory API caches so fresh network requests are made
      clearHomeApiCache();
      // 2. Refresh address context (loads live delivery address / user profile)
      await refreshAddresses().catch(() => {});
      // 3. Increment refresh key so hero banner & all sections re-mount & fetch fresh database content
      setRefreshKey((prev) => prev + 1);
      // 4. Natural smooth feedback delay
      await new Promise((resolve) => setTimeout(resolve, 600));
    } finally {
      setRefreshing(false);
    }
  }, [refreshAddresses]);

  // Dark status bar icons once scrolled, or when the active banner asks for dark content
  const statusBarStyle = () =>
    shouldForceSolidHeaderRef.current || isScrolledRef.current || getBannerTheme() === 'dark'
      ? 'dark-content'
      : 'light-content';
  const applyStatusBarStyle = useCallback(() => {
    StatusBar.setBarStyle(statusBarStyle());
  }, []);

  // Refresh status bar icons when the hero banner appears or disappears
  useEffect(() => {
    applyStatusBarStyle();
  }, [shouldForceSolidHeader, applyStatusBarStyle]);

  // Listen to scroll position for status bar dark/light icon switching (imperative to prevent screen re-renders)
  useEffect(() => {
    const listenerId = scrollY.addListener(({ value }) => {
      const scrolledPastThreshold = value > 20;
      if (scrolledPastThreshold !== isScrolledRef.current) {
        isScrolledRef.current = scrolledPastThreshold;
        applyStatusBarStyle();
      }
    });

    return () => {
      scrollY.removeListener(listenerId);
    };
  }, [scrollY]);

  // Ensure appropriate status bar style when screen is focused
  useFocusEffect(
    useCallback(() => {
      applyStatusBarStyle();
      // Follow banner slide changes only while this screen is on top
      return subscribeBannerTheme(applyStatusBarStyle);
    }, [applyStatusBarStyle])
  );

  const handleCategoryPress = useCallback((category: CategoryItemData) => {
    setActiveTabCategory(category.name);
    router.push({
      pathname: '/(tabs)/category',
      params: {
        categoryId: category.targetCategoryTabId || category.id,
        initial: '',
        reset: '',
        ...(IS_FRUIT_MANDI ? { _ts: String(Date.now()) } : {}),
      },
    });
  }, [router]);

  const handleLocationPress = useCallback(() => {
    setLocationModalVisible(true);
  }, []);

  const handleProfilePress = useCallback(() => {
    router.push('/profile-screen');
  }, [router]);

  const handleSearchPress = useCallback(() => {
    router.push('/search');
  }, [router]);

  const handleOpenAllProducts = useCallback(() => {
    router.push({
      pathname: '/all-products',
      params: {
        title: storefrontSettings?.single_title || 'All Fresh Products',
      },
    });
  }, [router, storefrontSettings?.single_title]);

  return (
    <View style={[styles.screenContainer, shouldForceSolidHeader && { backgroundColor: '#FFFFFF' }]}>
      <StatusBar
        barStyle={statusBarStyle()}
        {...({ translucent: true, backgroundColor: 'transparent' } as any)}
      />

      {/* STICKY COMPACT HEADER: Fades in smoothly with white bg & search bar on scroll (Option A) */}
      <StickyHeader
        scrollY={scrollY}
        onLocationPress={handleLocationPress}
        onProfilePress={handleProfilePress}
        onSearchPress={handleSearchPress}
        forceSolid={shouldForceSolidHeader}
        onHeaderHeightChange={setStickyHeaderHeight}
      />

      <Animated.ScrollView
        style={styles.mainScrollView}
        showsVerticalScrollIndicator={false}
        bounces={true}
        scrollEventThrottle={16}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#065F46']}
            tintColor="#065F46"
            progressBackgroundColor="#FFFFFF"
            progressViewOffset={Platform.OS === 'android' ? headerSpacerHeight + 14 : 0}
          />
        }
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          {
            useNativeDriver: true,
            listener: ({ nativeEvent }: any) => {
              if (nativeEvent?.contentOffset?.y > 60 && loadStage < 3) {
                setLoadStage(3);
              }
            },
          }
        )}
        contentContainerStyle={styles.scrollContentContainer}
      >
        {/* 1. HERO HEADER CONTAINER: Slider, Brand Header & Search Bar with animated scroll-fade */}
        <HeroHeaderContainer
          key={`hero-${refreshKey}`}
          scrollY={scrollY}
          onLocationPress={handleLocationPress}
          onProfilePress={handleProfilePress}
          onSearchPress={handleSearchPress}
          stickyHeaderHeight={stickyHeaderHeight}
          onHasBannerChange={setFmHasMainBanner}
        />

        {/* Dynamic Flash Sale Banner (with Live Countdown Timer from Admin Config) */}
        <FlashSaleSection key={`flash-${refreshKey}`} />

        {/* 2. BODY CONTENT BELOW HERO CONTAINER */}
        <View style={styles.bodyContent}>
          {/* Shop by Category Section (Immediate) */}
          <ShopByCategory key={`cats-${refreshKey}`} onCategoryPress={handleCategoryPress} />

          {storefrontSettings?.display_mode === 'single_title' ? (
            /* Single Title View: All Products under one custom heading in a 3-column clean grid (No horizontal scrolling) */
            <View style={styles.singleTitleContainer}>
              <View style={styles.singleTitleHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.singleTitleText}>
                    {storefrontSettings?.single_title || 'All Fresh Products'}
                  </Text>
                  {storefrontSettings?.single_subtitle ? (
                    <Text style={styles.singleSubtitleText}>
                      {storefrontSettings.single_subtitle}
                    </Text>
                  ) : null}
                </View>
                {IS_FRUIT_MANDI ? (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleOpenAllProducts}
                    style={styles.seeAllPillBtn}
                  >
                    <Text style={styles.seeAllPillText}>See All</Text>
                    <Ionicons name="chevron-forward" size={14} color="#065F46" />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.productCountPill}>
                    <Text style={styles.productCountPillText}>
                      {allProducts.length} Products
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.productsGrid}>
                {allProducts.length === 0 ? (
                  <View style={{ width: '100%', paddingVertical: 40, alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator size="small" color="#005555" />
                    <Text style={{ marginTop: 8, fontSize: 13, color: '#64748B', fontWeight: '500' }}>
                      Loading fresh products...
                    </Text>
                  </View>
                ) : (
                  (IS_FRUIT_MANDI ? allProducts.slice(0, 12) : allProducts).map((p) => (
                    <View key={p.id} style={styles.gridItemWrapper}>
                      <ProductCard product={p} variant="grid3" />
                    </View>
                  ))
                )}
              </View>

              {IS_FRUIT_MANDI && allProducts.length > 12 ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={handleOpenAllProducts}
                  style={styles.viewAllFooterBtn}
                >
                  <Text style={styles.viewAllFooterBtnText}>View All Products</Text>
                  <Ionicons name="arrow-forward" size={15} color="#065F46" />
                </TouchableOpacity>
              ) : null}
            </View>
          ) : (
            <>
              {/* 🔥 Best Selling Items */}
              <BestSellingProducts key={`bestsell-${refreshKey}`} />

              {/* Promo & Festive Banners (Curated for You) */}
              <ExploreBanners key={`explore-${refreshKey}`} />

              {/* Flat ₹100 OFF Offer Strip */}
              <OfferStrip key={`offer-${refreshKey}`} />

              {/* Tier 2: Progressive Background Loading */}
              {loadStage >= 2 && (
                <>
                  {/* Recently Viewed Section */}
                  <RecentlyViewed key={`recent-${refreshKey}`} />

                  {/* Flash Super Deals (Subcategory Title 1) */}
                  <FeaturedDeals key={`deals-${refreshKey}`} />

                  {/* Grocery & Kitchen (Subcategory Title 2) */}
                  <GroceryKitchen key={`gk-${refreshKey}`} />

                  {/* 3 Vegetable Banners */}
                  <VegBanners key={`vegbanners-${refreshKey}`} />

                  {/* Fresh Vegetables Product Section (Subcategory Title 3) */}
                  <FreshVegetables key={`veg-${refreshKey}`} />
                </>
              )}

              {/* Tier 3: Progressive Background Loading */}
              {loadStage >= 3 && (
                <>
                  {/* Fresh Fruits Section (Subcategory Title 4) */}
                  <FreshFruits key={`fruits-${refreshKey}`} />

                  {/* What'll you eat today (Subcategory Title 5) */}
                  <EatToday key={`eattoday-${refreshKey}`} />

                  {/* Supper Deals (Subcategory Title 6) */}
                  <SupperDeals key={`supperdeals-${refreshKey}`} />

                  {/* 3 Fruit Banners (Fresh Fruit Deals) */}
                  <FruitBanners key={`fruitbanners-${refreshKey}`} />

                  {/* Summer Specials Section (Title 1) */}
                  <SummerSpecials key={`summer-${refreshKey}`} />

                  {/* Check This Out Section (Title 2) */}
                  <CheckThisOut key={`checkout-${refreshKey}`} />

                  {/* Everyday Essentials Section (Title 3) */}
                  <EverydayEssentials key={`everyday-${refreshKey}`} />

                  {/* Ready To Eat Section (Title 4) */}
                  <ReadyToEat key={`ready-${refreshKey}`} />

                  {/* Special Deals Section (Title 5) */}
                  <SpecialDeals key={`special-${refreshKey}`} />

                  {/* Trending Picks Section (Title 6) */}
                  <TrendingPicks key={`trending-${refreshKey}`} />

                  {/* Discover New Finds Section */}
                  <DiscoverNewFinds key={`discover-${refreshKey}`} />

                  {/* 3 Fruits & Vegetables Combo Banners (Moved to bottom) */}
                  <VegFruitBanners key={`combobanners-${refreshKey}`} />
                </>
              )}
            </>
          )}

          {/* Bottom Space for clean tab padding */}
          <View style={{ height: 140 }} />
        </View>
      </Animated.ScrollView>

      {/* Lightweight Location Bottom Sheet Popup */}
      <LocationSelectModal
        visible={isLocationModalVisible}
        onClose={() => setLocationModalVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#062E1B',
  },
  mainScrollView: {
    flex: 1,
  },
  scrollContentContainer: {
    flexGrow: 1,
    backgroundColor: '#F8FAFC',
  },
  bodyContent: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  homeBasketBanner: {
    marginHorizontal: 14,
    marginTop: 10,
    marginBottom: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    shadowColor: '#CA8A04',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  homeBasketLeft: {
    flex: 1,
    paddingRight: 10,
  },
  homeBasketBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 4,
  },
  homeBasketBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.5,
  },
  homeBasketTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 2,
  },
  homeBasketSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    lineHeight: 16,
    marginBottom: 8,
  },
  homeBasketCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  homeBasketCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  homeBasketRight: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FEF3C7',
  },
  homeBasketThumb: {
    width: '100%',
    height: '100%',
  },
  singleTitleContainer: {
    paddingHorizontal: 10,
    marginTop: 14,
  },
  singleTitleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  singleTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  singleSubtitleText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  productCountPill: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  productCountPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0D9488',
  },
  seeAllPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  seeAllPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#065F46',
  },
  viewAllFooterBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  viewAllFooterBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  productsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  gridItemWrapper: {
    width: Math.floor((SCREEN_WIDTH - 20 - 14) / 3),
    marginBottom: 4,
  },
});
