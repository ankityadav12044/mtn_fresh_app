import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Animated,
  Easing,
  PanResponder,
  Dimensions,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { FlashSaleSettings, resolveMediaUrl } from "@/services/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");
const CARD_GAP = 10;
const GLIDE_SPEED_PX_PER_SEC = 30;
const USE_NATIVE_DRIVER = Platform.OS !== "web";

export interface FruitMandiSaleItem {
  id: string;
  name: string;
  price: number;
  mrp: number;
  discountPercentage: number;
  image: string;
  unit: string;
}

/**
 * Normalize FlashSaleSettings deal_items into strongly typed FruitMandiSaleItem[]
 */
export function mapFlashSaleDealItems(
  settings: FlashSaleSettings | null,
): FruitMandiSaleItem[] {
  if (!settings?.deal_items || !Array.isArray(settings.deal_items)) return [];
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
      : "https://images.unsplash.com/photo-1553279768-865429fa0078?w=260&auto=format&fit=crop&q=80";

    return {
      id: it.id || `custom-deal-${idx}`,
      name: it.name || "Special Farm Fresh Deal",
      price: itemPrice,
      mrp: itemMrp,
      discountPercentage: itemDiscount,
      image: itemImage,
      unit: it.unit || "1 unit",
    };
  });
}

interface FlashSaleDealCardProps {
  item: FruitMandiSaleItem;
  cardWidth: number;
  qty: number;
  marginRight?: number;
  onAddToCart: (
    item: FruitMandiSaleItem,
    mrp: number,
    validWeight?: string,
  ) => void;
  onRemoveFromCart: (id: string) => void;
  onPressItem: (
    item: FruitMandiSaleItem,
    mrp: number,
    discountVal: number,
  ) => void;
}

/**
 * Shared square-rounded Flash Sale deal card used in both the home marquee and the See All screen.
 */
export const FlashSaleDealCard: React.FC<FlashSaleDealCardProps> = ({
  item,
  cardWidth,
  qty,
  marginRight = 0,
  onAddToCart,
  onRemoveFromCart,
  onPressItem,
}) => {
  const imageBoxSize = Math.round(cardWidth - 14);

  const calculatedMrp =
    item.mrp && item.mrp > item.price
      ? item.mrp
      : Math.round(item.price * 1.35);
  const discountVal =
    item.discountPercentage ||
    (calculatedMrp > item.price
      ? Math.round(((calculatedMrp - item.price) / calculatedMrp) * 100)
      : 0);
  const cleanedUnit =
    item.unit && !/^0(\s|$)/.test(item.unit.trim()) ? item.unit.trim() : "";

  return (
    <View
      style={[
        styles.cardOuterShadow,
        {
          width: cardWidth,
          marginRight,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.94}
        onPress={() => onPressItem(item, calculatedMrp, discountVal)}
        style={styles.cardInnerArch}
      >
        <LinearGradient
          colors={["#F3EAEE", "#FAF6F2", "#FFFFFF"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={[
            styles.imageStage,
            { paddingTop: Math.max(6, Math.round(cardWidth * 0.045)) },
          ]}
        >
          <View
            style={[
              styles.imagePedestal,
              {
                width: imageBoxSize,
                height: imageBoxSize,
                borderRadius: 10,
              },
            ]}
          >
            <Image
              source={{ uri: item.image }}
              style={styles.productImage}
              resizeMode="cover"
              fadeDuration={0}
            />
          </View>

          {discountVal > 0 ? (
            <View style={styles.discountTagPill}>
              <Text style={styles.discountTagText}>{discountVal}% OFF</Text>
            </View>
          ) : null}
        </LinearGradient>

        <View style={styles.detailsBody}>
          <Text numberOfLines={1} ellipsizeMode="tail" style={styles.productName}>
            {item.name}
          </Text>

          <View style={styles.priceDividerRow}>
            <View style={styles.goldLine} />
            <View style={styles.darkPricePill}>
              <Text style={styles.pricePillCurrent}>₹{item.price}</Text>
              {calculatedMrp > item.price ? (
                <Text style={styles.pricePillMrp}>₹{calculatedMrp}</Text>
              ) : null}
            </View>
            <View style={styles.goldLine} />
          </View>

          {cleanedUnit ? (
            <Text numberOfLines={1} style={styles.unitSubtitle}>
              {cleanedUnit}
            </Text>
          ) : null}
        </View>
      </TouchableOpacity>

      <View style={styles.ctaFooter}>
        {qty === 0 ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() =>
              onAddToCart(item, calculatedMrp, cleanedUnit || "1 unit")
            }
            style={styles.addToCartBtn}
          >
            <Ionicons name="cart-outline" size={13} color="#FFFFFF" />
            <Text style={styles.addToCartBtnText}>Add to Cart</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.qtyStepper}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => onRemoveFromCart(item.id)}
              style={styles.qtyStepperBtn}
            >
              <Ionicons name="remove" size={14} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.qtyStepperValue}>{qty}</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() =>
                onAddToCart(item, calculatedMrp, cleanedUnit || "1 unit")
              }
              style={styles.qtyStepperBtn}
            >
              <Ionicons name="add" size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

interface FruitMandiFlashSaleProps {
  saleItems: FruitMandiSaleItem[];
  settings: FlashSaleSettings | null;
  showTimer: boolean;
  timeLeft: { hours: string; minutes: string; seconds: string };
  getItemQuantity: (id: string) => number;
  onAddToCart: (
    item: FruitMandiSaleItem,
    mrp: number,
    validWeight?: string,
  ) => void;
  onRemoveFromCart: (id: string) => void;
  onPressItem: (
    item: FruitMandiSaleItem,
    mrp: number,
    discountVal: number,
  ) => void;
  onSeeAll?: () => void;
}

export const FruitMandiFlashSale: React.FC<FruitMandiFlashSaleProps> = ({
  saleItems,
  settings,
  showTimer,
  timeLeft,
  getItemQuantity,
  onAddToCart,
  onRemoveFromCart,
  onPressItem,
  onSeeAll,
}) => {
  const isSingle = saleItems.length === 1;
  const cardWidth = isSingle
    ? Math.min(188, SCREEN_WIDTH - 80)
    : Math.min(144, Math.floor((SCREEN_WIDTH - 64) / 2.35));
  const stepWidth = cardWidth + CARD_GAP;

  const bgStart = settings?.bg_color_start || "#FAF5EF";
  const bgEnd = settings?.bg_color_end || "#F3E8DC";
  const badgeTitle = settings?.badge_text?.trim() || "TOP DEALS";

  // Repeat baseSet if needed so 3x track always exceeds viewport width for seamless looping
  const { baseSet, baseWidth, trackItems } = useMemo(() => {
    if (!saleItems || saleItems.length === 0) {
      return {
        baseSet: [] as FruitMandiSaleItem[],
        baseWidth: 0,
        trackItems: [] as FruitMandiSaleItem[],
      };
    }
    if (saleItems.length === 1) {
      return {
        baseSet: saleItems,
        baseWidth: stepWidth,
        trackItems: saleItems,
      };
    }
    const singleWidth = saleItems.length * stepWidth;
    const minNeededRepeats = Math.max(1, Math.ceil(SCREEN_WIDTH / singleWidth));
    const expanded: FruitMandiSaleItem[] = [];
    for (let r = 0; r < minNeededRepeats; r++) {
      expanded.push(...saleItems);
    }
    const w = expanded.length * stepWidth;
    return {
      baseSet: expanded,
      baseWidth: w,
      trackItems: [...expanded, ...expanded, ...expanded],
    };
  }, [saleItems, stepWidth]);

  const saleKey = useMemo(
    () => baseSet.map((it) => it.id).join("|"),
    [baseSet],
  );

  const translateX = useRef(new Animated.Value(0)).current;
  const currentXRef = useRef(0);
  const dragStartXRef = useRef(0);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const isDraggingRef = useRef(false);
  const baseWidthRef = useRef(baseWidth);
  baseWidthRef.current = baseWidth;

  useEffect(() => {
    const id = translateX.addListener(({ value }) => {
      currentXRef.current = value;
    });
    return () => {
      translateX.removeListener(id);
    };
  }, [translateX]);

  const normalizeOffset = useCallback((rawVal: number, w: number) => {
    if (w <= 0) return 0;
    let v = rawVal;
    while (v > -w) v -= w;
    while (v <= -2 * w) v += w;
    return v;
  }, []);

  const stopMarquee = useCallback(() => {
    if (activeAnimRef.current) {
      activeAnimRef.current.stop();
      activeAnimRef.current = null;
    }
  }, []);

  const runLoopCycle = useCallback(
    (fromVal: number, w: number) => {
      if (w <= 0 || isSingle || isDraggingRef.current) return;

      const normalized = normalizeOffset(fromVal, w);
      translateX.setValue(normalized);
      currentXRef.current = normalized;

      const target = -2 * w;
      const remainingPx = Math.max(1, normalized - target);
      const firstDuration = Math.max(
        120,
        Math.round((remainingPx / GLIDE_SPEED_PX_PER_SEC) * 1000),
      );
      const fullDuration = Math.max(
        1000,
        Math.round((w / GLIDE_SPEED_PX_PER_SEC) * 1000),
      );

      const loopAnim = Animated.loop(
        Animated.sequence([
          Animated.timing(translateX, {
            toValue: -w,
            duration: 0,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
          Animated.timing(translateX, {
            toValue: target,
            duration: fullDuration,
            easing: Easing.linear,
            useNativeDriver: USE_NATIVE_DRIVER,
          }),
        ]),
      );

      const headAnim = Animated.timing(translateX, {
        toValue: target,
        duration: firstDuration,
        easing: Easing.linear,
        useNativeDriver: USE_NATIVE_DRIVER,
      });

      activeAnimRef.current = headAnim;
      headAnim.start(({ finished }) => {
        if (!finished || isDraggingRef.current) return;
        translateX.setValue(-w);
        currentXRef.current = -w;
        activeAnimRef.current = loopAnim;
        loopAnim.start();
      });
    },
    [isSingle, normalizeOffset, translateX],
  );

  useEffect(() => {
    stopMarquee();
    if (isSingle || baseWidth <= 0) {
      translateX.setValue(0);
      currentXRef.current = 0;
      return;
    }

    runLoopCycle(-baseWidth, baseWidth);

    return () => {
      stopMarquee();
    };
  }, [isSingle, baseWidth, saleKey, runLoopCycle, stopMarquee, translateX]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) => {
          if (isSingle || baseWidthRef.current <= 0) return false;
          return (
            Math.abs(gesture.dx) > 10 &&
            Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.4
          );
        },
        onPanResponderGrant: () => {
          isDraggingRef.current = true;
          stopMarquee();
          const w = baseWidthRef.current;
          const clamped = normalizeOffset(currentXRef.current, w);
          translateX.setValue(clamped);
          dragStartXRef.current = clamped;
        },
        onPanResponderMove: (_, gesture) => {
          const w = baseWidthRef.current;
          if (w <= 0) return;
          const next = Math.max(
            -3 * w + SCREEN_WIDTH,
            Math.min(0, dragStartXRef.current + gesture.dx),
          );
          translateX.setValue(next);
        },
        onPanResponderRelease: () => {
          isDraggingRef.current = false;
          const w = baseWidthRef.current;
          runLoopCycle(currentXRef.current, w);
        },
        onPanResponderTerminate: () => {
          isDraggingRef.current = false;
          const w = baseWidthRef.current;
          runLoopCycle(currentXRef.current, w);
        },
      }),
    [isSingle, normalizeOffset, runLoopCycle, stopMarquee, translateX],
  );

  return (
    <View style={styles.sectionOuter}>
      <LinearGradient
        colors={[bgStart, bgEnd]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.sectionContainer}
      >
        {/* Top Row: Badge Title (Left) + Optional Timer + See All Button (Right) */}
        <View style={styles.headerRow}>
          <View style={styles.topDealsBadge}>
            <Ionicons name="flash" size={12} color="#D97706" />
            <Text numberOfLines={1} style={styles.topDealsText}>
              {badgeTitle}
            </Text>
          </View>

          <View style={styles.headerRightGroup}>
            {showTimer ? (
              <View style={styles.timerPill}>
                <Ionicons name="time-outline" size={11} color="#B45309" />
                <Text style={styles.timerText}>
                  {timeLeft.hours}:{timeLeft.minutes}:{timeLeft.seconds}
                </Text>
              </View>
            ) : null}

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onSeeAll}
              style={styles.seeAllBtn}
            >
              <Text style={styles.seeAllText}>See All</Text>
              <Ionicons name="chevron-forward" size={13} color="#065F46" />
            </TouchableOpacity>
          </View>
        </View>

        {isSingle ? (
          <View style={styles.singleCardWrap}>
            <FlashSaleDealCard
              item={saleItems[0]}
              cardWidth={cardWidth}
              qty={getItemQuantity(saleItems[0].id)}
              onAddToCart={onAddToCart}
              onRemoveFromCart={onRemoveFromCart}
              onPressItem={onPressItem}
            />
          </View>
        ) : (
          <View style={styles.marqueeClipWindow} {...panResponder.panHandlers}>
            <Animated.View
              style={[
                styles.marqueeTrack,
                {
                  width: trackItems.length * stepWidth + 12,
                  transform: [{ translateX }],
                },
              ]}
            >
              {trackItems.map((item, idx) => (
                <FlashSaleDealCard
                  key={`fm-fs-${idx}-${item.id}`}
                  item={item}
                  cardWidth={cardWidth}
                  qty={getItemQuantity(item.id)}
                  marginRight={CARD_GAP}
                  onAddToCart={onAddToCart}
                  onRemoveFromCart={onRemoveFromCart}
                  onPressItem={onPressItem}
                />
              ))}
            </Animated.View>
          </View>
        )}
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  sectionOuter: {
    width: "100%",
    paddingHorizontal: 12,
    marginTop: 8,
    marginBottom: 4,
  },
  sectionContainer: {
    borderRadius: 18,
    paddingTop: 12,
    paddingBottom: 24,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    overflow: "hidden",
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    marginBottom: 11,
  },
  topDealsBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    maxWidth: "62%",
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  topDealsText: {
    flexShrink: 1,
    fontSize: 11.5,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: 0.5,
  },
  headerRightGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3.5,
    backgroundColor: "#FEF3C7",
    borderWidth: 1,
    borderColor: "#FDE68A",
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 999,
  },
  timerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#92400E",
  },
  seeAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(6, 95, 70, 0.16)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  seeAllText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#065F46",
  },
  singleCardWrap: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  marqueeClipWindow: {
    width: "100%",
    overflow: "hidden",
    paddingVertical: 2,
  },
  marqueeTrack: {
    flexDirection: "row",
    alignItems: "stretch",
    paddingLeft: 12,
  },
  cardOuterShadow: {
    position: "relative",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(180, 130, 82, 0.22)",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
    justifyContent: "space-between",
  },
  cardInnerArch: {
    overflow: "hidden",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    backgroundColor: "#FFFFFF",
  },
  imageStage: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 5,
    position: "relative",
  },
  imagePedestal: {
    backgroundColor: "#FFFFFF",
    padding: 1.5,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.95)",
    overflow: "hidden",
    shadowColor: "#8C5A2B",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  productImage: {
    width: "100%",
    height: "100%",
    borderRadius: 8,
  },
  discountTagPill: {
    position: "absolute",
    bottom: 7,
    left: 9,
    backgroundColor: "#DC2626",
    paddingHorizontal: 5.5,
    paddingVertical: 2,
    borderRadius: 5,
  },
  discountTagText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "900",
    letterSpacing: 0.2,
  },
  detailsBody: {
    paddingHorizontal: 8,
    paddingTop: 2,
    paddingBottom: 2,
    alignItems: "center",
  },
  productName: {
    width: "100%",
    fontSize: 13.5,
    fontWeight: "800",
    color: "#8C5A2B",
    textAlign: "center",
    lineHeight: 17,
  },
  priceDividerRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    marginTop: 3,
  },
  goldLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#C99E6E",
  },
  darkPricePill: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
    backgroundColor: "#111827",
    paddingHorizontal: 9,
    paddingVertical: 2.5,
    borderRadius: 999,
    marginHorizontal: 5,
  },
  pricePillCurrent: {
    fontSize: 12,
    fontWeight: "900",
    color: "#FFFFFF",
  },
  pricePillMrp: {
    fontSize: 10.5,
    fontWeight: "700",
    color: "#E5E7EB",
    textDecorationLine: "line-through",
  },
  unitSubtitle: {
    marginTop: 3,
    fontSize: 10,
    fontWeight: "600",
    color: "#64748B",
    textAlign: "center",
  },
  ctaFooter: {
    paddingHorizontal: 8,
    paddingTop: 4,
    paddingBottom: 8,
  },
  addToCartBtn: {
    height: 31,
    backgroundColor: "#065F46",
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  addToCartBtnText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  qtyStepper: {
    height: 31,
    backgroundColor: "#065F46",
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 5,
  },
  qtyStepperBtn: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyStepperValue: {
    fontSize: 12.5,
    fontWeight: "900",
    color: "#FFFFFF",
  },
});
