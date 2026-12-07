import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  Platform,
  Alert,
  Modal,
  TextInput,
  Animated,
  Easing,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useWishlist } from '@/context/WishlistContext';
import { useOrders } from '@/context/OrdersContext';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import {
  fetchCouponsApi,
  fetchWalletDetailsApi,
  fetchReferralStatsApi,
} from '@/services/api';
import { APP_NAME, APP_VERSION, IS_FRUIT_MANDI } from '@/constants/branding';
import { useKeyboardScroll } from '@/hooks/useKeyboardScroll';

interface MenuItem {
  id: string;
  title: string;
  subtitle?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  badge?: string;
  route?: string;
}

export default function ProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { totalWishlistCount, refreshWishlist } = useWishlist();
  const { totalOrdersCount, refreshOrders } = useOrders();
  const { totalAddressesCount, refreshAddresses } = useAddress();
  const { user, logout, updateUser, syncLocalWalletBalance } = useAuth();
  const [couponsCount, setCouponsCount] = useState<number | null>(null);
  const [liveWalletBalance, setLiveWalletBalance] = useState<number | null>(null);
  const [referRewardAmount, setReferRewardAmount] = useState<number>(150);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [logoutToast, setLogoutToast] = useState(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchProfileDynamicStats = useCallback(
    async (isActive: () => boolean = () => true) => {
      const todayStr = new Date().toISOString().split('T')[0];
      const tasks: Promise<unknown>[] = [
        fetchCouponsApi()
          .then((coupons) => {
            if (isActive() && Array.isArray(coupons)) {
              const activeCoupons = coupons.filter((c) => !c.endDate || c.endDate >= todayStr);
              setCouponsCount(activeCoupons.length);
            }
          })
          .catch(() => {}),
      ];

      if (IS_FRUIT_MANDI) {
        tasks.push(
          fetchWalletDetailsApi(user?.id, user?.phone, user?.email)
            .then((res) => {
              if (isActive() && res.success) {
                setLiveWalletBalance(res.walletBalance);
                syncLocalWalletBalance(res.walletBalance);
              }
            })
            .catch(() => {}),
          fetchReferralStatsApi(user?.id, user?.phone, user?.email)
            .then((res) => {
              if (isActive() && res.success) {
                setReferRewardAmount(res.referrerReward || 150);
              }
            })
            .catch(() => {})
        );
      }

      await Promise.allSettled(tasks);
    },
    [user?.id, user?.phone, user?.email, syncLocalWalletBalance]
  );

  const loadProfileDynamicStats = useCallback(() => {
    let isMounted = true;
    fetchProfileDynamicStats(() => isMounted);
    return () => {
      isMounted = false;
    };
  }, [fetchProfileDynamicStats]);

  const handleProfileRefresh = useCallback(async () => {
    if (!IS_FRUIT_MANDI) return;
    setIsRefreshing(true);
    try {
      await Promise.allSettled([
        refreshOrders(),
        refreshWishlist(),
        refreshAddresses(),
        fetchProfileDynamicStats(() => isMountedRef.current),
      ]);
    } finally {
      if (isMountedRef.current) {
        setIsRefreshing(false);
      }
    }
  }, [refreshOrders, refreshWishlist, refreshAddresses, fetchProfileDynamicStats]);

  // Fetch real active (non-expired) coupons count dynamically from database API
  useEffect(() => {
    return loadProfileDynamicStats();
  }, [loadProfileDynamicStats]);

  // User Profile State
  const userName = user?.name || 'Fresh Customer';
  const userPhone = user?.phone || '+91 92627 09660';
  const userEmail = user?.email || 'customer@fresh.mtechnova.in';

  // Edit Modal State & Animation Refs
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editNameInput, setEditNameInput] = useState('');
  const [editPhoneInput, setEditPhoneInput] = useState('');
  const [editEmailInput, setEditEmailInput] = useState('');
  const {
    scrollViewRef: editScrollRef,
    keyboardHeight: editKeyboardHeight,
    onFieldLayout: onEditFieldLayout,
    onFieldFocus: onEditFieldFocus,
  } = useKeyboardScroll(IS_FRUIT_MANDI && isEditModalOpen, 16);

  const editBackdropAnim = useRef(new Animated.Value(0)).current;
  const editSheetAnim = useRef(new Animated.Value(400)).current;

  const handleOpenEditModal = () => {
    setEditNameInput(userName);
    setEditPhoneInput(userPhone);
    setEditEmailInput(userEmail);
    setIsEditModalOpen(true);

    editBackdropAnim.setValue(0);
    editSheetAnim.setValue(400);

    Animated.parallel([
      Animated.timing(editBackdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(editSheetAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeEditModal = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(editBackdropAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(editSheetAnim, {
        toValue: 400,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsEditModalOpen(false);
      if (callback) callback();
    });
  };

  const handleSaveProfile = async () => {
    if (!editNameInput.trim()) {
      Alert.alert('Required Field', 'Please enter your name.');
      return;
    }
    await updateUser({
      name: editNameInput.trim(),
      phone: editPhoneInput.trim(),
      email: editEmailInput.trim(),
    });
    closeEditModal(() => {
      Alert.alert('✅ Profile Updated', 'Your profile details have been saved successfully.');
    });
  };

  const menuSections: { title: string; items: MenuItem[] }[] = useMemo(() => [
    {
      title: 'My Account & Orders',
      items: [
        {
          id: 'wishlist',
          title: 'My Wishlist & Saved Items',
          subtitle: 'View products saved for later',
          iconName: 'heart',
          iconColor: '#EF4444',
          badge: totalWishlistCount > 0 ? `${totalWishlistCount} ${totalWishlistCount === 1 ? 'ITEM' : 'ITEMS'}` : undefined,
          route: '/wishlist-screen',
        },
        {
          id: 'orders',
          title: 'Orders & Reorder',
          subtitle: 'View past orders & track live',
          iconName: 'receipt-outline',
          iconColor: '#065F46',
          badge: totalOrdersCount > 0 ? `${totalOrdersCount} ${totalOrdersCount === 1 ? 'ORDER' : 'ORDERS'}` : undefined,
          route: '/orders-screen',
        },
        {
          id: 'addresses',
          title: 'Delivery Addresses',
          subtitle: 'Home, Office & saved spots',
          iconName: 'location-outline',
          iconColor: '#2563EB',
          badge: totalAddressesCount > 0 ? `${totalAddressesCount} SAVED` : undefined,
          route: '/addresses-screen',
        },
      ],
    },
    {
      title: 'Offers & Benefits',
      items: [
        ...(IS_FRUIT_MANDI
          ? [
              {
                id: 'wallet',
                title: 'My Wallet',
                subtitle: `${APP_NAME} Wallet balance & history`,
                iconName: 'wallet-outline' as keyof typeof Ionicons.glyphMap,
                iconColor: '#D97706',
                badge: `₹${(liveWalletBalance ?? (parseFloat(user?.walletBalance || '0') || 0)).toFixed(0)}`,
              },
            ]
          : []),
        {
          id: 'coupons',
          title: 'Coupons & Promo Codes',
          subtitle: couponsCount !== null
            ? `${couponsCount} ${couponsCount === 1 ? 'discount' : 'discounts'} available`
            : 'Available discounts & offers',
          iconName: 'pricetag-outline',
          iconColor: '#EC4899',
          badge: couponsCount && couponsCount > 0 ? `${couponsCount} NEW` : undefined,
        },
        {
          id: 'refer',
          title: IS_FRUIT_MANDI ? `Refer & Earn ₹${referRewardAmount}` : 'Refer & Earn ₹150',
          subtitle: `Invite friends to ${APP_NAME}`,
          iconName: 'gift-outline',
          iconColor: '#10B981',
        },
      ],
    },
    {
      title: 'Support & Settings',
      items: [
        { id: 'support', title: 'Help & 7 Days Customer Support', subtitle: 'Call & email support executive', iconName: 'headset-outline', iconColor: '#3B82F6' },
        { id: 'notifications', title: 'Notifications & Preferences', subtitle: 'Manage order updates & alerts', iconName: 'notifications-outline', iconColor: '#6B7280' },
        { id: 'about', title: 'About & Legal Terms', subtitle: 'Privacy policy, T&C', iconName: 'information-circle-outline', iconColor: '#64748B' },
      ],
    },
  ], [totalWishlistCount, totalOrdersCount, totalAddressesCount, couponsCount, liveWalletBalance, referRewardAmount, user?.walletBalance]);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('light-content');
      if (IS_FRUIT_MANDI) {
        return loadProfileDynamicStats();
      }
    }, [loadProfileDynamicStats])
  );

  const handleMenuItemPress = (item: MenuItem) => {
    if (item.route) {
      router.push(item.route as any);
    } else {
      router.push({
        pathname: '/menu-detail-screen',
        params: { id: item.id, title: item.title, subtitle: item.subtitle || '' },
      } as any);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Header Profile Banner */}
      <LinearGradient
        colors={['#022C22', '#064E3B', '#065F46']}
        style={[styles.profileHeader, { paddingTop: insets.top + 14 }]}
      >
        {/* Ambient Mesh Glow Orbs */}
        <View style={styles.glowOrbTopRight} pointerEvents="none" />
        <View style={styles.glowOrbBottomLeft} pointerEvents="none" />

        {router.canGoBack() && (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.back()}
            style={styles.backBtnHeader}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        )}

        {/* Frosted Glass Profile Card */}
        <View style={styles.frostedGlassCard}>
          <View style={styles.profileInfoRow}>
            <View style={styles.avatarLarge}>
              <Ionicons name="storefront" size={26} color="#34D399" />
              <View style={styles.avatarBadgeDot} />
            </View>
            <View style={styles.profileTextContainer}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{userName}</Text>
                <Ionicons name="checkmark-circle" size={16} color="#34D399" />
              </View>
              <View style={styles.contactRow}>
                <Ionicons name="call" size={12} color="#A7F3D0" />
                <Text style={styles.userPhone}>{userPhone}</Text>
              </View>
              <View style={styles.contactRow}>
                <Ionicons name="mail" size={12} color="#A7F3D0" />
                <Text style={styles.userEmail}>{userEmail}</Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.editPillBtn}
              onPress={handleOpenEditModal}
            >
              <Ionicons name="create-outline" size={14} color="#FFFFFF" />
              <Text style={styles.editPillText}>Edit</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Glass Quick Stats Bar */}
        <View style={styles.glassQuickStatsBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.statCol}
            onPress={() => router.push('/orders-screen')}
          >
            <Text style={styles.statColVal}>{totalOrdersCount}</Text>
            <Text style={styles.statColLbl}>Orders 📦</Text>
          </TouchableOpacity>

          <View style={styles.statColDivider} />

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.statCol}
            onPress={() => router.push('/wishlist-screen')}
          >
            <Text style={styles.statColVal}>{totalWishlistCount}</Text>
            <Text style={styles.statColLbl}>Wishlist ❤️</Text>
          </TouchableOpacity>

          <View style={styles.statColDivider} />

          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.statCol}
            onPress={() => router.push('/addresses-screen')}
          >
            <Text style={styles.statColVal}>{totalAddressesCount}</Text>
            <Text style={styles.statColLbl}>Addresses 📍</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>

      {/* Menu List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.menuScrollContent}
        refreshControl={
          IS_FRUIT_MANDI ? (
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleProfileRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          ) : undefined
        }
      >
        {menuSections.map((section, sIdx) => (
          <View key={sIdx} style={styles.sectionContainer}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.cardGroup}>
              {section.items.map((item, iIdx) => (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.7}
                  onPress={() => handleMenuItemPress(item)}
                  style={[
                    styles.menuRow,
                    iIdx !== section.items.length - 1 && styles.menuRowBorder,
                  ]}
                >
                  <View style={[styles.iconBox, { backgroundColor: `${item.iconColor}15` }]}>
                    <Ionicons name={item.iconName} size={20} color={item.iconColor} />
                  </View>

                  <View style={styles.menuTextContainer}>
                    <Text style={styles.menuTitle}>{item.title}</Text>
                    {item.subtitle && (
                      <Text style={styles.menuSubtitle}>{item.subtitle}</Text>
                    )}
                  </View>

                  {item.badge && (
                    <View style={styles.itemBadge}>
                      <Text style={styles.itemBadgeText}>{item.badge}</Text>
                    </View>
                  )}

                  <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() =>
            Alert.alert('Log Out', `Are you sure you want to log out of ${APP_NAME}?`, [
              { text: 'Cancel', style: 'cancel' },
              {
                text: 'Log Out',
                style: 'destructive',
                onPress: async () => {
                  await logout();
                  setLogoutToast(true);
                  setTimeout(() => setLogoutToast(false), 3500);
                },
              },
            ])
          }
          style={styles.logoutBtn}
        >
          <Ionicons name="log-out-outline" size={18} color="#EF4444" />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        {/* Brand Footer */}
        <View style={styles.brandFooter}>
          <Image
            source={require('../../../assets/images/logo.png')}
            style={[
              styles.brandFooterLogo,
              IS_FRUIT_MANDI && styles.brandFooterLogoFruitMandi,
            ]}
            resizeMode="contain"
          />
          <Text style={styles.brandFooterVersion}>{APP_NAME} • v{APP_VERSION}</Text>
          <Text style={styles.brandFooterSlogan}>Fresh Vegetables & Fruits At Your Doorstep Everyday</Text>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* EDIT PROFILE MODAL */}
      <Modal
        visible={isEditModalOpen}
        transparent
        statusBarTranslucent
        animationType="none"
        onRequestClose={() => closeEditModal()}
      >
        <View style={styles.modalFullRoot}>
          {/* Full Screen Dark Backdrop Overlay (Fade In) */}
          <TouchableOpacity
            activeOpacity={1}
            style={StyleSheet.absoluteFill}
            onPress={() => closeEditModal()}
          >
            <Animated.View
              style={[
                styles.modalDarkBackdrop,
                { opacity: editBackdropAnim },
              ]}
            />
          </TouchableOpacity>

          {/* Slide-Up White Sheet Card (Slide Up) */}
          <Animated.View
            style={[
              styles.modalSheet,
              {
                paddingBottom: insets.bottom + 20,
                marginBottom: IS_FRUIT_MANDI ? editKeyboardHeight : 0,
                transform: [{ translateY: editSheetAnim }],
              },
            ]}
          >
            <View style={styles.modalDragPill} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Profile Details</Text>
              <TouchableOpacity onPress={() => closeEditModal()} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={20} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView
              ref={editScrollRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.modalBody,
                IS_FRUIT_MANDI && { paddingBottom: 28 },
              ]}
            >
              {/* Full Name */}
              <View style={styles.fieldGroup} onLayout={onEditFieldLayout('name')}>
                <Text style={styles.fieldLabel}>Full Name</Text>
                <View style={styles.fieldInputRow}>
                  <Ionicons name="person-outline" size={18} color="#065F46" />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Enter full name"
                    placeholderTextColor="#94A3B8"
                    value={editNameInput}
                    onChangeText={setEditNameInput}
                    onFocus={IS_FRUIT_MANDI ? onEditFieldFocus('name') : undefined}
                  />
                </View>
              </View>

              {/* Phone Number */}
              <View style={styles.fieldGroup} onLayout={onEditFieldLayout('phone')}>
                <Text style={styles.fieldLabel}>Mobile Number</Text>
                <View style={styles.fieldInputRow}>
                  <Ionicons name="call-outline" size={18} color="#065F46" />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Enter phone number"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={editPhoneInput}
                    onChangeText={setEditPhoneInput}
                    onFocus={IS_FRUIT_MANDI ? onEditFieldFocus('phone') : undefined}
                  />
                </View>
              </View>

              {/* Email Address */}
              <View style={styles.fieldGroup} onLayout={onEditFieldLayout('email')}>
                <Text style={styles.fieldLabel}>Email Address</Text>
                <View style={styles.fieldInputRow}>
                  <Ionicons name="mail-outline" size={18} color="#065F46" />
                  <TextInput
                    style={styles.fieldInput}
                    placeholder="Enter email address"
                    placeholderTextColor="#94A3B8"
                    keyboardType="email-address"
                    autoCapitalize="none"
                    value={editEmailInput}
                    onChangeText={setEditEmailInput}
                    onFocus={IS_FRUIT_MANDI ? onEditFieldFocus('email') : undefined}
                  />
                </View>
              </View>

              <TouchableOpacity activeOpacity={0.85} style={styles.saveProfileBtn} onPress={handleSaveProfile}>
                <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.saveProfileBtnText}>Save Changes</Text>
              </TouchableOpacity>
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>

      {/* Admin Order-Style Logout Toast Notification */}
      {logoutToast && (
        <View style={[styles.logoutToastCard, { top: insets.top + 16 }]}>
          <View style={styles.logoutToastIconBadge}>
            <Ionicons name="checkmark-circle" size={22} color="#065F46" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.logoutToastTitle}>Logged Out Successfully</Text>
            <Text style={styles.logoutToastSubtitle}>
              You have been safely signed out. See you soon on {APP_NAME}!
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setLogoutToast(false)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  profileHeader: {
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  glowOrbTopRight: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: 'rgba(16, 185, 129, 0.28)',
  },
  glowOrbBottomLeft: {
    position: 'absolute',
    bottom: -30,
    left: -30,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(52, 211, 153, 0.18)',
  },
  backBtnHeader: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  frostedGlassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    borderRadius: 20,
    padding: 14,
    marginVertical: 4,
  },
  profileInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarLarge: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: 'rgba(6, 78, 59, 0.8)',
    borderWidth: 2,
    borderColor: '#34D399',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  avatarBadgeDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#34D399',
    borderWidth: 2,
    borderColor: '#064E3B',
  },
  profileTextContainer: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  userName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  userPhone: {
    fontSize: 12,
    color: '#D1FAE5',
    fontWeight: '600',
  },
  userEmail: {
    fontSize: 11,
    color: '#D1FAE5',
    fontWeight: '500',
  },
  editPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignSelf: 'center',
  },
  editPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  glassQuickStatsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 16,
    marginTop: 10,
    paddingVertical: 10,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statColVal: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statColLbl: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A7F3D0',
    marginTop: 2,
  },
  statColDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuScrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  sectionContainer: {
    marginBottom: 18,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  cardGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  menuTextContainer: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E293B',
  },
  menuSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  itemBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginRight: 6,
  },
  itemBadgeText: {
    color: '#065F46',
    fontSize: 10,
    fontWeight: '800',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
    marginTop: 8,
  },
  logoutText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '700',
  },
  brandFooter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
    marginBottom: 8,
    gap: 4,
  },
  brandFooterLogo: {
    width: 60,
    height: 60,
    marginBottom: 4,
  },
  brandFooterLogoFruitMandi: {
    borderRadius: 14,
    overflow: 'hidden',
  },
  brandFooterVersion: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  brandFooterSlogan: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    textAlign: 'center',
  },
  /* EDIT PROFILE MODAL STYLES */
  modalFullRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  modalDarkBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    maxHeight: '85%',
  },
  modalDragPill: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
    alignSelf: 'center',
    marginBottom: 8,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalBody: {
    padding: 20,
    gap: 16,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  fieldInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  saveProfileBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#065F46',
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  saveProfileBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  logoutToastCard: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderLeftWidth: 4.5,
    borderLeftColor: '#065F46',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 10,
    elevation: 8,
  },
  logoutToastIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutToastTitle: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#065F46',
  },
  logoutToastSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 15,
  },
});
