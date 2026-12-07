import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
  Dimensions,
  StatusBar,
  RefreshControl,
  Animated,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useOrders, OrderItem, isBasketOrderItem } from '@/context/OrdersContext';
import { OrderReceiptModal } from '@/components/orders/OrderReceiptModal';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface TrackingStep {
  id: string;
  title: string;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  completed: boolean;
  active: boolean;
}

export default function OrderTrackingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ orderId?: string; orderNumber?: string }>();
  const { orders, refreshOrders, isLoading } = useOrders();
  const [pulseAnim] = useState(new Animated.Value(1));
  const [showReceipt, setShowReceipt] = useState(false);

  // Pulse animation for live active step
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.15,
          duration: 900,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 900,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Real-time live polling: poll every 5s so when Admin changes status, screen updates automatically
  useEffect(() => {
    refreshOrders();
    const interval = setInterval(() => {
      refreshOrders();
    }, 5000);
    return () => clearInterval(interval);
  }, [refreshOrders]);

  // Find target order by ID or orderNumber
  const targetOrder = useMemo(() => {
    if (!orders || orders.length === 0) return null;
    const cleanParamNumber = String(params.orderNumber || '').replace(/^dbi-?/i, '').trim();
    const cleanParamId = String(params.orderId || '').replace(/^dbi-?/i, '').trim();

    return (
      orders.find((o) => {
        const cleanOrderNum = String(o.orderNumber || '').replace(/^dbi-?/i, '').trim();
        const cleanOrderId = String(o.id || '').replace(/^dbi-?/i, '').trim();
        return (
          (cleanParamNumber && cleanOrderNum === cleanParamNumber) ||
          (cleanParamId && cleanOrderId === cleanParamId) ||
          (cleanParamId && cleanOrderNum === cleanParamId) ||
          (cleanParamNumber && cleanOrderId === cleanParamNumber)
        );
      }) || orders[0] || null
    );
  }, [orders, params.orderId, params.orderNumber]);

  const cleanOrderNumber = useMemo(() => {
    if (!targetOrder) return String(params.orderNumber || params.orderId || '70496').replace(/^dbi-?/i, '');
    return String(targetOrder.orderNumber || targetOrder.id || '').replace(/^dbi-?/i, '');
  }, [targetOrder, params.orderNumber, params.orderId]);

  const handleRefresh = useCallback(async () => {
    await refreshOrders();
  }, [refreshOrders]);

  const handleProductPress = (item: OrderItem) => {
    if (!item) return;

    if (isBasketOrderItem(item)) {
      router.push('/(tabs)/basket');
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

  // Determine Timeline Steps based on dynamic admin status
  const currentStatus = targetOrder?.status || 'Pending';
  const isCancelled = currentStatus === 'Cancelled';

  const statusIndexMap: Record<string, number> = {
    Pending: 0,
    Confirmed: 1,
    Packing: 2,
    'Out for Delivery': 3,
    Delivered: 4,
  };

  const currentStepIdx = statusIndexMap[currentStatus] ?? 0;

  const steps: TrackingStep[] = [
    {
      id: 'placed',
      title: 'Order Placed',
      subtitle: targetOrder?.date ? `Placed on ${targetOrder.date}` : undefined,
      icon: 'receipt-outline',
      completed: isCancelled ? false : currentStepIdx >= 0,
      active: !isCancelled && currentStepIdx === 0,
    },
    {
      id: 'confirmed',
      title: 'Order Confirmed',
      icon: 'checkmark-circle-outline',
      completed: isCancelled ? false : currentStepIdx >= 1,
      active: !isCancelled && currentStepIdx === 1,
    },
    {
      id: 'packing',
      title: 'Packing Order',
      icon: 'cube-outline',
      completed: isCancelled ? false : currentStepIdx >= 2,
      active: !isCancelled && currentStepIdx === 2,
    },
    {
      id: 'out_for_delivery',
      title: 'Out for Delivery',
      icon: 'bicycle-outline',
      completed: isCancelled ? false : currentStepIdx >= 3,
      active: !isCancelled && currentStepIdx === 3,
    },
    {
      id: 'delivered',
      title: 'Order Delivered',
      icon: 'home-outline',
      completed: isCancelled ? false : currentStepIdx >= 4,
      active: !isCancelled && currentStepIdx === 4,
    },
  ];

  // Dynamic Status Main Headline
  const dynamicStatusHeadline = useMemo(() => {
    if (isCancelled) return 'Order Cancelled';
    switch (currentStatus) {
      case 'Delivered':
        return 'Order Delivered';
      case 'Out for Delivery':
        return 'Out for Delivery';
      case 'Packing':
        return 'Packing Your Order';
      case 'Confirmed':
        return 'Order Confirmed';
      case 'Pending':
      default:
        return 'Order Placed';
    }
  }, [currentStatus, isCancelled]);

  // Dynamic Status Subtitle
  const dynamicStatusSubtitle = useMemo(() => {
    if (isCancelled) return 'This order has been cancelled.';
    switch (currentStatus) {
      case 'Delivered':
        return 'Your order has been delivered at your address.';
      case 'Out for Delivery':
        return 'Your order is out for delivery and heading to you.';
      case 'Packing':
        return 'Items are being packed safely for dispatch.';
      case 'Confirmed':
        return 'Seller has confirmed and is processing your order.';
      case 'Pending':
      default:
        return 'Order received and awaiting store confirmation.';
    }
  }, [currentStatus, isCancelled]);

  // Has admin assigned delivery date & time schedule?
  const hasScheduledSchedule = useMemo(() => {
    if (isCancelled || currentStatus === 'Delivered') return false;
    const dt = targetOrder?.deliveryTime;
    return Boolean(dt && dt !== 'Delivering soon' && dt !== 'Delivered' && dt !== 'Cancelled');
  }, [currentStatus, isCancelled, targetOrder?.deliveryTime]);

  const progressPercentage = isCancelled
    ? 0
    : currentStatus === 'Delivered'
    ? 100
    : currentStatus === 'Out for Delivery'
    ? 80
    : currentStatus === 'Packing'
    ? 60
    : currentStatus === 'Confirmed'
    ? 40
    : 20;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" translucent />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.back()}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </TouchableOpacity>
        <View style={styles.headerTitleCol}>
          <Text style={styles.headerTitle}>Track Order #{cleanOrderNumber}</Text>
          <Text style={styles.headerSubtitle}>Live Status & Delivery Updates</Text>
        </View>
        <View style={styles.headerRightActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setShowReceipt(true)}
            style={styles.receiptHeaderBtn}
          >
            <Ionicons name="document-text-outline" size={17} color="#065F46" />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleRefresh}
            style={styles.refreshBtn}
          >
            <Ionicons name="refresh" size={19} color="#065F46" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 30 }]}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={handleRefresh}
            colors={['#065F46']}
            tintColor="#065F46"
          />
        }
      >
        {/* Dynamic Status Highlight Banner */}
        <View style={[styles.heroCard, isCancelled && styles.heroCardCancelled]}>
          <View style={styles.heroTopRow}>
            <View
              style={[
                styles.heroStatusPill,
                isCancelled && styles.heroStatusPillCancelled,
                currentStatus === 'Delivered' && styles.heroStatusPillDelivered,
              ]}
            >
              {!isCancelled && (
                <Animated.View
                  style={[
                    styles.pulsingDot,
                    currentStatus === 'Delivered' && { backgroundColor: '#059669' },
                    { transform: [{ scale: pulseAnim }] },
                  ]}
                />
              )}
              <Text
                style={[
                  styles.heroStatusText,
                  isCancelled && { color: '#DC2626' },
                  currentStatus === 'Delivered' && { color: '#065F46' },
                ]}
              >
                {isCancelled ? 'CANCELLED' : currentStatus.toUpperCase()}
              </Text>
            </View>
            <Text style={styles.heroOrderNum}>#{cleanOrderNumber}</Text>
          </View>

          <Text style={styles.heroEtaTitle}>{dynamicStatusHeadline}</Text>
          <Text style={styles.heroEtaSub}>{dynamicStatusSubtitle}</Text>

          {/* Delivery Slot Badge */}
          {hasScheduledSchedule && (
            <View style={styles.scheduleBadge}>
              <Ionicons
                name={targetOrder?.deliveryTime?.includes("⚡") ? "flash" : "calendar-outline"}
                size={15}
                color="#065F46"
              />
              <Text style={styles.scheduleBadgeText}>{targetOrder?.deliveryTime}</Text>
            </View>
          )}

          {/* Progress Line */}
          {!isCancelled && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBarBg}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${progressPercentage}%` },
                  ]}
                />
              </View>
              <View style={styles.progressPercentRow}>
                <Text style={styles.progressStepLabel}>
                  Step {Math.min(5, currentStepIdx + 1)} of 5
                </Text>
                <Text style={styles.progressPercentText}>{progressPercentage}% completed</Text>
              </View>
            </View>
          )}
        </View>

        {/* Vertical Step Timeline */}
        <View style={styles.timelineCard}>
          <Text style={styles.sectionHeaderTitle}>Live Delivery Timeline</Text>

          <View style={styles.timelineList}>
            {steps.map((step, idx) => {
              const isLast = idx === steps.length - 1;
              return (
                <View key={step.id} style={styles.timelineRow}>
                  {/* Left Icon & Connector */}
                  <View style={styles.timelineLeftCol}>
                    <View
                      style={[
                        styles.stepIconCircle,
                        step.completed && styles.stepIconCompleted,
                        step.active && styles.stepIconActive,
                        isCancelled && styles.stepIconCancelled,
                      ]}
                    >
                      <Ionicons
                        name={step.completed ? 'checkmark' : step.icon}
                        size={step.completed ? 15 : 14}
                        color={
                          step.completed || step.active
                            ? '#FFFFFF'
                            : '#94A3B8'
                        }
                      />
                    </View>
                    {!isLast && (
                      <View
                        style={[
                          styles.timelineConnector,
                          step.completed && styles.timelineConnectorActive,
                        ]}
                      />
                    )}
                  </View>

                  {/* Right Info */}
                  <View style={[styles.timelineRightCol, !isLast && { paddingBottom: step.subtitle ? 18 : 16 }]}>
                    <View style={styles.stepTitleRow}>
                      <Text
                        style={[
                          styles.stepTitle,
                          (step.completed || step.active) && styles.stepTitleActive,
                        ]}
                      >
                        {step.title}
                      </Text>
                      {step.active && (
                        <View style={styles.liveBadge}>
                          <Text style={styles.liveBadgeText}>CURRENT</Text>
                        </View>
                      )}
                    </View>
                    {step.subtitle ? (
                      <Text style={styles.stepSubtitle}>{step.subtitle}</Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Delivery Address & Payment Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="location" size={18} color="#D97706" />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={styles.infoHeading}>Delivering to</Text>
              <Text style={styles.infoBodyText} numberOfLines={2}>
                {targetOrder?.deliveryAddress || 'Selected Delivery Address'}
              </Text>
            </View>
          </View>

          <View style={styles.cardDivider} />

          <View style={styles.infoRow}>
            <View style={[styles.infoIconWrap, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="wallet-outline" size={18} color="#065F46" />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={styles.infoHeading}>Payment Method</Text>
              <Text style={styles.infoBodyText}>
                {targetOrder?.paymentMethod || 'Cash on Delivery (COD)'}
              </Text>
            </View>
            <View style={styles.totalBadge}>
              <Text style={styles.totalBadgeText}>₹{targetOrder?.totalAmount || 0}</Text>
            </View>
          </View>
        </View>

        {/* Ordered Items List (Interactive, click opens product-details) */}
        {targetOrder && targetOrder.items && targetOrder.items.length > 0 && (
          <View style={styles.itemsCard}>
            <View style={styles.itemsHeaderRow}>
              <Text style={styles.sectionHeaderTitle}>
                Items in this Order ({targetOrder.items.length})
              </Text>
              <Text style={styles.tapTipText}>Tap item to view details</Text>
            </View>

            <View style={styles.itemsList}>
              {targetOrder.items.map((item, idx) => {
                const isBasket = isBasketOrderItem(item);
                return (
                  <TouchableOpacity
                    key={`${item.id || idx}_${idx}`}
                    style={[
                      styles.itemCardRow,
                      idx === targetOrder.items.length - 1 && { borderBottomWidth: 0 },
                      isBasket && { backgroundColor: '#FFFBEB', borderRadius: 8, paddingHorizontal: 6 },
                    ]}
                    activeOpacity={0.75}
                    onPress={() => handleProductPress(item)}
                  >
                    <Image
                      source={{ uri: item.image }}
                      style={styles.itemImg}
                      resizeMode="cover"
                    />
                    <View style={styles.itemInfoCol}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4 }}>
                        {isBasket && (
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              backgroundColor: '#FEF3C7',
                              borderWidth: 0.8,
                              borderColor: '#FCD34D',
                              borderRadius: 4,
                              paddingHorizontal: 4,
                              paddingVertical: 1,
                            }}
                          >
                            <Ionicons name="basket" size={9} color="#92400E" style={{ marginRight: 2 }} />
                            <Text style={{ fontSize: 9, fontWeight: '800', color: '#92400E' }}>
                              My Basket
                            </Text>
                          </View>
                        )}
                        <Text
                          style={[styles.itemTitle, isBasket && { color: '#92400E' }]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                      </View>
                      <Text style={styles.itemWeight}>
                        {item.weight || 'Standard'} • Qty: {item.quantity} {isBasket ? '• 🧺 Combo' : ''}
                      </Text>
                    </View>
                    <View style={styles.itemPriceCol}>
                      <Text style={[styles.itemPriceText, isBasket && { color: '#B45309' }]}>
                        ₹{(item.price || 0) * (item.quantity || 1)}
                      </Text>
                      <Ionicons name="chevron-forward" size={13} color={isBasket ? '#D97706' : '#94A3B8'} />
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Custom Tax Invoice / Order Receipt Modal */}
      <OrderReceiptModal
        visible={showReceipt}
        order={targetOrder}
        onClose={() => setShowReceipt(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    padding: 6,
    marginRight: 4,
  },
  headerTitleCol: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    fontWeight: '500',
    marginTop: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  receiptHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  scrollContent: {
    padding: 16,
    gap: 14,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  heroCardCancelled: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  heroStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
  },
  heroStatusPillDelivered: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  heroStatusPillCancelled: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FECACA',
  },
  pulsingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#D97706',
  },
  heroStatusText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#92400E',
    letterSpacing: 0.4,
  },
  heroOrderNum: {
    fontSize: 13,
    fontWeight: '800',
    color: '#64748B',
  },
  heroEtaTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  heroEtaSub: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 3,
    fontWeight: '500',
  },
  scheduleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  scheduleBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  progressContainer: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#E2E8F0',
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#065F46',
    borderRadius: 3,
  },
  progressPercentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  progressStepLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  progressPercentText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  timelineCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 14,
  },
  timelineList: {
    paddingLeft: 4,
  },
  timelineRow: {
    flexDirection: 'row',
  },
  timelineLeftCol: {
    alignItems: 'center',
    width: 32,
    marginRight: 10,
  },
  stepIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    zIndex: 2,
  },
  stepIconCompleted: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
  },
  stepIconActive: {
    backgroundColor: '#059669',
    borderColor: '#10B981',
  },
  stepIconCancelled: {
    backgroundColor: '#EF4444',
    borderColor: '#DC2626',
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 2,
  },
  timelineConnectorActive: {
    backgroundColor: '#065F46',
  },
  timelineRightCol: {
    flex: 1,
    justifyContent: 'flex-start',
  },
  stepTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  stepTitleActive: {
    color: '#0F172A',
    fontWeight: '800',
  },
  liveBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: '#86EFAC',
  },
  liveBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.3,
  },
  stepSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '400',
  },
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  infoIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextCol: {
    flex: 1,
  },
  infoHeading: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoBodyText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 1,
  },
  totalBadge: {
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  totalBadgeText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#065F46',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  itemsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  itemsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  tapTipText: {
    fontSize: 10.5,
    color: '#065F46',
    fontWeight: '700',
  },
  itemsList: {
    gap: 2,
  },
  itemCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  itemImg: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#F8FAFC',
    borderWidth: 0.5,
    borderColor: '#E2E8F0',
  },
  itemInfoCol: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  itemWeight: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  itemPriceCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  itemPriceText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
});
