import React, { useState, useCallback, useRef } from 'react';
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
  Alert,
  RefreshControl,
  Modal,
  ActivityIndicator,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useOrders, Order, OrderItem, isBasketOrderItem } from '@/context/OrdersContext';
import { useCart } from '@/context/CartContext';
import { fetchBasketByIdApi, MobileBasket } from '@/services/api';
import { OrderReceiptModal } from '@/components/orders/OrderReceiptModal';
import { IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

type FilterTab = 'all' | 'delivered' | 'active';

interface CustomReorderAlertData {
  type: 'already_in_cart' | 'success' | 'partial' | 'out_of_stock' | 'error';
  title: string;
  subtitle: string;
  orderNumber: string;
  notes?: string[];
  stats?: {
    addedCount?: number;
    alreadyInCartCount?: number;
    outOfStockCount?: number;
    priceChangedCount?: number;
  };
}

interface FruitMandiEmptyMeta {
  badge: string;
  title: string;
  subtitle: string;
  icon: 'package-variant-closed-check' | 'truck-delivery-outline' | 'basket-outline';
  iconBg: string;
  iconBorder: string;
  iconColor: string;
  badgeBg: string;
  badgeText: string;
}

const FRUIT_MANDI_EMPTY_META_BASE: Record<
  FilterTab,
  Omit<FruitMandiEmptyMeta, 'subtitle'>
> = {
  delivered: {
    badge: 'DELIVERED ORDERS',
    title: 'No Delivered Orders Yet',
    icon: 'package-variant-closed-check',
    iconBg: '#F0FDF4',
    iconBorder: '#DCFCE7',
    iconColor: '#34D399',
    badgeBg: '#ECFDF5',
    badgeText: '#10B981',
  },
  active: {
    badge: 'ACTIVE / LIVE ORDERS',
    title: 'No Active Orders Right Now',
    icon: 'truck-delivery-outline',
    iconBg: '#EFF6FF',
    iconBorder: '#DBEAFE',
    iconColor: '#60A5FA',
    badgeBg: '#EFF6FF',
    badgeText: '#3B82F6',
  },
  all: {
    badge: 'ORDER HISTORY',
    title: 'No Orders Found',
    icon: 'basket-outline',
    iconBg: '#F0FDF4',
    iconBorder: '#DCFCE7',
    iconColor: '#34D399',
    badgeBg: '#ECFDF5',
    badgeText: '#10B981',
  },
};

/** Build light-toned empty state copy and palette for each Fruit Mandi orders filter tab. */
function getFruitMandiEmptyMeta(
  activeFilter: FilterTab,
  totalOrders: number,
  activeCount: number
): FruitMandiEmptyMeta {
  const base = FRUIT_MANDI_EMPTY_META_BASE[activeFilter];
  const subtitles: Record<FilterTab, string> = {
    delivered:
      totalOrders > 0
        ? `Orders delivered to you will appear here. You currently have ${activeCount} active ${
            activeCount === 1 ? 'order' : 'orders'
          } in progress.`
        : 'Once your fresh fruits and groceries are delivered, they will appear right here.',
    active:
      totalOrders > 0
        ? 'All your orders have been completed. Switch to All Orders to view or reorder past items.'
        : 'Your live orders being packed or out for delivery will show up right here.',
    all: 'You have not placed any orders yet. Explore today’s fresh fruits & vegetables!',
  };

  return { ...base, subtitle: subtitles[activeFilter] };
}

export default function OrdersScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { orders, reorder, totalOrdersCount, refreshOrders, isLoading, cancelOrder } = useOrders();
  const { addToCart } = useCart();
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<Order | null>(null);
  const [reorderingOrderId, setReorderingOrderId] = useState<string | null>(null);

  // Custom Reorder Alert state & animations
  const [customAlertData, setCustomAlertData] = useState<CustomReorderAlertData | null>(null);
  const customAlertAnim = useRef(new Animated.Value(0)).current;

  const showCustomAlert = (data: CustomReorderAlertData) => {
    setCustomAlertData(data);
    customAlertAnim.setValue(0);
    Animated.spring(customAlertAnim, {
      toValue: 1,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  };

  const closeCustomAlert = (onComplete?: () => void) => {
    Animated.timing(customAlertAnim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(() => {
      setCustomAlertData(null);
      if (onComplete) onComplete();
    });
  };

  // Basket Combo Detail Modal state & smooth animations
  const [selectedBasket, setSelectedBasket] = useState<MobileBasket | null>(null);
  const [loadingBasketDetail, setLoadingBasketDetail] = useState(false);
  const [isBasketModalVisible, setIsBasketModalVisible] = useState(false);

  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const sheetTranslateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;

  const openBasketModal = (placeholderBasket: MobileBasket) => {
    setSelectedBasket(placeholderBasket);
    backdropOpacity.setValue(0);
    sheetTranslateY.setValue(SCREEN_HEIGHT);
    setIsBasketModalVisible(true);

    requestAnimationFrame(() => {
      Animated.parallel([
        Animated.timing(backdropOpacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(sheetTranslateY, {
          toValue: 0,
          duration: 260,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
    });
  };

  const closeBasketModal = () => {
    Animated.parallel([
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(sheetTranslateY, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsBasketModalVisible(false);
    });
  };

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
      refreshOrders();
    }, [refreshOrders])
  );

  const filteredOrders = orders.filter((order) => {
    if (activeFilter === 'delivered') return order.status === 'Delivered';
    if (activeFilter === 'active') return order.status !== 'Delivered';
    return true;
  });

  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>({});

  const toggleOrderExpanded = (orderId: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderId]: !prev[orderId],
    }));
  };

  const handleProductPress = async (item: any) => {
    if (!item) return;

    if (isBasketOrderItem(item)) {
      const cleanBasketId = String(item.id || '').replace(/^basket_?/i, '').split('_')[0];
      const placeholderBasket: MobileBasket = {
        id: cleanBasketId,
        name: item.name || 'My Basket Combo',
        occasion: 'Curated Combo Hamper',
        selling_price: Number(item.price) || 0,
        mrp: Number(item.originalPrice) || Number(item.price) || 0,
        weight: item.weight || 'Combo Pack',
        image: item.image || '',
        description: 'Handpicked fresh combo assortment packed directly from the farm.',
        items: [],
        status: 1,
        allow_customization: 0,
      };

      openBasketModal(placeholderBasket);
      setLoadingBasketDetail(true);

      try {
        const fullBasket = await fetchBasketByIdApi(cleanBasketId);
        if (fullBasket) {
          setSelectedBasket(fullBasket);
        }
      } catch (err) {
        console.warn('fetchBasketByIdApi error:', err);
      } finally {
        setLoadingBasketDetail(false);
      }
      return;
    }

    const rawId = String(item.id || 'v4');
    const cleanId = rawId.includes('_v')
      ? rawId.split('_v')[0]
      : rawId.includes('_')
      ? rawId.split('_')[0]
      : rawId;

    router.push({
      pathname: '/product-details',
      params: {
        id: cleanId,
        rawId: rawId,
        name: item.name || 'Product',
        price: String(item.price || 0),
        originalPrice: String(item.originalPrice || item.price || 0),
        discount:
          item.originalPrice && item.originalPrice > item.price
            ? `${Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% OFF`
            : '',
        image: item.image || '',
        weight: item.weight || '',
        category: item.category || 'Daily Grocery',
      },
    });
  };

  const handleReorderPress = async (order: Order) => {
    if (reorderingOrderId) return;
    setReorderingOrderId(order.id);

    try {
      const cleanOrderNum = String(order.orderNumber || '').replace(/^dbi-?/i, '');
      const result = await reorder(order.id);

      if (result.success) {
        if (result.allAlreadyInCart) {
          // OPTION 1: All items are already in cart!
          showCustomAlert({
            type: 'already_in_cart',
            title: 'Items Already in Your Cart!',
            subtitle: `All items from Order #${cleanOrderNum} are already in your cart. Quantities have been kept safe so you don't get double charged.`,
            orderNumber: cleanOrderNum,
            notes: [
              `✓ ${result.alreadyInCartCount} item(s) already in cart ready for checkout`,
              '✓ No double billing: Existing quantities preserved',
            ],
            stats: {
              addedCount: result.addedCount,
              alreadyInCartCount: result.alreadyInCartCount,
              outOfStockCount: result.outOfStockCount,
              priceChangedCount: result.priceChangedCount,
            },
          });
        } else if (result.alreadyInCartCount > 0) {
          // Some were in cart, some newly added
          const notes: string[] = [];
          if (result.addedCount > 0) notes.push(`✓ ${result.addedCount} item(s) newly added at today's live rates`);
          if (result.alreadyInCartCount > 0) notes.push(`✓ ${result.alreadyInCartCount} item(s) were already in cart (not duplicated)`);
          if (result.priceChangedCount > 0) notes.push(`• ${result.priceChangedCount} item price(s) updated to today's mandi rate`);
          if (result.outOfStockCount > 0) notes.push(`⚠ ${result.outOfStockCount} item(s) skipped as currently out of stock`);

          showCustomAlert({
            type: 'partial',
            title: 'Cart Updated!',
            subtitle: `${result.addedCount} item(s) added from Order #${cleanOrderNum}. Items already in cart were safely preserved.`,
            orderNumber: cleanOrderNum,
            notes,
            stats: {
              addedCount: result.addedCount,
              alreadyInCartCount: result.alreadyInCartCount,
              outOfStockCount: result.outOfStockCount,
              priceChangedCount: result.priceChangedCount,
            },
          });
        } else if (result.priceChangedCount > 0 || result.outOfStockCount > 0) {
          // Added with price updates or out-of-stock items
          const notes: string[] = [];
          if (result.addedCount > 0) notes.push(`✓ ${result.addedCount} item(s) added with today's live rates`);
          if (result.priceChangedCount > 0) notes.push(`• ${result.priceChangedCount} item price(s) updated to today's fresh mandi rate`);
          if (result.outOfStockCount > 0) notes.push(`⚠ ${result.outOfStockCount} item(s) skipped as currently out of stock`);

          showCustomAlert({
            type: 'partial',
            title: 'Added with Today\'s Rates!',
            subtitle: `Items from Order #${cleanOrderNum} added to your cart with today's fresh mandi prices.`,
            orderNumber: cleanOrderNum,
            notes,
            stats: {
              addedCount: result.addedCount,
              alreadyInCartCount: result.alreadyInCartCount,
              outOfStockCount: result.outOfStockCount,
              priceChangedCount: result.priceChangedCount,
            },
          });
        } else {
          // Fresh success with all items added cleanly
          showCustomAlert({
            type: 'success',
            title: 'Items Added to Cart!',
            subtitle: `All ${result.addedCount} item(s) from Order #${cleanOrderNum} have been added with today's fresh rates.`,
            orderNumber: cleanOrderNum,
            notes: [
              `✓ ${result.addedCount} item(s) fresh in your cart`,
              '✓ Direct checkout available',
            ],
            stats: {
              addedCount: result.addedCount,
              alreadyInCartCount: result.alreadyInCartCount,
              outOfStockCount: result.outOfStockCount,
              priceChangedCount: result.priceChangedCount,
            },
          });
        }
      } else {
        // Out of stock or error
        showCustomAlert({
          type: 'out_of_stock',
          title: 'Cannot Reorder',
          subtitle: result.message || 'The items from this order are currently out of stock in today\'s inventory.',
          orderNumber: cleanOrderNum,
        });
      }
    } catch (err) {
      console.warn('handleReorderPress error:', err);
      showCustomAlert({
        type: 'error',
        title: 'Reorder Notice',
        subtitle: 'Something went wrong while reordering items. Please try again.',
        orderNumber: order.orderNumber || '',
      });
    } finally {
      setReorderingOrderId(null);
    }
  };

  const handleOrderDetails = (order: Order) => {
    setSelectedReceiptOrder(order);
  };

  const activeOrdersCount = orders.filter((o) => o.status !== 'Delivered').length;
  const fmEmptyMeta = IS_FRUIT_MANDI
    ? getFruitMandiEmptyMeta(activeFilter, orders.length, activeOrdersCount)
    : null;

  return (
    <View style={[styles.container, { paddingTop: IS_FRUIT_MANDI ? 0 : insets.top }]}>
      <StatusBar
        barStyle="dark-content"
        {...({
          translucent: true,
          ...(IS_FRUIT_MANDI ? { backgroundColor: 'transparent' } : {}),
        } as object)}
      />

      {/* Header */}
      <View style={[styles.header, IS_FRUIT_MANDI && { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>
          <Ionicons name="receipt" size={23} color="#065F46" />
          <Text style={styles.headerTitle}>Orders & Reorder</Text>
        </View>
        <Text style={styles.headerSubtitle}>
          {totalOrdersCount} {totalOrdersCount === 1 ? 'past order' : 'past orders'}
        </Text>
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterStrip}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveFilter('all')}
          style={[styles.filterPill, activeFilter === 'all' && styles.filterPillActive]}
        >
          <Text style={[styles.filterPillText, activeFilter === 'all' && styles.filterPillTextActive]}>
            All Orders ({orders.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveFilter('delivered')}
          style={[styles.filterPill, activeFilter === 'delivered' && styles.filterPillActive]}
        >
          <Text style={[styles.filterPillText, activeFilter === 'delivered' && styles.filterPillTextActive]}>
            Delivered ({orders.filter((o) => o.status === 'Delivered').length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setActiveFilter('active')}
          style={[styles.filterPill, activeFilter === 'active' && styles.filterPillActive]}
        >
          <Text style={[styles.filterPillText, activeFilter === 'active' && styles.filterPillTextActive]}>
            Active / Live ({orders.filter((o) => o.status !== 'Delivered').length})
          </Text>
        </TouchableOpacity>
      </View>

      {filteredOrders.length === 0 ? (
        <ScrollView
          style={IS_FRUIT_MANDI ? styles.emptyScroll : undefined}
          contentContainerStyle={[
            styles.emptyContainer,
            IS_FRUIT_MANDI && styles.fmEmptyContainer,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshOrders}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
        >
          {IS_FRUIT_MANDI && fmEmptyMeta ? (
            <View style={styles.fmEmptyCard}>
              <View
                style={[
                  styles.fmEmptyIconCircle,
                  { backgroundColor: fmEmptyMeta.iconBg, borderColor: fmEmptyMeta.iconBorder },
                ]}
              >
                <MaterialCommunityIcons
                  name={fmEmptyMeta.icon}
                  size={40}
                  color={fmEmptyMeta.iconColor}
                />
              </View>

              <View style={[styles.fmEmptyBadge, { backgroundColor: fmEmptyMeta.badgeBg }]}>
                <Text style={[styles.fmEmptyBadgeText, { color: fmEmptyMeta.badgeText }]}>
                  {fmEmptyMeta.badge}
                </Text>
              </View>

              <Text style={styles.fmEmptyTitle}>{fmEmptyMeta.title}</Text>
              <Text style={styles.fmEmptySubtitle}>{fmEmptyMeta.subtitle}</Text>

              {activeFilter !== 'all' && orders.length > 0 ? (
                <View style={styles.fmEmptyActionsCol}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    style={styles.fmEmptyLightBtn}
                    onPress={() => setActiveFilter('all')}
                  >
                    <Ionicons name="receipt-outline" size={16} color="#059669" />
                    <Text style={styles.fmEmptyLightBtnText}>
                      View All Orders ({orders.length})
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.75}
                    style={styles.fmEmptyTextLinkBtn}
                    onPress={() => router.push('/(tabs)')}
                  >
                    <Text style={styles.fmEmptyTextLink}>Browse Fresh Store</Text>
                    <Ionicons name="arrow-forward" size={14} color="#64748B" />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={styles.fmEmptyLightBtn}
                  onPress={() => router.push('/(tabs)')}
                >
                  <Text style={styles.fmEmptyLightBtnText}>Start Shopping</Text>
                  <Ionicons name="arrow-forward" size={16} color="#059669" />
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              <MaterialCommunityIcons name="receipt-text-remove-outline" size={68} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Orders Found</Text>
              <Text style={styles.emptySubtitle}>
                {activeFilter === 'all'
                  ? 'You have not placed any orders yet. Start adding fresh groceries to your cart!'
                  : 'No orders found matching this filter.'}
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.exploreBtn}
                onPress={() => router.push('/(tabs)')}
              >
                <Text style={styles.exploreBtnText}>Start Shopping</Text>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 85 }]}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshOrders}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
        >
          {filteredOrders.map((order) => {
            const isDelivered = order.status === 'Delivered';
            const isCancelled = order.status === 'Cancelled';
            const isPending = order.status === 'Pending';
            const isConfirmed = order.status === 'Confirmed';
            const isPacking = order.status === 'Packing';

            let statusBg = '#EFF6FF';
            let statusBorder = '#BFDBFE';
            let statusIcon = 'time';
            let statusIconColor = '#2563EB';
            let statusTextColor = '#1D4ED8';

            if (isDelivered) {
              statusBg = '#ECFDF5';
              statusBorder = '#A7F3D0';
              statusIcon = 'checkmark-circle';
              statusIconColor = '#059669';
              statusTextColor = '#065F46';
            } else if (isCancelled) {
              statusBg = '#FEF2F2';
              statusBorder = '#FECACA';
              statusIcon = 'close-circle';
              statusIconColor = '#DC2626';
              statusTextColor = '#991B1B';
            } else if (isPending) {
              statusBg = '#FFFBEB';
              statusBorder = '#FDE68A';
              statusIcon = 'hourglass-outline';
              statusIconColor = '#D97706';
              statusTextColor = '#B45309';
            } else if (isConfirmed) {
              statusBg = '#ECFDF5';
              statusBorder = '#A7F3D0';
              statusIcon = 'checkmark-circle-outline';
              statusIconColor = '#059669';
              statusTextColor = '#065F46';
            } else if (isPacking) {
              statusBg = '#FFF7ED';
              statusBorder = '#FFEDD5';
              statusIcon = 'cube-outline';
              statusIconColor = '#EA580C';
              statusTextColor = '#C2410C';
            } else {
              // Out for Delivery or default
              statusBg = '#EFF6FF';
              statusBorder = '#BFDBFE';
              statusIcon = 'bicycle-outline';
              statusIconColor = '#2563EB';
              statusTextColor = '#1D4ED8';
            }

            const cleanOrderNum = String(order.orderNumber || '').replace(/^dbi-?/i, '');
            const isExpanded = Boolean(expandedOrders[order.id]);
            const orderItems = Array.isArray(order.items) ? order.items : [];
            const visibleItems = isExpanded ? orderItems : orderItems.slice(0, 4);
            const remainingCount = Math.max(0, orderItems.length - 4);

            return (
              <View key={order.id} style={styles.orderCard}>
                {/* Card Top: Order Number, Date & Status Badge */}
                <View style={styles.cardHeader}>
                  <View>
                    <View style={styles.orderNumberRow}>
                      <Text style={styles.orderNumber}>#{cleanOrderNum}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: statusBg,
                            borderColor: statusBorder,
                          },
                        ]}
                      >
                        <Ionicons
                          name={statusIcon as any}
                          size={12}
                          color={statusIconColor}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            { color: statusTextColor },
                          ]}
                        >
                          {order.status}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.orderDate}>{order.date}</Text>
                  </View>

                  <View style={styles.priceHeaderGroup}>
                    <Text style={styles.totalPriceText}>₹{order.totalAmount}</Text>
                    <Text style={styles.itemCountText}>
                      {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
                    </Text>
                  </View>
                </View>

                {/* Delivery Time Note */}
                {order.deliveryTime ? (
                  <View style={[
                    styles.deliveryTimeRow,
                    order.deliveryTime.startsWith('Delivery') && { backgroundColor: '#ECFDF5', borderWidth: 1, borderColor: '#A7F3D0' }
                  ]}>
                    <Ionicons 
                      name={order.deliveryTime.startsWith('Delivery') ? "calendar-outline" : (order.status === 'Delivered' ? "checkmark-circle-outline" : "flash-outline")} 
                      size={13} 
                      color={order.deliveryTime.startsWith('Delivery') ? "#059669" : (order.status === 'Delivered' ? "#10B981" : "#D97706")} 
                    />
                    <Text style={[
                      styles.deliveryTimeText,
                      order.deliveryTime.startsWith('Delivery') && { color: '#065F46', fontWeight: '800' }
                    ]}>
                      {order.deliveryTime}
                    </Text>
                  </View>
                ) : null}

                {/* Divider */}
                <View style={styles.cardDivider} />

                {/* Item List Preview with Thumbnails */}
                <View style={styles.itemsSection}>
                  <View style={[styles.thumbnailRow, isExpanded && styles.thumbnailRowExpanded]}>
                    {visibleItems.map((item, idx) => {
                      const isBasket = isBasketOrderItem(item);
                      return (
                        <TouchableOpacity
                          key={`${item.id || idx}_${idx}`}
                          style={[styles.thumbWrapper, isBasket && styles.thumbWrapperBasket]}
                          activeOpacity={0.75}
                          onPress={() => handleProductPress(item)}
                        >
                          <Image source={{ uri: item.image }} style={styles.thumbImg} resizeMode="cover" />
                          {isBasket && (
                            <View style={styles.thumbBasketBadge}>
                              <Ionicons name="basket" size={8} color="#FFFFFF" />
                              <Text style={styles.thumbBasketBadgeText}>Combo</Text>
                            </View>
                          )}
                          {item.quantity > 1 && (
                            <View style={styles.thumbQtyBadge}>
                              <Text style={styles.thumbQtyText}>x{item.quantity}</Text>
                            </View>
                          )}
                        </TouchableOpacity>
                      );
                    })}
                    {orderItems.length > 4 && !isExpanded && (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        style={styles.moreThumbsCircle}
                        onPress={() => toggleOrderExpanded(order.id)}
                      >
                        <Text style={styles.moreThumbsText}>+{remainingCount}</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {orderItems.length > 4 && (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      style={styles.expandToggleBtn}
                      onPress={() => toggleOrderExpanded(order.id)}
                    >
                      <Text style={styles.expandToggleText}>
                        {isExpanded ? 'Show less items ▲' : `View all ${orderItems.length} items ▼`}
                      </Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.itemNamesList}>
                    {(isExpanded ? orderItems : orderItems.slice(0, 3)).map((item, idx) => {
                      const isBasket = isBasketOrderItem(item);
                      return (
                        <TouchableOpacity
                          key={idx}
                          style={[styles.itemNameLineRow, isBasket && styles.itemNameLineRowBasket]}
                          activeOpacity={0.7}
                          onPress={() => handleProductPress(item)}
                        >
                          <View style={styles.itemNameContent}>
                            {isBasket ? (
                              <View style={styles.basketPillTag}>
                                <Ionicons name="basket" size={10} color="#92400E" style={{ marginRight: 3 }} />
                                <Text style={styles.basketPillTagText}>My Basket</Text>
                              </View>
                            ) : (
                              <Text style={styles.itemBulletDot}>•</Text>
                            )}
                            <Text
                              style={[styles.itemNameLine, isBasket && styles.itemNameLineBasket]}
                              numberOfLines={1}
                            >
                              {item.name} {item.weight ? `(${item.weight})` : ''} × {item.quantity}
                            </Text>
                          </View>
                          <View style={styles.itemNameRightCol}>
                            {isBasket && <Text style={styles.viewComboHint}>View combo</Text>}
                            <Ionicons
                              name="chevron-forward"
                              size={12}
                              color={isBasket ? '#D97706' : '#94A3B8'}
                            />
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Payment & Address Subtitle */}
                <View style={styles.metaRow}>
                  <View style={styles.metaCol}>
                    <Ionicons name="card-outline" size={13} color="#64748B" />
                    <Text style={styles.metaText}>{order.paymentMethod}</Text>
                  </View>
                  <View style={styles.metaCol}>
                    <Ionicons name="location-outline" size={13} color="#64748B" />
                    <Text style={styles.metaText} numberOfLines={1}>
                      {order.deliveryAddress}
                    </Text>
                  </View>
                </View>

                {/* Actions Footer */}
                <View style={styles.cardActions}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.trackBtn}
                    onPress={() =>
                      router.push({
                        pathname: '/order-tracking',
                        params: {
                          orderId: order.id,
                          orderNumber: cleanOrderNum,
                        },
                      })
                    }
                  >
                    <Ionicons name="navigate-circle" size={15} color="#065F46" />
                    <Text style={styles.trackBtnText}>Track</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={styles.detailsBtn}
                    onPress={() => handleOrderDetails(order)}
                  >
                    <Ionicons name="document-text-outline" size={14} color="#334155" />
                    <Text style={styles.detailsBtnText}>Receipt</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.88}
                    style={styles.reorderBtn}
                    onPress={() => handleReorderPress(order)}
                    disabled={reorderingOrderId === order.id}
                  >
                    {reorderingOrderId === order.id ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="repeat" size={14} color="#FFFFFF" />
                        <Text style={styles.reorderBtnText}>Reorder</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      {/* Custom Tax Invoice / Order Receipt Modal */}
      <OrderReceiptModal
        visible={!!selectedReceiptOrder}
        order={selectedReceiptOrder}
        onClose={() => setSelectedReceiptOrder(null)}
        onReorder={handleReorderPress}
        onBasketPress={handleProductPress}
      />

      {/* Basket Combo Breakdown Details Modal */}
      <Modal
        visible={isBasketModalVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={closeBasketModal}
      >
        <View style={styles.modalOverlayRoot}>
          {/* Static Backdrop: Pinned full screen, ONLY fades in, NEVER slides up! */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: 'rgba(15, 23, 42, 0.65)',
                opacity: backdropOpacity,
              },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeBasketModal}
            />
          </Animated.View>

          {/* Sliding Sheet Card: Only the card smoothly slides from bottom */}
          <Animated.View
            style={[
              styles.basketModalCard,
              {
                transform: [{ translateY: sheetTranslateY }],
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            {/* Top Grabber */}
            <View style={styles.grabberBar} />

            {/* Modal Header */}
            <View style={styles.basketModalHeader}>
              <View style={styles.basketModalHeaderLeft}>
                <View style={styles.basketModalHeaderBadge}>
                  <Ionicons name="basket" size={12} color="#92400E" />
                  <Text style={styles.basketModalHeaderBadgeText}>MY BASKET COMBO</Text>
                </View>
                <Text style={styles.basketModalTitle} numberOfLines={1}>
                  {selectedBasket?.name || 'Curated Basket'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={closeBasketModal}
                style={styles.basketModalCloseBtn}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.basketModalScroll}
            >
              {/* Basket Hero Box */}
              <View style={styles.basketHeroCard}>
                <Image
                  source={{
                    uri:
                      selectedBasket?.image ||
                      'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
                  }}
                  style={styles.basketHeroImg}
                  resizeMode="cover"
                />
                <View style={styles.basketHeroInfo}>
                  <View style={styles.occasionBadge}>
                    <Text style={styles.occasionBadgeText}>
                      {selectedBasket?.occasion ? selectedBasket.occasion.toUpperCase() : 'CURATED COMBO'}
                    </Text>
                  </View>
                  <Text style={styles.basketHeroName}>{selectedBasket?.name}</Text>

                  <View style={styles.basketPriceRow}>
                    <Text style={styles.basketHeroPrice}>₹{selectedBasket?.selling_price || 0}</Text>
                    {selectedBasket?.mrp && selectedBasket.mrp > (selectedBasket.selling_price || 0) ? (
                      <>
                        <Text style={styles.basketHeroMrp}>₹{selectedBasket.mrp}</Text>
                        <View style={styles.savingsTag}>
                          <Text style={styles.savingsTagText}>
                            Save ₹{selectedBasket.mrp - (selectedBasket.selling_price || 0)}
                          </Text>
                        </View>
                      </>
                    ) : null}
                  </View>

                  {selectedBasket?.weight ? (
                    <View style={styles.basketWeightRow}>
                      <Ionicons name="cube-outline" size={13} color="#065F46" />
                      <Text style={styles.basketWeightText}>Total Pack: {selectedBasket.weight}</Text>
                    </View>
                  ) : null}

                  {selectedBasket?.description ? (
                    <Text style={styles.basketDesc}>{selectedBasket.description}</Text>
                  ) : null}
                </View>
              </View>

              {/* Combo Contents Section */}
              <View style={styles.comboBreakdownCard}>
                <View style={styles.comboBreakdownHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="layers-outline" size={16} color="#065F46" />
                    <Text style={styles.comboBreakdownTitle}>
                      Handpacked Inside ({selectedBasket?.items?.length || 0} Items)
                    </Text>
                  </View>
                  {loadingBasketDetail ? (
                    <ActivityIndicator size="small" color="#D97706" />
                  ) : null}
                </View>
                <Text style={styles.comboBreakdownSubtitle}>
                  Every individual product is sorted, weighed, and packed fresh in this combo:
                </Text>

                {loadingBasketDetail && (!selectedBasket?.items || selectedBasket.items.length === 0) ? (
                  <View style={styles.loadingItemsBox}>
                    <ActivityIndicator size="small" color="#065F46" />
                    <Text style={styles.loadingItemsText}>Fetching combo breakdown...</Text>
                  </View>
                ) : selectedBasket?.items && selectedBasket.items.length > 0 ? (
                  <View style={styles.comboItemsList}>
                    {selectedBasket.items.map((it, idx) => (
                      <View key={idx} style={styles.comboItemCard}>
                        {it.image ? (
                          <Image
                            source={{ uri: it.image }}
                            style={styles.comboItemImg}
                            resizeMode="cover"
                          />
                        ) : (
                          <View style={styles.comboItemPlaceholder}>
                            <Ionicons name="nutrition-outline" size={18} color="#065F46" />
                          </View>
                        )}
                        <View style={styles.comboItemDetails}>
                          <Text style={styles.comboItemName} numberOfLines={2}>
                            {it.name}
                          </Text>
                          <View style={styles.comboItemMetaRow}>
                            <View style={styles.comboItemQtyPill}>
                              <Text style={styles.comboItemQtyText}>{it.quantity || '1 pack'}</Text>
                            </View>
                            {(it.price || it.selling_price) ? (
                              <Text style={styles.comboItemPrice}>
                                Value: ₹{it.selling_price || it.price}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.comboFallbackBox}>
                    <Ionicons name="basket-outline" size={26} color="#94A3B8" />
                    <Text style={styles.comboFallbackText}>
                      This is a curated combination hamper packed with fresh premium produce.
                    </Text>
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View style={styles.modalActionRow}>
              <TouchableOpacity
                style={styles.modalCloseBtnSecondary}
                activeOpacity={0.8}
                onPress={closeBasketModal}
              >
                <Text style={styles.modalCloseBtnSecondaryText}>Close</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.reorderBasketBtn}
                activeOpacity={0.88}
                onPress={() => {
                  if (selectedBasket) {
                    addToCart({
                      id: `basket_${selectedBasket.id}`,
                      name: selectedBasket.name,
                      price: selectedBasket.selling_price,
                      originalPrice: selectedBasket.mrp,
                      image: selectedBasket.image,
                      weight: selectedBasket.weight,
                      category: 'My Basket',
                    });
                    closeBasketModal();
                    showCustomAlert({
                      type: 'success',
                      title: 'Basket Added to Cart!',
                      subtitle: `"${selectedBasket.name}" has been added to your cart with today's live rate.`,
                      orderNumber: '',
                      notes: [
                        `✓ Value: ₹${selectedBasket.selling_price || 0}`,
                        '✓ Curated combo packed fresh',
                      ],
                    });
                  }
                }}
              >
                <Ionicons name="repeat" size={15} color="#FFFFFF" />
                <Text style={styles.reorderBasketBtnText}>
                  Reorder Basket • ₹{selectedBasket?.selling_price || 0}
                </Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </View>
      </Modal>

      {/* 3. Custom Reorder Alert Modal (Replaces native system Alert) */}
      <Modal
        visible={!!customAlertData}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={() => closeCustomAlert()}
      >
        <View style={styles.customAlertRoot}>
          {/* Backdrop with smooth fade */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              styles.customAlertBackdrop,
              {
                opacity: customAlertAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 1],
                }),
              },
            ]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={() => closeCustomAlert()}
            />
          </Animated.View>

          {/* Centered Modal Card with spring scale & translate */}
          <Animated.View
            style={[
              styles.customAlertCard,
              {
                opacity: customAlertAnim.interpolate({
                  inputRange: [0, 0.4, 1],
                  outputRange: [0, 0.9, 1],
                }),
                transform: [
                  {
                    scale: customAlertAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0.85, 1],
                    }),
                  },
                  {
                    translateY: customAlertAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [24, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {customAlertData && (
              <>
                {/* Top Icon Badge */}
                <View
                  style={[
                    styles.customAlertIconWrap,
                    customAlertData.type === 'already_in_cart' && styles.alertIconWrapInfo,
                    customAlertData.type === 'success' && styles.alertIconWrapSuccess,
                    customAlertData.type === 'partial' && styles.alertIconWrapWarning,
                    (customAlertData.type === 'out_of_stock' || customAlertData.type === 'error') &&
                      styles.alertIconWrapDanger,
                  ]}
                >
                  <Ionicons
                    name={
                      customAlertData.type === 'already_in_cart'
                        ? 'cart-outline'
                        : customAlertData.type === 'success'
                        ? 'checkmark-circle-outline'
                        : customAlertData.type === 'partial'
                        ? 'sparkles-outline'
                        : 'alert-circle-outline'
                    }
                    size={34}
                    color={
                      customAlertData.type === 'already_in_cart'
                        ? '#2563EB'
                        : customAlertData.type === 'success'
                        ? '#059669'
                        : customAlertData.type === 'partial'
                        ? '#D97706'
                        : '#DC2626'
                    }
                  />
                </View>

                {/* Order Number Tag */}
                {customAlertData.orderNumber ? (
                  <View style={styles.alertOrderTag}>
                    <Ionicons name="receipt-outline" size={11.5} color="#475569" />
                    <Text style={styles.alertOrderTagText}>
                      Order #{customAlertData.orderNumber}
                    </Text>
                  </View>
                ) : null}

                {/* Title & Subtitle */}
                <Text style={styles.customAlertTitle}>{customAlertData.title}</Text>
                <Text style={styles.customAlertSubtitle}>{customAlertData.subtitle}</Text>

                {/* Optional Info Notes / Bullets Box */}
                {customAlertData.notes && customAlertData.notes.length > 0 ? (
                  <View style={styles.alertNotesBox}>
                    {customAlertData.notes.map((note, nIdx) => (
                      <View key={nIdx} style={styles.alertNoteRow}>
                        <Ionicons
                          name={
                            note.startsWith('✓')
                              ? 'checkmark-circle'
                              : note.startsWith('•')
                              ? 'trending-up'
                              : 'information-circle'
                          }
                          size={13}
                          color={
                            note.startsWith('✓')
                              ? '#059669'
                              : note.startsWith('•')
                              ? '#D97706'
                              : '#64748B'
                          }
                          style={{ marginTop: 2 }}
                        />
                        <Text style={styles.alertNoteText}>
                          {note.replace(/^[✓•⚠]\s*/, '')}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {/* Action Buttons */}
                <View style={styles.alertActionColumn}>
                  {customAlertData.type !== 'out_of_stock' && customAlertData.type !== 'error' ? (
                    <TouchableOpacity
                      activeOpacity={0.88}
                      style={styles.alertPrimaryBtn}
                      onPress={() => {
                        closeCustomAlert(() => {
                          router.push('/cart');
                        });
                      }}
                    >
                      <Ionicons name="bag-check-outline" size={17} color="#FFFFFF" />
                      <Text style={styles.alertPrimaryBtnText}>View Cart & Checkout</Text>
                      <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
                    </TouchableOpacity>
                  ) : null}

                  <TouchableOpacity
                    activeOpacity={0.8}
                    style={[
                      styles.alertSecondaryBtn,
                      (customAlertData.type === 'out_of_stock' || customAlertData.type === 'error') &&
                        styles.alertSecondaryBtnFull,
                    ]}
                    onPress={() => closeCustomAlert()}
                  >
                    <Text
                      style={[
                        styles.alertSecondaryBtnText,
                        IS_FRUIT_MANDI &&
                          (customAlertData.type === 'out_of_stock' || customAlertData.type === 'error') &&
                          styles.alertSecondaryBtnTextFull,
                      ]}
                    >
                      {customAlertData.type === 'out_of_stock' || customAlertData.type === 'error'
                        ? 'Okay, Got It'
                        : 'Keep Browsing'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Animated.View>
        </View>
      </Modal>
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
  filterStrip: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6.5,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  filterPillActive: {
    backgroundColor: '#065F46',
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderNumberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  orderNumber: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    gap: 4,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  orderDate: {
    fontSize: 11.5,
    color: '#94A3B8',
    marginTop: 3,
  },
  priceHeaderGroup: {
    alignItems: 'flex-end',
  },
  totalPriceText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
  },
  itemCountText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  deliveryTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    backgroundColor: '#FEF3C7',
    alignSelf: 'flex-start',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  deliveryTimeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#92400E',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  itemsSection: {
    gap: 8,
  },
  thumbnailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  thumbnailRowExpanded: {
    flexWrap: 'wrap',
    gap: 8,
  },
  thumbWrapper: {
    position: 'relative',
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  thumbWrapperBasket: {
    borderColor: '#FCD34D',
    borderWidth: 1.5,
  },
  thumbBasketBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#D97706',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderBottomRightRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    zIndex: 2,
  },
  thumbBasketBadgeText: {
    color: '#FFFFFF',
    fontSize: 7.5,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  thumbImg: {
    width: '100%',
    height: '100%',
  },
  thumbQtyBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 3.5,
    paddingVertical: 1,
    borderTopLeftRadius: 5,
  },
  thumbQtyText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
  moreThumbsCircle: {
    width: 48,
    height: 48,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  moreThumbsText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
  },
  expandToggleBtn: {
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: 6,
    backgroundColor: '#F0FDF4',
    alignSelf: 'flex-start',
    borderWidth: 0.5,
    borderColor: '#BBF7D0',
  },
  expandToggleText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#065F46',
  },
  itemNamesList: {
    gap: 2,
    marginTop: 2,
  },
  itemNameLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
    paddingHorizontal: 6,
    borderRadius: 6,
  },
  itemNameLineRowBasket: {
    backgroundColor: '#FFFBEB',
    borderWidth: 0.8,
    borderColor: '#FDE68A',
    marginVertical: 1.5,
  },
  itemNameContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 6,
  },
  itemBulletDot: {
    fontSize: 12,
    color: '#94A3B8',
    marginRight: 4,
  },
  basketPillTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 0.8,
    borderColor: '#FCD34D',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    marginRight: 6,
  },
  basketPillTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#92400E',
  },
  itemNameLine: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
  },
  itemNameLineBasket: {
    color: '#92400E',
    fontWeight: '700',
  },
  itemNameRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  viewComboHint: {
    fontSize: 10,
    fontWeight: '700',
    color: '#D97706',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
    gap: 12,
  },
  metaCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flexShrink: 1,
  },
  metaText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    gap: 8,
  },
  trackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 4,
    flex: 1,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  trackBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#065F46',
  },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: 10,
    gap: 4,
    flex: 1,
  },
  detailsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  reorderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#065F46',
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    gap: 4,
    flex: 1.1,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  reorderBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  emptyScroll: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  fmEmptyContainer: {
    flex: undefined,
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingVertical: 28,
  },
  fmEmptyCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingVertical: 28,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8F3EE',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
  },
  fmEmptyIconCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  fmEmptyBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 10,
  },
  fmEmptyBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  fmEmptyTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#334155',
    textAlign: 'center',
  },
  fmEmptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 7,
    lineHeight: 19,
    marginBottom: 20,
  },
  fmEmptyActionsCol: {
    alignItems: 'center',
    gap: 10,
  },
  fmEmptyLightBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
    gap: 7,
  },
  fmEmptyLightBtnText: {
    color: '#059669',
    fontSize: 13.5,
    fontWeight: '700',
  },
  fmEmptyTextLinkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  fmEmptyTextLink: {
    color: '#64748B',
    fontSize: 12.5,
    fontWeight: '600',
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

  // Basket Modal Styles
  modalOverlayRoot: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'transparent',
  },
  basketModalCard: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: Math.min(SCREEN_HEIGHT * 0.85, 640),
    paddingTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 20,
  },
  grabberBar: {
    width: 38,
    height: 4.5,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 8,
  },
  basketModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  basketModalHeaderLeft: {
    flex: 1,
    paddingRight: 10,
  },
  basketModalHeaderBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FEF3C7',
    borderWidth: 0.8,
    borderColor: '#FCD34D',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    gap: 4,
    marginBottom: 4,
  },
  basketModalHeaderBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#92400E',
    letterSpacing: 0.5,
  },
  basketModalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  basketModalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  basketModalScroll: {
    padding: 16,
    gap: 14,
  },
  basketHeroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  basketHeroImg: {
    width: '100%',
    height: 180,
    backgroundColor: '#F1F5F9',
  },
  basketHeroInfo: {
    padding: 14,
    gap: 6,
  },
  occasionBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 0.8,
    borderColor: '#A7F3D0',
  },
  occasionBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  basketHeroName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  basketPriceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 2,
  },
  basketHeroPrice: {
    fontSize: 18,
    fontWeight: '900',
    color: '#065F46',
  },
  basketHeroMrp: {
    fontSize: 13,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  savingsTag: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
  },
  savingsTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
  },
  basketWeightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  basketWeightText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  basketDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginTop: 4,
  },
  comboBreakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  comboBreakdownHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  comboBreakdownTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  comboBreakdownSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginBottom: 12,
  },
  loadingItemsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 8,
  },
  loadingItemsText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  comboItemsList: {
    gap: 8,
  },
  comboItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  comboItemImg: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  comboItemPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  comboItemDetails: {
    flex: 1,
  },
  comboItemName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 3,
  },
  comboItemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  comboItemQtyPill: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
  },
  comboItemQtyText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#065F46',
  },
  comboItemPrice: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  comboFallbackBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 6,
  },
  comboFallbackText: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  modalActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  modalCloseBtnSecondary: {
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtnSecondaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  reorderBasketBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#065F46',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 10,
    gap: 6,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  reorderBasketBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  // CUSTOM REORDER ALERT STYLES
  customAlertRoot: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    padding: 24,
  },
  customAlertBackdrop: {
    backgroundColor: 'rgba(15, 23, 42, 0.68)',
  },
  customAlertCard: {
    width: '100%',
    maxWidth: 350,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 20,
    alignItems: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    elevation: 25,
  },
  customAlertIconWrap: {
    width: 66,
    height: 66,
    borderRadius: 33,
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertIconWrapInfo: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1.5,
    borderColor: '#BFDBFE',
  },
  alertIconWrapSuccess: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1.5,
    borderColor: '#86EFAC',
  },
  alertIconWrapWarning: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  alertIconWrapDanger: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  alertOrderTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
    marginTop: 12,
  },
  alertOrderTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  customAlertTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginTop: 10,
    letterSpacing: -0.3,
  },
  customAlertSubtitle: {
    fontSize: 13,
    color: '#475569',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18.5,
    paddingHorizontal: 6,
  },
  alertNotesBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    width: '100%',
    marginTop: 14,
    gap: 6,
  },
  alertNoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
  },
  alertNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#334155',
    lineHeight: 16.5,
    fontWeight: '500',
  },
  alertActionColumn: {
    width: '100%',
    marginTop: 18,
    gap: 9,
  },
  alertPrimaryBtn: {
    backgroundColor: '#065F46',
    height: 48,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  alertPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  alertSecondaryBtn: {
    backgroundColor: '#F8FAFC',
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  alertSecondaryBtnFull: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
  },
  alertSecondaryBtnText: {
    color: '#475569',
    fontSize: 13.5,
    fontWeight: '700',
  },
  alertSecondaryBtnTextFull: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
});
