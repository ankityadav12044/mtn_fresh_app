import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  StatusBar,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useCart } from '@/context/CartContext';
import { useWishlist, WishlistItem } from '@/context/WishlistContext';
import { IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function WishlistScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addToCart } = useCart();
  const { wishlistItems, removeFromWishlist, totalWishlistCount } = useWishlist();

  const items = Object.values(wishlistItems);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content', true);
      if (IS_FRUIT_MANDI && Platform.OS === 'android') {
        const statusBarApi = StatusBar as unknown as {
          setBackgroundColor?: (color: string, animated?: boolean) => void;
          setTranslucent?: (translucent: boolean) => void;
        };
        statusBarApi.setBackgroundColor?.('transparent', true);
        statusBarApi.setTranslucent?.(true);
      }
    }, [])
  );

  const handleRemove = (id: string) => {
    removeFromWishlist(id);
  };

  const handleMoveToCart = (item: WishlistItem) => {
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      originalPrice: item.originalPrice,
      image: item.image,
      weight: item.weight,
    });
    removeFromWishlist(item.id);
  };

  return (
    <View style={[styles.container, { paddingTop: IS_FRUIT_MANDI ? 0 : insets.top }]}>
      <StatusBar
        barStyle="dark-content"
        {...({ translucent: true, backgroundColor: 'transparent' } as object)}
      />
      {/* Header */}
      <View style={[styles.header, IS_FRUIT_MANDI && { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/(tabs)');
              }
            }}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>
          <Ionicons name="heart" size={24} color="#EF4444" />
          <Text style={styles.headerTitle}>My Wishlist</Text>
        </View>
        <Text style={styles.headerSubtitle}>
          {totalWishlistCount} {totalWishlistCount === 1 ? 'saved item' : 'saved items'}
        </Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.emptyContainer}>
          <MaterialCommunityIcons name="heart-broken-outline" size={68} color="#CBD5E1" />
          <Text style={styles.emptyTitle}>Your Wishlist is Empty</Text>
          <Text style={styles.emptySubtitle}>
            Explore fresh fruits, veggies & daily essentials and tap the heart icon on any product to save it here.
          </Text>
          <TouchableOpacity
            activeOpacity={0.85}
            style={styles.exploreBtn}
            onPress={() => router.push('/(tabs)')}
          >
            <Text style={styles.exploreBtnText}>Explore Products</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 145 }]}
        >
          {items.map((item) => (
            <View key={item.id} style={styles.itemCard}>
              {IS_FRUIT_MANDI ? (
                <TouchableOpacity
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={`View ${item.name} details`}
                  onPress={() =>
                    router.push({
                      pathname: '/product-details',
                      params: {
                        id: item.id,
                        name: item.name,
                        price: String(item.price),
                        originalPrice: String(item.originalPrice || item.price),
                        discount: item.discount || '',
                        image: item.image,
                        weight: item.weight || '',
                      },
                    })
                  }
                >
                  <Image source={{ uri: item.image }} style={styles.itemImg} resizeMode="cover" />
                </TouchableOpacity>
              ) : (
                <Image source={{ uri: item.image }} style={styles.itemImg} resizeMode="cover" />
              )}

              <View style={styles.itemDetails}>
                <View style={styles.itemTopRow}>
                  <Text style={styles.itemName} numberOfLines={1}>
                    {item.name}
                  </Text>
                  <TouchableOpacity
                    onPress={() => handleRemove(item.id)}
                    style={styles.deleteBtn}
                  >
                    <Ionicons name="trash-outline" size={18} color="#EF4444" />
                  </TouchableOpacity>
                </View>

                {item.weight ? <Text style={styles.itemWeight}>{item.weight}</Text> : null}

                <View style={styles.bottomRow}>
                  <View style={styles.priceContainer}>
                    <Text style={styles.itemPrice}>₹{item.price}</Text>
                    {item.originalPrice && item.originalPrice > item.price ? (
                      <Text style={styles.itemOriginalPrice}>₹{item.originalPrice}</Text>
                    ) : null}
                    {item.discount ? (
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountText}>{item.discount}</Text>
                      </View>
                    ) : null}
                  </View>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.moveToCartBtn}
                    onPress={() => handleMoveToCart(item)}
                  >
                    <Ionicons name="cart-outline" size={13} color="#FFFFFF" />
                    <Text style={styles.moveToCartText}>Move to Cart</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 2,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#6B7280',
    marginTop: 2,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    gap: 12,
  },
  itemImg: {
    width: 80,
    height: 80,
    borderRadius: 12,
  },
  itemDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  itemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginRight: 6,
  },
  deleteBtn: {
    padding: 4,
  },
  itemWeight: {
    fontSize: 11,
    color: '#9CA3AF',
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
    gap: 6,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '800',
    color: '#111827',
  },
  itemOriginalPrice: {
    fontSize: 11,
    color: '#9CA3AF',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 4,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  discountText: {
    color: '#2563EB',
    fontSize: 9,
    fontWeight: '800',
  },
  moveToCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 7,
    gap: 4,
  },
  moveToCartText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    marginBottom: 18,
  },
  exploreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 22,
    gap: 8,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
