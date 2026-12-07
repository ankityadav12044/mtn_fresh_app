import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  StyleSheet,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { fetchLastBanners, BannerItem, DASHBOARD_BASE_URL } from '@/services/api';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { useDynamicHomeBanners } from '@/hooks/useDynamicHomeBanners';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const DEFAULT_LAST_BANNERS: BannerItem[] = [
  {
    id: '64',
    uri: `${DASHBOARD_BASE_URL}api/uploads/20250824042613.png`,
    title: 'Fresh Specials',
  },
];

const LAST_BANNERS_CACHE_KEY = '@mtn_cached_last_banners_v1';

const VegFruitBannersComponent: React.FC = () => {
  const router = useRouter();
  const { width: windowWidth } = useWindowDimensions();
  const viewportWidth = windowWidth > 0 ? windowWidth : SCREEN_WIDTH;
  const banners = useDynamicHomeBanners({
    sectionType: 'last',
    cacheKey: LAST_BANNERS_CACHE_KEY,
    defaultBanners: DEFAULT_LAST_BANNERS,
    fetchLegacyBanners: fetchLastBanners,
  });
  const [bannerHeights, setBannerHeights] = useState<Record<string, number>>({});

  // Measure dynamic intrinsic height for each banner image to achieve auto height
  useEffect(() => {
    banners.forEach((banner) => {
      if (banner.uri) {
        Image.getSize(
          banner.uri,
          (w, h) => {
            if (w > 0 && h > 0) {
              const autoHeight = Math.round((viewportWidth * h) / w);
              setBannerHeights((prev) => ({
                ...prev,
                [banner.id]: autoHeight,
              }));
            }
          },
          () => {}
        );
      }
    });
  }, [banners, viewportWidth]);

  const handleBannerPress = (banner: BannerItem) => {
    if (banner.targetCategory) {
      router.push({
        pathname: '/(tabs)/category',
        params: { categoryId: banner.targetCategory },
      });
    }
  };

  const isSingle = banners.length === 1;
  const GAP = IS_FRUIT_MANDI ? 0 : 12;
  const cardWidth = IS_FRUIT_MANDI
    ? viewportWidth
    : isSingle
    ? SCREEN_WIDTH - 32
    : Math.round(SCREEN_WIDTH * 0.82);
  const sidePadding = IS_FRUIT_MANDI
    ? 0
    : isSingle
    ? 16
    : Math.round((SCREEN_WIDTH - cardWidth) / 2);
  const firstBannerMeasuredHeight = banners[0]?.id ? bannerHeights[banners[0].id] : undefined;
  const fruitMandiHeight = firstBannerMeasuredHeight
    ? Math.min(
        Math.max(firstBannerMeasuredHeight, Math.round(viewportWidth * 0.42)),
        Math.round(viewportWidth * 0.58)
      )
    : Math.round(viewportWidth * 0.48);
  const cardHeight = IS_FRUIT_MANDI
    ? fruitMandiHeight
    : isSingle
    ? Math.round((SCREEN_WIDTH - 32) * 0.48)
    : Math.round(cardWidth * 0.48);
  const snapInterval = cardWidth + GAP;

  const snapOffsets = useMemo(
    () => (isSingle || IS_FRUIT_MANDI ? undefined : banners.map((_, i) => i * snapInterval)),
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
        pagingEnabled={IS_FRUIT_MANDI && !isSingle}
        showsHorizontalScrollIndicator={false}
        style={IS_FRUIT_MANDI ? { width: viewportWidth } : undefined}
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
            style={[
              styles.bannerCard,
              IS_FRUIT_MANDI && styles.fmFullWidthCard,
              { width: cardWidth, height: cardHeight },
            ]}
          >
            <Image
              source={{ uri: banner.uri }}
              style={[styles.bannerImage, IS_FRUIT_MANDI && styles.fmFullWidthImage]}
              resizeMode="cover"
              fadeDuration={0}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

export const VegFruitBanners = React.memo(VegFruitBannersComponent);

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  scrollContent: {
    alignItems: 'center',
  },
  bannerCard: {
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#F1F5F9',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  fmFullWidthCard: {
    borderRadius: 0,
    shadowOpacity: 0,
    elevation: 0,
  },
  bannerImage: {
    width: '100%',
    height: '100%',
    borderRadius: 24,
  },
  fmFullWidthImage: {
    borderRadius: 0,
  },
});
