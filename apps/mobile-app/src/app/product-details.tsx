import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  Dimensions,
  Share,
  Alert,
  StatusBar,
  Platform,
  BackHandler,
  Animated,
  NativeSyntheticEvent,
  NativeScrollEvent,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useRecentlyViewed } from '@/context/RecentlyViewedContext';
import { FEATURED_DEALS_PRODUCTS, CATEGORY_PRODUCTS } from '@/constants/products';
import { FloatingCartBar, BestSellingProducts } from '@/components';
import { API_BASE_URL, DASHBOARD_BASE_URL } from '@/services/api';
import { APP_NAME, IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

function parseDynamicSpecs(raw: any, isHighlight: boolean): Array<{ label: string; value: string }> | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    const list = raw
      .map((item: any) => ({
        label: isHighlight ? (item.htitle || item.title || '') : (item.ititle || item.title || ''),
        value: isHighlight ? (item.hdescription || item.description || '') : (item.idescription || item.description || ''),
      }))
      .filter((x: any) => x.label && x.value);
    return list.length > 0 ? list : null;
  }
  if (typeof raw === 'string') {
    let s = raw.trim();
    if (s === '[]' || s === '"[]"' || s === '""' || s === '') return null;
    if (s.startsWith('"') && s.endsWith('"')) {
      s = s.slice(1, -1);
    }
    s = s.replace(/\\/g, '');
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const list = parsed
          .map((item: any) => ({
            label: isHighlight ? (item.htitle || item.title || '') : (item.ititle || item.title || ''),
            value: isHighlight ? (item.hdescription || item.description || '') : (item.idescription || item.description || ''),
          }))
          .filter((x: any) => x.label && x.value);
        return list.length > 0 ? list : null;
      }
    } catch {
      // ignore JSON parse error
    }
  }
  return null;
}

export default function ProductDetailsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { updateItemQuantity, getItemQuantity } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const syncTimeoutRef = useRef<any>(null);
  const { addRecentlyViewed } = useRecentlyViewed();
  const params = useLocalSearchParams<{
    id?: string;
    name?: string;
    weight?: string;
    price?: string;
    originalPrice?: string;
    discount?: string;
    image?: string;
    images?: string;
    category?: string;
    description?: string;
    highlight?: string;
    information?: string;
  }>();

  const handleClose = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  useEffect(() => {
    const onBackPress = () => {
      handleClose();
      return true;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [router]);

  // Fallback defaults if opened directly
  const rawId = String(params.id || 'v4');
  const cleanProductId = rawId.includes('_v')
    ? rawId.split('_v')[0]
    : rawId.includes('_')
    ? rawId.split('_')[0]
    : rawId;

  const parsedParamPrice =
    params.price !== undefined && params.price !== '' && !Number.isNaN(Number(params.price))
      ? Number(params.price)
      : undefined;
  const parsedParamOriginal =
    params.originalPrice !== undefined && params.originalPrice !== '' && !Number.isNaN(Number(params.originalPrice))
      ? Number(params.originalPrice)
      : undefined;

  const [liveDbPrice, setLiveDbPrice] = useState<number | null>(null);
  const [liveDbOriginalPrice, setLiveDbOriginalPrice] = useState<number | null>(null);

  const resolvedPrice = IS_FRUIT_MANDI
    ? (liveDbPrice !== null ? liveDbPrice : (parsedParamPrice ?? 0))
    : (Number(params.price) || 24);
  const resolvedOriginalPrice = IS_FRUIT_MANDI
    ? (liveDbOriginalPrice !== null ? liveDbOriginalPrice : (parsedParamOriginal ?? resolvedPrice))
    : (Number(params.originalPrice) || 35);

  const product = {
    id: cleanProductId,
    rawId: rawId,
    name: params.name || 'Fresh Farm Spinach (Palak)',
    weight: params.weight || '250 g',
    price: resolvedPrice,
    originalPrice: resolvedOriginalPrice,
    discount: IS_FRUIT_MANDI ? (params.discount && params.discount !== '0%' ? params.discount : '') : (params.discount || '31% OFF'),
    image: params.image || 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80',
    category: params.category || 'Fresh Vegetables',
    highlight: params.highlight,
    information: params.information,
  };

  const [liveHighlight, setLiveHighlight] = useState<string | null>(params.highlight || null);
  const [liveInformation, setLiveInformation] = useState<string | null>(params.information || null);
  const [dbImages, setDbImages] = useState<string[] | null>(null);
  const [dbVariants, setDbVariants] = useState<Array<{ id: string; size: string; price: number; original: number }> | null>(null);
  const [liveReviewVal, setLiveReviewVal] = useState<string | null>(null);
  const [liveReviewNop, setLiveReviewNop] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setDbVariants(null);
    setLiveDbPrice(null);
    setLiveDbOriginalPrice(null);
    if (product.id) {
      // 1. Fetch real multiple product images if present in product_img table
      const imgFormData = new FormData();
      imgFormData.append('type', 'loadSingleProductImage');
      imgFormData.append('p_id', product.id);

      fetch(API_BASE_URL, {
        method: 'POST',
        body: imgFormData,
      })
        .then((res) => res.text())
        .then((text) => {
          if (!isMounted) return;
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            const data = JSON.parse(text);
            if (Array.isArray(data) && data.length > 0) {
              const urls = data
                .map((img: any) => {
                  const p = (img.image_path || '').trim();
                  if (!p) return null;
                  return p.startsWith('http')
                    ? p
                    : `${DASHBOARD_BASE_URL}${p.replace(/^\/+/, '')}`;
                })
                .filter(Boolean) as string[];

              if (urls.length > 0) {
                setDbImages(urls);
              }
            }
          }
        })
        .catch(() => {});

      // 2. Fetch real variants from database if present
      const vFormData = new FormData();
      vFormData.append('type', 'getProductVarient');
      vFormData.append('p_id', product.id);

      fetch(API_BASE_URL, {
        method: 'POST',
        body: vFormData,
      })
        .then((res) => res.text())
        .then((text) => {
          if (!isMounted) return;
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            try {
              const data = JSON.parse(text);
              if (Array.isArray(data) && data.length > 0) {
                const variants = data
                  .map((v: any) => {
                    const qty = (v.v_quantity || v.quantity || '').trim();
                    const unit = (v.v_unit || v.unit || '').trim();
                    const sizeStr = qty && unit ? `${qty} ${unit}` : (qty || unit || product.weight || '1 unit');
                    const sp = parseFloat(v.v_seliing_price || v.v_selling_price || v.selling_price) || parseFloat(v.v_mrp || v.mrp) || product.price;
                    const mrp = parseFloat(v.v_mrp || v.mrp) || sp;
                    return {
                      id: String(v.vid || v.v_id || v.id || Math.random()),
                      size: sizeStr,
                      price: sp,
                      original: mrp,
                    };
                  })
                  .filter(Boolean);

                if (variants.length > 0) {
                  setDbVariants(variants);
                }
              }
            } catch (e) {}
          }
        })
        .catch(() => {});

      // 3. Fetch single product details (highlight, information, reviews)
      const formData = new FormData();
      formData.append('type', 'loadSingleProductDetails');
      formData.append('p_id', product.id);

      fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
      })
        .then((res) => res.text())
        .then((text) => {
          if (!isMounted) return;
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            const data = JSON.parse(text);
            if (Array.isArray(data) && data.length > 0) {
              const item = data[0];
              if (IS_FRUIT_MANDI) {
                const dbMrp = parseFloat(item.mrp);
                const dbSp = parseFloat(item.selling_price);
                const validSp = !Number.isNaN(dbSp) && dbSp > 0 ? dbSp : (!Number.isNaN(dbMrp) && dbMrp >= 0 ? dbMrp : 0);
                const validMrp = !Number.isNaN(dbMrp) && dbMrp > validSp ? dbMrp : validSp;
                setLiveDbPrice(validSp);
                setLiveDbOriginalPrice(validMrp);
              }
              if (item.highlight) setLiveHighlight(item.highlight);
              if (item.information) setLiveInformation(item.information);
              if (item.review_val && item.review_val !== '0') setLiveReviewVal(item.review_val);
              if (item.review_nop && item.review_nop !== '0') setLiveReviewNop(item.review_nop);
            }
          }
        })
        .catch(() => {});
    }
    return () => {
      isMounted = false;
    };
  }, [product.id]);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const handlePullRefresh = async () => {
    setIsRefreshing(true);
    try {
      // 1. Fetch multi-images from database
      const imgFormData = new FormData();
      imgFormData.append('type', 'loadProductMultiImage');
      imgFormData.append('p_id', product.id);
      fetch(API_BASE_URL, { method: 'POST', body: imgFormData })
        .then((res) => res.text())
        .then((text) => {
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            const data = JSON.parse(text);
            if (Array.isArray(data) && data.length > 0) {
              const urls = data
                .map((img: any) => {
                  const p = (img.image_path || '').trim();
                  if (!p) return null;
                  return p.startsWith('http') ? p : `${DASHBOARD_BASE_URL}${p.replace(/^\/+/, '')}`;
                })
                .filter(Boolean) as string[];
              if (urls.length > 0) setDbImages(urls);
            }
          }
        })
        .catch(() => {});

      // 2. Fetch variants from database
      const vFormData = new FormData();
      vFormData.append('type', 'getProductVarient');
      vFormData.append('p_id', product.id);
      fetch(API_BASE_URL, { method: 'POST', body: vFormData })
        .then((res) => res.text())
        .then((text) => {
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            try {
              const data = JSON.parse(text);
              if (Array.isArray(data) && data.length > 0) {
                const variants = data.map((v: any) => {
                  const qty = (v.v_quantity || v.quantity || '').trim();
                  const unit = (v.v_unit || v.unit || '').trim();
                  const sizeStr = qty && unit ? `${qty} ${unit}` : (qty || unit || product.weight || '1 unit');
                  const sp = parseFloat(v.v_seliing_price || v.v_selling_price || v.selling_price) || parseFloat(v.v_mrp || v.mrp) || product.price;
                  const mrp = parseFloat(v.v_mrp || v.mrp) || sp;
                  return {
                    id: String(v.vid || v.v_id || v.id || Math.random()),
                    size: sizeStr,
                    price: sp,
                    original: mrp,
                  };
                });
                if (variants.length > 0) setDbVariants(variants);
              }
            } catch (e) {}
          }
        })
        .catch(() => {});

      // 3. Fetch details from database
      const formData = new FormData();
      formData.append('type', 'loadSingleProductDetails');
      formData.append('p_id', product.id);
      fetch(API_BASE_URL, { method: 'POST', body: formData })
        .then((res) => res.text())
        .then((text) => {
          if (text.trim() !== 'error' && text.trim().startsWith('[')) {
            const data = JSON.parse(text);
            if (Array.isArray(data) && data.length > 0) {
              const item = data[0];
              if (IS_FRUIT_MANDI) {
                const dbMrp = parseFloat(item.mrp);
                const dbSp = parseFloat(item.selling_price);
                const validSp = !Number.isNaN(dbSp) && dbSp > 0 ? dbSp : (!Number.isNaN(dbMrp) && dbMrp >= 0 ? dbMrp : 0);
                const validMrp = !Number.isNaN(dbMrp) && dbMrp > validSp ? dbMrp : validSp;
                setLiveDbPrice(validSp);
                setLiveDbOriginalPrice(validMrp);
              }
              if (item.highlight) setLiveHighlight(item.highlight);
              if (item.information) setLiveInformation(item.information);
              if (item.review_val && item.review_val !== '0') setLiveReviewVal(item.review_val);
              if (item.review_nop && item.review_nop !== '0') setLiveReviewNop(item.review_nop);
            }
          }
        })
        .catch(() => {});
    } catch (e) {} finally {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 600);
    }
  };

  const parsedHighlights = React.useMemo(() => {
    return parseDynamicSpecs(liveHighlight || product.highlight, true);
  }, [liveHighlight, product.highlight]);

  const parsedInformation = React.useMemo(() => {
    return parseDynamicSpecs(liveInformation || product.information, false);
  }, [liveInformation, product.information]);

  // Record recently viewed smoothly after navigation transition completes
  useEffect(() => {
    const timer = setTimeout(() => {
      addRecentlyViewed({
        id: product.id,
        name: product.name,
        weight: product.weight,
        price: product.price,
        originalPrice: product.originalPrice,
        discount: product.discount,
        image: product.image,
        categoryId: 'general',
        categoryName: product.category,
      });
    }, 600);
    return () => clearTimeout(timer);
  }, [product.id]);

  // Real pack sizes: Base product combined with any additional variants from database
  const packSizes = React.useMemo(() => {
    const baseWeight = (product.weight || '').trim() || '1 unit';
    const basePack = {
      id: 'base',
      size: baseWeight,
      price: product.price,
      original: product.originalPrice || product.price,
    };

    if (dbVariants && dbVariants.length > 0) {
      // Check if basePack size is already present in dbVariants to avoid duplicate
      const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
      const alreadyHasBase = dbVariants.some((v) => norm(v.size) === norm(baseWeight));

      if (alreadyHasBase) {
        return dbVariants;
      }

      return [basePack, ...dbVariants];
    }

    return [basePack];
  }, [dbVariants, product.weight, product.price, product.originalPrice]);

  const [selectedPackIndex, setSelectedPackIndex] = useState(0);

  useEffect(() => {
    if (rawId.includes('_v')) {
      const targetVid = rawId.split('_v')[1];
      const foundIdx = packSizes.findIndex((p) => String(p.id) === String(targetVid));
      if (foundIdx >= 0) {
        setSelectedPackIndex(foundIdx);
        return;
      }
    }
    setSelectedPackIndex(0);
  }, [cleanProductId, packSizes.length, rawId]);

  const currentPack = packSizes[selectedPackIndex] || packSizes[0];
  const currentCartItemId = currentPack?.id && currentPack.id !== 'base'
    ? `${product.id}_v${currentPack.id}`
    : product.id;

  const cartQty = getItemQuantity(currentCartItemId);
  const [localQty, setLocalQty] = useState<number | null>(null);
  const userActionTimeRef = React.useRef<number>(0);

  useEffect(() => {
    // Only accept external cartQty if 400ms have elapsed since user's last click
    const now = Date.now();
    if (now - userActionTimeRef.current > 400) {
      setLocalQty(cartQty);
    }
  }, [cartQty, currentCartItemId]);

  const currentQty = localQty !== null ? localQty : cartQty;
  const contextWishlisted = isInWishlist(product.id);
  const [localWishlisted, setLocalWishlisted] = useState<boolean | null>(null);
  const wishlistActionTimeRef = useRef<number>(0);
  const scaleHeartAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const now = Date.now();
    if (now - wishlistActionTimeRef.current > 400) {
      setLocalWishlisted(contextWishlisted);
    }
  }, [contextWishlisted]);

  const isWishlisted = localWishlisted !== null ? localWishlisted : contextWishlisted;

  const mainScrollViewRef = React.useRef<any>(null);
  const heroSliderRef = React.useRef<ScrollView>(null);
  const thumbnailScrollRef = React.useRef<ScrollView>(null);
  const [activeHeroImgIndex, setActiveHeroImgIndex] = useState(0);
  const activeHeroImgIndexRef = React.useRef(0);
  const isProgrammaticScrollRef = React.useRef(false);
  const isUserInteractingRef = React.useRef(false);
  const autoScrollTimerRef = React.useRef<ReturnType<typeof setInterval> | null>(null);

  const productImages = React.useMemo(() => {
    // 1. If database returned real multiple images for this product
    if (dbImages && dbImages.length > 0) {
      return dbImages;
    }
    // 2. If params.images is passed, filter out any mock/unsplash URLs
    if (params.images) {
      try {
        const parsed = JSON.parse(params.images);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const nonMock = parsed.filter(
            (u: string) => typeof u === 'string' && !u.includes('unsplash.com')
          );
          if (nonMock.length > 0) return nonMock;
        }
      } catch (e) {}
    }
    // 3. Otherwise strictly return only the single real product image (zero mock fallbacks)
    return [product.image];
  }, [dbImages, params.images, product.image]);

  // Keep ref synchronized with state to avoid stale closure in timer callbacks
  useEffect(() => {
    activeHeroImgIndexRef.current = activeHeroImgIndex;
  }, [activeHeroImgIndex]);

  // Reset to 0 if out of bounds or product changes
  useEffect(() => {
    if (activeHeroImgIndex >= productImages.length) {
      setActiveHeroImgIndex(0);
    }
  }, [productImages.length]);

  useEffect(() => {
    setActiveHeroImgIndex(0);
    heroSliderRef.current?.scrollTo({ x: 0, animated: false });
    mainScrollViewRef.current?.scrollTo({ y: 0, animated: false });
  }, [product.id]);

  // Auto-scroll loop for multiple images (pauses during manual interaction)
  const startAutoScroll = React.useCallback(() => {
    if (autoScrollTimerRef.current) {
      clearInterval(autoScrollTimerRef.current);
      autoScrollTimerRef.current = null;
    }
    if (productImages.length <= 1) return;

    autoScrollTimerRef.current = setInterval(() => {
      if (isUserInteractingRef.current) return;
      const nextIdx = (activeHeroImgIndexRef.current + 1) % productImages.length;
      isProgrammaticScrollRef.current = true;
      setActiveHeroImgIndex(nextIdx);
      heroSliderRef.current?.scrollTo({
        x: nextIdx * SCREEN_WIDTH,
        animated: true,
      });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 600);
    }, 3500);
  }, [productImages.length]);

  useEffect(() => {
    startAutoScroll();
    return () => {
      if (autoScrollTimerRef.current) {
        clearInterval(autoScrollTimerRef.current);
        autoScrollTimerRef.current = null;
      }
    };
  }, [startAutoScroll]);

  // Auto-scroll thumbnail container to keep the active thumbnail visible
  useEffect(() => {
    if (thumbnailScrollRef.current && productImages.length > 1) {
      const targetX = Math.max(0, activeHeroImgIndex * 64 - 100);
      thumbnailScrollRef.current.scrollTo({ x: targetX, animated: true });
    }
  }, [activeHeroImgIndex, productImages.length]);

  // Smooth, non-jerking thumbnail selector
  const handleSelectThumbnail = (index: number) => {
    if (index === activeHeroImgIndexRef.current) return;
    isProgrammaticScrollRef.current = true;
    setActiveHeroImgIndex(index);
    heroSliderRef.current?.scrollTo({
      x: index * SCREEN_WIDTH,
      animated: true,
    });
    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 600);
    startAutoScroll(); // restart 3.5s countdown after selection
  };

  const scrollY = React.useRef(new Animated.Value(0)).current;

  const headerBgColor = scrollY.interpolate({
    inputRange: [0, 80],
    outputRange: ['rgba(255, 255, 255, 0)', 'rgba(255, 255, 255, 1)'],
    extrapolate: 'clamp',
  });

  const titleOpacity = scrollY.interpolate({
    inputRange: [50, 90],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const headerBorderOpacity = scrollY.interpolate({
    inputRange: [50, 90],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Check out ${product.name} on ${APP_NAME} for only ₹${currentPack.price}! Delivered fresh to your doorstep.`,
      });
    } catch (error) {
      console.log('Share error', error);
    }
  };

  const handleWishlistToggle = () => {
    wishlistActionTimeRef.current = Date.now();
    const nextWishlisted = !isWishlisted;
    setLocalWishlisted(nextWishlisted);

    scaleHeartAnim.setValue(0.82);
    Animated.spring(scaleHeartAnim, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: true,
    }).start();

    setTimeout(() => {
      toggleWishlist({
        id: product.id,
        name: product.name,
        price: product.price,
        originalPrice: product.originalPrice,
        discount: product.discount,
        image: product.image,
        weight: product.weight,
      });
    }, 16);
  };

  // Clean up any pending debounced sync timer on unmount
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  const syncCartDebounced = (targetQty: number) => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(() => {
      updateItemQuantity(
        {
          id: currentCartItemId,
          name: product.name,
          price: currentPack.price,
          originalPrice: currentPack.original,
          image: product.image,
          weight: currentPack.size,
          category: product.category,
        },
        targetQty
      );
    }, 140);
  };

  const handleAddToCart = () => {
    userActionTimeRef.current = Date.now();
    const base = localQty !== null ? localQty : cartQty;
    const next = base + 1;
    setLocalQty(next);
    syncCartDebounced(next);
  };

  const handleIncrement = () => {
    userActionTimeRef.current = Date.now();
    const base = localQty !== null ? localQty : cartQty;
    const next = base + 1;
    setLocalQty(next);
    syncCartDebounced(next);
  };

  const handleDecrement = () => {
    userActionTimeRef.current = Date.now();
    const base = localQty !== null ? localQty : cartQty;
    const next = Math.max(0, base - 1);
    setLocalQty(next);
    syncCartDebounced(next);
  };

  return (
    <View style={styles.modalRoot}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Main container */}
      <View style={styles.container}>
        {/* TOP FLOATING NAV BAR WITH SOLID WHITE BACKGROUND ON SCROLL */}
        <Animated.View
          style={[
            styles.topNavBar,
            {
              paddingTop: insets.top + 6,
              backgroundColor: headerBgColor,
              borderBottomWidth: 1,
              borderBottomColor: headerBorderOpacity.interpolate({
                inputRange: [0, 1],
                outputRange: ['rgba(226, 232, 240, 0)', 'rgba(226, 232, 240, 1)'],
              }),
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleClose}
            style={styles.navCircleBtn}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>

          <Animated.Text
            style={[styles.navTitleText, { opacity: titleOpacity }]}
            numberOfLines={1}
          >
            {product.name}
          </Animated.Text>

          <View style={styles.navRightActions}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleShare}
              style={styles.navCircleBtn}
            >
              <Ionicons name="share-social-outline" size={19} color="#0F172A" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              delayPressIn={0}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              onPress={handleWishlistToggle}
              style={styles.navCircleBtn}
            >
              <Animated.View style={{ transform: [{ scale: scaleHeartAnim }] }}>
                <Ionicons
                  name={isWishlisted ? 'heart' : 'heart-outline'}
                  size={20}
                  color={isWishlisted ? '#EF4444' : '#0F172A'}
                />
              </Animated.View>
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* MAIN PRODUCT DETAILS SCROLL */}
        <Animated.ScrollView
          ref={mainScrollViewRef}
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={Animated.event(
            [{ nativeEvent: { contentOffset: { y: scrollY } } }],
            { useNativeDriver: false }
          )}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handlePullRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 130 }]}
        >
          {/* HERO IMAGE CONTAINER */}
        <View
          style={styles.heroImageContainer}
          onTouchStart={() => {
            isUserInteractingRef.current = true;
          }}
          onTouchEnd={() => {
            isUserInteractingRef.current = false;
          }}
        >
          {productImages.length > 1 ? (
            <>
              <ScrollView
                ref={heroSliderRef}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                decelerationRate="fast"
                scrollEventThrottle={32}
                onScrollBeginDrag={() => {
                  isUserInteractingRef.current = true;
                }}
                onScrollEndDrag={() => {
                  isUserInteractingRef.current = false;
                  startAutoScroll();
                }}
                onMomentumScrollEnd={(e) => {
                  isUserInteractingRef.current = false;
                  if (!isProgrammaticScrollRef.current) {
                    const offset = e.nativeEvent.contentOffset.x;
                    const idx = Math.round(offset / SCREEN_WIDTH);
                    if (idx >= 0 && idx < productImages.length && idx !== activeHeroImgIndexRef.current) {
                      setActiveHeroImgIndex(idx);
                    }
                  }
                  isProgrammaticScrollRef.current = false;
                  startAutoScroll();
                }}
              >
                {productImages.map((imgUri, index) => (
                  <Image
                    key={index}
                    source={{ uri: imgUri }}
                    style={{ width: SCREEN_WIDTH, height: SCREEN_WIDTH * 0.85 }}
                    resizeMode="cover"
                  />
                ))}
              </ScrollView>

              <View style={styles.heroDotsContainer} pointerEvents="none">
                {productImages.map((_, dotIdx) => (
                  <View
                    key={dotIdx}
                    style={[
                      styles.heroDot,
                      dotIdx === activeHeroImgIndex && styles.heroDotActive,
                    ]}
                  />
                ))}
              </View>
            </>
          ) : (
            <Image
              source={{ uri: productImages[0] }}
              style={styles.heroImage}
              resizeMode="cover"
            />
          )}

          {/* Discount Badge */}
          {product.discount ? (
            <View style={styles.discountBadge}>
              <Text style={styles.discountBadgeText}>{product.discount}</Text>
            </View>
          ) : null}
        </View>

        {/* THUMBNAIL SELECTOR ROW (IF MULTIPLE IMAGES) */}
        {productImages.length > 1 && (
          <View style={styles.thumbnailRowContainer}>
            <ScrollView
              ref={thumbnailScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbnailScrollContent}
            >
              {productImages.map((imgUri, index) => {
                const isActive = index === activeHeroImgIndex;
                return (
                  <TouchableOpacity
                    key={index}
                    activeOpacity={0.85}
                    onPress={() => handleSelectThumbnail(index)}
                    style={[
                      styles.thumbnailBox,
                      isActive && styles.thumbnailBoxActive,
                    ]}
                  >
                    <Image source={{ uri: imgUri }} style={styles.thumbnailImage} resizeMode="cover" />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* PRODUCT TITLE, PRICE & PACK SIZES */}
        <View style={styles.mainInfoCard}>
          <View style={styles.categoryRow}>
            <Text style={styles.categoryNameText}>{product.category.toUpperCase()}</Text>
            {liveReviewVal && liveReviewVal !== '0' ? (
              <View style={styles.ratingBadge}>
                <Ionicons name="star" size={12} color="#FBBF24" />
                <Text style={styles.ratingText}>
                  {liveReviewVal} {liveReviewNop && liveReviewNop !== '0' ? `(${liveReviewNop})` : ''}
                </Text>
              </View>
            ) : null}
          </View>

          <Text style={styles.productTitle}>{product.name}</Text>
          {currentPack.size ? (
            <Text style={styles.productSubtitle}>{currentPack.size}</Text>
          ) : null}

          {/* Pricing Row */}
          <View style={styles.priceRow}>
            <View style={styles.priceGroup}>
              <Text style={styles.currentPrice}>₹{currentPack.price}</Text>
              {currentPack.original > currentPack.price && (
                <Text style={styles.originalPrice}>₹{currentPack.original}</Text>
              )}
              {currentPack.original > currentPack.price && (
                <View style={styles.savedBadge}>
                  <Text style={styles.savedBadgeText}>
                    Save ₹{currentPack.original - currentPack.price}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* PACK SIZES SELECTOR (SHOWS EXACT REAL UNITS/VARIANTS FROM DB) */}
          {packSizes.length > 0 && (
            <View style={{ marginTop: 14 }}>
              <Text style={styles.sectionHeading}>
                {packSizes.length > 1 ? 'Select Unit / Pack Size' : 'Pack Size'}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.packSizeRow}
              >
                {packSizes.map((pack, idx) => {
                  const isSelected = selectedPackIndex === idx;

                  return (
                    <TouchableOpacity
                      key={pack.id || idx}
                      activeOpacity={0.8}
                      onPress={() => {
                        setSelectedPackIndex(idx);
                        setLocalQty(null);
                      }}
                      style={[
                        styles.packCard,
                        isSelected && styles.packCardSelected,
                      ]}
                    >
                      <Text style={[styles.packSizeText, isSelected && styles.packSizeTextSelected]}>
                        {pack.size}
                      </Text>
                      <View style={styles.packPriceRow}>
                        <Text style={[styles.packPriceText, isSelected && styles.packPriceTextSelected]}>
                          ₹{pack.price}
                        </Text>
                        {pack.original > pack.price && (
                          <Text style={styles.packOriginalPriceText}>
                            ₹{pack.original}
                          </Text>
                        )}
                      </View>
                      {isSelected && (
                        <View style={styles.packCheckCircle}>
                          <Ionicons name="checkmark" size={10} color="#FFFFFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}
        </View>


        {/* PRODUCT HIGHLIGHT - Only display when real data exists */}
        {parsedHighlights && parsedHighlights.length > 0 ? (
          <View style={styles.detailsCard}>
            <Text style={styles.sectionHeading}>Highlight</Text>
            {parsedHighlights.map((item: any, idx: number) => (
              <React.Fragment key={`hl_${idx}`}>
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specValue}>{item.value}</Text>
                </View>
                {idx < parsedHighlights.length - 1 && <View style={styles.specDivider} />}
              </React.Fragment>
            ))}
          </View>
        ) : null}

        {/* PRODUCT INFORMATION - Only display when real data exists */}
        {parsedInformation && parsedInformation.length > 0 ? (
          <View style={styles.detailsCard}>
            <Text style={styles.sectionHeading}>Information</Text>
            {parsedInformation.map((item: any, idx: number) => (
              <React.Fragment key={`info_${idx}`}>
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>{item.label}</Text>
                  <Text style={styles.specValue}>{item.value}</Text>
                </View>
                {idx < parsedInformation.length - 1 && <View style={styles.specDivider} />}
              </React.Fragment>
            ))}
          </View>
        ) : null}

        {/* 🔥 BEST SELLING ITEMS CAROUSEL */}
        <BestSellingProducts
          currentProductId={product.id}
          containerStyle={styles.bestSellingSection}
        />
      </Animated.ScrollView>

      {/* BOTTOM FIXED ACTION BAR */}
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 8 }]}>
        <View style={styles.bottomPriceGroup}>
          <Text style={styles.bottomPriceLabel}>Total Price</Text>
          <Text style={styles.bottomPriceVal}>
            ₹{currentQty > 0 ? currentPack.price * currentQty : currentPack.price}
          </Text>
        </View>

        {currentQty === 0 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            delayPressIn={0}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            onPress={handleAddToCart}
            style={styles.bottomAddBtn}
          >
            <Text style={styles.bottomAddBtnText}>ADD</Text>
            <Ionicons name="add" size={16} color="#065F46" />
          </TouchableOpacity>
        ) : (
          <View style={styles.bottomCounterContainer}>
            <TouchableOpacity
              activeOpacity={0.65}
              delayPressIn={0}
              hitSlop={{ top: 12, bottom: 12, left: 10, right: 4 }}
              onPress={handleDecrement}
              style={styles.bottomCounterBtn}
            >
              <Ionicons name="remove" size={16} color="#FFFFFF" />
            </TouchableOpacity>

            <Text style={styles.bottomCounterText}>{currentQty}</Text>

            <TouchableOpacity
              activeOpacity={0.65}
              delayPressIn={0}
              hitSlop={{ top: 12, bottom: 12, left: 4, right: 10 }}
              onPress={handleIncrement}
              style={styles.bottomCounterBtn}
            >
              <Ionicons name="add" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* FLOATING CART BAR: Exactly same as Home / Search screen */}
      <FloatingCartBar bottomOffset={insets.bottom + 84} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topNavBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
  },
  navCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  navTitleText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginHorizontal: 8,
    textAlign: 'center',
  },
  navRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  scrollContent: {
    paddingTop: 0,
  },
  heroImageContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_WIDTH * 0.85,
    backgroundColor: '#FFFFFF',
    position: 'relative',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  discountBadge: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  heroDotsContainer: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    zIndex: 5,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  heroDotActive: {
    width: 14,
    backgroundColor: '#FFFFFF',
  },
  thumbnailRowContainer: {
    paddingTop: 12,
    paddingHorizontal: 16,
  },
  thumbnailScrollContent: {
    gap: 10,
  },
  thumbnailBox: {
    width: 54,
    height: 54,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  thumbnailBoxActive: {
    borderColor: '#065F46',
    borderWidth: 2.5,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  mainInfoCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 14,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  categoryNameText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 0.6,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    gap: 3,
  },
  ratingText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#92400E',
  },
  productTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    lineHeight: 26,
    letterSpacing: -0.3,
  },
  productSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 3,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 14,
  },
  priceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currentPrice: {
    fontSize: 22,
    fontWeight: '900',
    color: '#0F172A',
  },
  originalPrice: {
    fontSize: 14,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  savedBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  savedBadgeText: {
    color: '#166534',
    fontSize: 11,
    fontWeight: '800',
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#1E293B',
    marginBottom: 10,
  },
  packSizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  packCard: {
    minWidth: 108,
    backgroundColor: '#F8FAFC',
    borderRadius: 11,
    paddingVertical: 9,
    paddingHorizontal: 15,
    alignItems: 'flex-start',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    position: 'relative',
    marginRight: 12,
  },
  packCardSelected: {
    backgroundColor: '#ECFDF5',
    borderColor: '#065F46',
  },
  packSizeText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  packSizeTextSelected: {
    color: '#065F46',
    fontWeight: '800',
  },
  packPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  packPriceText: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
  },
  packPriceTextSelected: {
    color: '#065F46',
  },
  packOriginalPriceText: {
    fontSize: 12,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    fontWeight: '600',
  },
  packCheckCircle: {
    position: 'absolute',
    top: -5,
    right: -5,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  specRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  specLabel: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
    flex: 1,
  },
  specValue: {
    fontSize: 12.5,
    color: '#1E293B',
    fontWeight: '700',
    flex: 1.5,
    textAlign: 'right',
  },
  specDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 4,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 8,
  },
  bottomPriceGroup: {
    justifyContent: 'center',
  },
  bottomPriceLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  bottomPriceVal: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  bottomAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#065F46',
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
  },
  bottomAddBtnText: {
    color: '#065F46',
    fontSize: 15,
    fontWeight: '800',
  },
  bottomCounterContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 14,
  },
  bottomCounterBtn: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomCounterText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
  },
  bestSellingSection: {
    marginTop: 16,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#E2E8F0',
    paddingTop: 16,
    paddingBottom: 16,
  },
});
