import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Animated,
  Easing,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchFlashSaleSettings, FlashSaleSettings, resolveMediaUrl } from '@/services/api';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { useCart } from '@/context/CartContext';
import { FruitMandiFlashSale } from '@/components/home/FruitMandiFlashSale';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@mtn_flash_sale_settings_mobile';

// Pre-computed Bézier circular interpolations along the "C" track (0=Reserve, 1=Top, 2=Left, 3=Bottom, 4=Docked)
const createSlotInterpolation = (anim: Animated.Value) => {
  const translateX = anim.interpolate({
    inputRange: [0, 0.5, 1, 1.4, 1.7, 2, 2.4, 2.7, 3, 3.5, 4],
    outputRange: [64, 56, 48, 22, 8, 0, 8, 22, 48, 62, 74],
  });

  const translateY = anim.interpolate({
    inputRange: [0, 0.5, 1, 1.4, 1.7, 2, 2.4, 2.7, 3, 3.5, 4],
    outputRange: [-18, -7, 4, 18, 38, 61, 84, 104, 118, 88, 56],
  });

  const scale = anim.interpolate({
    inputRange: [0, 0.5, 1, 2, 3, 3.5, 4],
    outputRange: [0.8, 0.9, 1.0, 1.0, 1.0, 1.25, 1.5],
  });

  const opacity = anim.interpolate({
    inputRange: [0, 0.4, 1, 2, 3, 3.75, 4],
    outputRange: [0, 0.6, 1.0, 1.0, 1.0, 0.8, 0],
  });

  return { translateX, translateY, scale, opacity };
};

export const FlashSaleSection: React.FC = () => {
  const router = useRouter();
  const { addToCart, removeFromCart, getItemQuantity } = useCart();

  // 1. Dynamic Admin Settings state (supports AsyncStorage cache + API sync)
  const [settings, setSettings] = useState<FlashSaleSettings | null>(null);

  const syncSettingsFromApi = useCallback(async () => {
    const data = await fetchFlashSaleSettings();
    if (data) {
      setSettings(data);
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(data)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    // Load from cache first for 0ms initial render
    AsyncStorage.getItem(STORAGE_KEY).then((cached) => {
      if (isMounted && cached) {
        try {
          setSettings(JSON.parse(cached));
        } catch {}
      }
    });

    // Sync from backend API
    syncSettingsFromApi();

    return () => {
      isMounted = false;
    };
  }, [syncSettingsFromApi]);

  useFocusEffect(
    useCallback(() => {
      if (IS_FRUIT_MANDI) {
        syncSettingsFromApi();
      }
    }, [syncSettingsFromApi])
  );

  // 2. ONLY display products explicitly configured by Admin in Flash Sale settings
  const saleItems = useMemo(() => {
    if (
      settings?.deal_items &&
      Array.isArray(settings.deal_items) &&
      settings.deal_items.length > 0
    ) {
      return settings.deal_items.map((it, idx) => {
        const itemPrice = Number(it.price) || 0;
        const itemMrp = Number(it.mrp) || Math.round(itemPrice * 1.35);
        const itemDiscount =
          it.discountPercentage ||
          (itemMrp > itemPrice
            ? Math.round(((itemMrp - itemPrice) / itemMrp) * 100)
            : 35);
        const itemImage = it.image
          ? resolveMediaUrl(it.image)
          : 'https://images.unsplash.com/photo-1553279768-865429fa0078?w=260&auto=format&fit=crop&q=80';

        return {
          id: it.id || `custom-deal-${idx}`,
          name: it.name || 'Special Farm Fresh Deal',
          price: itemPrice,
          mrp: itemMrp,
          discountPercentage: itemDiscount,
          image: itemImage,
          unit: it.unit || '1 unit',
        };
      });
    }
    return [];
  }, [settings]);

  // 3. Persistent 4-Slot Cyclic "C"-Curve Architecture (100% Zero Snap-Back, Zero Blink)
  const [currentIdx, setCurrentIdx] = useState(0);
  const currentIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);

  // Dual-Buffer state for zero-jerk seamless cross-fade inside Main Image Box
  const [displayImage, setDisplayImage] = useState<string>('');
  const [prevImage, setPrevImage] = useState<string>('');
  const crossFadeAnim = useRef(new Animated.Value(1)).current;
  const textFadeAnim = useRef(new Animated.Value(1)).current;

  // Active product is determined by currentIdx / activeProduct
  const [activeProduct, setActiveProduct] = useState<any>(null);

  // 4 Persistent Cyclic Slots for the C-track:
  // Slot positions: 0 = Reserve, 1 = Top, 2 = Left, 3 = Bottom, 4 = Docked (Merged in Main)
  const slotAnims = useRef([
    new Animated.Value(1), // Slot 0: Top
    new Animated.Value(2), // Slot 1: Left
    new Animated.Value(3), // Slot 2: Bottom
    new Animated.Value(0), // Slot 3: Reserve
  ]).current;

  // Dynamic role mapping of the 4 slots
  const rolesRef = useRef({
    top: 0,
    left: 1,
    bottom: 2,
    reserve: 3,
  });

  // Persistent images assigned to each slot
  const [slotImages, setSlotImages] = useState<[string, string, string, string]>(['', '', '', '']);

  // Precomputed interpolations for each slot (never recomputed on render)
  const slotInterpolations = useMemo(() => {
    return slotAnims.map((anim) => createSlotInterpolation(anim));
  }, [slotAnims]);

  // Initialize slots when saleItems load
  useEffect(() => {
    if (IS_FRUIT_MANDI) return;
    if (saleItems && saleItems.length > 0) {
      const len = saleItems.length;
      if (!displayImage) {
        setDisplayImage(saleItems[0].image);
        setActiveProduct(saleItems[0]);

        setSlotImages([
          saleItems[(0 + 3) % len].image, // Slot 0 (Top)
          saleItems[(0 + 2) % len].image, // Slot 1 (Left)
          saleItems[(0 + 1) % len].image, // Slot 2 (Bottom)
          saleItems[(0 + 4) % len].image, // Slot 3 (Reserve)
        ]);

        slotAnims[0].setValue(1); // Top
        slotAnims[1].setValue(2); // Left
        slotAnims[2].setValue(3); // Bottom
        slotAnims[3].setValue(0); // Reserve

        rolesRef.current = {
          top: 0,
          left: 1,
          bottom: 2,
          reserve: 3,
        };
      }
    }
  }, [saleItems, displayImage, slotAnims]);

  // Infinite Cyclic Carousel Animation Loop (ZERO BLINK, ZERO JERK)
  useEffect(() => {
    if (IS_FRUIT_MANDI || !saleItems || saleItems.length <= 1) return;

    const interval = setInterval(() => {
      if (isAnimatingRef.current) return;
      isAnimatingRef.current = true;

      const len = saleItems.length;
      const nextIdx = (currentIndexRef.current + 1) % len;
      const currentItem = saleItems[currentIndexRef.current % len];
      const nextItem = saleItems[nextIdx];
      currentIndexRef.current = nextIdx;

      // 1. Prepare Main Box seamless cross-fade
      setPrevImage(currentItem.image);
      setDisplayImage(nextItem.image);
      crossFadeAnim.setValue(0);

      const { top, left, bottom, reserve } = rolesRef.current;

      // Watchdog timeout to prevent any deadlock
      const safetyTimeout = setTimeout(() => {
        isAnimatingRef.current = false;
        crossFadeAnim.setValue(1);
      }, 950);

      // Run synchronized hardware transitions:
      // - Main Box cross-fade dissolves old image out, blooms new image in (520ms)
      // - Text cross-fades in sync
      // - The 4 slots advance forward along C-track by +1:
      //   bottom moves 3 -> 4 (docks into Main Box, opacity -> 0)
      //   left moves 2 -> 3 (moves to Bottom)
      //   top moves 1 -> 2 (moves to Left)
      //   reserve moves 0 -> 1 (enters Top)
      Animated.parallel([
        Animated.sequence([
          Animated.timing(textFadeAnim, {
            toValue: 0.15,
            duration: 180,
            useNativeDriver: true,
          }),
          Animated.timing(textFadeAnim, {
            toValue: 1,
            duration: 260,
            useNativeDriver: true,
          }),
        ]),
        Animated.timing(crossFadeAnim, {
          toValue: 1,
          duration: 520,
          easing: Easing.bezier(0.25, 1, 0.4, 1),
          useNativeDriver: true,
        }),
        Animated.timing(slotAnims[bottom], {
          toValue: 4,
          duration: 640,
          easing: Easing.bezier(0.25, 1, 0.45, 1),
          useNativeDriver: true,
        }),
        Animated.timing(slotAnims[left], {
          toValue: 3,
          duration: 640,
          easing: Easing.bezier(0.25, 1, 0.45, 1),
          useNativeDriver: true,
        }),
        Animated.timing(slotAnims[top], {
          toValue: 2,
          duration: 640,
          easing: Easing.bezier(0.25, 1, 0.45, 1),
          useNativeDriver: true,
        }),
        Animated.timing(slotAnims[reserve], {
          toValue: 1,
          duration: 640,
          easing: Easing.bezier(0.25, 1, 0.45, 1),
          useNativeDriver: true,
        }),
      ]).start(() => {
        clearTimeout(safetyTimeout);
        crossFadeAnim.setValue(1);

        // The old bottom slot is now at 4 (opacity: 0, completely invisible!).
        // ONLY this invisible slot is reset to 0 and given the new upcoming image.
        // The other 3 visible slots (left, top, reserve) are UNTOUCHED so they NEVER blink or jump!
        slotAnims[bottom].setValue(0);
        const nextReserveImg = saleItems[(nextIdx + 4) % len].image;
        setSlotImages((prev) => {
          const arr: [string, string, string, string] = [...prev];
          arr[bottom] = nextReserveImg;
          return arr;
        });

        // Rotate role mapping for next cycle:
        rolesRef.current = {
          bottom: left,
          left: top,
          top: reserve,
          reserve: bottom,
        };

        setCurrentIdx(nextIdx);
        isAnimatingRef.current = false;
      });

      // Switch active text data smoothly right as textFade hits minimum
      setTimeout(() => {
        setActiveProduct(nextItem);
      }, 180);
    }, 3800);

    return () => clearInterval(interval);
  }, [saleItems, crossFadeAnim, textFadeAnim, slotAnims]);

  // 4. Configurable Countdown Timer (Counts down to admin set time or midnight)
  const [timeLeft, setTimeLeft] = useState({
    hours: '02',
    minutes: '45',
    seconds: '18',
  });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      let targetTime = new Date();

      if (settings?.timer_end_time) {
        const parsedTarget = new Date(settings.timer_end_time);
        if (!isNaN(parsedTarget.getTime())) {
          if (parsedTarget.getTime() <= now.getTime()) {
            setIsExpired(true);
            setTimeLeft({ hours: '00', minutes: '00', seconds: '00' });
            return;
          }
          targetTime = parsedTarget;
        } else {
          targetTime.setHours(23, 59, 59, 999);
        }
      } else {
        targetTime.setHours(23, 59, 59, 999);
      }

      const diff = targetTime.getTime() - now.getTime();
      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft({ hours: '00', minutes: '00', seconds: '00' });
        return;
      }

      setIsExpired(false);
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);

      setTimeLeft({
        hours: String(h).padStart(2, '0'),
        minutes: String(m).padStart(2, '0'),
        seconds: String(s).padStart(2, '0'),
      });
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [settings?.timer_end_time]);

  // Check if disabled by Admin
  if (
    settings &&
    (settings.is_enabled === 0 ||
      settings.is_enabled === false ||
      String(settings.is_enabled) === '0')
  ) {
    return null;
  }

  // If there are no flash sale items configured by admin, DO NOT display banner
  if (!saleItems || saleItems.length === 0) {
    return null;
  }

  // Auto-hide when countdown timer is enabled and time has expired
  const showTimer =
    settings?.timer_enabled !== 0 &&
    settings?.timer_enabled !== false &&
    String(settings?.timer_enabled) !== '0';

  if (showTimer && isExpired) {
    return null;
  }

  if (IS_FRUIT_MANDI) {
    return (
      <FruitMandiFlashSale
        saleItems={saleItems}
        settings={settings}
        showTimer={showTimer}
        timeLeft={timeLeft}
        getItemQuantity={getItemQuantity}
        onAddToCart={(item, mrp, validWeight) =>
          addToCart({
            id: item.id,
            name: item.name,
            price: item.price,
            originalPrice: mrp,
            image: item.image,
            weight: validWeight,
          })
        }
        onRemoveFromCart={removeFromCart}
        onPressItem={(item, mrp, discountVal) =>
          router.push({
            pathname: '/product-details',
            params: {
              id: item.id,
              name: item.name,
              price: String(item.price),
              originalPrice: String(mrp),
              discount: `${discountVal}% OFF`,
              image: item.image,
              weight: item.unit,
            },
          })
        }
        onSeeAll={() => router.push('/flash-sale-products' as any)}
      />
    );
  }

  const currentDisplayProduct = activeProduct || saleItems[0];
  if (!currentDisplayProduct) {
    return null;
  }

  const calculatedMrp =
    currentDisplayProduct.mrp && currentDisplayProduct.mrp > currentDisplayProduct.price
      ? currentDisplayProduct.mrp
      : Math.round(currentDisplayProduct.price * 1.35);

  const discountVal =
    currentDisplayProduct.discountPercentage ||
    Math.round(((calculatedMrp - currentDisplayProduct.price) / calculatedMrp) * 100);

  const handleClick = () => {
    if (!currentDisplayProduct) return;
    router.push({
      pathname: '/product-details',
      params: {
        id: currentDisplayProduct.id,
        name: currentDisplayProduct.name,
        price: String(currentDisplayProduct.price),
        originalPrice: String(calculatedMrp),
        discount: `${discountVal}% OFF`,
        image: currentDisplayProduct.image,
        weight: currentDisplayProduct.unit,
      },
    });
  };

  // Dynamic colors from Admin settings with fallback to MTN Fresh brand greens
  const bgStart = settings?.bg_color_start || '#065F46';
  const bgEnd = settings?.bg_color_end || '#047857';
  const badgeTitle = settings?.badge_text || 'SUPER DEALS';
  const titleColor = settings?.title_color || '#FFFFFF';
  const badgeTextColor = settings?.badge_text_color || titleColor;
  const mrpBg = settings?.mrp_bg_color || '#1E293B';
  const mrpColor = settings?.mrp_text_color || '#FFFFFF';
  const priceBg = settings?.price_bg_color || '#FBBF24';
  const priceColor = settings?.price_text_color || '#1E293B';
  const isRightSide = settings?.image_position === 'right';

  return (
    <View style={styles.outerWrapper}>
      <TouchableOpacity
        activeOpacity={0.92}
        onPress={handleClick}
        style={styles.cardContainer}
      >
        <LinearGradient
          colors={[bgStart, bgEnd]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.cardGradient, isRightSide && { flexDirection: 'row-reverse' }]}
        >
          {/* Ambient Glow Effects */}
          <View style={styles.glowTopRight} pointerEvents="none" />
          <View style={styles.glowBottomLeft} pointerEvents="none" />

          {/* ========================================================
              SHOWCASE STAGE: Hand-drawn "C"-Curve Architecture (Left or Right based on Admin Switch)
              1. "C" Track Arc with arrow pointing into Main Image
              2. Upcoming Image Bubbles along the C-Track
              3. [ Product Image ] Main Image central box
              ======================================================== */}
          <View
            style={[
              styles.heroImageStageWindow,
              isRightSide && { transform: [{ scaleX: -1 }] },
            ]}
          >
            {/* The "C" Curve Track Line (Loops around Main Image) */}
            <View style={styles.cTrackArc} pointerEvents="none">
              {/* Arrow pointing up-right into Main Image box */}
              <View style={styles.cTrackArrowWrap}>
                <Ionicons name="arrow-forward" size={13} color="#FBBF24" />
              </View>
            </View>

            {/* The 4 Persistent Cyclic "C"-Track Bubbles (100% Zero-Blink, Zero Snap-Back) */}
            {[0, 1, 2, 3].map((slotIdx) => {
              const imgUri = slotImages[slotIdx];
              const interps = slotInterpolations[slotIdx];

              if (!imgUri) return null;

              return (
                <Animated.View
                  key={`c-track-slot-${slotIdx}`}
                  style={[
                    styles.upcomingBubble,
                    {
                      opacity: interps.opacity,
                      transform: [
                        { translateX: interps.translateX },
                        { translateY: interps.translateY },
                        { scale: interps.scale },
                      ],
                    },
                  ]}
                >
                  <Image
                    source={{ uri: imgUri }}
                    style={[
                      styles.upcomingBubbleImg,
                      isRightSide && { transform: [{ scaleX: -1 }] },
                    ]}
                    resizeMode="contain"
                    fadeDuration={0}
                  />
                </Animated.View>
              );
            })}

            {/* Product Image — Main Image Box with Dual-Buffer Seamless Cross-Dissolve */}
            <View style={styles.mainImageBox}>
              {/* Outgoing Image (Dissolves out seamlessly without jerk) */}
              {prevImage ? (
                <Animated.View
                  style={[
                    styles.mainImageLayer,
                    {
                      opacity: crossFadeAnim.interpolate({
                        inputRange: [0, 0.55, 1],
                        outputRange: [1, 0.45, 0],
                      }),
                      transform: [
                        {
                          scale: crossFadeAnim.interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 0.94],
                          }),
                        },
                      ],
                    },
                  ]}
                  pointerEvents="none"
                >
                  <Image
                    source={{ uri: prevImage }}
                    style={[
                      styles.mainHeroImage,
                      isRightSide && { transform: [{ scaleX: -1 }] },
                    ]}
                    resizeMode="contain"
                    fadeDuration={0}
                  />
                </Animated.View>
              ) : null}

              {/* Incoming Image (Blooms and fades in smoothly) */}
              <Animated.View
                style={[
                  styles.mainImageLayer,
                  {
                    opacity: crossFadeAnim.interpolate({
                      inputRange: [0, 0.35, 1],
                      outputRange: [0, 0.65, 1],
                    }),
                    transform: [
                      {
                        scale: crossFadeAnim.interpolate({
                          inputRange: [0, 1],
                          outputRange: [0.93, 1],
                        }),
                      },
                    ],
                  },
                ]}
              >
                {displayImage ? (
                  <Image
                    source={{ uri: displayImage }}
                    style={[
                      styles.mainHeroImage,
                      isRightSide && { transform: [{ scaleX: -1 }] },
                    ]}
                    resizeMode="contain"
                    fadeDuration={0}
                  />
                ) : null}
              </Animated.View>
            </View>
          </View>

          {/* ========================================================
              DETAILS SECTION: Urgency Header, Product Title, Pricing & CTA
              ======================================================== */}
          <View
            style={[
              styles.rightSection,
              isRightSide
                ? { marginLeft: 0, marginRight: 6 }
                : { marginLeft: 6, marginRight: 0 },
            ]}
          >
            {/* 1. TOP HEADER: Title Badge ("SUPER DEALS") + Timer directly below it */}
            <View style={styles.topHeaderBlock}>
              <View style={[styles.titleBadge, { backgroundColor: settings?.badge_bg_color || 'rgba(0, 0, 0, 0.28)' }]}>
                <Ionicons name="flash" size={10} color="#FBBF24" style={{ marginRight: 2 }} />
                <Text style={[styles.titleBadgeText, { color: badgeTextColor }]}>
                  {badgeTitle}
                </Text>
              </View>

              {showTimer && (
                <View style={styles.timerWrap}>
                  <Ionicons name="time-outline" size={10} color="#FBBF24" style={{ marginRight: 3 }} />
                  <Text style={styles.timerText}>
                    {timeLeft.hours}h : {timeLeft.minutes}m : {timeLeft.seconds}s
                  </Text>
                </View>
              )}
            </View>

            {/* 2. PRODUCT NAME (Cross-fade animation on rotation) */}
            <View style={styles.titleContainer}>
              <Animated.Text
                numberOfLines={2}
                style={[
                  styles.productName,
                  { color: titleColor, opacity: textFadeAnim },
                ]}
              >
                {currentDisplayProduct.name || 'Special Farm Fresh Deal'}
              </Animated.Text>
            </View>

            {/* 3. PRICING SECTION: Selling Price on top, MRP directly below it, and Discount Tag */}
            <View style={styles.pricingSection}>
              {/* Bold Yellow Price Box (Selling Price) */}
              <Animated.View style={[styles.verticalPriceBox, { backgroundColor: priceBg, opacity: textFadeAnim }]}>
                <Text style={[styles.verticalPriceCurrency, { color: priceColor }]}>₹</Text>
                <Text style={[styles.verticalPriceVal, { color: priceColor }]}>
                  {currentDisplayProduct.price}
                </Text>
              </Animated.View>

              {/* Sub-row directly below Selling Price: MRP Pill + Discount Tag */}
              <View style={styles.mrpAndDiscountRow}>
                {/* Dark MRP Pill with Guaranteed Strikethrough Cut Line */}
                <Animated.View style={[styles.verticalMrpPill, { backgroundColor: mrpBg, opacity: textFadeAnim }]}>
                  <View style={styles.mrpTextWrapper}>
                    <Text style={[styles.verticalMrpText, { color: mrpColor }]}>
                      ₹{calculatedMrp}
                    </Text>
                    <View style={[styles.mrpCutLine, { backgroundColor: mrpColor }]} />
                  </View>
                </Animated.View>

                {/* Discount Tag */}
                <Animated.View style={[styles.discountTag, { opacity: textFadeAnim }]}>
                  <Text style={styles.discountTagText}>{discountVal}% OFF</Text>
                </Animated.View>
              </View>
            </View>

            {/* 4. ACTION ROW: Claim Deal CTA */}
            <View style={styles.ctaWrap}>
              <Text style={styles.ctaText}>Claim Deal</Text>
              <Ionicons name="arrow-forward" size={12} color="#FFFFFF" style={{ marginLeft: 4 }} />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};

export const MobileFlashSale = FlashSaleSection;

const styles = StyleSheet.create({
  outerWrapper: {
    width: '100%',
    paddingHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  cardContainer: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: 'rgba(251, 191, 36, 0.4)',
    overflow: 'hidden',
    shadowColor: '#003333',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 10,
    elevation: 5,
  },
  cardGradient: {
    position: 'relative',
    paddingHorizontal: 8,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 178,
  },
  glowTopRight: {
    position: 'absolute',
    right: -25,
    top: -25,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
  },
  glowBottomLeft: {
    position: 'absolute',
    left: -25,
    bottom: -25,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(45, 212, 191, 0.12)',
  },

  /* RIGHT SIDE: DETAILS & PRICING */
  rightSection: {
    flex: 1,
    minWidth: 0,
    marginLeft: 6,
    height: 154,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  topHeaderBlock: {
    alignItems: 'flex-start',
    gap: 3,
  },
  titleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  titleBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  timerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  timerText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FBBF24',
    letterSpacing: 0.2,
  },
  titleContainer: {
    justifyContent: 'center',
    marginVertical: 1,
  },
  productName: {
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 19,
    letterSpacing: -0.2,
  },
  pricingSection: {
    alignItems: 'flex-start',
    gap: 3,
    marginVertical: 1,
  },
  verticalPriceBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  verticalPriceCurrency: {
    fontSize: 11,
    fontWeight: '800',
  },
  verticalPriceVal: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  mrpAndDiscountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  verticalMrpPill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  mrpTextWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verticalMrpText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  mrpCutLine: {
    position: 'absolute',
    left: -2,
    right: -2,
    height: 1.8,
    borderRadius: 1,
    top: '50%',
    marginTop: -0.9,
  },
  discountTag: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.7)',
    paddingHorizontal: 5,
    paddingVertical: 2.5,
    borderRadius: 5,
  },
  discountTagText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#FCA5A5',
    textTransform: 'uppercase',
  },
  ctaWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  ctaText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },

  /* LEFT SIDE: HAND-DRAWN "C"-CURVE SHOWCASE STAGE */
  heroImageStageWindow: {
    width: 138,
    height: 154,
    overflow: 'visible',
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  mainImageBox: {
    position: 'absolute',
    right: 4,
    top: 41,
    width: 72,
    height: 72,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.20)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
    zIndex: 5,
    overflow: 'hidden',
  },
  mainImageLayer: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainHeroImage: {
    width: '90%',
    height: '90%',
  },
  cTrackArc: {
    position: 'absolute',
    left: 8,
    top: 16,
    width: 96,
    height: 122,
    borderTopLeftRadius: 61,
    borderBottomLeftRadius: 61,
    borderLeftWidth: 2,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderRightWidth: 0,
    borderColor: 'rgba(251, 191, 36, 0.5)',
    zIndex: 1,
  },
  cTrackArrowWrap: {
    position: 'absolute',
    bottom: -7,
    right: -6,
    transform: [{ rotate: '-15deg' }],
  },
  upcomingBubble: {
    position: 'absolute',
    left: 0,
    top: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#FBBF24',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
    overflow: 'hidden',
    zIndex: 4,
  },
  upcomingBubbleImg: {
    width: '90%',
    height: '90%',
  },
});
