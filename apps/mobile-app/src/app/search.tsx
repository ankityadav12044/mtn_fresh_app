import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Dimensions,
  StatusBar,
  Animated,
  Easing,
  BackHandler,
  Keyboard,
  Image,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { APP_NAME } from '@/constants/branding';
import { AppProduct } from '@/constants/products';
import {
  fetchCategoryProducts,
  fetchCategories,
  fetchLiveSearchKeywords,
  DEFAULT_SEARCH_KEYWORDS,
  CategoryItem,
} from '@/services/api';
import { ProductCard } from '@/components/common/ProductCard';
import { useCart } from '@/context/CartContext';
import { FloatingCartBar } from '@/components/common/FloatingCartBar';
import { VoiceSearchModal } from '@/components/common/VoiceSearchModal';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const RECENT_SEARCHES_STORAGE_KEY = 'dbifresh_recent_searches_v1';

export default function SearchScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; voice?: string }>();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();
  const searchInputRef = useRef<TextInput>(null);

  const [searchQuery, setSearchQuery] = useState(params.q || '');
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(params.voice === 'true');

  // Live Database Data
  const [liveProducts, setLiveProducts] = useState<AppProduct[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Live search keywords for rotating ticker animation
  const [keywords, setKeywords] = useState<string[]>(DEFAULT_SEARCH_KEYWORDS);
  const [keywordIndex, setKeywordIndex] = useState(0);
  const textAnim = useRef(new Animated.Value(0)).current;

  // Smooth entrance & exit animations
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  // Vertical Slot-Machine / Ticker animation for rotating placeholder keywords
  useEffect(() => {
    if (keywords.length === 0) return;
    const tickerTimer = setInterval(() => {
      Animated.timing(textAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setKeywordIndex((prev) => (prev + 1) % keywords.length);
        textAnim.setValue(-1);
        Animated.timing(textAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: true,
        }).start();
      });
    }, 3000);

    return () => clearInterval(tickerTimer);
  }, [textAnim, keywords.length]);

  // Load live products & categories from backend database
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        setIsLoading(true);
        const [prods, cats, liveKeys] = await Promise.all([
          fetchCategoryProducts('all'),
          fetchCategories(),
          fetchLiveSearchKeywords(),
        ]);

        if (!isMounted) return;

        // Map category ID to Category Name
        const catMap = new Map<string, string>();
        cats.forEach((c) => catMap.set(String(c.id), c.name));

        const enriched = prods.map((p) => ({
          ...p,
          categoryName: p.categoryName || catMap.get(String(p.categoryId)) || '',
        }));

        setLiveProducts(enriched);
        setCategories(cats.filter((c) => !c.name.toLowerCase().includes('test')));
        if (liveKeys && liveKeys.length > 0) {
          setKeywords(liveKeys);
        }
        setIsLoading(false);
      } catch (err) {
        console.warn('Failed to load search data from database:', err);
        if (isMounted) setIsLoading(false);
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Auto focus search input
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    });
  }, []);

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    Keyboard.dismiss();

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)');
      }
    });
  };

  // Load persistent recent searches from storage on mount
  useEffect(() => {
    AsyncStorage.getItem(RECENT_SEARCHES_STORAGE_KEY)
      .then((stored) => {
        if (stored) {
          try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setRecentSearches(parsed);
            }
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  const saveSearchQuery = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed || trimmed.length < 2) return;
    setRecentSearches((prev) => {
      const filtered = prev.filter((item) => item.toLowerCase() !== trimmed.toLowerCase());
      const updated = [trimmed, ...filtered].slice(0, 8);
      AsyncStorage.setItem(RECENT_SEARCHES_STORAGE_KEY, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  useEffect(() => {
    const onBackPress = () => {
      handleClose();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [router]);

  const handleSelectSearchTag = (tag: string) => {
    setSearchQuery(tag);
    saveSearchQuery(tag);
    Keyboard.dismiss();
  };

  const handleClearRecent = () => {
    setRecentSearches([]);
    AsyncStorage.removeItem(RECENT_SEARCHES_STORAGE_KEY).catch(() => {});
  };

  // Dynamic Trending items extracted directly from live database products
  const trendingSearches = useMemo(() => {
    const icons = ['leaf', 'nutrition', 'sparkles', 'flame', 'basket', 'flower', 'cube', 'beer'];
    const seen = new Set<string>();
    const tags: { tag: string; icon: string }[] = [];

    for (const p of liveProducts) {
      if (tags.length >= 8) break;
      let clean = (p.name || '').replace(/\s*\([^)]*\)/g, '').trim();
      clean = clean.replace(/\s*-[^-]*$/g, '').trim();
      const lower = clean.toLowerCase();
      if (clean.length >= 3 && clean.length <= 24 && !seen.has(lower)) {
        seen.add(lower);
        tags.push({
          tag: clean,
          icon: icons[tags.length % icons.length],
        });
      }
    }

    if (tags.length === 0) {
      return [
        { tag: 'Spinach', icon: 'leaf' },
        { tag: 'Fresh Potato', icon: 'nutrition' },
        { tag: 'Fresh Onion', icon: 'leaf' },
        { tag: 'Coriander leaves', icon: 'sparkles' },
        { tag: 'Fresh Fruits', icon: 'flower' },
        { tag: 'DRY FRUITS', icon: 'basket' },
      ];
    }

    return tags;
  }, [liveProducts]);

  // Filter products by search query against live database products (supports voice search & multi-word queries)
  const filteredProducts = useMemo(() => {
    const raw = searchQuery.trim().toLowerCase();
    if (!raw) return [];

    // Clean punctuation and get search tokens
    const clean = raw.replace(/[.,/#!$%^&*;:{}=\-_`~()?"'<>]/g, ' ').trim();
    const tokens = clean.split(/\s+/).filter((t) => t.length >= 2);

    return liveProducts.filter((product) => {
      const name = (product.name || '').toLowerCase();
      const cat = (product.categoryName || '').toLowerCase();
      const weight = (product.weight || '').toLowerCase();
      const combined = `${name} ${cat} ${weight}`;

      // 1. Direct whole-query match
      if (combined.includes(raw) || combined.includes(clean)) return true;

      // 2. Token match: if all tokens match or at least major keywords match
      if (tokens.length > 1) {
        const matchesToken = tokens.some((token) => combined.includes(token));
        if (matchesToken) return true;
      }

      return false;
    });
  }, [searchQuery, liveProducts]);

  return (
    <View style={styles.modalRoot}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Dim backdrop */}
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: backdropAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.4],
            }),
          },
        ]}
      />

      {/* Sliding Main Search Container */}
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY: slideAnim }],
            paddingTop: insets.top,
          },
        ]}
      >
        {/* TOP SEARCH HEADER */}
        <View style={styles.headerRow}>
          {/* Back button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleClose}
            style={styles.backButton}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>

          {/* Search Input Box with Slot-Machine Ticker Animation */}
          <View style={styles.searchBarWrapper}>
            <Ionicons name="search" size={18} color="#64748B" style={styles.searchIcon} />

            <View style={styles.inputContainer}>
              {/* Animated ticker placeholder from live database when query is empty */}
              {searchQuery.length === 0 && (
                <View pointerEvents="none" style={styles.tickerOverlay}>
                  <Text style={styles.tickerPrefix}>Search for </Text>
                  <View style={styles.tickerMask}>
                    <Animated.Text
                      style={[
                        styles.tickerAnimatedText,
                        {
                          opacity: textAnim.interpolate({
                            inputRange: [-1, 0, 1],
                            outputRange: [0, 1, 0],
                          }),
                          transform: [
                            {
                              translateY: textAnim.interpolate({
                                inputRange: [-1, 0, 1],
                                outputRange: [12, 0, -12],
                              }),
                            },
                          ],
                        },
                      ]}
                      numberOfLines={1}
                    >
                      "{keywords[keywordIndex]}"
                    </Animated.Text>
                  </View>
                </View>
              )}

              <TextInput
                ref={searchInputRef}
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
                onSubmitEditing={() => {
                  if (searchQuery.trim().length > 0) {
                    saveSearchQuery(searchQuery);
                    Keyboard.dismiss();
                  }
                }}
                autoCorrect={false}
                multiline={false}
                numberOfLines={1}
                style={styles.searchInput}
              />
            </View>

            {searchQuery.length > 0 ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setSearchQuery('')}
                style={styles.clearInputBtn}
              >
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            ) : (
              <View style={styles.searchEndIcons}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsVoiceModalVisible(true)}
                  style={{ padding: 2 }}
                >
                  <Ionicons name="mic" size={18} color="#065F46" />
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Cart Icon Button */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => router.push('/cart')}
            style={styles.cartButton}
          >
            <Ionicons name="cart-outline" size={22} color="#0F172A" />
            {totalCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* BODY SCROLL CONTENT */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 120 }]}
        >
          {searchQuery.trim().length === 0 ? (
            /* ========================================================================= */
            /* 1. DISCOVERY VIEW: RECENT, TRENDING & CATEGORIES (WHEN QUERY IS EMPTY) */
            /* ========================================================================= */
            <View>
              {/* Recent Searches */}
              {recentSearches.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleRow}>
                      <Ionicons name="time-outline" size={16} color="#64748B" />
                      <Text style={styles.sectionTitle}>Recent Searches</Text>
                    </View>
                    <TouchableOpacity activeOpacity={0.7} onPress={handleClearRecent}>
                      <Text style={styles.clearAllText}>Clear</Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.chipsWrap}>
                    {recentSearches.map((item, idx) => (
                      <TouchableOpacity
                        key={idx}
                        activeOpacity={0.8}
                        onPress={() => handleSelectSearchTag(item)}
                        style={styles.recentChip}
                      >
                        <Text style={styles.recentChipText}>{item}</Text>
                        <Ionicons
                          name="arrow-up-outline"
                          size={12}
                          color="#64748B"
                          style={{ transform: [{ rotate: '45deg' }] }}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {/* Trending Searches (From Live Database) */}
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Ionicons name="flame" size={16} color="#EF4444" />
                    <Text style={styles.sectionTitle}>Trending on {APP_NAME}</Text>
                  </View>
                </View>

                <View style={styles.chipsWrap}>
                  {trendingSearches.map((item, idx) => (
                    <TouchableOpacity
                      key={idx}
                      activeOpacity={0.8}
                      onPress={() => handleSelectSearchTag(item.tag)}
                      style={styles.trendingChip}
                    >
                      <Ionicons name={item.icon as any} size={13} color="#065F46" />
                      <Text style={styles.trendingChipText}>{item.tag}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Browse Quick Categories (From Live Database) */}
              {categories.length > 0 && (
                <View style={styles.section}>
                  <View style={styles.sectionHeader}>
                    <View style={styles.sectionTitleRow}>
                      <Ionicons name="grid-outline" size={16} color="#065F46" />
                      <Text style={styles.sectionTitle}>Explore by Category</Text>
                    </View>
                  </View>

                  <View style={styles.categoryGrid}>
                    {categories.map((cat) => (
                      <TouchableOpacity
                        key={cat.id}
                        activeOpacity={0.85}
                        onPress={() => handleSelectSearchTag(cat.name)}
                        style={styles.categoryCard}
                      >
                        <View style={styles.categoryIconCircle}>
                          {cat.image ? (
                            <Image
                              source={{ uri: cat.image }}
                              style={styles.categoryImage}
                              resizeMode="cover"
                            />
                          ) : (
                            <Ionicons name="grid-outline" size={20} color="#065F46" />
                          )}
                        </View>
                        <Text style={styles.categoryCardName} numberOfLines={2}>
                          {cat.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          ) : (
            /* ========================================================================= */
            /* 2. SEARCH RESULTS VIEW (WHEN USER HAS ENTERED TEXT) */
            /* ========================================================================= */
            <View>
              {/* Results Info Bar */}
              <View style={styles.resultsBar}>
                <Text style={styles.resultsCountText}>
                  {filteredProducts.length > 0
                    ? `Showing ${filteredProducts.length} items for "${searchQuery}"`
                    : `No results found for "${searchQuery}"`}
                </Text>
              </View>

              {isLoading && liveProducts.length === 0 ? (
                <View style={styles.loadingContainer}>
                  <ActivityIndicator size="large" color="#065F46" />
                  <Text style={styles.loadingText}>Searching fresh catalog...</Text>
                </View>
              ) : filteredProducts.length > 0 ? (
                <View style={styles.productGrid}>
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} product={product} variant="category" />
                  ))}
                </View>
              ) : (
                /* No Results Empty State */
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconCircle}>
                    <Ionicons name="search-outline" size={44} color="#94A3B8" />
                  </View>
                  <Text style={styles.emptyTitle}>No Products Found</Text>
                  <Text style={styles.emptySubtitle}>
                    We couldn't find anything matching "{searchQuery}". Check the spelling or try searching for items below.
                  </Text>

                  {/* Quick suggestions from Live Database */}
                  <View style={styles.suggestedKeywordsWrap}>
                    <Text style={styles.suggestedHeading}>Popular Searches:</Text>
                    <View style={styles.chipsWrap}>
                      {trendingSearches.slice(0, 6).map((sug, sIdx) => (
                        <TouchableOpacity
                          key={sIdx}
                          activeOpacity={0.8}
                          onPress={() => handleSelectSearchTag(sug.tag)}
                          style={styles.suggestionPill}
                        >
                          <Text style={styles.suggestionPillText}>{sug.tag}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>

        {/* Floating Quick Cart Pill */}
        <FloatingCartBar />

        {/* Interactive Voice Search Modal */}
        <VoiceSearchModal
          visible={isVoiceModalVisible}
          onClose={() => setIsVoiceModalVisible(false)}
          onVoiceResult={(text) => handleSelectSearchTag(text)}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#000000',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBarWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  searchIcon: {
    marginRight: 6,
  },
  inputContainer: {
    flex: 1,
    height: '100%',
    justifyContent: 'center',
    position: 'relative',
  },
  tickerOverlay: {
    ...(StyleSheet.absoluteFill as object),
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 6,
    zIndex: 1,
  },
  tickerPrefix: {
    fontSize: 13.5,
    color: '#94A3B8',
    fontWeight: '500',
  },
  tickerMask: {
    flex: 1,
    height: 20,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  tickerAnimatedText: {
    fontSize: 13.5,
    color: '#065F46',
    fontWeight: '700',
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '600',
    paddingVertical: 0,
    height: '100%',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  clearInputBtn: {
    padding: 2,
  },
  searchEndIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: '#065F46',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '900',
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  clearAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#EF4444',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  recentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  recentChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#334155',
  },
  trendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  trendingChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065F46',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  categoryCard: {
    width: '31%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    overflow: 'hidden',
  },
  categoryImage: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  categoryCardName: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  resultsBar: {
    marginBottom: 12,
  },
  resultsCountText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 24,
  },
  suggestedKeywordsWrap: {
    width: '100%',
    alignItems: 'center',
  },
  suggestedHeading: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 10,
  },
  suggestionPill: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  suggestionPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
});
