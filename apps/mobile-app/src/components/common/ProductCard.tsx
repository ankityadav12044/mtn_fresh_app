import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Animated,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { useWishlist } from '@/context/WishlistContext';
import { useVariantModal } from '@/context/VariantModalContext';
import { AppProduct, getProductImages } from '@/constants/products';
import { fetchProductVariants, isProductHavingVariants } from '@/services/api';
import { IS_FRUIT_MANDI } from '@/constants/branding';

interface ProductCardProps {
  product: AppProduct;
  variant?: 'home' | 'category' | 'grid3';
}

const ProductCardComponent: React.FC<ProductCardProps> = ({
  product,
  variant = 'home',
}) => {
  const router = useRouter();
  const { openVariantModal } = useVariantModal();
  const { updateItemQuantity, getItemQuantity, getProductTotalQuantity } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const hasVariants = isProductHavingVariants(product);

  const variantCount =
    product.variantCount ||
    (product.variants && product.variants.length > 1 ? product.variants.length : 2);

  const totalVariantQty = hasVariants ? getProductTotalQuantity(product.id) : 0;
  const cartQty = getItemQuantity(product.id);
  const [localQty, setLocalQty] = useState<number | null>(null);
  const userActionTimeRef = useRef<number>(0);
  const syncTimeoutRef = useRef<any>(null);

  // Optimistic Wishlist state for 0ms instant UI reaction
  const contextWishlisted = isInWishlist(product.id);
  const [localWishlisted, setLocalWishlisted] = useState<boolean | null>(null);
  const wishlistActionTimeRef = useRef<number>(0);
  const scaleHeartAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Only accept external cartQty if 400ms have elapsed since user's last click
    const now = Date.now();
    if (now - userActionTimeRef.current > 400) {
      setLocalQty(cartQty);
    }
  }, [cartQty]);

  useEffect(() => {
    // Only accept external wishlist state if 400ms have elapsed since user's last click
    const now = Date.now();
    if (now - wishlistActionTimeRef.current > 400) {
      setLocalWishlisted(contextWishlisted);
    }
  }, [contextWishlisted]);

  // Silently warm up the variants cache in background when card mounts
  useEffect(() => {
    if (hasVariants) {
      fetchProductVariants(product.id, product);
    }
  }, [product.id, hasVariants]);

  // Clean up any pending debounced sync timer on unmount
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  const qty = localQty !== null ? localQty : cartQty;
  const wishlisted = localWishlisted !== null ? localWishlisted : contextWishlisted;

  const isHomeVariant = variant === 'home';
  const isGrid3 = variant === 'grid3';
  const productImages = getProductImages(product);

  const handleCardPress = () => {
    router.push({
      pathname: '/product-details',
      params: {
        id: product.id,
        name: product.name,
        price: String(product.price),
        originalPrice: String(product.originalPrice),
        discount: product.discount,
        image: product.image,
        images: JSON.stringify(productImages),
        weight: product.weight,
        category: product.categoryName || 'Daily Grocery',
        highlight: typeof product.highlight === 'string' ? product.highlight : JSON.stringify(product.highlight || ''),
        information: typeof product.information === 'string' ? product.information : JSON.stringify(product.information || ''),
      },
    });
  };

  const handleWishlistToggle = (e: any) => {
    e?.stopPropagation?.();
    wishlistActionTimeRef.current = Date.now();
    const nextWishlisted = !wishlisted;
    setLocalWishlisted(nextWishlisted);

    // Instant micro spring bounce (runs on native GPU thread)
    scaleHeartAnim.setValue(0.82);
    Animated.spring(scaleHeartAnim, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: true,
    }).start();

    // Sync with global context & backend in background without UI lag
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

  // High-performance debounced sync: updates local UI in 0ms and batches global cart sync
  const syncCartDebounced = (targetQty: number) => {
    if (syncTimeoutRef.current) {
      clearTimeout(syncTimeoutRef.current);
    }
    syncTimeoutRef.current = setTimeout(() => {
      updateItemQuantity(
        {
          id: product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          weight: product.weight,
          category: product.categoryName || 'Grocery',
        },
        targetQty
      );
    }, 140);
  };

  const handleAdd = (e?: any) => {
    e?.stopPropagation?.();
    userActionTimeRef.current = Date.now();
    const currentVal = localQty !== null ? localQty : cartQty;
    const nextQty = currentVal + 1;
    setLocalQty(nextQty);
    syncCartDebounced(nextQty);
  };

  const handleRemove = (e?: any) => {
    e?.stopPropagation?.();
    userActionTimeRef.current = Date.now();
    const currentVal = localQty !== null ? localQty : cartQty;
    const nextQty = Math.max(0, currentVal - 1);
    setLocalQty(nextQty);
    syncCartDebounced(nextQty);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      delayPressIn={0}
      onPress={handleCardPress}
      style={[
        styles.cardContainer,
        isGrid3
          ? styles.grid3Card
          : isHomeVariant
          ? styles.homeCard
          : [styles.categoryCard, IS_FRUIT_MANDI && styles.categoryCardFruitMandi],
      ]}
    >
      {/* Top-Left Discount Tag */}
      {product.discount ? (
        <View style={[styles.discountBadge, isGrid3 && styles.grid3DiscountBadge]}>
          <Text style={[styles.discountText, isGrid3 && styles.grid3DiscountText]}>{product.discount}</Text>
        </View>
      ) : null}

      {/* Top-Right Wishlist Button */}
      <TouchableOpacity
        activeOpacity={0.7}
        delayPressIn={0}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        onPress={handleWishlistToggle}
        style={[styles.wishlistBtn, isGrid3 && styles.grid3WishlistBtn]}
      >
        <Animated.View style={{ transform: [{ scale: scaleHeartAnim }] }}>
          <Ionicons
            name={wishlisted ? 'heart' : 'heart-outline'}
            size={isGrid3 ? 14 : 16}
            color={wishlisted ? '#EF4444' : '#64748B'}
          />
        </Animated.View>
      </TouchableOpacity>

      {/* Product Image Container */}
      <View
        style={[
          styles.imageWrapper,
          isGrid3 ? styles.grid3ImageWrapper : isHomeVariant ? styles.homeImageWrapper : styles.categoryImageWrapper,
        ]}
      >
        <Image
          source={{ uri: product.image || productImages[0] }}
          style={styles.productImg}
          resizeMode="cover"
          fadeDuration={0}
        />
      </View>

      {/* Product Info Section */}
      <View
        style={[
          styles.infoContainer,
          isGrid3 && styles.grid3InfoContainer,
          IS_FRUIT_MANDI && !isHomeVariant && !isGrid3 && styles.categoryInfoFruitMandi,
        ]}
      >
        <Text style={[styles.productName, isGrid3 && styles.grid3ProductName]} numberOfLines={2}>
          {product.name}
        </Text>

        <Text style={[styles.productWeight, isGrid3 && styles.grid3ProductWeight]}>{product.weight}</Text>

        {isGrid3 ? (
          /* Side-by-Side Layout for 3-Column Grid Cards: Price/MRP on Left, ADD button on Right */
          <View style={styles.grid3PriceActionRow}>
            <View style={styles.grid3PriceColumn}>
              <Text style={styles.grid3PriceText}>₹{product.price}</Text>
              {product.originalPrice > product.price ? (
                <Text style={styles.grid3OriginalPriceText}>₹{product.originalPrice}</Text>
              ) : null}
            </View>

            {hasVariants ? (
              totalVariantQty === 0 ? (
                <View onStartShouldSetResponder={() => true}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    delayPressIn={0}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      openVariantModal(product);
                    }}
                    style={styles.grid3AddButton}
                  >
                    <Text style={styles.grid3AddButtonText}>ADD +</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View onStartShouldSetResponder={() => true}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    delayPressIn={0}
                    hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      openVariantModal(product);
                    }}
                    style={styles.grid3CounterContainer}
                  >
                    <Ionicons name="remove" size={11} color="#FFFFFF" />
                    <Text style={styles.grid3CounterText}>{totalVariantQty}</Text>
                    <Ionicons name="add" size={11} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )
            ) : qty === 0 ? (
              <View onStartShouldSetResponder={() => true}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  delayPressIn={0}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  onPress={handleAdd}
                  style={styles.grid3AddButton}
                >
                  <Text style={styles.grid3AddButtonText}>ADD</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View
                style={styles.grid3CounterContainer}
                onStartShouldSetResponder={() => true}
              >
                <TouchableOpacity
                  onPress={handleRemove}
                  style={styles.grid3CounterBtn}
                  activeOpacity={0.65}
                  delayPressIn={0}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 2 }}
                >
                  <Ionicons name="remove" size={11} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={styles.grid3CounterText}>{qty}</Text>

                <TouchableOpacity
                  onPress={handleAdd}
                  style={styles.grid3CounterBtn}
                  activeOpacity={0.65}
                  delayPressIn={0}
                  hitSlop={{ top: 6, bottom: 6, left: 2, right: 6 }}
                >
                  <Ionicons name="add" size={11} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          /* Standard Row Layout for Home / Category Cards */
          <View style={styles.priceActionRow}>
            <View style={styles.priceColumn}>
              <Text style={styles.priceText}>₹{product.price}</Text>
              {product.originalPrice > product.price ? (
                <Text style={styles.originalPriceText}>₹{product.originalPrice}</Text>
              ) : null}
            </View>

            {/* Add / Quantity Counter */}
            {hasVariants ? (
              totalVariantQty === 0 ? (
                <View onStartShouldSetResponder={() => true}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    delayPressIn={0}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      openVariantModal(product);
                    }}
                    style={styles.addButton}
                  >
                    <Text style={styles.addButtonText}>ADD +</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View onStartShouldSetResponder={() => true}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    delayPressIn={0}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    onPress={(e) => {
                      e?.stopPropagation?.();
                      openVariantModal(product);
                    }}
                    style={styles.counterContainer}
                  >
                    <Ionicons name="remove" size={12} color="#FFFFFF" />
                    <Text style={styles.counterText}>{totalVariantQty}</Text>
                    <Ionicons name="add" size={12} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )
            ) : qty === 0 ? (
              <View onStartShouldSetResponder={() => true}>
                <TouchableOpacity
                  activeOpacity={0.7}
                  delayPressIn={0}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  onPress={handleAdd}
                  style={styles.addButton}
                >
                  <Text style={styles.addButtonText}>ADD</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View
                style={styles.counterContainer}
                onStartShouldSetResponder={() => true}
              >
                <TouchableOpacity
                  onPress={handleRemove}
                  style={styles.counterBtn}
                  activeOpacity={0.65}
                  delayPressIn={0}
                  hitSlop={{ top: 12, bottom: 12, left: 10, right: 4 }}
                >
                  <Ionicons name="remove" size={12} color="#FFFFFF" />
                </TouchableOpacity>

                <Text style={styles.counterText}>{qty}</Text>

                <TouchableOpacity
                  onPress={handleAdd}
                  style={styles.counterBtn}
                  activeOpacity={0.65}
                  delayPressIn={0}
                  hitSlop={{ top: 12, bottom: 12, left: 4, right: 10 }}
                >
                  <Ionicons name="add" size={12} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

export const ProductCard = React.memo(ProductCardComponent);

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 0,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  homeCard: {
    width: 154,
    height: 264,
  },
  categoryCard: {
    width: '48%',
    marginBottom: 10,
  },
  categoryCardFruitMandi: {
    width: '48.8%',
    marginBottom: 9,
  },
  categoryInfoFruitMandi: {
    paddingHorizontal: 8,
  },
  discountBadge: {
    position: 'absolute',
    top: 7,
    left: 7,
    zIndex: 2,
    backgroundColor: '#2563EB',
    paddingHorizontal: 6.5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  discountText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  wishlistBtn: {
    position: 'absolute',
    top: 7,
    right: 7,
    zIndex: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    aspectRatio: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  homeImageWrapper: {
    aspectRatio: 1,
  },
  categoryImageWrapper: {
    aspectRatio: 1,
  },
  productImg: {
    width: '100%',
    height: '100%',
    aspectRatio: 1,
  },
  infoContainer: {
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 12,
    flex: 1,
    justifyContent: 'space-between',
  },
  productName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 16,
    height: 32,
  },
  productWeight: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 6,
  },
  priceActionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  priceColumn: {
    justifyContent: 'center',
  },
  priceText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  originalPriceText: {
    fontSize: 10.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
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
  // 3-Column Grid Specialized Styles
  grid3Card: {
    width: '100%',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    marginBottom: 0,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  grid3ImageWrapper: {
    aspectRatio: 1,
    borderTopLeftRadius: 11,
    borderTopRightRadius: 11,
  },
  grid3DiscountBadge: {
    top: 5,
    left: 5,
    paddingHorizontal: 4.5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  grid3DiscountText: {
    fontSize: 8,
    fontWeight: '900',
  },
  grid3WishlistBtn: {
    top: 5,
    right: 5,
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  grid3InfoContainer: {
    paddingHorizontal: 6,
    paddingTop: 6,
    paddingBottom: 8,
    flex: 1,
    justifyContent: 'space-between',
  },
  grid3ProductName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 14,
    height: 28,
  },
  grid3ProductWeight: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 1,
    marginBottom: 3,
  },
  grid3PriceActionRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    width: '100%',
    marginTop: 3,
  },
  grid3PriceColumn: {
    justifyContent: 'flex-end',
    flex: 1,
    marginRight: 4,
  },
  grid3PriceText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#111827',
    lineHeight: 15,
  },
  grid3OriginalPriceText: {
    fontSize: 9.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
    lineHeight: 12,
  },
  grid3AddButton: {
    width: 48,
    height: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.1,
    borderColor: '#065F46',
    borderRadius: 6,
  },
  grid3AddButtonText: {
    color: '#065F46',
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  grid3CounterContainer: {
    width: 52,
    height: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#065F46',
    borderRadius: 6,
    paddingHorizontal: 3,
  },
  grid3CounterBtn: {
    padding: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid3CounterText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800',
    minWidth: 12,
    textAlign: 'center',
  },
});

