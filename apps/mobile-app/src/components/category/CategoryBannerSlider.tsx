import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { BannerItem } from '@/services/api';

interface CategoryBannerSliderProps {
  banners: BannerItem[];
  width: number;
  onBannerPress?: (banner: BannerItem) => void;
}

export const CategoryBannerSlider: React.FC<CategoryBannerSliderProps> = ({
  banners,
  width,
  onBannerPress,
}) => {
  const scrollRef = useRef<any>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  const isDraggingRef = useRef(false);

  const slideWidth = Math.max(180, Math.floor(width));
  // Strict 2:1 aspect ratio matching Admin Banner Setup (1080x540)
  const slideHeight = Math.round(slideWidth / 2);

  useEffect(() => {
    setActiveIndex(0);
    activeIndexRef.current = 0;
    scrollRef.current?.scrollTo({ x: 0, animated: false });
  }, [banners]);

  useEffect(() => {
    if (!banners || banners.length <= 1) return;

    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      const next = (activeIndexRef.current + 1) % banners.length;
      activeIndexRef.current = next;
      setActiveIndex(next);
      scrollRef.current?.scrollTo({ x: next * slideWidth, animated: true });
    }, 4000);

    return () => clearInterval(timer);
  }, [banners, slideWidth]);

  if (!banners || banners.length === 0) {
    return null;
  }

  const handleScrollEnd = (e: any) => {
    isDraggingRef.current = false;
    const x = e?.nativeEvent?.contentOffset?.x || 0;
    const idx = Math.round(x / slideWidth);
    if (idx >= 0 && idx < banners.length) {
      activeIndexRef.current = idx;
      setActiveIndex(idx);
    }
  };

  return (
    <View style={[styles.sliderWrap, { width: slideWidth, height: slideHeight }]}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEnabled={banners.length > 1}
        decelerationRate="fast"
        nestedScrollEnabled={true}
        overScrollMode="never"
        onScrollBeginDrag={() => {
          isDraggingRef.current = true;
        }}
        onScrollEndDrag={() => {
          setTimeout(() => {
            isDraggingRef.current = false;
          }, 300);
        }}
        onMomentumScrollEnd={handleScrollEnd}
        style={{ width: slideWidth, height: slideHeight }}
      >
        {banners.map((banner) => (
          <TouchableOpacity
            key={banner.id}
            activeOpacity={0.92}
            onPress={() => onBannerPress?.(banner)}
            style={{ width: slideWidth, height: slideHeight }}
          >
            <Image
              source={{ uri: banner.uri }}
              style={styles.bannerImg}
              resizeMode="cover"
              fadeDuration={0}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>

      {banners.length > 1 ? (
        <View style={styles.dotsContainer} pointerEvents="none">
          <View style={styles.dotsPill}>
            {banners.map((b, idx) => (
              <View
                key={b.id || idx}
                style={[styles.dot, idx === activeIndex ? styles.dotActive : styles.dotInactive]}
              />
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  sliderWrap: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  bannerImg: {
    width: '100%',
    height: '100%',
  },
  dotsContainer: {
    position: 'absolute',
    bottom: 7,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  dotsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.42)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 999,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  dotActive: {
    width: 14,
    backgroundColor: '#FFFFFF',
  },
  dotInactive: {
    width: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.45)',
  },
});
