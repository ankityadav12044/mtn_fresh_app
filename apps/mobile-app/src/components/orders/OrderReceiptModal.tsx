import React from 'react';
import {
  StyleSheet,
  Text,
  View,
  Modal,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  Platform,
  Alert,
} from 'react-native';
import Constants from 'expo-constants';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Order, OrderItem, useOrders, isBasketOrderItem } from '@/context/OrdersContext';
import { APP_NAME } from '@/constants/branding';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface OrderReceiptModalProps {
  visible: boolean;
  order: Order | null;
  onClose: () => void;
  onReorder?: (order: Order) => void;
  onBasketPress?: (item: OrderItem) => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({
  visible,
  order,
  onClose,
  onReorder,
  onBasketPress,
}) => {
  const router = useRouter();
  const { cancelOrder, reorder } = useOrders();

  if (!order) return null;

  const cleanOrderNum = String(order.orderNumber || order.id || '').replace(/^dbi-?/i, '');
  const isCancellable = order.status !== 'Delivered' && order.status !== 'Cancelled';

  // Calculate totals
  const itemsTotal = order.items.reduce(
    (sum, item) => sum + (item.originalPrice || item.price) * item.quantity,
    0
  );
  const actualItemsTotal = order.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const productDiscount = Math.max(0, itemsTotal - actualItemsTotal);
  const couponDiscount = Number(order.couponAmount) || 0;
  const deliveryCharge = Number(order.deliveryCharge) || 0;
  const handlingCharge = Number(order.handlingCharge) || 0;
  const grandTotal = Number(order.totalAmount) || actualItemsTotal + deliveryCharge + handlingCharge - couponDiscount;
  const overallSavings = productDiscount + couponDiscount;

  const handleProductPress = (item: OrderItem) => {
    onClose();
    if (isBasketOrderItem(item) && onBasketPress) {
      onBasketPress(item);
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

  const handleTrackPress = () => {
    onClose();
    router.push({
      pathname: '/order-tracking',
      params: {
        orderId: order.id,
        orderNumber: cleanOrderNum,
      },
    });
  };

  const handleReorderPress = async () => {
    onClose();
    if (onReorder) {
      onReorder(order);
    } else {
      await reorder(order.id);
      router.push('/cart');
    }
  };

  const handleCancelPress = () => {
    Alert.alert(
      'Confirm Cancellation',
      `Are you sure you want to cancel Order #${cleanOrderNum}?`,
      [
        { text: 'No', style: 'cancel' },
        {
          text: 'Yes, Cancel Order',
          style: 'destructive',
          onPress: async () => {
            await cancelOrder(order.id);
            onClose();
            Alert.alert('Order Cancelled', `Order #${cleanOrderNum} has been cancelled.`);
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Delivered':
        return { bg: '#DCFCE7', text: '#065F46', border: '#86EFAC' };
      case 'Out for Delivery':
        return { bg: '#E0F2FE', text: '#0369A1', border: '#7DD3FC' };
      case 'Packing':
      case 'Confirmed':
        return { bg: '#FEF3C7', text: '#92400E', border: '#FDE68A' };
      case 'Cancelled':
        return { bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' };
      default:
        return { bg: '#F1F5F9', text: '#475569', border: '#CBD5E1' };
    }
  };

  const statusStyle = getStatusColor(order.status);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={styles.backdropTouch}
          activeOpacity={1}
          onPress={onClose}
        />

        <View style={styles.receiptContainer}>
          {/* Top Notch Dynamic Receipt Header */}
          <View style={styles.header}>
            <View style={styles.headerBrandRow}>
              <View style={styles.brandIconWrap}>
                <Ionicons name="leaf" size={16} color="#065F46" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.brandName}>{APP_NAME}</Text>
                <Text style={styles.brandSub}>Tax Invoice & Order Receipt</Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onClose}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Order meta bar */}
            <View style={styles.orderMetaBar}>
              <View>
                <Text style={styles.orderNumberLabel}>ORDER ID</Text>
                <Text style={styles.orderNumberText}>#{cleanOrderNum}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusStyle.bg, borderColor: statusStyle.border },
                ]}
              >
                <View
                  style={[
                    styles.statusDot,
                    { backgroundColor: statusStyle.text },
                  ]}
                />
                <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                  {order.status.toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.orderDateText}>
              <Ionicons name="time-outline" size={12} color="#64748B" /> Placed on: {order.date}
            </Text>
          </View>

          {/* Dotted Line Divider */}
          <View style={styles.dashedDivider} />

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {/* Scheduled Delivery Banner if set */}
            {order.deliveryTime &&
              order.deliveryTime !== 'Delivering soon' &&
              order.deliveryTime !== 'Delivered' &&
              order.deliveryTime !== 'Cancelled' && (
                <View style={styles.scheduledBanner}>
                  <Ionicons name="calendar" size={16} color="#065F46" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.scheduledTitle}>Expected Delivery Slot</Text>
                    <Text style={styles.scheduledText}>{order.deliveryTime}</Text>
                  </View>
                </View>
              )}

            {/* Delivery & Payment Info */}
            <View style={styles.infoSection}>
              <View style={styles.infoRow}>
                <Ionicons name="location-outline" size={17} color="#D97706" style={styles.infoIcon} />
                <View style={styles.infoTextCol}>
                  <Text style={styles.infoLabel}>DELIVERY ADDRESS</Text>
                  <Text style={styles.infoValue} numberOfLines={2}>
                    {order.deliveryAddress || 'Standard Delivery Address'}
                  </Text>
                </View>
              </View>

              <View style={styles.infoDivider} />

              <View style={styles.infoRow}>
                <Ionicons name="wallet-outline" size={17} color="#065F46" style={styles.infoIcon} />
                <View style={styles.infoTextCol}>
                  <Text style={styles.infoLabel}>PAYMENT METHOD</Text>
                  <Text style={styles.infoValue}>
                    {order.paymentMethod || 'Cash on Delivery (COD)'}
                  </Text>
                </View>
                <View style={styles.paidBadge}>
                  <Text style={styles.paidBadgeText}>
                    {order.status === 'Cancelled' ? 'CANCELLED' : order.paymentMethod?.toLowerCase().includes('cod') ? 'COD' : 'PAID'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Itemized Order Items Table */}
            <View style={styles.itemsSection}>
              <View style={styles.itemsHeader}>
                <Text style={styles.itemsHeaderTitle}>
                  Items Ordered ({order.items?.length || 0})
                </Text>
                <Text style={styles.itemsHeaderHint}>Tap item for details</Text>
              </View>

              <View style={styles.itemsList}>
                {(order.items || []).map((item, idx) => {
                  const isBasket = isBasketOrderItem(item);
                  return (
                    <TouchableOpacity
                      key={`${item.id}_${idx}`}
                      style={[styles.itemRow, isBasket && styles.itemRowBasket]}
                      activeOpacity={0.75}
                      onPress={() => handleProductPress(item)}
                    >
                      <View style={styles.itemImageWrapper}>
                        <Image
                          source={{ uri: item.image }}
                          style={styles.itemImage}
                          resizeMode="cover"
                        />
                        {isBasket && (
                          <View style={styles.receiptBasketThumbBadge}>
                            <Ionicons name="basket" size={9} color="#FFFFFF" />
                          </View>
                        )}
                      </View>
                      <View style={styles.itemDetailsCol}>
                        <View style={styles.receiptItemTitleRow}>
                          {isBasket && (
                            <View style={styles.receiptBasketBadge}>
                              <Ionicons name="basket" size={9} color="#92400E" style={{ marginRight: 2 }} />
                              <Text style={styles.receiptBasketBadgeText}>My Basket Combo</Text>
                            </View>
                          )}
                          <Text style={[styles.itemName, isBasket && styles.itemNameBasket]} numberOfLines={1}>
                            {item.name}
                          </Text>
                        </View>
                        <Text style={styles.itemQtyWeight}>
                          Qty: {item.quantity} {item.weight ? `• ${item.weight}` : ''} {isBasket ? '• 🔍 View Combo' : ''}
                        </Text>
                      </View>
                      <View style={styles.itemPriceCol}>
                        <Text style={[styles.itemPrice, isBasket && { color: '#B45309' }]}>
                          ₹{item.price * item.quantity}
                        </Text>
                        {item.originalPrice && item.originalPrice > item.price ? (
                          <Text style={styles.itemOriginalPrice}>
                            ₹{item.originalPrice * item.quantity}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Dynamic Bill Summary Breakdown */}
            <View style={styles.billSection}>
              <Text style={styles.billSectionTitle}>Bill Summary</Text>

              {itemsTotal > actualItemsTotal && (
                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>Item Total MRP</Text>
                  <Text style={styles.billValue}>₹{itemsTotal}</Text>
                </View>
              )}

              {productDiscount > 0 && (
                <View style={styles.billRow}>
                  <Text style={[styles.billLabel, { color: '#059669' }]}>Product Discount</Text>
                  <Text style={[styles.billValue, { color: '#059669', fontWeight: '700' }]}>
                    -₹{productDiscount}
                  </Text>
                </View>
              )}

              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Items Subtotal</Text>
                <Text style={styles.billValue}>₹{actualItemsTotal}</Text>
              </View>

              {/* Dynamic Coupon / Promo discount */}
              {couponDiscount > 0 && (
                <View style={styles.billRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="pricetag-outline" size={12} color="#059669" />
                    <Text style={[styles.billLabel, { color: '#059669', fontWeight: '600' }]}>
                      Coupon Discount {order.couponId ? `(${order.couponId})` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.billValue, { color: '#059669', fontWeight: '800' }]}>
                    -₹{couponDiscount}
                  </Text>
                </View>
              )}

              {/* Dynamic Delivery Fee from Database */}
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Delivery Fee</Text>
                <Text
                  style={[
                    styles.billValue,
                    deliveryCharge === 0 && { color: '#059669', fontWeight: '700' },
                  ]}
                >
                  {deliveryCharge > 0 ? `₹${deliveryCharge}` : 'FREE'}
                </Text>
              </View>

              {/* Dynamic Handling Fee */}
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Handling Charge</Text>
                <Text
                  style={[
                    styles.billValue,
                    handlingCharge === 0 && { color: '#059669', fontWeight: '600' },
                  ]}
                >
                  {handlingCharge > 0 ? `₹${handlingCharge}` : '₹0 (FREE)'}
                </Text>
              </View>

              {/* Savings Highlight Pill */}
              {overallSavings > 0 && (
                <View style={styles.savingsPill}>
                  <Ionicons name="sparkles" size={12} color="#065F46" />
                  <Text style={styles.savingsPillText}>
                    You saved ₹{overallSavings} on this order!
                  </Text>
                </View>
              )}

              <View style={styles.totalDivider} />

              <View style={styles.totalRow}>
                <View>
                  <Text style={styles.totalLabel}>Grand Total</Text>
                  <Text style={styles.inclusiveTaxText}>Inclusive of all taxes</Text>
                </View>
                <Text style={styles.totalAmount}>₹{grandTotal}</Text>
              </View>
            </View>

            {/* Dynamic Thank you note from App Name */}
            <View style={styles.thankYouBox}>
              <Ionicons name="sparkles" size={14} color="#065F46" />
              <Text style={styles.thankYouText}>
                Thank you for choosing {APP_NAME}!
              </Text>
            </View>
          </ScrollView>

          {/* Action Footer */}
          <View style={styles.footer}>
            {order.status !== 'Delivered' && order.status !== 'Cancelled' ? (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.trackOrderBtn}
                onPress={handleTrackPress}
              >
                <Ionicons name="navigate" size={16} color="#FFFFFF" />
                <Text style={styles.trackOrderBtnText}>Track Live Status</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.reorderFooterBtn}
                onPress={handleReorderPress}
              >
                <Ionicons name="repeat" size={16} color="#FFFFFF" />
                <Text style={styles.reorderFooterBtnText}>Reorder Items</Text>
              </TouchableOpacity>
            )}

            {isCancellable && (
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.cancelBtn}
                onPress={handleCancelPress}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  backdropTouch: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  receiptContainer: {
    width: '100%',
    maxWidth: 440,
    maxHeight: SCREEN_HEIGHT * 0.88,
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    backgroundColor: '#F8FAFC',
  },
  headerBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  brandSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  orderMetaBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  orderNumberLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.5,
  },
  orderNumberText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  orderDateText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 6,
    fontWeight: '500',
  },
  dashedDivider: {
    height: 1,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    marginHorizontal: 12,
  },
  scrollContent: {
    padding: 18,
    gap: 14,
  },
  scheduledBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  scheduledTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
    textTransform: 'uppercase',
  },
  scheduledText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#065F46',
    marginTop: 1,
  },
  infoSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoIcon: {
    marginRight: 2,
  },
  infoTextCol: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.4,
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 1,
  },
  infoDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  paidBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
  },
  paidBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#065F46',
  },
  itemsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
  },
  itemsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  itemsHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  itemsHeaderHint: {
    fontSize: 10.5,
    color: '#065F46',
    fontWeight: '600',
  },
  itemsList: {
    gap: 8,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  itemRowBasket: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    borderRadius: 8,
    borderBottomColor: '#FDE68A',
    marginVertical: 2,
  },
  itemImageWrapper: {
    position: 'relative',
  },
  receiptBasketThumbBadge: {
    position: 'absolute',
    bottom: -3,
    right: -3,
    backgroundColor: '#D97706',
    borderRadius: 8,
    padding: 2,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  itemImage: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  itemDetailsCol: {
    flex: 1,
  },
  receiptItemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 2,
  },
  receiptBasketBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 0.8,
    borderColor: '#FCD34D',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
  },
  receiptBasketBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#92400E',
  },
  itemName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  itemNameBasket: {
    color: '#92400E',
  },
  itemQtyWeight: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  itemPriceCol: {
    alignItems: 'flex-end',
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  itemOriginalPrice: {
    fontSize: 10.5,
    color: '#94A3B8',
    textDecorationLine: 'line-through',
  },
  billSection: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  billSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 3.5,
  },
  billLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  billValue: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
  },
  savingsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginVertical: 4,
    borderWidth: 0.5,
    borderColor: '#A7F3D0',
    alignSelf: 'flex-start',
  },
  savingsPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  totalDivider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  inclusiveTaxText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  totalAmount: {
    fontSize: 19,
    fontWeight: '900',
    color: '#065F46',
  },
  thankYouBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
  },
  thankYouText: {
    fontSize: 11.5,
    color: '#065F46',
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 10,
  },
  trackOrderBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingVertical: 12,
    borderRadius: 12,
  },
  trackOrderBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  reorderFooterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingVertical: 12,
    borderRadius: 12,
  },
  reorderFooterBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
  },
  cancelBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#DC2626',
  },
});
