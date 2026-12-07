import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Alert,
  TextInput,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { fetchBasketsApi, fetchAllProductsApi, MobileBasket, DASHBOARD_BASE_URL, resolveMediaUrl } from '@/services/api';
import { AppProduct } from '@/constants/products';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface MobileCustomBasketItem {
  id: string | number;
  name: string;
  quantity?: string;
  image?: string;
  multiplier: number; // 0 = excluded, 1 = 1x, 2 = 2x, etc.
  unitPrice: number;
  unitMrp: number;
  isCustomAdded?: boolean;
  replacedItemName?: string;
  replacedItemPrice?: number;
  replacedItemMrp?: number;
}

export const FOOD_VISUAL_MAP: { [key: string]: string } = {
  apple: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
  seb: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
  anar: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  pomegranate: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  coconut: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=140&auto=format&fit=crop&q=80',
  nariyal: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=140&auto=format&fit=crop&q=80',
  orange: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  malta: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  santra: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  banana: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
  kela: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
  papaya: 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
  papita: 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
  grapes: 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
  angoor: 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
  kiwi: 'https://images.unsplash.com/photo-1585059895524-72359e06133a?w=140&auto=format&fit=crop&q=80',
  avocado: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=140&auto=format&fit=crop&q=80',
  dragonfruit: 'https://images.unsplash.com/photo-1527325678964-54921661f888?w=140&auto=format&fit=crop&q=80',
  blueberries: 'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=140&auto=format&fit=crop&q=80',
  pineapple: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=140&auto=format&fit=crop&q=80',
  ananas: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=140&auto=format&fit=crop&q=80',
  pears: 'https://images.unsplash.com/photo-1631160299919-6a175aa6d189?w=140&auto=format&fit=crop&q=80',
  nashpati: 'https://images.unsplash.com/photo-1631160299919-6a175aa6d189?w=140&auto=format&fit=crop&q=80',
  potato: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
  aalu: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
  onion: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
  pyaaz: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
  tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
  tamatar: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
  chilli: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
  mirch: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
  ginger: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  adrak: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  coriander: 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
  dhaniya: 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
  lemon: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  nimbu: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  cauliflower: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
  gobhi: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
  spinach: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
  palak: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
  dry: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
  badam: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
  kaju: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
};

export function getProductImage(item: { name: string; image?: string }): string {
  const resolved = resolveMediaUrl(item.image);
  if (resolved) {
    return resolved;
  }
  const lower = (item.name || '').toLowerCase();
  for (const [key, url] of Object.entries(FOOD_VISUAL_MAP)) {
    if (lower.includes(key)) {
      return url;
    }
  }
  return 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
}

export function resolveBasketHeroImage(basket: { name?: string; image?: string; occasion?: string }): string {
  const resolved = resolveMediaUrl(basket.image);
  if (resolved && !resolved.includes('photo-1542838132-92c53300491e') && !resolved.includes('photo-1540420773420-3366772f4999')) {
    return resolved;
  }

  const name = (basket.name || '').toLowerCase();
  const occ = (basket.occasion || '').toLowerCase();

  if (name.includes('shagun') || name.includes('wedding') || name.includes('festive') || name.includes('fruit') || occ.includes('festival') || occ.includes('fruit')) {
    return `${DASHBOARD_BASE_URL}api/uploads/festive_shagun_hamper.jpg`;
  }

  if (name.includes('veggie') || name.includes('vegetable') || name.includes('kitchen') || name.includes('daily') || occ.includes('vegetable')) {
    return `${DASHBOARD_BASE_URL}api/uploads/daily_veggie_basket.jpg`;
  }

  return resolved || `${DASHBOARD_BASE_URL}api/uploads/daily_veggie_basket.jpg`;
}

export default function MyBasketScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addToCart, totalCount, getItemQuantity } = useCart();

  const [baskets, setBaskets] = useState<MobileBasket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOccasion, setSelectedOccasion] = useState('All');
  
  // Modal Basket & Customization state
  const [activeModalBasket, setActiveModalBasket] = useState<MobileBasket | null>(null);
  const [customItems, setCustomItems] = useState<MobileCustomBasketItem[]>([]);
  const [storeProducts, setStoreProducts] = useState<AppProduct[]>([]);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchTargetIndex, setSearchTargetIndex] = useState<number | null>(null);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  const searchBackdropOpacity = useRef(new Animated.Value(0)).current;
  const searchSheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const openSearchModal = (targetIndex: number | null = null) => {
    setSearchTargetIndex(targetIndex);
    searchBackdropOpacity.setValue(0);
    searchSheetTranslateY.setValue(SCREEN_HEIGHT);
    setSearchModalOpen(true);

    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.timing(searchBackdropOpacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(searchSheetTranslateY, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const closeSearchModal = () => {
    Animated.parallel([
      Animated.timing(searchBackdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(searchSheetTranslateY, {
        toValue: SCREEN_HEIGHT,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setSearchModalOpen(false);
      setProductSearchQuery('');
      setSearchTargetIndex(null);
    });
  };

  const loadBaskets = useCallback(async () => {
    try {
      const data = await fetchBasketsApi();
      setBaskets(data);
    } catch (err) {
      console.warn('Failed to load baskets:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBaskets();
  }, [loadBaskets]);

  // Load all store products for substitution/addition search
  useEffect(() => {
    let isMounted = true;
    fetchAllProductsApi().then((prods) => {
      if (isMounted && Array.isArray(prods)) {
        setStoreProducts(prods);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBaskets();
  }, [loadBaskets]);

  // When modal basket opens, initialize customItems with individual unit prices
  useEffect(() => {
    if (activeModalBasket) {
      const originalCount = (activeModalBasket.items || []).length || 1;
      const basePrice = activeModalBasket.selling_price || 0;
      const baseMrp = activeModalBasket.mrp || basePrice;
      const fallbackUnitPrice = Math.round(basePrice / originalCount);
      const fallbackUnitMrp = Math.max(fallbackUnitPrice, Math.round(baseMrp / originalCount));

      setCustomItems(
        (activeModalBasket.items || []).map((it, idx) => {
          const itemPrice = (it.price && it.price > 0) ? it.price : (it.selling_price && it.selling_price > 0 ? it.selling_price : fallbackUnitPrice);
          const itemMrp = (it.mrp && it.mrp > 0) ? it.mrp : fallbackUnitMrp;
          return {
            id: idx,
            name: it.name,
            quantity: it.quantity,
            image: it.image,
            multiplier: 1,
            unitPrice: itemPrice,
            unitMrp: Math.max(itemPrice, itemMrp),
          };
        })
      );
      setSearchModalOpen(false);
      setSearchTargetIndex(null);
      setProductSearchQuery('');
    }
  }, [activeModalBasket]);

  // Extract unique occasions
  const occasions = [
    'All',
    ...Array.from(new Set(baskets.map((b) => b.occasion).filter(Boolean))),
  ];

  const filteredBaskets = selectedOccasion === 'All'
    ? baskets
    : baskets.filter((b) => b.occasion === selectedOccasion);

  const filteredStoreProducts = useMemo(() => {
    if (!productSearchQuery.trim()) {
      return storeProducts.slice(0, 30);
    }
    const q = productSearchQuery.toLowerCase().trim();
    return storeProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q) ||
        p.weight?.toLowerCase().includes(q)
    );
  }, [storeProducts, productSearchQuery]);

  // Real-time Dynamic Basket Price Calculation (Fair Delta Model)
  const dynamicPricing = useMemo(() => {
    if (!activeModalBasket) {
      return { currentPrice: 0, currentMrp: 0, priceDiff: 0, basePrice: 0, activeCount: 0, isCustomized: false };
    }

    const basePrice = activeModalBasket.selling_price || 0;
    const baseMrp = activeModalBasket.mrp || basePrice;
    let priceDelta = 0;
    let mrpDelta = 0;
    let activeCount = 0;
    let isCustomized = false;

    customItems.forEach((it) => {
      if (it.multiplier > 0) {
        activeCount++;
      }

      if (it.isCustomAdded) {
        isCustomized = true;
        if (it.replacedItemName && it.replacedItemPrice !== undefined) {
          // Replaced item: subtract replaced item base price, add new product price * multiplier
          priceDelta += (it.unitPrice * it.multiplier) - it.replacedItemPrice;
          mrpDelta += (it.unitMrp * it.multiplier) - (it.replacedItemMrp || it.replacedItemPrice);
        } else {
          // Extra item added:
          priceDelta += it.unitPrice * it.multiplier;
          mrpDelta += it.unitMrp * it.multiplier;
        }
      } else {
        // Original basket item
        if (it.multiplier === 0) {
          isCustomized = true;
          priceDelta -= it.unitPrice;
          mrpDelta -= it.unitMrp;
        } else if (it.multiplier > 1) {
          isCustomized = true;
          priceDelta += it.unitPrice * (it.multiplier - 1);
          mrpDelta += it.unitMrp * (it.multiplier - 1);
        }
      }
    });

    const currentPrice = Math.max(20, Math.round(basePrice + priceDelta));
    const currentMrp = Math.max(currentPrice, Math.round(baseMrp + mrpDelta));
    const priceDiff = currentPrice - basePrice;

    return {
      currentPrice,
      currentMrp,
      priceDiff,
      basePrice,
      activeCount,
      isCustomized,
    };
  }, [activeModalBasket, customItems]);

  const handleIncreaseItem = (index: number) => {
    setCustomItems((prev) =>
      prev.map((it, idx) =>
        idx === index ? { ...it, multiplier: Math.min(5, it.multiplier + 1) } : it
      )
    );
  };

  const handleDecreaseItem = (index: number) => {
    const current = customItems[index];
    if (!current) return;

    if (current.multiplier > 1) {
      setCustomItems((prev) =>
        prev.map((it, idx) =>
          idx === index ? { ...it, multiplier: it.multiplier - 1 } : it
        )
      );
    } else if (current.multiplier === 1) {
      // Set to 0 (remove / exclude)
      setCustomItems((prev) =>
        prev.map((it, idx) =>
          idx === index ? { ...it, multiplier: 0 } : it
        )
      );
    }
  };

  const handleRestoreItem = (index: number) => {
    setCustomItems((prev) =>
      prev.map((it, idx) =>
        idx === index ? { ...it, multiplier: 1 } : it
      )
    );
  };

  const handleSelectReplacementProduct = (prod: AppProduct) => {
    const isReplacing = searchTargetIndex !== null && searchTargetIndex >= 0 && !!customItems[searchTargetIndex];
    const targetItem = isReplacing ? customItems[searchTargetIndex!] : null;

    const prodPrice = prod.price || 0;
    const prodMrp = prod.originalPrice && prod.originalPrice > prodPrice ? prod.originalPrice : prodPrice;

    const newItem: MobileCustomBasketItem = {
      id: `custom_${prod.id}_${Date.now()}`,
      name: prod.name,
      quantity: prod.weight || '1 pack',
      image: prod.image,
      multiplier: 1,
      unitPrice: prodPrice,
      unitMrp: prodMrp,
      isCustomAdded: true,
      replacedItemName: targetItem ? targetItem.name : undefined,
      replacedItemPrice: targetItem ? targetItem.unitPrice : undefined,
      replacedItemMrp: targetItem ? targetItem.unitMrp : undefined,
    };

    if (isReplacing) {
      setCustomItems((prev) =>
        prev.map((it, idx) => (idx === searchTargetIndex ? newItem : it))
      );
    } else {
      setCustomItems((prev) => [...prev, newItem]);
    }

    closeSearchModal();
  };

  const handleOrderBasket = (
    basket: MobileBasket,
    customSummary?: string[],
    customPrice?: number,
    customMrp?: number,
    customId?: string
  ) => {
    const isCustom = Boolean(basket.allow_customization) && customSummary && customSummary.length > 0;
    const finalPrice = customPrice !== undefined ? customPrice : basket.selling_price;
    const finalMrp = customMrp !== undefined ? customMrp : (basket.mrp > basket.selling_price ? basket.mrp : undefined);
    const finalId = customId || `basket_${basket.id}`;
    const bundleItems = isCustom
      ? customSummary
      : basket.items && basket.items.length > 0
      ? basket.items.map((it) => `${it.name}${it.quantity ? ` (${it.quantity})` : ''}`)
      : [];

    addToCart({
      id: finalId,
      name: isCustom ? `${basket.name} (Customized)` : basket.name,
      price: finalPrice,
      originalPrice: finalMrp && finalMrp > finalPrice ? finalMrp : undefined,
      image: basket.image,
      weight: basket.weight || `${basket.items.length} Items Combo`,
      category: basket.occasion || 'My Basket',
      bundleItems,
    });
  };

  const handleOrderFromModal = (basket: MobileBasket) => {
    if (!basket.allow_customization) {
      setActiveModalBasket(null);
      handleOrderBasket(basket);
      return;
    }

    const activeList = customItems.filter((it) => it.multiplier > 0);
    if (activeList.length === 0) {
      Alert.alert('Empty Basket', 'Please keep at least 1 product included in your basket before ordering!');
      return;
    }

    // Build custom summary from customItems
    const customList = activeList.map((it) => {
      const q = it.quantity ? ` (${it.quantity})` : '';
      const m = it.multiplier > 1 ? ` x${it.multiplier}` : '';
      const rep = it.replacedItemName ? ` [Replaced: ${it.replacedItemName}]` : '';
      return `${it.name}${q}${m}${rep}`;
    });

    const isCustomized = dynamicPricing.isCustomized;
    const customId = isCustomized ? `basket_${basket.id}_custom_${Date.now()}` : `basket_${basket.id}`;

    setActiveModalBasket(null);
    handleOrderBasket(
      basket,
      customList,
      dynamicPricing.currentPrice,
      dynamicPricing.currentMrp,
      customId
    );
  };

  return (
    <View style={[styles.screenContainer, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" translucent />

      {/* 1. TOP HEADER */}
      <View style={styles.topHeader}>
        <View style={styles.headerTitleWrap}>
          <View style={styles.brandRow}>
            <Text style={styles.headerTitle}>My Basket</Text>
            <View style={styles.premiumBadge}>
              <Ionicons name="sparkles" size={11} color="#92400E" />
              <Text style={styles.premiumBadgeText}>CURATED COMBOS</Text>
            </View>
          </View>
          <Text style={styles.headerSubtitle}>
            Handcrafted farm hampers with locked savings & customizable options
          </Text>
        </View>

        {/* Top Cart Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => router.push('/cart')}
          style={styles.cartIconBtn}
        >
          <Ionicons name="cart-outline" size={22} color="#065F46" />
          {totalCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>{totalCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* 2. ADMIN CUSTOMIZATION POLICY BANNER */}
      <View style={styles.policyBanner}>
        <Ionicons name="sparkles" size={16} color="#065F46" style={{ marginRight: 6 }} />
        <Text style={styles.policyBannerText}>
          <Text style={{ fontWeight: '700' }}>Admin Curated Combos: </Text>
          Look for <Text style={{ fontWeight: '700', color: '#92400E' }}>✨ Customizable</Text> to adjust items or <Text style={{ fontWeight: '700', color: '#065F46' }}>🔒 Fixed</Text> for locked savings.
        </Text>
      </View>

      {/* 3. OCCASION FILTER CHIPS */}
      {occasions.length > 1 && (
        <View style={styles.filtersWrapper}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersScroll}
          >
            {occasions.map((occ) => {
              const isSelected = selectedOccasion === occ;
              return (
                <TouchableOpacity
                  key={occ}
                  activeOpacity={0.8}
                  onPress={() => setSelectedOccasion(occ)}
                  style={[styles.filterChip, isSelected && styles.filterChipSelected]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextSelected,
                    ]}
                  >
                    {occ === 'All' ? '🧺 All Baskets' : occ}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* 4. MAIN BASKETS LIST */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollBody, { paddingBottom: insets.bottom + 110 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#065F46']}
            tintColor="#065F46"
          />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#065F46" />
            <Text style={styles.loadingText}>Loading fresh curated baskets...</Text>
          </View>
        ) : filteredBaskets.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="basket-outline" size={54} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No Baskets Available</Text>
            <Text style={styles.emptySubtitle}>
              Admin is currently assembling fresh seasonal hampers. Please check back soon!
            </Text>
            <TouchableOpacity style={styles.btnRetry} onPress={onRefresh}>
              <Ionicons name="refresh" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.btnRetryText}>Refresh Baskets</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredBaskets.map((basket) => {
            const mrp = basket.mrp || basket.selling_price;
            const price = basket.selling_price;
            const discount = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
            const cartQty = getItemQuantity(`basket_${basket.id}`);
            const isCustomizable = Boolean(basket.allow_customization);

            return (
              <View
                key={basket.id}
                style={[
                  styles.basketCard,
                  isCustomizable && styles.basketCardCustomizable,
                ]}
              >
                {/* Hero Image Container with Floating Badges */}
                <TouchableOpacity
                  activeOpacity={0.92}
                  onPress={() => setActiveModalBasket(basket)}
                  style={styles.cardImageContainer}
                >
                  <Image source={{ uri: resolveBasketHeroImage(basket) }} style={styles.cardImage} resizeMode="cover" />
                  
                  {/* Top Floating Badge Row */}
                  <View style={styles.cardFloatingTop}>
                    {/* Occasion Chip */}
                    {basket.occasion ? (
                      <View style={styles.cardOccasionBadge}>
                        <Text style={styles.cardOccasionText}>{basket.occasion}</Text>
                      </View>
                    ) : <View />}

                    {/* Customization Status Chip */}
                    {isCustomizable ? (
                      <View style={styles.cardModeBadgeCustom}>
                        <Ionicons name="options-outline" size={11} color="#92400E" />
                        <Text style={styles.cardModeTextCustom}>CUSTOMIZABLE</Text>
                      </View>
                    ) : (
                      <View style={styles.cardModeBadgeFixed}>
                        <Ionicons name="lock-closed" size={11} color="#065F46" />
                        <Text style={styles.cardModeTextFixed}>100% FIXED COMBO</Text>
                      </View>
                    )}
                  </View>

                  {/* Bottom Floating Info */}
                  <View style={styles.cardFloatingBottom}>
                    {discount > 0 && (
                      <View style={styles.cardDiscountBadge}>
                        <Text style={styles.cardDiscountText}>{discount}% OFF</Text>
                      </View>
                    )}

                    {basket.weight ? (
                      <View style={styles.cardWeightBadge}>
                        <Ionicons name="scale-outline" size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                        <Text style={styles.cardWeightText}>{basket.weight}</Text>
                      </View>
                    ) : null}
                  </View>
                </TouchableOpacity>

                {/* Card Content */}
                <View style={styles.cardContent}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setActiveModalBasket(basket)}
                    style={styles.cardTitleRow}
                  >
                    <Text style={styles.cardTitle} numberOfLines={1}>
                      {basket.name}
                    </Text>
                  </TouchableOpacity>

                  {basket.description ? (
                    <Text style={styles.cardDescription} numberOfLines={1}>
                      {basket.description}
                    </Text>
                  ) : null}

                  {/* ✨ Handpicked Assortment Visual Showcase Tray */}
                  <View style={styles.visualAssortmentTray}>
                    <View style={styles.trayHeaderRow}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="sparkles" size={13} color="#D97706" />
                        <Text style={styles.trayHeaderTitle}>
                          Handpacked Inside ({basket.items?.length || 0} Items):
                        </Text>
                      </View>
                      <TouchableOpacity
                        activeOpacity={0.7}
                        onPress={() => setActiveModalBasket(basket)}
                        style={styles.trayPeekBtn}
                      >
                        <Text style={styles.trayPeekText}>Peek Inside</Text>
                        <Ionicons name="chevron-forward" size={11} color="#059669" />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.assortmentGridWrap}>
                      {basket.items && basket.items.length > 0 ? (
                        (() => {
                          const total = basket.items.length;
                          const showMore = total > 8;
                          const displayed = showMore ? basket.items.slice(0, 7) : basket.items.slice(0, 8);
                          const remaining = total - 7;

                          return (
                            <>
                              {displayed.map((it, idx) => (
                                <TouchableOpacity
                                  key={idx}
                                  activeOpacity={0.8}
                                  onPress={() => setActiveModalBasket(basket)}
                                  style={styles.itemMiniCard}
                                >
                                  <View style={styles.itemMiniThumbWrap}>
                                    <Image
                                      source={{ uri: getProductImage(it) }}
                                      style={styles.itemMiniThumb}
                                      resizeMode="cover"
                                    />
                                    {it.quantity ? (
                                      <View style={styles.itemMiniQtyBadge}>
                                        <Text style={styles.itemMiniQtyText} numberOfLines={1}>
                                          {it.quantity}
                                        </Text>
                                      </View>
                                    ) : null}
                                  </View>
                                  <Text style={styles.itemMiniName} numberOfLines={1}>
                                    {it.name}
                                  </Text>
                                </TouchableOpacity>
                              ))}

                              {showMore && (
                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  onPress={() => setActiveModalBasket(basket)}
                                  style={[styles.itemMiniCard, styles.itemMiniMoreCard]}
                                >
                                  <View style={[styles.itemMiniThumbWrap, styles.itemMiniMoreThumb]}>
                                    <Text style={styles.itemMiniMoreCount}>+{remaining}</Text>
                                  </View>
                                  <Text style={[styles.itemMiniName, styles.itemMiniMoreName]} numberOfLines={1}>
                                    More Items
                                  </Text>
                                </TouchableOpacity>
                              )}
                            </>
                          );
                        })()
                      ) : (
                        <Text style={styles.trayEmptyText}>Assorted fresh seasonal produce</Text>
                      )}
                    </View>
                  </View>

                  {/* Pricing and Action Buttons Row */}
                  <View style={styles.cardBottomRow}>
                    <View style={styles.pricingBlock}>
                      <View style={styles.priceLine}>
                        <Text style={styles.sellingPrice}>₹{price}</Text>
                        {mrp > price && <Text style={styles.mrpPrice}>₹{mrp}</Text>}
                      </View>
                      {mrp > price && (
                        <Text style={styles.saveBadgeText}>
                          Save ₹{mrp - price} ({discount}% OFF)
                        </Text>
                      )}
                    </View>

                    <View style={styles.actionButtonGroup}>
                      {/* View Details Button */}
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setActiveModalBasket(basket)}
                        style={styles.btnDetails}
                      >
                        <Ionicons name="eye-outline" size={16} color="#065F46" />
                      </TouchableOpacity>

                      {/* Order Basket Button */}
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          if (isCustomizable) {
                            setActiveModalBasket(basket);
                          } else {
                            handleOrderBasket(basket);
                          }
                        }}
                        style={[
                          styles.btnOrder,
                          isCustomizable && styles.btnOrderCustom,
                          cartQty > 0 && (isCustomizable ? styles.btnOrderCustomActive : styles.btnOrderActive),
                        ]}
                      >
                        <Ionicons
                          name={
                            cartQty > 0
                              ? 'checkmark-done'
                              : isCustomizable
                              ? 'options-outline'
                              : 'cart'
                          }
                          size={15}
                          color="#FFFFFF"
                        />
                        <Text style={styles.btnOrderText}>
                          {cartQty > 0
                            ? `In Cart (${cartQty})`
                            : isCustomizable
                            ? 'Customize'
                            : 'Order Basket'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <Modal
        visible={!!activeModalBasket}
        animationType="slide"
        transparent
        onRequestClose={() => setActiveModalBasket(null)}
        statusBarTranslucent
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setActiveModalBasket(null)}
          />
          <View
            style={[
              styles.modalCard,
              {
                paddingTop: insets.top > 0 ? insets.top : 12,
                paddingBottom: insets.bottom + 16,
              },
            ]}
          >
            {activeModalBasket && (
              <>
                <View style={styles.modalHeader}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modalOccasion}>{activeModalBasket.occasion || 'My Basket'}</Text>
                    <Text style={styles.modalTitle}>{activeModalBasket.name}</Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => setActiveModalBasket(null)}
                    style={styles.modalCloseBtn}
                  >
                    <Ionicons name="close" size={20} color="#64748B" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  {/* Image & Key Info */}
                  <Image
                    source={{ uri: resolveBasketHeroImage(activeModalBasket) }}
                    style={styles.modalImage}
                    resizeMode="cover"
                  />

                  {activeModalBasket.description ? (
                    <Text style={styles.modalDescription}>{activeModalBasket.description}</Text>
                  ) : null}

                  {/* Admin Customization Mode Card */}
                  <View
                    style={[
                      styles.modalModeCard,
                      activeModalBasket.allow_customization
                        ? styles.modalModeCardCustom
                        : styles.modalModeCardFixed,
                    ]}
                  >
                    <Ionicons
                      name={
                        activeModalBasket.allow_customization
                          ? 'options-outline'
                          : 'lock-closed'
                      }
                      size={18}
                      color={
                        activeModalBasket.allow_customization
                          ? '#92400E'
                          : '#065F46'
                      }
                    />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text
                        style={[
                          styles.modalModeTitle,
                          {
                            color: activeModalBasket.allow_customization
                              ? '#92400E'
                              : '#065F46',
                          },
                        ]}
                      >
                        {activeModalBasket.allow_customization
                          ? '✨ Customization Permitted by Admin'
                          : '🔒 Fixed Assortment Combo'}
                      </Text>
                      <Text
                        style={[
                          styles.modalModeText,
                          {
                            color: activeModalBasket.allow_customization
                              ? '#B45309'
                              : '#047857',
                          },
                        ]}
                      >
                        {activeModalBasket.allow_customization
                          ? 'Adjust item quantities, remove or swap items. The price recalculates live in real-time!'
                          : 'Contents are locked by Admin for maximum savings and optimum quality.'}
                      </Text>
                    </View>
                  </View>

                  {/* Guaranteed Items List */}
                  <View style={styles.modalSectionCard}>
                    <View style={styles.modalSectionHeader}>
                      <Ionicons name="list" size={17} color="#065F46" />
                      <Text style={styles.modalSectionTitle}>
                        Included Products ({activeModalBasket.items?.length || 0})
                      </Text>
                    </View>
                    <Text style={styles.modalSubHint}>
                      {activeModalBasket.allow_customization
                        ? 'Use [+] and [-] to adjust item quantity or exclude an item.'
                        : 'Every product below is handpicked and weighed by Admin prior to delivery.'}
                    </Text>

                    <View style={styles.modalItemsList}>
                      {customItems && customItems.length > 0 ? (
                        customItems.map((item, i) => {
                          const multiplier = item.multiplier ?? 1;
                          const isIncluded = multiplier > 0;

                          return (
                            <View
                              key={item.id ?? i}
                              style={[
                                styles.modalItemRow,
                                !isIncluded && styles.modalItemRowExcluded,
                              ]}
                            >
                              <View
                                style={[
                                  styles.checkIconWrap,
                                  isIncluded && styles.checkIconWrapActive,
                                ]}
                              >
                                <Ionicons
                                  name="checkmark"
                                  size={13}
                                  color={isIncluded ? '#FFFFFF' : '#94A3B8'}
                                />
                              </View>
                              <Image
                                source={{ uri: getProductImage(item) }}
                                style={[styles.modalItemThumb, !isIncluded && { opacity: 0.6 }]}
                                resizeMode="cover"
                              />
                              <View style={{ flex: 1, marginRight: 8 }}>
                                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                                  <Text
                                    style={[
                                      styles.modalItemName,
                                      !isIncluded && styles.modalItemNameExcluded,
                                    ]}
                                  >
                                    {item.name}
                                  </Text>
                                  {item.unitPrice > 0 ? (
                                    <View style={styles.itemUnitValBadge}>
                                      <Text style={styles.itemUnitValText}>₹{item.unitPrice}</Text>
                                    </View>
                                  ) : null}
                                  {item.replacedItemName ? (
                                    <View style={styles.replacementBadge}>
                                      <Text style={styles.replacementBadgeText}>
                                        Replaced: {item.replacedItemName}
                                      </Text>
                                    </View>
                                  ) : null}
                                </View>
                                {item.quantity ? (
                                  <Text style={styles.modalItemQtySub}>
                                    Pack: {item.quantity}
                                  </Text>
                                ) : null}

                                {!isIncluded ? (
                                  <View style={styles.excludedActionsRow}>
                                    <TouchableOpacity
                                      activeOpacity={0.75}
                                      style={styles.btnReplaceChip}
                                      onPress={() => openSearchModal(i)}
                                    >
                                      <Ionicons name="search" size={12} color="#047857" />
                                      <Text style={styles.btnReplaceChipText}>Replace</Text>
                                    </TouchableOpacity>
                                    <TouchableOpacity
                                      activeOpacity={0.75}
                                      style={styles.btnRestoreChip}
                                      onPress={() => handleRestoreItem(i)}
                                    >
                                      <Ionicons name="arrow-undo" size={12} color="#334155" />
                                      <Text style={styles.btnRestoreChipText}>Restore</Text>
                                    </TouchableOpacity>
                                  </View>
                                ) : null}
                              </View>

                              {/* Stepper if customizable, or fixed badge if locked */}
                              {activeModalBasket.allow_customization ? (
                                <View style={styles.modalStepper}>
                                  <TouchableOpacity
                                    style={styles.modalStepperBtn}
                                    onPress={() => handleDecreaseItem(i)}
                                  >
                                    <Ionicons name="remove" size={14} color="#0F172A" />
                                  </TouchableOpacity>
                                  <Text
                                    style={[
                                      styles.modalStepperCount,
                                      multiplier === 0 && { color: '#DC2626', fontSize: 11 },
                                    ]}
                                  >
                                    {multiplier === 0 ? '0x' : `${multiplier}x`}
                                  </Text>
                                  <TouchableOpacity
                                    style={styles.modalStepperBtn}
                                    onPress={() => handleIncreaseItem(i)}
                                  >
                                    <Ionicons name="add" size={14} color="#0F172A" />
                                  </TouchableOpacity>
                                </View>
                              ) : (
                                <View style={styles.modalFixedBadge}>
                                  <Text style={styles.modalFixedBadgeText}>Included</Text>
                                </View>
                              )}
                            </View>
                          );
                        })
                      ) : (
                        <Text style={{ color: '#64748B', fontSize: 13 }}>No items detailed.</Text>
                      )}
                    </View>

                    {Boolean(activeModalBasket.allow_customization) ? (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        style={styles.btnAddCustomItem}
                        onPress={() => openSearchModal(null)}
                      >
                        <Ionicons name="add-circle" size={16} color="#047857" />
                        <Text style={styles.btnAddCustomItemText}>Search & Add Another Product</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                </ScrollView>

                {/* Modal Footer Place Order */}
                <View style={styles.modalFooter}>
                  <View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                      <Text style={styles.modalPriceLabel}>
                        {dynamicPricing.isCustomized ? 'Customized Price' : 'Package Price'}
                      </Text>
                      {dynamicPricing.isCustomized ? (
                        <View style={[
                          styles.diffBadge,
                          dynamicPricing.priceDiff > 0 ? styles.diffBadgeUp : dynamicPricing.priceDiff < 0 ? styles.diffBadgeDown : styles.diffBadgeNeutral
                        ]}>
                          <Text style={[
                            styles.diffBadgeText,
                            dynamicPricing.priceDiff > 0 ? styles.diffBadgeTextUp : dynamicPricing.priceDiff < 0 ? styles.diffBadgeTextDown : styles.diffBadgeTextNeutral
                          ]}>
                            {dynamicPricing.priceDiff > 0 ? `+₹${dynamicPricing.priceDiff}` : dynamicPricing.priceDiff < 0 ? `-₹${Math.abs(dynamicPricing.priceDiff)}` : 'Same'}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                      <Text style={styles.modalPriceValue}>₹{dynamicPricing.currentPrice}</Text>
                      {dynamicPricing.currentMrp > dynamicPricing.currentPrice ? (
                        <Text style={styles.modalMrpValue}>₹{dynamicPricing.currentMrp}</Text>
                      ) : null}
                    </View>
                    {dynamicPricing.currentMrp > dynamicPricing.currentPrice ? (
                      <Text style={styles.modalSavingsSub}>
                        Save ₹{dynamicPricing.currentMrp - dynamicPricing.currentPrice} ({Math.round(((dynamicPricing.currentMrp - dynamicPricing.currentPrice) / dynamicPricing.currentMrp) * 100)}% OFF)
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    style={[
                      styles.modalPlaceOrderBtn,
                      Boolean(activeModalBasket.allow_customization) && styles.modalPlaceOrderBtnCustom,
                    ]}
                    onPress={() => handleOrderFromModal(activeModalBasket)}
                  >
                    <Ionicons
                      name={activeModalBasket.allow_customization ? 'options-outline' : 'bag-check'}
                      size={18}
                      color="#FFFFFF"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.modalPlaceOrderText}>
                      {activeModalBasket.allow_customization
                        ? 'Add Customized Basket'
                        : 'Order Basket Now'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>


      {/* 2. Product Search & Select Modal */}
      <Modal
        visible={searchModalOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeSearchModal}
      >
        <View style={styles.searchModalRoot}>
          {/* Static full-screen dark backdrop: extends behind status bar to top physical edge, fades in with ZERO vertical movement */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.searchBackdropFill,
              { opacity: searchBackdropOpacity },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeSearchModal}
            />
          </Animated.View>

          {/* Sliding sheet card: Only the sheet smoothly slides up from bottom */}
          <Animated.View
            style={[
              styles.searchModalCard,
              {
                transform: [{ translateY: searchSheetTranslateY }],
              },
            ]}
          >
            <View style={styles.searchModalHeader}>
              <View>
                <Text style={styles.searchModalKicker}>
                  {searchTargetIndex !== null && customItems[searchTargetIndex]
                    ? `Replacing: ${customItems[searchTargetIndex].name}`
                    : 'Add Extra Farm Produce'}
                </Text>
                <Text style={styles.searchModalTitle}>Search & Add Product</Text>
              </View>
              <TouchableOpacity
                onPress={closeSearchModal}
                style={styles.searchModalCloseBtn}
              >
                <Ionicons name="close" size={22} color="#475569" />
              </TouchableOpacity>
            </View>

            {/* Search Input Bar */}
            <View style={styles.searchInputWrap}>
              <Ionicons name="search" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                style={styles.searchTextInput}
                placeholder="Search fruits, vegetables by name..."
                placeholderTextColor="#94A3B8"
                value={productSearchQuery}
                onChangeText={setProductSearchQuery}
                autoFocus
              />
              {productSearchQuery ? (
                <TouchableOpacity onPress={() => setProductSearchQuery('')}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              ) : null}
            </View>

            {/* Product List */}
            <ScrollView style={styles.searchResultsScroll} contentContainerStyle={{ paddingBottom: 24 }}>
              {filteredStoreProducts.length > 0 ? (
                filteredStoreProducts.map((prod) => (
                  <View key={prod.id} style={styles.searchProdRow}>
                    <Image
                      source={{ uri: prod.image || getProductImage({ name: prod.name }) }}
                      style={styles.searchProdThumb}
                      resizeMode="cover"
                    />
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={styles.searchProdName} numberOfLines={1}>
                        {prod.name}
                      </Text>
                      <Text style={styles.searchProdMeta}>
                        {prod.weight} {prod.categoryName ? `• ${prod.categoryName}` : ''}
                      </Text>
                      <Text style={styles.searchProdPrice}>₹{prod.price}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.searchProdAddBtn}
                      onPress={() => handleSelectReplacementProduct(prod)}
                    >
                      <Ionicons name="add" size={14} color="#FFFFFF" style={{ marginRight: 3 }} />
                      <Text style={styles.searchProdAddText}>Add</Text>
                    </TouchableOpacity>
                  </View>
                ))
              ) : (
                <View style={styles.searchEmptyWrap}>
                  <Text style={styles.searchEmptyTitle}>No products found matching "{productSearchQuery}"</Text>
                  <Text style={styles.searchEmptySub}>Try searching for apple, tomato, potato, banana, etc.</Text>
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTitleWrap: {
    flex: 1,
    marginRight: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  premiumBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  premiumBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.5,
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  cartIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#ECFDF5',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: '#D97706',
    borderRadius: 10,
    minWidth: 19,
    height: 19,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  policyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderBottomWidth: 1,
    borderBottomColor: '#A7F3D0',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  policyBannerText: {
    flex: 1,
    fontSize: 11.5,
    color: '#065F46',
    lineHeight: 16,
  },
  filtersWrapper: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filtersScroll: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipSelected: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextSelected: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scrollBody: {
    paddingHorizontal: 14,
    paddingTop: 14,
    gap: 16,
  },
  loadingContainer: {
    paddingVertical: 60,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#334155',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  btnRetry: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnRetryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  basketCard: {
    backgroundColor: '#F4FBF7',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderStyle: 'solid',
    borderColor: '#BBF7D0',
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 3,
  },
  basketCardCustomizable: {
    borderColor: '#FCD34D',
    borderWidth: 1.5,
    shadowColor: '#D97706',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 4,
  },
  cardImageContainer: {
    width: '100%',
    height: 185,
    position: 'relative',
    backgroundColor: '#E6F7ED',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardFloatingTop: {
    position: 'absolute',
    top: 7,
    left: 7,
    right: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 2,
  },
  cardOccasionBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cardOccasionText: {
    color: '#065F46',
    fontSize: 9.5,
    fontWeight: '700',
  },
  cardModeBadgeCustom: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(254, 243, 199, 0.95)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  cardModeTextCustom: {
    color: '#92400E',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardModeBadgeFixed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(240, 253, 244, 0.95)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cardModeTextFixed: {
    color: '#065F46',
    fontSize: 8.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  cardFloatingBottom: {
    position: 'absolute',
    bottom: 7,
    left: 7,
    right: 7,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    zIndex: 2,
  },
  cardDiscountBadge: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  cardDiscountText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  cardWeightBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  cardWeightText: {
    color: '#065F46',
    fontSize: 9.5,
    fontWeight: '700',
  },
  cardContent: {
    padding: 10,
  },
  cardTitleRow: {
    marginBottom: 2,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#064E3B',
    lineHeight: 19,
  },
  cardDescription: {
    fontSize: 11.5,
    color: '#475569',
    marginBottom: 7,
    lineHeight: 15,
  },
  visualAssortmentTray: {
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 7,
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    marginBottom: 7,
  },
  trayHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  trayHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
  },
  trayPeekBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  trayPeekText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#059669',
  },
  assortmentGridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
    justifyContent: 'flex-start',
  },
  itemMiniCard: {
    width: '23%',
    alignItems: 'center',
    marginBottom: 3,
  },
  itemMiniThumbWrap: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1FAE5',
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemMiniThumb: {
    width: '100%',
    height: '100%',
  },
  itemMiniQtyBadge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#065F46',
    paddingVertical: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemMiniQtyText: {
    color: '#FFFFFF',
    fontSize: 7,
    fontWeight: '800',
  },
  itemMiniName: {
    fontSize: 8.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 2,
    lineHeight: 11,
  },
  itemMiniMoreCard: {
    backgroundColor: '#D1FAE5',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#059669',
    borderRadius: 7,
    paddingVertical: 1,
  },
  itemMiniMoreThumb: {
    backgroundColor: '#065F46',
    borderWidth: 1,
    borderColor: 'rgba(52, 211, 153, 0.5)',
  },
  itemMiniMoreCount: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  itemMiniMoreName: {
    color: '#047857',
    fontWeight: '700',
  },
  trayEmptyText: {
    fontSize: 10,
    color: '#64748B',
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  pricingBlock: {},
  priceLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  sellingPrice: {
    fontSize: 18,
    fontWeight: '800',
    color: '#047857',
  },
  mrpPrice: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  saveBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D97706',
    marginTop: 1,
  },
  actionButtonGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btnDetails: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnOrder: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#065F46',
    paddingHorizontal: 11,
    paddingVertical: 6.5,
    borderRadius: 8,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  btnOrderCustom: {
    backgroundColor: '#D97706',
    borderWidth: 1.2,
    borderColor: '#FCD34D',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 5,
    elevation: 3,
  },
  btnOrderCustomActive: {
    backgroundColor: '#B45309',
    borderColor: '#F59E0B',
  },
  btnOrderActive: {
    backgroundColor: '#047857',
  },
  btnOrderText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // MODAL STYLES
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
    flex: 1,
    height: '100%',
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalOccasion: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalScroll: {
    paddingHorizontal: 20,
    paddingTop: 14,
    flex: 1,
  },
  modalImage: {
    width: '100%',
    height: 180,
    borderRadius: 14,
    marginBottom: 12,
  },
  modalDescription: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 14,
  },
  modalModeCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
  },
  modalModeCardCustom: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  modalModeCardFixed: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  modalModeTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  modalModeText: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  modalSectionCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  modalSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  modalSectionTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSubHint: {
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 12,
  },
  modalItemsList: {
    gap: 8,
  },
  modalItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalItemRowExcluded: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  checkIconWrap: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  checkIconWrapActive: {
    backgroundColor: '#059669',
  },
  modalItemThumb: {
    width: 38,
    height: 38,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modalItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  modalItemNameExcluded: {
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  modalItemQtySub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  modalStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 4,
    paddingVertical: 2,
    gap: 6,
  },
  modalStepperBtn: {
    width: 22,
    height: 22,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalStepperCount: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    minWidth: 18,
    textAlign: 'center',
  },
  modalFixedBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  modalFixedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  modalFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  modalPriceLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  modalPriceValue: {
    fontSize: 22,
    fontWeight: '800',
    color: '#065F46',
  },
  modalMrpValue: {
    fontSize: 13,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  modalPlaceOrderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  modalPlaceOrderBtnCustom: {
    backgroundColor: '#D97706',
    borderWidth: 1.5,
    borderColor: '#FCD34D',
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  modalPlaceOrderText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '700',
  },
  replacementBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  replacementBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#92400E',
    textTransform: 'uppercase',
  },
  excludedActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  btnReplaceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.2,
    borderColor: '#059669',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 6,
  },
  btnReplaceChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#047857',
  },
  btnRestoreChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    borderWidth: 1.2,
    borderColor: '#64748B',
    paddingHorizontal: 9,
    paddingVertical: 4.5,
    borderRadius: 6,
  },
  btnRestoreChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
  },
  btnAddCustomItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#059669',
    borderStyle: 'dashed',
    borderRadius: 9,
    paddingVertical: 9,
    marginTop: 10,
  },
  btnAddCustomItemText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#047857',
  },
  promptBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  promptCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    width: '100%',
    maxWidth: 360,
    padding: 18,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 8,
  },
  promptHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 10,
  },
  promptIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promptTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  promptItemName: {
    fontSize: 12.5,
    color: '#475569',
    marginTop: 1,
  },
  promptCloseBtn: {
    padding: 4,
  },
  promptDesc: {
    fontSize: 12.5,
    color: '#334155',
    lineHeight: 17,
    backgroundColor: '#F8FAFC',
    borderLeftWidth: 3,
    borderLeftColor: '#D97706',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 6,
    marginBottom: 16,
  },
  promptBtnCol: {
    gap: 8,
  },
  btnPromptConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#065F46',
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnPromptConfirmText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  btnPromptCancel: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingVertical: 9,
    borderRadius: 10,
  },
  btnPromptCancelText: {
    color: '#475569',
    fontSize: 12.5,
    fontWeight: '600',
  },
  searchModalRoot: {
    flex: 1,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  searchBackdropFill: {
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
  },
  searchModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    height: '80%',
    paddingTop: 16,
  },
  searchModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  searchModalKicker: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  searchModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  searchModalCloseBtn: {
    padding: 4,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    marginHorizontal: 16,
    marginVertical: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  searchTextInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
    padding: 0,
  },
  searchResultsScroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  searchProdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  searchProdThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    marginRight: 10,
    backgroundColor: '#F8FAFC',
  },
  searchProdName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  searchProdMeta: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  searchProdPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#059669',
    marginTop: 2,
  },
  searchProdAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 7,
  },
  searchProdAddText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  searchEmptyWrap: {
    alignItems: 'center',
    paddingVertical: 36,
  },
  searchEmptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 4,
  },
  searchEmptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
  },
  diffBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  diffBadgeUp: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  diffBadgeDown: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  diffBadgeNeutral: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  diffBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  diffBadgeTextUp: {
    color: '#B45309',
  },
  diffBadgeTextDown: {
    color: '#15803D',
  },
  diffBadgeTextNeutral: {
    color: '#475569',
  },
  modalSavingsSub: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#059669',
    marginTop: 1,
  },
  itemUnitValBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  itemUnitValText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
  },
});
