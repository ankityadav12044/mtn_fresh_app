import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  Animated,
  Dimensions,
  Easing,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAddress } from '@/context/AddressContext';
import { APP_NAME, IS_FRUIT_MANDI } from '@/constants/branding';

import {
  fetchLiveSearchKeywords,
  DEFAULT_SEARCH_KEYWORDS,
  getDeliverySlotSettingsApi,
  calculateRoadDistanceKm,
  DeliverySlotSettings,
  DEFAULT_DELIVERY_SLOT_SETTINGS,
} from '@/services/api';
import { getCachedCoords } from '@/services/locationService';
import { useBannerTheme } from '@/services/bannerTheme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface StickyHeaderProps {
  scrollY: Animated.Value;
  onSearchPress?: () => void;
  onLocationPress?: () => void;
  onProfilePress?: () => void;
  forceSolid?: boolean;
  onHeaderHeightChange?: (height: number) => void;
}

export const StickyHeader: React.FC<StickyHeaderProps> = ({
  scrollY,
  onSearchPress,
  onLocationPress,
  onProfilePress,
  forceSolid = false,
  onHeaderHeightChange,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { defaultAddress, liveLocation, isDetectingLocation } = useAddress();

  const [slotSettings, setSlotSettings] = useState<DeliverySlotSettings>(DEFAULT_DELIVERY_SLOT_SETTINGS);

  useEffect(() => {
    let isMounted = true;
    getDeliverySlotSettingsApi().then((s) => {
      if (isMounted && s) setSlotSettings(s);
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const customerCoords = useMemo(() => {
    if (defaultAddress?.latitude && defaultAddress?.longitude) {
      return { lat: Number(defaultAddress.latitude), lng: Number(defaultAddress.longitude) };
    }
    if (liveLocation?.latitude && liveLocation?.longitude) {
      return { lat: Number(liveLocation.latitude), lng: Number(liveLocation.longitude) };
    }
    const cached = getCachedCoords();
    if (cached?.latitude && cached?.longitude) {
      return { lat: Number(cached.latitude), lng: Number(cached.longitude) };
    }
    return null;
  }, [defaultAddress, liveLocation]);

  const calculatedDistance = useMemo(() => {
    if (!customerCoords) return null;
    return calculateRoadDistanceKm(
      slotSettings.store_lat,
      slotSettings.store_lng,
      customerCoords.lat,
      customerCoords.lng,
      slotSettings.road_factor || 1.25
    );
  }, [customerCoords, slotSettings]);

  const quickLimit = slotSettings.quick_delivery_max_km || 5.0;
  const scheduledLimit = slotSettings.scheduled_delivery_max_km || 15.0;

  const { badgeText, badgeBg, badgeTextColor, badgeBorder } = useMemo(() => {
    if (calculatedDistance === null) {
      return {
        badgeText: `⚡ ${slotSettings.quick_delivery_time_text || '10 - 15 Mins'}`,
        badgeBg: '#DCFCE7',
        badgeTextColor: '#15803D',
        badgeBorder: '#BBF7D0',
      };
    }
    if (calculatedDistance > scheduledLimit) {
      return {
        badgeText: '🚫 Out of Area',
        badgeBg: '#FEE2E2',
        badgeTextColor: '#DC2626',
        badgeBorder: '#FECACA',
      };
    }
    if (calculatedDistance > quickLimit) {
      return {
        badgeText: '📅 Scheduled',
        badgeBg: '#FEF3C7',
        badgeTextColor: '#D97706',
        badgeBorder: '#FDE68A',
      };
    }
    return {
      badgeText: `⚡ ${slotSettings.quick_delivery_time_text || '10 - 15 Mins'}`,
      badgeBg: '#DCFCE7',
      badgeTextColor: '#15803D',
      badgeBorder: '#BBF7D0',
    };
  }, [calculatedDistance, quickLimit, scheduledLimit, slotSettings.quick_delivery_time_text]);

  const isLive = defaultAddress?.isLiveLocation || defaultAddress?.id === 'live_current_location';
  const addressTypeTag = defaultAddress?.type || 'Home';
  const addressArea = (defaultAddress?.area || defaultAddress?.street || defaultAddress?.city || '').trim();
  const flat = (defaultAddress?.flatNo || '').trim();

  // Clean, compact address for top header (Blinkit/Zepto style)
  const formattedAddress = defaultAddress
    ? isLive
      ? addressArea || 'Select Delivery Location'
      : addressArea
      ? `${addressTypeTag} • ${addressArea}`
      : flat
      ? `${addressTypeTag} • ${flat}`
      : `${addressTypeTag} • ${defaultAddress.city || 'Select Location'}`
    : isDetectingLocation
    ? 'Detecting location...'
    : 'Select Delivery Location';

  const handleLocationPress = () => {
    if (onLocationPress) {
      onLocationPress();
    } else {
      router.push('/addresses-screen');
    }
  };

  const handleProfile = () => {
    if (onProfilePress) {
      onProfilePress();
    } else {
      router.push('/profile-screen');
    }
  };

  const [keywords, setKeywords] = useState<string[]>(DEFAULT_SEARCH_KEYWORDS);
  const [keywordIndex, setKeywordIndex] = useState(0);
  const textAnim = useRef(new Animated.Value(0)).current;

  // Fetch live search keywords from database on mount
  useEffect(() => {
    let isMounted = true;
    fetchLiveSearchKeywords().then((liveKeywords) => {
      if (isMounted && liveKeywords && liveKeywords.length > 0) {
        setKeywords(liveKeywords);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleMicPress = (e: any) => {
    e.stopPropagation();
    router.push({ pathname: '/search', params: { voice: 'true' } });
  };

  // Vertical Slot-Machine / Ticker animation for rotating placeholder keywords
  useEffect(() => {
    if (keywords.length === 0) return;
    const tickerTimer = setInterval(() => {
      Animated.timing(textAnim, {
        toValue: 1,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        setKeywordIndex((prev) => (prev + 1) % keywords.length);
        textAnim.setValue(-1);
        Animated.timing(textAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.out(Easing.back(1.15)),
          useNativeDriver: true,
        }).start();
      });
    }, 3000);

    return () => clearInterval(tickerTimer);
  }, [textAnim, keywords.length]);

  // Opacity interpolation:

  // As user scrolls slightly (0 to 32px) — or immediately when hero banner is absent — use crisp white header
  const bgOpacity = forceSolid
    ? 1
    : scrollY.interpolate({
        inputRange: [0, 32],
        outputRange: [0, 1],
        extrapolate: 'clamp',
      });

  // A 'dark' banner theme keeps the dark content visible even before scrolling
  const isDarkTheme = useBannerTheme() === 'dark';

  // Light content (white text over dark hero banner) fades out
  const lightContentOpacity = forceSolid
    ? 0
    : scrollY.interpolate({
        inputRange: [0, 24],
        outputRange: isDarkTheme ? [0, 0] : [1, 0],
        extrapolate: 'clamp',
      });

  // Dark content (dark text over white sticky header) fades in
  const darkContentOpacity = forceSolid
    ? 1
    : scrollY.interpolate({
        inputRange: [10, 32],
        outputRange: isDarkTheme ? [1, 1] : [0, 1],
        extrapolate: 'clamp',
      });

  // On iOS, smoothly translate the header down when pulled so the pull-to-refresh spinner stays cleanly visible
  const headerTranslateY = Platform.OS === 'ios'
    ? scrollY.interpolate({
        inputRange: [-250, 0],
        outputRange: [250, 0],
        extrapolate: 'clamp',
      })
    : 0;

  const brandRowNode = (
    <View
      style={[
        styles.brandRow,
        IS_FRUIT_MANDI && styles.brandRowFruitMandi,
      ]}
    >
      {IS_FRUIT_MANDI ? (
        <View style={styles.brandLogoWrapper}>
          <Image
            source={require('../../../assets/images/logo.png')}
            style={styles.brandLogoImage}
            resizeMode="cover"
          />
        </View>
      ) : null}
      <View style={[styles.brandContainer, IS_FRUIT_MANDI && styles.brandContainerFruitMandi]}>
        <Animated.Text
          numberOfLines={1}
          ellipsizeMode="clip"
          style={[
            styles.brandTextLight,
            IS_FRUIT_MANDI && styles.brandTextLightFruitMandi,
            { opacity: lightContentOpacity },
          ]}
        >
          {APP_NAME}
        </Animated.Text>
        <Animated.Text
          numberOfLines={1}
          ellipsizeMode="clip"
          style={[
            styles.brandTextDark,
            IS_FRUIT_MANDI && styles.brandTextDarkFruitMandi,
            { opacity: darkContentOpacity },
          ]}
        >
          {APP_NAME}
        </Animated.Text>
      </View>

      <View
        style={[
          styles.deliveryPillBadge,
          { backgroundColor: badgeBg, borderColor: badgeBorder },
        ]}
      >
        <Text style={[styles.deliveryPillText, { color: badgeTextColor }]}>
          {badgeText}
        </Text>
      </View>
    </View>
  );

  const locationSelectorNode = (
    <TouchableOpacity
      activeOpacity={0.8}
      delayPressIn={0}
      onPress={handleLocationPress}
      style={[styles.locationContainer, IS_FRUIT_MANDI && styles.locationContainerFruitMandi]}
    >
      <View style={styles.locationIconWrapper}>
        <Animated.View style={{ opacity: lightContentOpacity }}>
          <Ionicons name="location-sharp" size={14} color="#FBBF24" />
        </Animated.View>
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: darkContentOpacity }]}
        >
          <Ionicons name="location-sharp" size={14} color="#065F46" />
        </Animated.View>
      </View>

      <View style={styles.locationTextWrapper}>
        <Animated.Text
          style={[styles.locationTitleLight, { opacity: lightContentOpacity }]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {formattedAddress}
        </Animated.Text>
        <Animated.Text
          style={[styles.locationTitleDark, StyleSheet.absoluteFill, { opacity: darkContentOpacity }]}
          numberOfLines={1}
          ellipsizeMode="tail"
        >
          {formattedAddress}
        </Animated.Text>
      </View>

      <View style={styles.chevronWrapper}>
        <Animated.View style={{ opacity: lightContentOpacity }}>
          <Ionicons name="chevron-down" size={13} color="#CBD5E1" />
        </Animated.View>
        <Animated.View
          style={[StyleSheet.absoluteFill, { opacity: darkContentOpacity }]}
        >
          <Ionicons name="chevron-down" size={13} color="#64748B" />
        </Animated.View>
      </View>
    </TouchableOpacity>
  );

  const profileButtonNode = (
    <TouchableOpacity
      activeOpacity={0.85}
      delayPressIn={0}
      onPress={handleProfile}
      style={styles.profileBtn}
    >
      <Animated.View
        style={[styles.avatarCircleLight, { opacity: lightContentOpacity }]}
      >
        <Ionicons name="person" size={17} color="#FFFFFF" />
      </Animated.View>
      <Animated.View
        style={[
          styles.avatarCircleDark,
          StyleSheet.absoluteFill,
          { opacity: darkContentOpacity },
        ]}
      >
        <Ionicons name="person" size={17} color="#065F46" />
      </Animated.View>
    </TouchableOpacity>
  );

  return (
    <Animated.View
      pointerEvents="box-none"
      onLayout={(e) => {
        const h = Math.ceil(e.nativeEvent.layout.height);
        if (h > 0) onHeaderHeightChange?.(h);
      }}
      style={[
        styles.stickyWrapper,
        Platform.OS === 'ios' && {
          transform: [{ translateY: headerTranslateY }],
        },
      ]}
    >
      {/* 1. Solid White Background Layer that fades in on slight scroll */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          styles.whiteBgLayer,
          { opacity: bgOpacity },
        ]}
      />

      {/* 2. Bottom Divider Border & Soft Shadow that fades in on scroll */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.bottomBorder,
          { opacity: bgOpacity },
        ]}
      />

      {/* 3. Header Interactive Content */}
      <View style={[styles.container, { paddingTop: insets.top + 6 }]}>
        {/* Top Mini Bar: Brand, Location & Profile */}
        {IS_FRUIT_MANDI ? (
          <View style={styles.topSectionFruitMandi}>
            <View style={styles.brandProfileRowFruitMandi}>
              {brandRowNode}
              {profileButtonNode}
            </View>
            {locationSelectorNode}
          </View>
        ) : (
          <View style={styles.topRow}>
            <View style={styles.brandLocationGroup}>
              {brandRowNode}
              {locationSelectorNode}
            </View>
            {profileButtonNode}
          </View>
        )}

        {/* Compact Search Bar with Animated Ticker */}
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={onSearchPress}
          style={styles.searchBar}
        >
          <View style={styles.searchInner}>
            <Ionicons name="search" size={18} color="#64748B" style={styles.searchIcon} />
            <View style={styles.tickerContainer}>
              <Text style={styles.searchPrefix}>Search </Text>
              <View style={styles.tickerMask}>
                <Animated.Text
                  style={[
                    styles.tickerAnimatedText,
                    {
                      opacity: textAnim.interpolate({
                        inputRange: [-1, 0, 1],
                        outputRange: [0, 1, 0],
                      }),
                      transform: [
                        {
                          translateY: textAnim.interpolate({
                            inputRange: [-1, 0, 1],
                            outputRange: [13, 0, -13],
                          }),
                        },
                      ],
                    },
                  ]}
                  numberOfLines={1}
                >
                  "{keywords[keywordIndex]}"
                </Animated.Text>
              </View>
            </View>
          </View>

          <View style={styles.searchActions}>
            <View style={styles.micDivider} />
            <TouchableOpacity
              style={styles.actionBtn}
              activeOpacity={0.7}
              onPress={handleMicPress}
            >
              <Ionicons name="mic" size={18} color="#065F46" />
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  stickyWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 999,
  },
  whiteBgLayer: {
    backgroundColor: '#FFFFFF',
  },
  bottomBorder: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 1,
    backgroundColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  container: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    minHeight: 46,
  },
  topSectionFruitMandi: {
    marginBottom: 10,
  },
  brandProfileRowFruitMandi: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 3,
  },
  brandLocationGroup: {
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  brandRowFruitMandi: {
    flex: 1,
    gap: 7,
    marginBottom: 0,
  },
  brandLogoWrapper: {
    width: 30,
    height: 30,
    borderRadius: 9,
    overflow: 'hidden',
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 2,
  },
  brandLogoImage: {
    width: 33,
    height: 33,
  },
  brandContainer: {
    position: 'relative',
    height: 26,
    width: 125,
    justifyContent: 'center',
  },
  brandContainerFruitMandi: {
    width: undefined,
    flexShrink: 1,
    minHeight: 26,
  },
  deliveryPillBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 999,
    borderWidth: 1,
  },
  deliveryPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  brandTextLight: {
    position: 'absolute',
    left: 0,
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    includeFontPadding: false,
    width: 130,
  },
  brandTextLightFruitMandi: {
    position: 'relative',
    left: undefined,
    width: undefined,
    fontSize: 18.5,
  },
  brandTextDark: {
    position: 'absolute',
    left: 0,
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.4,
    includeFontPadding: false,
    width: 130,
  },
  brandTextDarkFruitMandi: {
    position: 'absolute',
    left: 0,
    width: undefined,
    fontSize: 18.5,
  },
  locationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
    maxWidth: SCREEN_WIDTH - 95,
    alignSelf: 'flex-start',
  },
  locationContainerFruitMandi: {
    marginTop: 0,
    maxWidth: SCREEN_WIDTH - 36,
  },
  locationIconWrapper: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  locationTextWrapper: {
    flexShrink: 1,
    height: 18,
    justifyContent: 'center',
    position: 'relative',
  },
  locationTitleLight: {
    color: '#F1F5F9',
    fontSize: 12,
    fontWeight: '600',
  },
  locationTitleDark: {
    color: '#475569',
    fontSize: 12,
    fontWeight: '600',
  },
  chevronWrapper: {
    width: 13,
    height: 13,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  profileBtn: {
    position: 'relative',
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarCircleLight: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.55)',
  },
  avatarCircleDark: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 10.5,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  searchInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  searchIcon: {
    marginRight: 8,
  },
  tickerContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 20,
    overflow: 'hidden',
  },
  searchPrefix: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
  tickerMask: {
    flex: 1,
    height: 20,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  tickerAnimatedText: {
    color: '#0F172A',
    fontSize: 13,
    fontWeight: '700',
  },
  searchActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  micDivider: {
    width: 1,
    height: 18,
    backgroundColor: '#E2E8F0',
    marginRight: 8,
    marginLeft: 4,
  },
  actionBtn: {
    padding: 3,
  },
});
