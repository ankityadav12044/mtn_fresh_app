import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { fetchCouponsApi, DbCouponItem } from '@/services/api';
import { APP_NAME, IS_FRUIT_MANDI } from '@/constants/branding';

const OfferStripComponent: React.FC = () => {
  const router = useRouter();
  const [isOfferModalVisible, setOfferModalVisible] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [activeCoupon, setActiveCoupon] = useState<DbCouponItem | null>(null);
  const [hasLoadedCoupons, setHasLoadedCoupons] = useState(!IS_FRUIT_MANDI);

  useEffect(() => {
    let isMounted = true;
    fetchCouponsApi()
      .then((list) => {
        if (!isMounted) return;
        const today = new Date().toISOString().split('T')[0];
        const valid = list
          .filter((c) => !c.endDate || c.endDate >= today)
          .sort((a, b) => Number(b.id) - Number(a.id));
        if (valid.length > 0) {
          setActiveCoupon(valid[0]);
        } else {
          setActiveCoupon(null);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setHasLoadedCoupons(true);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  if (IS_FRUIT_MANDI && (!hasLoadedCoupons || !activeCoupon)) {
    return null;
  }

  const couponCode = activeCoupon ? activeCoupon.code : 'MTN50';
  const discountLabel = activeCoupon
    ? (activeCoupon.discountType === 'percentage' ? `${activeCoupon.amount}% OFF` : `₹${activeCoupon.amount} OFF`)
    : '₹50 OFF';
  const minOrderVal = activeCoupon?.minimumPurchase || 300;

  const handleCopyCode = () => {
    setIsCopied(true);
    setTimeout(() => {
      setIsCopied(false);
    }, 3000);
  };

  const handleApplyAndShop = () => {
    setIsCopied(true);
    setTimeout(() => {
      setOfferModalVisible(false);
      router.push({ pathname: '/cart', params: { promo: couponCode } } as any);
    }, 300);
  };

  return (
    <View style={styles.wrapper}>
      {/* Offer Strip Banner */}
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => setOfferModalVisible(true)}
        style={styles.offerStrip}
      >
        <View style={styles.offerStripLeft}>
          <View style={styles.offerGiftIconCircle}>
            <Ionicons name="gift" size={16} color="#065F46" />
          </View>
          <Text style={styles.offerStripText}>
            Flat <Text style={{ fontWeight: '900', color: '#065F46' }}>{discountLabel}</Text> on orders above ₹{minOrderVal} • Use code <Text style={{ fontWeight: '900', color: '#065F46' }}>{couponCode}</Text>
          </Text>
        </View>
        <View style={styles.tapToViewBadge}>
          <Text style={styles.tapToViewText}>TAP</Text>
          <Ionicons name="chevron-forward" size={14} color="#065F46" />
        </View>
      </TouchableOpacity>

      {/* Interactive Coupon Offer Modal */}
      <Modal
        visible={isOfferModalVisible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setOfferModalVisible(false)}
      >
        <StatusBar backgroundColor="rgba(15, 23, 42, 0.65)" barStyle="light-content" translucent />
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setOfferModalVisible(false)}
          />

          <View style={styles.modalContent}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={styles.modalGiftIconBox}>
                <Ionicons name="gift" size={26} color="#065F46" />
              </View>
              <TouchableOpacity
                onPress={() => setOfferModalVisible(false)}
                style={styles.modalCloseBtn}
              >
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Title & Tagline */}
            <Text style={styles.modalTitle}>Flat {discountLabel} Instant OFF</Text>
            <Text style={styles.modalSubtitle}>
              {activeCoupon?.description || activeCoupon?.title || `Special festive savings on your ${APP_NAME} orders!`}
            </Text>

            {/* Coupon Code Copy Box */}
            <View style={styles.couponCard}>
              <View>
                <Text style={styles.couponLabel}>COUPON CODE</Text>
                <Text style={styles.couponCodeText}>{couponCode}</Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleCopyCode}
                style={[styles.copyBtn, isCopied && styles.copyBtnSuccess]}
              >
                <Ionicons
                  name={isCopied ? 'checkmark-circle' : 'copy-outline'}
                  size={15}
                  color={isCopied ? '#FFFFFF' : '#065F46'}
                />
                <Text style={[styles.copyBtnText, isCopied && styles.copyBtnTextSuccess]}>
                  {isCopied ? 'APPLIED' : 'COPY CODE'}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Offer Terms */}
            <View style={styles.termsBox}>
              <View style={styles.termItem}>
                <Ionicons name="checkmark-circle" size={16} color="#059669" />
                <Text style={styles.termText}>Minimum order value: ₹{minOrderVal}</Text>
              </View>
              <View style={styles.termItem}>
                <Ionicons name="checkmark-circle" size={16} color="#059669" />
                <Text style={styles.termText}>Applicable on all farm fresh vegetables & groceries</Text>
              </View>
              <View style={styles.termItem}>
                <Ionicons name="checkmark-circle" size={16} color="#059669" />
                <Text style={styles.termText}>
                  {activeCoupon?.endDate ? `Valid till ${activeCoupon.endDate}` : 'Limited time active promo'}
                </Text>
              </View>
            </View>

            {/* Primary Action Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={handleApplyAndShop}
              style={styles.applyActionBtn}
            >
              <Text style={styles.applyActionBtnText}>Apply in Cart & Shop</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export const OfferStrip = React.memo(OfferStripComponent);

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 6,
  },
  offerStrip: {
    marginHorizontal: 16,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.2,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  offerStripLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
    marginRight: 8,
  },
  offerGiftIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerStripText: {
    color: '#065F46',
    fontSize: 12,
    flex: 1,
    fontWeight: '600',
  },
  tapToViewBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 2,
  },
  tapToViewText: {
    color: '#065F46',
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalGiftIconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#ECFDF5',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 16,
  },
  couponCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#065F46',
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  couponLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.6,
  },
  couponCodeText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 1,
    marginTop: 1,
  },
  copyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#065F46',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  copyBtnSuccess: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
  },
  copyBtnText: {
    color: '#065F46',
    fontSize: 11,
    fontWeight: '800',
  },
  copyBtnTextSuccess: {
    color: '#FFFFFF',
  },
  termsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    gap: 8,
    marginBottom: 18,
  },
  termItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  termText: {
    fontSize: 12,
    color: '#334155',
    fontWeight: '500',
    flex: 1,
  },
  applyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#065F46',
    paddingVertical: 13,
    borderRadius: 14,
    gap: 8,
  },
  applyActionBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
