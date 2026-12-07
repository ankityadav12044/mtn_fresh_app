import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  Dimensions,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { ProductCard } from '@/components/common/ProductCard';
import { FloatingCartBar } from '@/components/common/FloatingCartBar';
import { AppProduct } from '@/constants/products';
import {
  fetchAllProductsApi,
  getCachedAllProducts,
  fetchCategories,
  getCachedCategories,
  CategoryItem,
  clearHomeApiCache,
} from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_CARD_WIDTH = Math.floor((SCREEN_WIDTH - 20 - 14) / 3);

export default function AllProductsFullScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();
  const params = useLocalSearchParams<{ title?: string }>();

  const initialCachedProducts = useMemo(() => getCachedAllProducts() || [], []);
  const initialCachedCategories = useMemo(() => getCachedCategories() || [], []);

  const [allProducts, setAllProducts] = useState<AppProduct[]>(initialCachedProducts);
  const [categories, setCategories] = useState<CategoryItem[]>(initialCachedCategories);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(initialCachedProducts.length === 0);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const isNavigatingRef = useRef<boolean>(false);

  const loadProducts = useCallback(async (forceRefresh = false) => {
    try {
      const [prods, cats] = await Promise.all([
        fetchAllProductsApi(forceRefresh),
        fetchCategories(),
      ]);
      if (Array.isArray(prods)) {
        setAllProducts(prods);
      }
      if (Array.isArray(cats)) {
        setCategories(cats);
      }
    } catch (err) {
      console.warn('Error loading all products screen:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
  }, [loadProducts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    clearHomeApiCache();
    await loadProducts(true);
    setRefreshing(false);
  }, [loadProducts]);

  const availableCategories = useMemo(() => {
    if (categories.length === 0 || allProducts.length === 0) return [];
    const presentIds = new Set(allProducts.map((p) => String(p.categoryId)));
    return categories.filter((c) => presentIds.has(String(c.id)));
  }, [categories, allProducts]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((product) => {
      if (selectedCategoryId !== 'all' && String(product.categoryId) !== selectedCategoryId) {
        return false;
      }
      if (q.length > 0) {
        const nameMatch = (product.name || '').toLowerCase().includes(q);
        const catMatch = (product.categoryName || '').toLowerCase().includes(q);
        return nameMatch || catMatch;
      }
      return true;
    });
  }, [allProducts, selectedCategoryId, searchQuery]);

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

  const headerTitle = params.title?.trim() || 'All Fresh Products';

  return (
    <View style={styles.screenContainer}>
      <StatusBar barStyle="dark-content" />

      {/* Sticky Full-Screen Top Header */}
      <View style={[styles.headerBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleBack}
          style={styles.headerIconBtn}
        >
          <Ionicons name="arrow-back" size={21} color="#0F172A" />
        </TouchableOpacity>

        <View style={styles.headerTitleBox}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {headerTitle}
          </Text>
          <Text style={styles.headerSubtitle}>
            {filteredProducts.length} {filteredProducts.length === 1 ? 'Product' : 'Products'}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleCartPress}
          style={styles.headerIconBtn}
        >
          <Ionicons name="cart-outline" size={21} color="#0F172A" />
          {totalCount > 0 ? (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>
                {totalCount > 99 ? '99+' : totalCount}
              </Text>
            </View>
          ) : null}
        </TouchableOpacity>
      </View>

      {/* Search Bar & Category Filter Strip */}
      <View style={styles.controlsBar}>
        <View style={styles.searchInputWrap}>
          <Ionicons name="search" size={17} color="#64748B" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search products in store..."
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

        {availableCategories.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterPillsRow}
          >
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setSelectedCategoryId('all')}
              style={[
                styles.filterChip,
                selectedCategoryId === 'all' && styles.filterChipActive,
              ]}
            >
              <Text
                style={[
                  styles.filterChipText,
                  selectedCategoryId === 'all' && styles.filterChipTextActive,
                ]}
              >
                All
              </Text>
            </TouchableOpacity>

            {availableCategories.map((cat) => {
              const isActive = selectedCategoryId === String(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.75}
                  onPress={() => setSelectedCategoryId(String(cat.id))}
                  style={[styles.filterChip, isActive && styles.filterChipActive]}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isActive && styles.filterChipTextActive,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {/* Full-Screen 3-Column Virtualized Products Grid */}
      {isLoading && filteredProducts.length === 0 ? (
        <View style={styles.centerStateBox}>
          <ActivityIndicator size="large" color="#065F46" />
          <Text style={styles.loadingText}>Loading all products...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => `all_prod_${item.id}`}
          numColumns={3}
          columnWrapperStyle={styles.gridColumnWrapper}
          contentContainerStyle={styles.gridListContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={12}
          maxToRenderPerBatch={12}
          windowSize={7}
          removeClippedSubviews={true}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
          renderItem={({ item }) => (
            <View style={styles.gridCardSlot}>
              <ProductCard product={item} variant="grid3" />
            </View>
          )}
          ListEmptyComponent={
            <View style={styles.centerStateBox}>
              <Ionicons name="basket-outline" size={46} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No matching products found</Text>
              {searchQuery.length > 0 || selectedCategoryId !== 'all' ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setSearchQuery('');
                    setSelectedCategoryId('all');
                  }}
                  style={styles.resetFilterBtn}
                >
                  <Text style={styles.resetFilterBtnText}>Show All Products</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          }
        />
      )}

      {/* Persistent Floating Cart Pill */}
      <FloatingCartBar bottomOffset={insets.bottom + 16} />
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
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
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
  headerTitleBox: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: '#059669',
    fontWeight: '700',
    marginTop: 1,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#065F46',
    borderRadius: 9,
    minWidth: 18,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  controlsBar: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  searchInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 11,
    paddingHorizontal: 12,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '500',
    paddingVertical: 0,
  },
  filterPillsRow: {
    gap: 8,
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  gridListContent: {
    paddingHorizontal: 10,
    paddingTop: 10,
    paddingBottom: 115,
  },
  gridColumnWrapper: {
    gap: 7,
    marginBottom: 7,
  },
  gridCardSlot: {
    width: GRID_CARD_WIDTH,
  },
  centerStateBox: {
    flex: 1,
    paddingVertical: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13.5,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: 14.5,
    color: '#475569',
    fontWeight: '700',
  },
  resetFilterBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  resetFilterBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065F46',
  },
});
