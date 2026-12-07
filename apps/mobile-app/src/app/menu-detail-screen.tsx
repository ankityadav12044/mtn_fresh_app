import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  RefreshControl,
  TextInput,
  Share,
  Linking,
  Alert,
  Switch,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import {
  fetchCouponsApi,
  DbCouponItem,
  fetchSupportFaqsApi,
  SupportFaqsSettings,
  DEFAULT_SUPPORT_FAQS_SETTINGS,
  fetchWalletDetailsApi,
  WalletTransactionItem,
  fetchReferralStatsApi,
  buildClientReferralCode,
  isLegacyReferralPrefix,
} from '@/services/api';
import { APP_NAME, APP_VERSION, IS_FRUIT_MANDI } from '@/constants/branding';
import { useAuth } from '@/context/AuthContext';


export default function MenuDetailScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, syncLocalWalletBalance } = useAuth();
  const params = useLocalSearchParams<{ id?: string; title?: string; subtitle?: string }>();

  const id = params.id || 'general';
  const title = params.title || 'Profile Section';
  const subtitle = params.subtitle || 'Details & Management';

  // State for Coupons
  const [dbCoupons, setDbCoupons] = useState<DbCouponItem[]>([]);
  const [isLoadingCoupons, setIsLoadingCoupons] = useState(false);
  const [promoInput, setPromoInput] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [appliedPromoToast, setAppliedPromoToast] = useState<string | null>(null);

  // Fetch real coupons from MySQL database when coupons screen is active
  useEffect(() => {
    if (id === 'coupons') {
      let isMounted = true;
      setIsLoadingCoupons(true);
      fetchCouponsApi()
        .then((data) => {
          if (isMounted) setDbCoupons(data);
        })
        .catch((err) => console.warn('fetchCouponsApi error:', err))
        .finally(() => {
          if (isMounted) setIsLoadingCoupons(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [id]);

  // State for Customer Support & FAQs
  const [supportSettings, setSupportSettings] = useState<SupportFaqsSettings>(DEFAULT_SUPPORT_FAQS_SETTINGS);
  const [isLoadingSupport, setIsLoadingSupport] = useState(false);

  // Fetch dynamic Support & FAQs when support screen is active
  useEffect(() => {
    if (id === 'support') {
      let isMounted = true;
      setIsLoadingSupport(true);
      fetchSupportFaqsApi()
        .then((data) => {
          if (isMounted) setSupportSettings(data);
        })
        .catch((err) => console.warn('fetchSupportFaqsApi error:', err))
        .finally(() => {
          if (isMounted) setIsLoadingSupport(false);
        });
      return () => {
        isMounted = false;
      };
    }
  }, [id]);

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  // Filter active coupons (no end date OR end date >= today) and sort by newest id
  const activeCoupons = useMemo(() => {
    return dbCoupons
      .filter((c) => {
        if (!c.endDate) return true;
        return c.endDate >= todayStr;
      })
      .sort((a, b) => Number(b.id) - Number(a.id));
  }, [dbCoupons, todayStr]);

  // State for Support FAQ Accordion
  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);

  // State for Wallet & Referrals
  const initialWalletBal = IS_FRUIT_MANDI ? (parseFloat(user?.walletBalance || '0') || 0) : 250.0;
  const [walletBalance, setWalletBalance] = useState<number>(initialWalletBal);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransactionItem[]>([]);
  const [isLoadingWallet, setIsLoadingWallet] = useState(false);

  const fallbackBrandRefCode = useMemo(() => buildClientReferralCode(user), [user]);
  const [referralCode, setReferralCode] = useState<string>(() => {
    if (!IS_FRUIT_MANDI) return 'MTN-FRESH-99';
    const existing = (user?.referralCode || '').trim().toUpperCase();
    return !isLegacyReferralPrefix(existing) ? existing : buildClientReferralCode(user);
  });
  const [referrerReward, setReferrerReward] = useState<number>(150);
  const [refereeDiscount, setRefereeDiscount] = useState<number>(100);
  const [inviteTitle, setInviteTitle] = useState<string>('');
  const [inviteSubtitle, setInviteSubtitle] = useState<string>('');
  const [referralActivity, setReferralActivity] = useState<{
    totalEarned: number;
    friendsJoined: number;
    pendingBonus: number;
  }>({
    totalEarned: IS_FRUIT_MANDI ? 0 : 450,
    friendsJoined: IS_FRUIT_MANDI ? 0 : 3,
    pendingBonus: IS_FRUIT_MANDI ? 0 : 150,
  });

  const [isWalletOrReferRefreshing, setIsWalletOrReferRefreshing] = useState(false);

  const loadWalletAndReferData = useCallback(
    async (isActive: () => boolean = () => true, showSpinner = true) => {
      if (!IS_FRUIT_MANDI) return;
      if (id === 'wallet') {
        if (showSpinner) setIsLoadingWallet(true);
        try {
          const res = await fetchWalletDetailsApi(user?.id, user?.phone, user?.email);
          if (!isActive()) return;
          if (res.success) {
            setWalletBalance(res.walletBalance);
            setWalletTransactions(res.transactions);
            syncLocalWalletBalance(res.walletBalance);
          } else {
            setWalletBalance(parseFloat(user?.walletBalance || '0') || 0);
          }
        } finally {
          if (isActive() && showSpinner) setIsLoadingWallet(false);
        }
      } else if (id === 'refer') {
        const res = await fetchReferralStatsApi(user?.id, user?.phone, user?.email);
        if (!isActive()) return;
        if (res.success) {
          if (res.referralCode && !isLegacyReferralPrefix(res.referralCode)) {
            setReferralCode(res.referralCode);
          } else {
            setReferralCode(buildClientReferralCode({ ...user, referralCode: res.referralCode || user?.referralCode }));
          }
          setReferrerReward(res.referrerReward || 150);
          setRefereeDiscount(res.refereeDiscount || 100);
          setInviteTitle(res.inviteTitle || '');
          setInviteSubtitle(res.inviteSubtitle || '');
          setReferralActivity({
            totalEarned: res.totalEarned,
            friendsJoined: res.friendsJoined,
            pendingBonus: res.pendingBonus,
          });
        }
      }
    },
    [id, user?.id, user?.phone, user?.email, user?.walletBalance, user?.referralCode, syncLocalWalletBalance]
  );

  useFocusEffect(
    useCallback(() => {
      if (!IS_FRUIT_MANDI || (id !== 'wallet' && id !== 'refer')) return;
      let isMounted = true;
      loadWalletAndReferData(() => isMounted, true);
      return () => {
        isMounted = false;
      };
    }, [id, loadWalletAndReferData])
  );

  const handleRefreshWalletOrRefer = useCallback(async () => {
    if (!IS_FRUIT_MANDI || (id !== 'wallet' && id !== 'refer')) return;
    setIsWalletOrReferRefreshing(true);
    try {
      await loadWalletAndReferData(() => true, false);
    } finally {
      setIsWalletOrReferRefreshing(false);
    }
  }, [id, loadWalletAndReferData]);

  // State for Notifications Toggles
  const [notifOrder, setNotifOrder] = useState(true);

  // Handlers
  const handleCopyCode = (code: string) => {
    setCopiedCode(code);
    Alert.alert('🎉 Promo Code Copied!', `Code '${code}' copied. Apply it at checkout to get discount!`);
    setTimeout(() => {
      setCopiedCode(null);
    }, 2500);
  };

  const handleApplyPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const found = activeCoupons.find((c) => c.code.toUpperCase() === code);
    if (found) {
      setAppliedPromoToast(`Promo '${found.code}' is active! Apply it in Cart for checkout.`);
      Alert.alert(
        '🎉 Valid Promo Code!',
        `Code '${found.code}' gives ${found.discountType === 'percentage' ? `${found.amount}%` : `₹${found.amount}`} OFF on orders above ₹${found.minimumPurchase}.`,
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Apply in Cart',
            style: 'default',
            onPress: () => router.push({ pathname: '/cart', params: { promo: found.code } } as any),
          },
        ]
      );
    } else {
      Alert.alert(
        'Invalid or Expired Code',
        `Promo code '${code}' was not found among active offers. Please check code or try one from below.`
      );
    }
  };

  const handleShareReferral = async () => {
    const shareCode = IS_FRUIT_MANDI ? (referralCode || fallbackBrandRefCode) : 'REFER-SAVE100';
    const rewardTxt = IS_FRUIT_MANDI ? refereeDiscount : 100;
    try {
      await Share.share({
        message:
          `🛒 Join me on ${APP_NAME}! Get 15-minute delivery for fresh farm fruits, veggies & groceries.\n\nUse my referral code *${shareCode}* to get ₹${rewardTxt} OFF on your first order!`,
      });
    } catch (error) {
      Alert.alert('Referral Code', `Your referral code is: ${shareCode}`);
    }
  };

  const handleAddWalletMoney = (amount: number) => {
    setWalletBalance((prev) => prev + amount);
    Alert.alert('💰 Money Added!', `₹${amount} added successfully to your ${APP_NAME} Wallet. New balance: ₹${(walletBalance + amount).toFixed(2)}`);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Dynamic Header */}
      <LinearGradient colors={['#064E3B', '#065F46']} style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={styles.headerTextContainer}>
          <Text style={styles.headerTitle}>{title}</Text>
          <Text style={styles.headerSubtitle}>
            {id === 'coupons'
              ? isLoadingCoupons
                ? 'Loading active discounts...'
                : `${activeCoupons.length} active ${activeCoupons.length === 1 ? 'discount' : 'discounts'} available`
              : subtitle}
          </Text>
        </View>
      </LinearGradient>

      {/* Main Content Body according to section ID */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          IS_FRUIT_MANDI && (id === 'wallet' || id === 'refer') ? (
            <RefreshControl
              refreshing={isWalletOrReferRefreshing}
              onRefresh={handleRefreshWalletOrRefer}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          ) : undefined
        }
      >
        {/* ========================================================= */}
        {/* 1. COUPONS & PROMO CODES */}
        {/* ========================================================= */}
        {id === 'coupons' && (
          <View style={styles.sectionWrap}>
            {/* Promo Code Input Box */}
            <View style={styles.promoInputCard}>
              <View style={styles.promoInputRow}>
                <Ionicons name="pricetag-outline" size={20} color="#065F46" />
                <TextInput
                  style={styles.promoTextInput}
                  placeholder={activeCoupons.length > 0 ? `Enter Promo Code (e.g. ${activeCoupons[0].code})` : 'Enter Promo Code'}
                  placeholderTextColor="#94A3B8"
                  value={promoInput}
                  onChangeText={setPromoInput}
                  autoCapitalize="characters"
                />
                <TouchableOpacity
                  style={[styles.applyBtn, !promoInput.trim() && styles.applyBtnDisabled]}
                  disabled={!promoInput.trim()}
                  activeOpacity={0.8}
                  onPress={handleApplyPromo}
                >
                  <Text style={styles.applyBtnText}>APPLY</Text>
                </TouchableOpacity>
              </View>
              {appliedPromoToast && <Text style={styles.appliedToastText}>✅ {appliedPromoToast}</Text>}
            </View>

            {/* Banner */}
            <LinearGradient colors={['#EC4899', '#DB2777']} style={styles.heroGradientBanner}>
              <View style={{ flex: 1 }}>
                <View style={styles.heroBadgeTag}>
                  <Text style={styles.heroBadgeTagText}>ACTIVE PROMOTIONS</Text>
                </View>
                <Text style={styles.heroBannerTitle}>Save More On Your Daily Basket</Text>
                <Text style={styles.heroBannerSub}>Apply verified promo coupons at checkout to get instant discounts!</Text>
              </View>
              <MaterialCommunityIcons name="ticket-percent-outline" size={48} color="rgba(255,255,255,0.8)" />
            </LinearGradient>

            <Text style={styles.sectionHeaderTitle}>
              Available Promo Coupons ({isLoadingCoupons ? '...' : activeCoupons.length})
            </Text>

            {/* Coupons List */}
            {isLoadingCoupons ? (
              <View style={{ paddingVertical: 40, alignItems: 'center', justifyContent: 'center' }}>
                <ActivityIndicator size="large" color="#065F46" />
                <Text style={{ marginTop: 12, fontSize: 13, color: '#64748B', fontWeight: '500' }}>
                  Loading active coupons...
                </Text>
              </View>
            ) : activeCoupons.length === 0 ? (
              <View style={styles.emptyCouponsBox}>
                <Ionicons name="pricetag-outline" size={46} color="#CBD5E1" />
                <Text style={styles.emptyCouponsTitle}>No Active Coupons Right Now</Text>
                <Text style={styles.emptyCouponsSub}>
                  Keep an eye out! We regularly launch seasonal discounts and festive promo codes for fresh groceries.
                </Text>
              </View>
            ) : (
              activeCoupons.map((item) => (
                <View key={item.id} style={styles.couponCard}>
                  <View style={styles.couponCardTop}>
                    <View style={styles.couponCodeBadge}>
                      <Text style={styles.couponCodeText}>{item.code}</Text>
                    </View>
                    <View style={[styles.couponTypeBadge, { backgroundColor: '#F0FDF4' }]}>
                      <Text style={[styles.couponTypeBadgeText, { color: '#065F46' }]}>
                        {item.discountType === 'percentage' ? `${item.amount}% OFF` : `FLAT ₹${item.amount} OFF`}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.couponTitle}>{item.title}</Text>
                  {item.description ? <Text style={styles.couponDesc}>{item.description}</Text> : null}

                  <View style={styles.couponMetaRow}>
                    <View style={styles.couponMetaItem}>
                      <Ionicons name="cart-outline" size={13} color="#64748B" />
                      <Text style={styles.couponMetaText}>
                        {item.minimumPurchase > 0 ? `Valid on orders above ₹${item.minimumPurchase}` : 'No minimum order required'}
                      </Text>
                    </View>
                    <View style={styles.couponMetaItem}>
                      <Ionicons name="time-outline" size={13} color="#D97706" />
                      <Text style={[styles.couponMetaText, { color: '#D97706' }]}>
                        {item.endDate ? `Valid till ${item.endDate}` : 'Limited time deal'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.couponActionRow}>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.copyBtn}
                      onPress={() => handleCopyCode(item.code)}
                    >
                      <Ionicons
                        name={copiedCode === item.code ? 'checkmark-circle' : 'copy-outline'}
                        size={15}
                        color="#065F46"
                      />
                      <Text style={styles.copyBtnText}>
                        {copiedCode === item.code ? 'COPIED! ✅' : 'COPY CODE'}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      style={styles.useInCartBtn}
                      onPress={() =>
                        router.push({
                          pathname: '/cart',
                          params: { promo: item.code },
                        } as any)
                      }
                    >
                      <Text style={styles.useInCartText}>Apply in Cart</Text>
                      <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ========================================================= */}
        {/* 2. REFER & EARN */}
        {/* ========================================================= */}
        {id === 'refer' && (
          <View style={styles.sectionWrap}>
            {/* Hero Card */}
            <LinearGradient colors={['#059669', '#10B981']} style={styles.referHeroCard}>
              <View style={styles.referHeroIconBox}>
                <Ionicons name="gift" size={36} color="#059669" />
              </View>
              <Text style={styles.referHeroTitle}>
                {IS_FRUIT_MANDI
                  ? (inviteTitle || `Invite Friends & Earn ₹${referrerReward}`)
                  : 'Invite Friends & Earn ₹150'}
              </Text>
              <Text style={styles.referHeroSub}>
                {IS_FRUIT_MANDI
                  ? (inviteSubtitle || `Give your friend ₹${refereeDiscount} OFF on their 1st order and get ₹${referrerReward} cash added to your ${APP_NAME} Wallet!`)
                  : `Give your friend ₹100 OFF on their 1st order and get ₹150 cash added to your MTN Wallet!`}
              </Text>
            </LinearGradient>

            {/* Unique Referral Code Box */}
            <View style={styles.referCodeCard}>
              <Text style={styles.referCodeLabel}>YOUR UNIQUE REFERRAL CODE</Text>
              <View style={styles.referCodeDisplayRow}>
                <Text style={styles.referCodeText}>
                  {IS_FRUIT_MANDI ? (referralCode || fallbackBrandRefCode) : 'MTN-FRESH-99'}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.referCopyBtn}
                  onPress={() => handleCopyCode(IS_FRUIT_MANDI ? (referralCode || fallbackBrandRefCode) : 'MTN-FRESH-99')}
                >
                  <Ionicons name="copy-outline" size={16} color="#065F46" />
                  <Text style={styles.referCopyText}>
                    {copiedCode === (IS_FRUIT_MANDI ? (referralCode || fallbackBrandRefCode) : 'MTN-FRESH-99') ? 'COPIED' : 'COPY'}
                  </Text>
                </TouchableOpacity>
              </View>

              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.shareWhatsappBtn}
                onPress={handleShareReferral}
              >
                <Ionicons name="logo-whatsapp" size={20} color="#FFFFFF" />
                <Text style={styles.shareWhatsappText}>Share Code via WhatsApp</Text>
              </TouchableOpacity>
            </View>

            {/* How It Works */}
            <Text style={styles.sectionHeaderTitle}>How Refer & Earn Works</Text>
            <View style={styles.stepsCard}>
              <View style={styles.stepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>1</Text></View>
                <View style={styles.stepTextWrap}>
                  <Text style={styles.stepTitle}>Share Referral Code</Text>
                  <Text style={styles.stepDesc}>Send your code to friends, family, or WhatsApp groups.</Text>
                </View>
              </View>

              <View style={styles.stepDivider} />

              <View style={styles.stepRow}>
                <View style={styles.stepNumCircle}><Text style={styles.stepNumText}>2</Text></View>
                <View style={styles.stepTextWrap}>
                  <Text style={styles.stepTitle}>Friend Places 1st Order</Text>
                  <Text style={styles.stepDesc}>
                    Your friend gets flat ₹{IS_FRUIT_MANDI ? refereeDiscount : 100} OFF on fresh veggies or groceries.
                  </Text>
                </View>
              </View>

              <View style={styles.stepDivider} />

              <View style={styles.stepRow}>
                <View style={[styles.stepNumCircle, { backgroundColor: '#10B981' }]}><Text style={styles.stepNumText}>3</Text></View>
                <View style={styles.stepTextWrap}>
                  <Text style={styles.stepTitle}>
                    Get ₹{IS_FRUIT_MANDI ? referrerReward : 150} in {IS_FRUIT_MANDI ? `${APP_NAME} Wallet` : 'MTN Wallet'}
                  </Text>
                  <Text style={styles.stepDesc}>
                    ₹{IS_FRUIT_MANDI ? referrerReward : 150} {IS_FRUIT_MANDI ? `${APP_NAME} Cash` : 'MTN Cash'} is credited instantly to your wallet for shopping!
                  </Text>
                </View>
              </View>
            </View>

            {/* Earnings Summary */}
            <Text style={styles.sectionHeaderTitle}>Your Referral Activity</Text>
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>₹{referralActivity.totalEarned}</Text>
                <Text style={styles.statLbl}>Total Earned</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>{referralActivity.friendsJoined}</Text>
                <Text style={styles.statLbl}>Friends Joined</Text>
              </View>
              <View style={styles.statBox}>
                <Text style={styles.statVal}>₹{referralActivity.pendingBonus}</Text>
                <Text style={styles.statLbl}>Pending Bonus</Text>
              </View>
            </View>
          </View>
        )}

        {/* ========================================================= */}
        {/* 3. HELP & 7 DAYS CUSTOMER SUPPORT */}
        {/* ========================================================= */}
        {id === 'support' && (
          <View style={styles.sectionWrap}>
            {/* Quick Actions Card */}
            <Text style={styles.sectionHeaderTitle}>7 Days Customer Support</Text>
            <View style={styles.supportGrid}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.supportCard}
                onPress={() => {
                  const phoneDial = supportSettings.phoneRaw || supportSettings.phoneNumber.replace(/\D/g, '');
                  Linking.openURL(`tel:${phoneDial}`).catch(() =>
                    Alert.alert('Call Support', supportSettings.phoneNumber)
                  );
                }}
              >
                <View style={[styles.supportIconBox, { backgroundColor: '#F0FDF4' }]}>
                  <Ionicons name="call" size={24} color="#065F46" />
                </View>
                <Text style={styles.supportCardTitle}>Call Us</Text>
                <Text style={styles.supportCardSub}>{supportSettings.phoneNumber}</Text>
                <Text style={styles.supportTiming}>{supportSettings.phoneTiming}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.supportCard}
                onPress={() => {
                  Linking.openURL(`mailto:${supportSettings.emailAddress}`).catch(() =>
                    Alert.alert('Email Support', supportSettings.emailAddress)
                  );
                }}
              >
                <View style={[styles.supportIconBox, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="mail" size={24} color="#D97706" />
                </View>
                <Text style={styles.supportCardTitle}>Email Support</Text>
                <Text style={styles.supportCardSub} numberOfLines={1} adjustsFontSizeToFit>
                  {supportSettings.emailAddress}
                </Text>
                <Text style={styles.supportTiming}>{supportSettings.emailTiming}</Text>
              </TouchableOpacity>
            </View>

            {/* FAQs Accordion */}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, marginBottom: 4 }}>
              <Text style={[styles.sectionHeaderTitle, { marginTop: 0, marginBottom: 0 }]}>
                Frequently Asked Questions (FAQs)
              </Text>
              {isLoadingSupport && <ActivityIndicator size="small" color="#10B981" />}
            </View>

            <View style={styles.faqCard}>
              {supportSettings.faqs.map((item, idx) => (
                <View
                  key={item.id || idx}
                  style={[styles.faqItem, idx !== supportSettings.faqs.length - 1 && styles.faqBorder]}
                >
                  <TouchableOpacity
                    activeOpacity={0.7}
                    style={styles.faqQuestionRow}
                    onPress={() => setExpandedFaq(expandedFaq === idx ? null : idx)}
                  >
                    <Text style={styles.faqQuestionText}>{item.q}</Text>
                    <Ionicons
                      name={expandedFaq === idx ? 'chevron-up' : 'chevron-down'}
                      size={18}
                      color="#64748B"
                    />
                  </TouchableOpacity>

                  {expandedFaq === idx && (
                    <Text style={styles.faqAnswerText}>{item.a}</Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ========================================================= */}
        {/* 4. WALLET */}
        {/* ========================================================= */}
        {id === 'wallet' && (
          <View style={styles.sectionWrap}>
            {/* Balance Card */}
            <LinearGradient colors={['#D97706', '#B45309']} style={styles.walletHeaderCard}>
              <Text style={styles.walletHeaderLabel}>
                {IS_FRUIT_MANDI ? `${APP_NAME.toUpperCase()} WALLET BALANCE` : 'AVAILABLE BALANCE'}
              </Text>
              <Text style={styles.walletBalanceText}>₹{walletBalance.toFixed(2)}</Text>
              <Text style={styles.walletSubText}>
                {IS_FRUIT_MANDI
                  ? 'Credited directly by Store Admin, Referrals & Refunds'
                  : '100% usable on fresh vegetables & grocery orders'}
              </Text>

              {!IS_FRUIT_MANDI && (
                <View style={styles.quickAddRow}>
                  <Text style={styles.quickAddLabel}>Quick Add:</Text>
                  <TouchableOpacity style={styles.quickAddChip} onPress={() => handleAddWalletMoney(100)}>
                    <Text style={styles.quickAddChipText}>+ ₹100</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.quickAddChip} onPress={() => handleAddWalletMoney(250)}>
                    <Text style={styles.quickAddChipText}>+ ₹250</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.quickAddChip} onPress={() => handleAddWalletMoney(500)}>
                    <Text style={styles.quickAddChipText}>+ ₹500</Text>
                  </TouchableOpacity>
                </View>
              )}
            </LinearGradient>

            {/* Wallet Benefits */}
            <View style={styles.benefitsCard}>
              <View style={styles.benefitRow}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#D97706" />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={styles.benefitTitle}>
                    {IS_FRUIT_MANDI ? 'Admin Credited Wallet Balance' : '1-Click Instant Checkout'}
                  </Text>
                  <Text style={styles.benefitDesc}>
                    {IS_FRUIT_MANDI
                      ? `Balance added by ${APP_NAME} admin updates here automatically.`
                      : 'No OTP or bank redirection needed during order payment.'}
                  </Text>
                </View>
              </View>

              <View style={styles.stepDivider} />

              <View style={styles.benefitRow}>
                <Ionicons name="refresh-circle-outline" size={20} color="#059669" />
                <View style={{ marginLeft: 10, flex: 1 }}>
                  <Text style={styles.benefitTitle}>Instant Refund &amp; Referral Credits</Text>
                  <Text style={styles.benefitDesc}>
                    {IS_FRUIT_MANDI
                      ? `Referral bonuses and canceled-order refunds credit to your ${APP_NAME} Wallet.`
                      : 'Refunds for canceled items are credited to your wallet in 2 seconds.'}
                  </Text>
                </View>
              </View>
            </View>

            {/* Recent Wallet Transactions */}
            <Text style={styles.sectionHeaderTitle}>Recent Wallet History</Text>
            {IS_FRUIT_MANDI ? (
              isLoadingWallet ? (
                <View style={styles.emptyCouponsBox}>
                  <ActivityIndicator size="large" color="#D97706" />
                  <Text style={[styles.emptyCouponsSub, { marginTop: 10 }]}>Loading wallet history...</Text>
                </View>
              ) : walletTransactions.length === 0 ? (
                <View style={styles.emptyCouponsBox}>
                  <Ionicons name="wallet-outline" size={44} color="#CBD5E1" />
                  <Text style={styles.emptyCouponsTitle}>No Wallet Transactions Yet</Text>
                  <Text style={styles.emptyCouponsSub}>
                    Credits added by Store Admin, referral bonuses, or refunds will appear here.
                  </Text>
                </View>
              ) : (
                <View style={styles.transCard}>
                  {walletTransactions.map((tx, idx) => {
                    const isCredit = tx.txType !== 'debit';
                    return (
                      <React.Fragment key={tx.id}>
                        {idx > 0 && <View style={styles.stepDivider} />}
                        <View style={styles.transRow}>
                          <View
                            style={[
                              styles.transIconBox,
                              { backgroundColor: isCredit ? '#F0FDF4' : '#FEF2F2' },
                            ]}
                          >
                            <Ionicons
                              name={isCredit ? 'arrow-down' : 'arrow-up'}
                              size={16}
                              color={isCredit ? '#059669' : '#DC2626'}
                            />
                          </View>
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.transTitle}>{tx.title}</Text>
                            <Text style={styles.transDate}>
                              {tx.createdAt}{tx.description ? ` • ${tx.description}` : ''}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.transAmount,
                              { color: isCredit ? '#059669' : '#DC2626' },
                            ]}
                          >
                            {isCredit ? '+' : '-'} ₹{tx.amount.toFixed(2)}
                          </Text>
                        </View>
                      </React.Fragment>
                    );
                  })}
                </View>
              )
            ) : (
              <View style={styles.transCard}>
                <View style={styles.transRow}>
                  <View style={[styles.transIconBox, { backgroundColor: '#F0FDF4' }]}>
                    <Ionicons name="arrow-down" size={16} color="#059669" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.transTitle}>Referral Bonus Received</Text>
                    <Text style={styles.transDate}>Today, 02:15 PM • From Rahul</Text>
                  </View>
                  <Text style={[styles.transAmount, { color: '#059669' }]}>+ ₹150.00</Text>
                </View>

                <View style={styles.stepDivider} />

                <View style={styles.transRow}>
                  <View style={[styles.transIconBox, { backgroundColor: '#F0FDF4' }]}>
                    <Ionicons name="arrow-down" size={16} color="#059669" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.transTitle}>Order Refund (#MTN-8812)</Text>
                    <Text style={styles.transDate}>Yesterday, 06:40 PM</Text>
                  </View>
                  <Text style={[styles.transAmount, { color: '#059669' }]}>+ ₹100.00</Text>
                </View>
              </View>
            )}
          </View>
        )}

        {/* ========================================================= */}
        {/* 5. SAVED PAYMENT CARDS */}
        {/* ========================================================= */}
        {id === 'cards' && (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionHeaderTitle}>Saved Cards & Payment Modes</Text>

            <View style={styles.cardItem}>
              <View style={styles.cardItemLeft}>
                <Ionicons name="card" size={24} color="#2563EB" />
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.cardItemName}>HDFC Bank Debit Card</Text>
                  <Text style={styles.cardItemNum}>•••• •••• •••• 4092</Text>
                </View>
              </View>
              <View style={styles.defaultBadge}><Text style={styles.defaultBadgeText}>DEFAULT</Text></View>
            </View>

            <View style={styles.cardItem}>
              <View style={styles.cardItemLeft}>
                <Ionicons name="card" size={24} color="#7C3AED" />
                <View style={{ marginLeft: 12 }}>
                  <Text style={styles.cardItemName}>SBI Credit Card</Text>
                  <Text style={styles.cardItemNum}>•••• •••• •••• 8812</Text>
                </View>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.addCardBtn}
              onPress={() => Alert.alert('Add Payment Mode', 'Enter your card or UPI ID to save for fast checkout.')}
            >
              <Ionicons name="add-circle-outline" size={20} color="#065F46" />
              <Text style={styles.addCardBtnText}>Add New Card / UPI ID</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* ========================================================= */}
        {/* 6. NOTIFICATIONS & PREFERENCES */}
        {/* ========================================================= */}
        {id === 'notifications' && (
          <View style={styles.sectionWrap}>
            <Text style={styles.sectionHeaderTitle}>Notification Preferences</Text>

            <View style={styles.toggleCard}>
              <View style={styles.toggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleTitle}>Order Status Updates</Text>
                  <Text style={styles.toggleSub}>Receive live SMS & push alerts for delivery status</Text>
                </View>
                <Switch value={notifOrder} onValueChange={setNotifOrder} trackColor={{ false: '#CBD5E1', true: '#059669' }} />
              </View>
            </View>
          </View>
        )}

        {/* ========================================================= */}
        {/* 7. ABOUT & LEGAL TERMS */}
        {/* ========================================================= */}
        {id === 'about' && (
          <View style={styles.sectionWrap}>
            <View style={styles.aboutCard}>
              <View
                style={[
                  styles.aboutLogoBox,
                  IS_FRUIT_MANDI && styles.aboutLogoBoxFruitMandi,
                ]}
              >
                <Image
                  source={require('../../assets/images/logo.png')}
                  style={{ width: 64, height: 64 }}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.aboutAppName}>{APP_NAME}</Text>
              <Text style={styles.aboutAppVer}>Version {APP_VERSION}</Text>
              <Text style={styles.aboutAppDesc}>
                {APP_NAME} is dedicated to bringing farm-direct organic fruits, crisp vegetables, dairy, and daily essentials straight to your doorstep with guaranteed freshness.
              </Text>
            </View>

            <View style={styles.legalList}>
              <TouchableOpacity style={styles.legalRow} onPress={() => Alert.alert('Terms of Service', `${APP_NAME} Terms & Conditions apply to all orders.`)}>
                <Text style={styles.legalTitle}>Terms & Conditions</Text>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>
              <View style={styles.stepDivider} />
              <TouchableOpacity style={styles.legalRow} onPress={() => Alert.alert('Privacy Policy', `Your personal data is encrypted and protected under ${APP_NAME} Privacy Policy.`)}>
                <Text style={styles.legalTitle}>Privacy Policy</Text>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>
              <View style={styles.stepDivider} />
              <TouchableOpacity style={styles.legalRow} onPress={() => Alert.alert('Farm Fresh Pledge', '100% Quality guarantee sourced directly from local organic farms.')}>
                <Text style={styles.legalTitle}>Farm Quality Pledge</Text>
                <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Fallback for general menu items */}
        {id !== 'coupons' && id !== 'refer' && id !== 'support' && id !== 'wallet' && id !== 'cards' && id !== 'notifications' && id !== 'about' && (
          <View style={styles.genericCard}>
            <View style={styles.iconCircle}>
              <Ionicons name="sparkles" size={32} color="#065F46" />
            </View>
            <Text style={styles.cardTitle}>{title}</Text>
            <Text style={styles.cardText}>
              This feature is fully configured and active for your {APP_NAME} account.
            </Text>
            <TouchableOpacity activeOpacity={0.8} style={styles.actionBtn} onPress={() => router.back()}>
              <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
              <Text style={styles.actionBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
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
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTextContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#A7F3D0',
    marginTop: 1,
  },
  scrollContent: {
    padding: 16,
  },
  sectionWrap: {
    gap: 16,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#334155',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 6,
  },

  /* PROMO INPUT */
  promoInputCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  promoInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  promoTextInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  applyBtn: {
    backgroundColor: '#065F46',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  applyBtnDisabled: {
    backgroundColor: '#CBD5E1',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },
  appliedToastText: {
    marginTop: 8,
    fontSize: 12,
    color: '#059669',
    fontWeight: '700',
  },

  /* HERO BANNERS */
  heroGradientBanner: {
    borderRadius: 18,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
  },
  heroBadgeTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  heroBadgeTagText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
  },
  heroBannerTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  heroBannerSub: {
    color: 'rgba(255, 255, 255, 0.9)',
    fontSize: 12,
    marginTop: 2,
  },

  /* COUPON CARD */
  couponCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  couponCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  couponCodeBadge: {
    borderWidth: 1.5,
    borderColor: '#065F46',
    borderStyle: 'dashed',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F0FDF4',
  },
  couponCodeText: {
    color: '#065F46',
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 0.5,
  },
  couponTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  couponTypeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  couponTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  couponDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 12,
  },
  couponMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 10,
    marginBottom: 12,
  },
  couponMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  couponMetaText: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  couponActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  copyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingVertical: 9,
    borderRadius: 10,
  },
  copyBtnText: {
    color: '#065F46',
    fontWeight: '800',
    fontSize: 12,
  },
  useInCartBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingVertical: 9,
    borderRadius: 10,
  },
  useInCartText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 12,
  },

  /* REFER & EARN */
  referHeroCard: {
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
  },
  referHeroIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  referHeroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  referHeroSub: {
    fontSize: 12,
    color: '#D1FAE5',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  referCodeCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  referCodeLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  referCodeDisplayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginBottom: 12,
  },
  referCodeText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#065F46',
    letterSpacing: 1,
  },
  referCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  referCopyText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#065F46',
  },
  shareWhatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25D366',
    paddingVertical: 12,
    borderRadius: 12,
  },
  shareWhatsappText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  stepsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepNumCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  stepTextWrap: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  stepDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  stepDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#065F46',
  },
  statLbl: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },

  /* SUPPORT */
  supportGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  supportCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  supportIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  supportCardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  supportCardSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  supportTiming: {
    fontSize: 10,
    fontWeight: '700',
    color: '#059669',
    marginTop: 6,
  },
  liveOnlineBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 6,
  },
  onlineDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  onlineBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#10B981',
  },
  emailSupportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emailSupportTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  emailSupportSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  faqItem: {
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  faqBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  faqQuestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  faqQuestionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  faqAnswerText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 18,
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: 8,
  },

  /* WALLET */
  walletHeaderCard: {
    borderRadius: 20,
    padding: 20,
  },
  walletHeaderLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FEF3C7',
    letterSpacing: 0.5,
  },
  walletBalanceText: {
    fontSize: 32,
    fontWeight: '800',
    color: '#FFFFFF',
    marginVertical: 4,
  },
  walletSubText: {
    fontSize: 11,
    color: '#FEF3C7',
    marginBottom: 16,
  },
  quickAddRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  quickAddLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  quickAddChip: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  quickAddChipText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 11,
  },
  benefitsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  benefitTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
  },
  benefitDesc: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  transCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  transRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  transIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  transDate: {
    fontSize: 10,
    color: '#94A3B8',
    marginTop: 1,
  },
  transAmount: {
    fontSize: 13,
    fontWeight: '800',
  },

  /* CARDS */
  cardItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardItemName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardItemNum: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  defaultBadge: {
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  defaultBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#065F46',
  },
  addCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#065F46',
    borderStyle: 'dashed',
    paddingVertical: 12,
    borderRadius: 14,
    marginTop: 4,
  },
  addCardBtnText: {
    color: '#065F46',
    fontWeight: '800',
    fontSize: 13,
  },

  /* NOTIFICATIONS */
  toggleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  toggleSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },

  /* ABOUT */
  aboutCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  aboutLogoBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  aboutLogoBoxFruitMandi: {
    borderRadius: 16,
    overflow: 'hidden',
  },
  aboutAppName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  aboutAppVer: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
    marginTop: 2,
    marginBottom: 10,
  },
  aboutAppDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  legalList: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  legalTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },

  /* GENERIC FALLBACK */
  genericCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  cardText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  actionBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },

  /* CHAT MODAL */
  chatModalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  chatModalContainer: {
    backgroundColor: '#F8FAFC',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    height: '85%',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  chatAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  chatSubText: {
    fontSize: 10,
    color: '#059669',
    fontWeight: '700',
  },
  chatCloseBtn: {
    padding: 6,
  },
  chatBody: {
    flex: 1,
  },
  msgBubble: {
    maxWidth: '80%',
    padding: 12,
    borderRadius: 16,
    marginBottom: 10,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: '#065F46',
    borderBottomRightRadius: 2,
  },
  botBubble: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 2,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  msgText: {
    fontSize: 13,
    lineHeight: 18,
  },
  userMsgText: {
    color: '#FFFFFF',
  },
  botMsgText: {
    color: '#0F172A',
  },
  msgTime: {
    fontSize: 9,
    marginTop: 4,
    alignSelf: 'flex-end',
  },
  chatFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  chatInput: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCouponsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyCouponsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptyCouponsSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
});
