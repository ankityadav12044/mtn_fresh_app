import React, { useRef, useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Animated,
  TouchableWithoutFeedback,
  Easing,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useVariantModal } from '@/context/VariantModalContext';
import { useCart } from '@/context/CartContext';
import { ProductVariant } from '@/constants/products';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export const VariantSelectorModal: React.FC = () => {
  const insets = useSafeAreaInsets();
  const { isVisible, product, variants, closeVariantModal } = useVariantModal();
  const { items, updateItemQuantity } = useCart();

  const [rendered, setRendered] = useState(false);
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Optimistic 0ms local quantities state to eliminate tap lag
  const [localQtys, setLocalQtys] = useState<{ [cartId: string]: number }>({});
  const pendingUpdatesRef = useRef<{ [cartId: string]: { item: any; qty: number } }>({});
  const syncTimeoutMapRef = useRef<{ [cartId: string]: any }>({});

  const getVariantCartId = (variant: ProductVariant) => {
    return variant.id === 'base' ? product?.id || '' : `${product?.id || ''}_v${variant.id}`;
  };

  // Sync initial quantities ONLY once when modal opens or product changes
  useEffect(() => {
    if (isVisible && product) {
      const initial: { [cartId: string]: number } = {};
      variants.forEach((v) => {
        const cartId = getVariantCartId(v);
        initial[cartId] = items[cartId]?.quantity || 0;
      });
      setLocalQtys(initial);
    } else if (!isVisible) {
      // Flush pending updates when closed
      Object.keys(pendingUpdatesRef.current).forEach((cartId) => {
        const update = pendingUpdatesRef.current[cartId];
        if (update) {
          updateItemQuantity(update.item, update.qty);
        }
      });
      pendingUpdatesRef.current = {};
      setLocalQtys({});
    }
  }, [isVisible, product?.id]);

  const handleClose = () => {
    // Flush any pending updates immediately before closing
    Object.keys(pendingUpdatesRef.current).forEach((cartId) => {
      const update = pendingUpdatesRef.current[cartId];
      if (update) {
        updateItemQuantity(update.item, update.qty);
      }
    });
    pendingUpdatesRef.current = {};
    closeVariantModal();
  };

  useEffect(() => {
    if (isVisible) {
      setRendered(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 150,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    } else if (rendered) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 120,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: SCREEN_HEIGHT,
          duration: 150,
          easing: Easing.in(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setRendered(false);
      });
    }
  }, [isVisible]);

  // Handle hardware back button on Android
  useEffect(() => {
    if (!isVisible) return;
    const backSub = BackHandler.addEventListener('hardwareBackPress', () => {
      handleClose();
      return true;
    });
    return () => backSub.remove();
  }, [isVisible]);

  if (!rendered && !isVisible) return null;
  if (!product) return null;

  const getVariantQuantity = (variant: ProductVariant) => {
    const cartId = getVariantCartId(variant);
    if (localQtys[cartId] !== undefined) {
      return localQtys[cartId];
    }
    return items[cartId]?.quantity || 0;
  };

  const totalModalQty = variants.reduce((sum, v) => sum + getVariantQuantity(v), 0);

  const handleAddVariant = (variant: ProductVariant) => {
    const cartId = getVariantCartId(variant);
    const currentQty =
      localQtys[cartId] !== undefined
        ? localQtys[cartId]
        : items[cartId]?.quantity || 0;
    const nextQty = currentQty + 1;

    // 1. Instant 0ms visual UI update
    setLocalQtys((prev) => ({ ...prev, [cartId]: nextQty }));

    const itemPayload = {
      id: cartId,
      name: product.name,
      price: variant.price,
      originalPrice: variant.originalPrice || variant.price,
      image: variant.image || product.image,
      weight: variant.size,
      category: product.categoryName || 'Grocery',
    };
    pendingUpdatesRef.current[cartId] = { item: itemPayload, qty: nextQty };

    // 2. Debounced context update to eliminate frame stutter during rapid clicks
    if (syncTimeoutMapRef.current[cartId]) {
      clearTimeout(syncTimeoutMapRef.current[cartId]);
    }
    syncTimeoutMapRef.current[cartId] = setTimeout(() => {
      updateItemQuantity(itemPayload, nextQty);
      delete pendingUpdatesRef.current[cartId];
    }, 350);
  };

  const handleRemoveVariant = (variant: ProductVariant) => {
    const cartId = getVariantCartId(variant);
    const currentQty =
      localQtys[cartId] !== undefined
        ? localQtys[cartId]
        : items[cartId]?.quantity || 0;
    const nextQty = Math.max(0, currentQty - 1);

    // 1. Instant 0ms visual UI update
    setLocalQtys((prev) => ({ ...prev, [cartId]: nextQty }));

    const itemPayload = {
      id: cartId,
      name: product.name,
      price: variant.price,
      originalPrice: variant.originalPrice || variant.price,
      image: variant.image || product.image,
      weight: variant.size,
      category: product.categoryName || 'Grocery',
    };
    pendingUpdatesRef.current[cartId] = { item: itemPayload, qty: nextQty };

    // 2. Debounced context update
    if (syncTimeoutMapRef.current[cartId]) {
      clearTimeout(syncTimeoutMapRef.current[cartId]);
    }
    syncTimeoutMapRef.current[cartId] = setTimeout(() => {
      updateItemQuantity(itemPayload, nextQty);
      delete pendingUpdatesRef.current[cartId];
    }, 350);
  };

  const hasMoreThan4Variants = variants.length > 4;

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.modalRoot,
        { zIndex: 99999, elevation: 99999 },
      ]}
      pointerEvents={isVisible ? 'auto' : 'none'}
    >
      {/* Dimmed Backdrop */}
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
      </TouchableWithoutFeedback>

      {/* Bottom Sheet Slide Container */}
      <Animated.View
        style={[
          styles.sheetContainer,
          {
            transform: [{ translateY: slideAnim }],
            paddingBottom: Math.max(insets.bottom, 12),
          },
        ]}
      >
        {/* Top Drag Handle Indicator */}
        <View style={styles.dragHandleContainer}>
          <View style={styles.dragHandle} />
        </View>

        {/* FIXED HEADER: Product Thumbnail, Name, Subtitle, & Close (NEVER SCROLLS) */}
        <View style={styles.sheetHeader}>
          <View style={styles.headerLeft}>
            <Image
              source={{ uri: product.image }}
              style={styles.headerThumbnail}
              resizeMode="contain"
            />
            <View style={styles.headerTitleCol}>
              <Text style={styles.productTitle} numberOfLines={1}>
                {product.name}
              </Text>
              <Text style={styles.productSubtitle}>
                Select pack size • {variants.length} option{variants.length > 1 ? 's' : ''}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            onPress={handleClose}
            style={styles.closeBtn}
          >
            <Ionicons name="close" size={20} color="#475569" />
          </TouchableOpacity>
        </View>

        <View style={styles.divider} />

        {/* SCROLLABLE VARIANT LIST (Only scrolls if > 4 variants) */}
        <ScrollView
          style={[
            styles.scrollList,
            hasMoreThan4Variants && { maxHeight: 265 },
          ]}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={hasMoreThan4Variants}
          bounces={hasMoreThan4Variants}
          scrollEnabled={hasMoreThan4Variants}
          keyboardShouldPersistTaps="always"
        >
          {variants.map((v, index) => {
            const qty = getVariantQuantity(v);
            const hasDiscount = v.originalPrice > v.price;
            const discountPct = hasDiscount
              ? Math.round(((v.originalPrice - v.price) / v.originalPrice) * 100)
              : 0;
            const isSelected = qty > 0;

            return (
              <View
                key={`variant_${v.id}_${index}`}
                style={[
                  styles.variantRow,
                  isSelected && styles.variantRowSelected,
                ]}
              >
                {/* Left Column: Size & Badges */}
                <View style={styles.variantLeftCol}>
                  <View style={styles.sizeTitleRow}>
                    <Text
                      style={[
                        styles.variantSizeTitle,
                        isSelected && styles.variantSizeTitleSelected,
                      ]}
                      numberOfLines={1}
                    >
                      {v.size}
                    </Text>

                    {v.badge ? (
                      <View style={styles.badgePill}>
                        <Text style={styles.badgePillText}>{v.badge}</Text>
                      </View>
                    ) : discountPct >= 5 ? (
                      <View style={styles.discountPill}>
                        <Text style={styles.discountPillText}>{discountPct}% OFF</Text>
                      </View>
                    ) : null}
                  </View>

                  {v.quantity && v.unit && `${v.quantity} ${v.unit}` !== v.size ? (
                    <Text style={styles.variantUnitSubtitle} numberOfLines={1}>
                      {v.quantity} {v.unit}
                    </Text>
                  ) : null}
                </View>

                {/* Right Column: Pricing & Standard Action Button */}
                <View style={styles.variantRightCol}>
                  <View style={styles.priceColumn}>
                    <Text style={styles.priceText}>₹{v.price}</Text>
                    {hasDiscount ? (
                      <Text style={styles.originalPriceText}>₹{v.originalPrice}</Text>
                    ) : null}
                  </View>

                  {/* Standard ADD Button / Counter (0ms instant tap response) */}
                  {qty === 0 ? (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      delayPressIn={0}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      onPress={() => handleAddVariant(v)}
                      style={styles.addButton}
                    >
                      <Text style={styles.addButtonText}>ADD</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.counterContainer}>
                      <TouchableOpacity
                        activeOpacity={0.6}
                        delayPressIn={0}
                        hitSlop={{ top: 12, bottom: 12, left: 10, right: 6 }}
                        onPress={() => handleRemoveVariant(v)}
                        style={styles.counterBtn}
                      >
                        <Ionicons name="remove" size={12} color="#FFFFFF" />
                      </TouchableOpacity>

                      <Text style={styles.counterText}>{qty}</Text>

                      <TouchableOpacity
                        activeOpacity={0.6}
                        delayPressIn={0}
                        hitSlop={{ top: 12, bottom: 12, left: 6, right: 10 }}
                        onPress={() => handleAddVariant(v)}
                        style={styles.counterBtn}
                      >
                        <Ionicons name="add" size={12} color="#FFFFFF" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Footer Bar: Quick Confirmation & Done Button (Fixed at Bottom) */}
        {totalModalQty > 0 && (
          <View style={styles.footerBar}>
            <View style={styles.footerTextCol}>
              <Text style={styles.footerCountText}>
                {totalModalQty} pack{totalModalQty > 1 ? 's' : ''} in cart
              </Text>
              <Text style={styles.footerSubText}>Ready for checkout</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleClose}
              style={styles.doneBtn}
            >
              <Text style={styles.doneBtnText}>Done</Text>
              <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
  },
  sheetContainer: {
    width: '100%',
    maxHeight: SCREEN_HEIGHT * 0.8,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 20,
  },
  dragHandleContainer: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
    backgroundColor: '#FFFFFF',
  },
  dragHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  headerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginRight: 10,
  },
  headerThumbnail: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerTitleCol: {
    flex: 1,
  },
  productTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 20,
  },
  productSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    width: '100%',
  },
  scrollList: {
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 12,
  },
  variantRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.2,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  variantRowSelected: {
    borderColor: '#065F46',
    backgroundColor: '#F0FDF4',
  },
  variantLeftCol: {
    flex: 1,
    marginRight: 12,
  },
  sizeTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  variantSizeTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  variantSizeTitleSelected: {
    color: '#065F46',
  },
  variantUnitSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  badgePill: {
    backgroundColor: '#EFF6FF',
    borderWidth: 0.8,
    borderColor: '#BFDBFE',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  badgePillText: {
    color: '#1D4ED8',
    fontSize: 9.5,
    fontWeight: '800',
  },
  discountPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 0.8,
    borderColor: '#86EFAC',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  discountPillText: {
    color: '#15803D',
    fontSize: 9.5,
    fontWeight: '800',
  },
  variantRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  priceColumn: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    minWidth: 48,
  },
  priceText: {
    fontSize: 14.5,
    fontWeight: '900',
    color: '#0F172A',
  },
  originalPriceText: {
    fontSize: 10.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    marginTop: 1,
  },
  addButton: {
    width: 68,
    height: 31,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.2,
    borderColor: '#065F46',
    borderRadius: 7,
  },
  addButtonText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  counterContainer: {
    width: 68,
    height: 31,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#065F46',
    borderRadius: 7,
    paddingHorizontal: 6,
  },
  counterBtn: {
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
    minWidth: 14,
    textAlign: 'center',
  },
  footerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  footerTextCol: {
    justifyContent: 'center',
  },
  footerCountText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  footerSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 8,
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
});
