import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCart } from '@/context/CartContext';
import { FloatingCartBar } from '@/components/common/FloatingCartBar';
import { fetchFlashSaleSettings, FlashSaleSettings } from '@/services/api';
import {
  FruitMandiSaleItem,
  mapFlashSaleDealItems,
} from '@/components/home/FruitMandiFlashSale';

const STORAGE_KEY = '@mtn_flash_sale_settings_mobile';
const DESKTOP_BREAKPOINT = 768;
const MAX_CONTENT_WIDTH = 980;

export default function FlashSaleProductsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const { totalCount, addToCart, removeFromCart, getItemQuantity } = useCart();

  const isDesktop = windowWidth >= DESKTOP_BREAKPOINT;
  const numColumns = isDesktop ? 2 : 1;

  const [settings, setSettings] = useState<FlashSaleSettings | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isNavigatingRef = useRef(false);

  const loadFlashDeals = useCallback(async () => {
    try {
      const data = await fetchFlashSaleSettings();
      if (data) {
        setSettings(data);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
      }
    } catch (err) {
      console.warn('Error loading flash sale deals:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((cached) => {
        if (isMounted && cached) {
          try {
            setSettings(JSON.parse(cached));
            setIsLoading(false);
          } catch {}
        }
      })
      .finally(() => {
        if (isMounted) loadFlashDeals();
      });

    return () => {
      isMounted = false;
    };
  }, [loadFlashDeals]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFlashDeals();
    setRefreshing(false);
  }, [loadFlashDeals]);

  const saleItems = useMemo(() => mapFlashSaleDealItems(settings), [settings]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return saleItems;
    return saleItems.filter((item) => item.name.toLowerCase().includes(q));
  }, [saleItems, searchQuery]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleCartPress = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push('/cart');
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 500);
  };

  const renderHorizontalDealCard = useCallback(
    ({ item }: { item: FruitMandiSaleItem }) => {
      const calculatedMrp =
        item.mrp && item.mrp > item.price ? item.mrp : Math.round(item.price * 1.35);
      const discountVal =
        item.discountPercentage ||
        (calculatedMrp > item.price
          ? Math.round(((calculatedMrp - item.price) / calculatedMrp) * 100)
          : 0);
      const savingsAmount = Math.max(0, calculatedMrp - item.price);
      const rawUnit = (item.unit || '').trim();
      const quantityLabel =
        rawUnit && !/^0(\s|$)/.test(rawUnit) ? rawUnit : 'Fresh Pack';

      const qty = getItemQuantity(item.id);
      const cartWeight = rawUnit && !/^0(\s|$)/.test(rawUnit) ? rawUnit : '1 unit';

      const handleOpenDetails = () => {
        router.push({
          pathname: '/product-details',
          params: {
            id: item.id,
            name: item.name,
            price: String(item.price),
            originalPrice: String(calculatedMrp),
            discount: `${discountVal}% OFF`,
            image: item.image,
            weight: item.unit,
          },
        });
      };

      const handleAddItem = () => {
        addToCart({
          id: item.id,
          name: item.name,
          price: item.price,
          originalPrice: calculatedMrp,
          image: item.image,
          weight: cartWeight,
        });
      };

      return (
        <View style={[styles.cardShell, isDesktop && styles.cardShellDesktop]}>
          <TouchableOpacity
            activeOpacity={0.92}
            onPress={handleOpenDetails}
            style={styles.cardMainRow}
          >
            {/* Left Side: Consistent Product Image with Discount Pill */}
            <View style={[styles.imageContainer, isDesktop && styles.imageContainerDesktop]}>
              <Image
                source={{ uri: item.image }}
                style={styles.productImage}
                resizeMode="cover"
                fadeDuration={0}
              />
              {discountVal > 0 ? (
                <View style={styles.discountBadge}>
                  <Text style={styles.discountBadgeText}>{discountVal}% OFF</Text>
                </View>
              ) : null}
            </View>

            {/* Middle Section: Product Name (Top) + Available Quantity + Discounted Price & MRP (Bottom) */}
            <View style={styles.detailsCol}>
              <View>
                <Text numberOfLines={2} style={styles.productTitle}>
                  {item.name}
                </Text>
                <Text numberOfLines={1} style={styles.quantityText}>
                  {quantityLabel}
                </Text>
              </View>

              <View style={styles.priceBottomRow}>
                <View style={styles.sellingPriceHighlight}>
                  <Text style={styles.sellingPriceText}>₹{item.price}</Text>
                </View>
                {calculatedMrp > item.price ? (
                  <Text style={styles.mrpStrikethrough}>₹{calculatedMrp}</Text>
                ) : null}
                {savingsAmount > 0 ? (
                  <View style={styles.savingsPill}>
                    <Text style={styles.savingsText}>Save ₹{savingsAmount}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          </TouchableOpacity>

          {/* Right Side: Stylish "Add" Button / Live Stepper */}
          <View style={styles.rightActionCol}>
            {qty === 0 ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleAddItem}
                style={styles.addBtnShadowWrap}
              >
                <LinearGradient
                  colors={['#047857', '#065F46']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.addBtnGradient}
                >
                  <Ionicons name="add" size={16} color="#FFFFFF" />
                  <Text style={styles.addBtnText}>Add</Text>
                </LinearGradient>
              </TouchableOpacity>
            ) : (
              <View style={styles.qtyStepper}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => removeFromCart(item.id)}
                  style={styles.qtyStepperBtn}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 2 }}
                >
                  <Ionicons name="remove" size={15} color="#FFFFFF" />
                </TouchableOpacity>
                <Text style={styles.qtyStepperValue}>{qty}</Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleAddItem}
                  style={styles.qtyStepperBtn}
                  hitSlop={{ top: 6, bottom: 6, left: 2, right: 6 }}
                >
                  <Ionicons name="add" size={15} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      );
    },
    [addToCart, getItemQuantity, isDesktop, removeFromCart, router]
  );

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" />

      {/* Top Sticky Navigation Header */}
      <View style={[styles.headerOuter, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleBack}
            style={styles.headerIconBtn}
          >
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>

          <View style={styles.headerTitleBox}>
            <View style={styles.titleBadgeRow}>
              <Ionicons name="flash" size={16} color="#D97706" />
              <Text style={styles.headerTitle}>Top Flash Deals</Text>
            </View>
            <Text style={styles.headerSubtitle}>
              {filteredItems.length} {filteredItems.length === 1 ? 'Offer' : 'Offers'} Available
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleCartPress}
            style={styles.headerIconBtn}
          >
            <Ionicons name="cart-outline" size={20} color="#0F172A" />
            {totalCount > 0 ? (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>
                  {totalCount > 99 ? '99+' : totalCount}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search & Offer Highlight Bar */}
      <View style={styles.controlsOuter}>
        <View style={styles.controlsInner}>
          <View style={styles.searchInputWrap}>
            <Ionicons name="search" size={17} color="#64748B" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search flash sale offers..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
              returnKeyType="search"
            />
            {searchQuery.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSearchQuery('')}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>
      </View>

      {/* Responsive Horizontal Card List Layout */}
      {isLoading && filteredItems.length === 0 ? (
        <View style={styles.centerStateBox}>
          <ActivityIndicator size="large" color="#065F46" />
          <Text style={styles.loadingText}>Loading top deals...</Text>
        </View>
      ) : (
        <FlatList
          key={`flash-cols-${numColumns}`}
          data={filteredItems}
          keyExtractor={(item, idx) => `fs-list-${item.id}-${idx}`}
          numColumns={numColumns}
          columnWrapperStyle={isDesktop ? styles.desktopColumnWrap : undefined}
          contentContainerStyle={[
            styles.listContentContainer,
            { paddingBottom: insets.bottom + 104 },
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
          renderItem={renderHorizontalDealCard}
          ListHeaderComponent={
            filteredItems.length > 0 ? (
              <LinearGradient
                colors={['#ECFDF5', '#F0FDF4']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.offerBannerStrip}
              >
                <View style={styles.offerStripIconCircle}>
                  <Ionicons name="pricetag" size={14} color="#065F46" />
                </View>
                <Text style={styles.offerStripText}>
                  Exclusive discounted prices on farm-fresh favorites
                </Text>
              </LinearGradient>
            ) : undefined
          }
          ListEmptyComponent={
            <View style={styles.centerStateBox}>
              <Ionicons name="flash-outline" size={44} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No flash sale offers found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery
                  ? 'Try a different product name or clear your search.'
                  : 'Check back soon for exciting deals.'}
              </Text>
            </View>
          }
        />
      )}

      <FloatingCartBar />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F4F7F6',
  },
  headerOuter: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingBottom: 10,
    paddingHorizontal: 14,
  },
  headerInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  headerTitleBox: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  titleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  headerTitle: {
    fontSize: 17.5,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  headerSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#059669',
    marginTop: 1,
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  controlsOuter: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  controlsInner: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    color: '#0F172A',
    paddingVertical: 0,
  },
  listContentContainer: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    paddingHorizontal: 14,
    paddingTop: 14,
  },
  desktopColumnWrap: {
    justifyContent: 'space-between',
    gap: 14,
  },
  offerBannerStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 14,
  },
  offerStripIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerStripText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065F46',
  },
  cardShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 11,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(15, 23, 42, 0.06)',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    gap: 10,
  },
  cardShellDesktop: {
    flex: 1,
    maxWidth: '49%',
    marginBottom: 14,
  },
  cardMainRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  imageContainer: {
    width: 88,
    height: 88,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageContainerDesktop: {
    width: 96,
    height: 96,
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    top: 5,
    left: 5,
    backgroundColor: '#DC2626',
    paddingHorizontal: 5.5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  detailsCol: {
    flex: 1,
    minWidth: 0,
    minHeight: 84,
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  quantityText: {
    marginTop: 3,
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  priceBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  sellingPriceHighlight: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  sellingPriceText: {
    fontSize: 16.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: -0.3,
  },
  mrpStrikethrough: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  savingsPill: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savingsText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  rightActionCol: {
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingLeft: 2,
  },
  addBtnShadowWrap: {
    borderRadius: 11,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 3,
  },
  addBtnGradient: {
    height: 36,
    minWidth: 74,
    paddingHorizontal: 12,
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  addBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  qtyStepper: {
    height: 36,
    minWidth: 82,
    backgroundColor: '#065F46',
    borderRadius: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 5,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  qtyStepperBtn: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyStepperValue: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
    paddingHorizontal: 4,
  },
  centerStateBox: {
    flex: 1,
    paddingVertical: 70,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#64748B',
  },
  emptyTitle: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    marginTop: 4,
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
  },
});
