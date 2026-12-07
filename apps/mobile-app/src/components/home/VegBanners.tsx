import React, { useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { fetchMidBanners, BannerItem, DASHBOARD_BASE_URL } from '@/services/api';
import { useDynamicHomeBanners } from '@/hooks/useDynamicHomeBanners';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DEFAULT_MID_BANNERS: BannerItem[] = [
  {
    id: '88',
    uri: `${DASHBOARD_BASE_URL}api/uploads/20251007071458.webp`,
    title: 'Seasonal Fruits',
    targetCategory: '9',
  },
  {
    id: '89',
    uri: `${DASHBOARD_BASE_URL}api/uploads/20251007071516.webp`,
    title: 'Apples & Pears',
    targetCategory: '10',
  },
  {
    id: '90',
    uri: `${DASHBOARD_BASE_URL}api/uploads/20251007071533.webp`,
    title: 'Tropical Fruits',
    targetCategory: '7',
  },
];

const MID_BANNERS_CACHE_KEY = '@mtn_cached_mid_banners_v1';

const VegBannersComponent: React.FC = () => {
  const router = useRouter();
  const banners = useDynamicHomeBanners({
    sectionType: 'mid',
    cacheKey: MID_BANNERS_CACHE_KEY,
    defaultBanners: DEFAULT_MID_BANNERS,
    fetchLegacyBanners: fetchMidBanners,
  });

  const handleBannerPress = (banner: BannerItem) => {
    if (banner.targetCategory) {
      router.push({
        pathname: '/(tabs)/category',
        params: { categoryId: banner.targetCategory },
      });
    }
  };

  const isSingle = banners.length === 1;
  const GAP = 12;
  const cardWidth = isSingle ? SCREEN_WIDTH - 32 : Math.round(SCREEN_WIDTH * 0.82);
  const sidePadding = isSingle ? 16 : Math.round((SCREEN_WIDTH - cardWidth) / 2);
  const cardHeight = isSingle ? Math.round((SCREEN_WIDTH - 32) * 0.48) : Math.round(cardWidth * 0.48);
  const snapInterval = cardWidth + GAP;

  const snapOffsets = useMemo(
    () => (isSingle ? undefined : banners.map((_, i) => i * snapInterval)),
    [banners, snapInterval, isSingle]
  );

  const scrollViewRef = useRef<ScrollView>(null);
  const activeIndexRef = useRef(0);
  const isInteractingRef = useRef(false);

  // Auto-scroll every 3.5 seconds
  useEffect(() => {
    if (banners.length <= 1) {
      activeIndexRef.current = 0;
      return;
    }

    const timer = setInterval(() => {
      if (isInteractingRef.current) return;
      const nextIndex = (activeIndexRef.current + 1) % banners.length;
      activeIndexRef.current = nextIndex;
      scrollViewRef.current?.scrollTo({
        x: nextIndex * snapInterval,
        animated: true,
      });
    }, 3500);

    return () => clearInterval(timer);
  }, [banners.length, snapInterval]);

  if (banners.length === 0) return null;

  const onScrollBeginDrag = () => {
    isInteractingRef.current = true;
  };

  const onMomentumScrollEnd = (e: any) => {
    isInteractingRef.current = false;
    const offsetX = e.nativeEvent.contentOffset.x;
    const index = Math.round(offsetX / snapInterval);
    if (index >= 0 && index < banners.length) {
      activeIndexRef.current = index;
    }
  };

  const onScrollEndDrag = () => {
    setTimeout(() => {
      isInteractingRef.current = false;
    }, 400);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: sidePadding, gap: GAP },
        ]}
        scrollEnabled={!isSingle}
        decelerationRate="fast"
        snapToOffsets={snapOffsets}
        disableIntervalMomentum={true}
        nestedScrollEnabled={true}
        overScrollMode="never"
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        onMomentumScrollEnd={onMomentumScrollEnd}
      >
        {banners.map((banner) => (
          <TouchableOpacity
            key={banner.id}
            activeOpacity={0.92}
            onPress={() => handleBannerPress(banner)}
            style={[styles.cardContainer, { width: cardWidth, height: cardHeight }]}
          >
            <Image
              source={{ uri: banner.uri }}
              style={styles.bannerImage}
              resizeMode="cover"
              fadeDuration={0}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

export const VegBanners = React.memo(VegBannersComponent);

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  scrollContent: {
    alignItems: 'center',
  },
  cardContainer: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
  },
});
