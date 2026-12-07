import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  StyleSheet,
  View,
  TouchableOpacity,
  ScrollView,
  Image,
  Dimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
  Animated,
  AppState,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import {
  fetchMainBanners,
  fetchLiveMainBanners,
  BannerItem,
  DASHBOARD_BASE_URL,
} from "@/services/api";
import { IS_FRUIT_MANDI } from "@/constants/branding";
import { setBannerTheme } from "@/services/bannerTheme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

import AsyncStorage from "@react-native-async-storage/async-storage";

interface HeroHeaderContainerProps {
  scrollY?: Animated.Value;
  onProfilePress?: () => void;
  onLocationPress?: () => void;
  onSearchPress?: () => void;
  stickyHeaderHeight?: number;
  onHasBannerChange?: (hasBanner: boolean) => void;
}

const DEFAULT_MAIN_BANNERS: BannerItem[] = [
  {
    id: "95",
    uri: `${DASHBOARD_BASE_URL}api/uploads/20260926022129.png`,
    title: "MIX DRY FRUITS & FRESH PRODUCE",
    tagline: "Handpicked daily & delivered directly to your doorstep",
    targetCategory: "7",
  },
];

const MAIN_BANNERS_CACHE_KEY = "@mtn_cached_main_banners_v1";

// Full-width banner anchored to the bottom, so no side or bottom content gets cut.
// The space left above (behind the header) is filled with a blurred copy of the same image.
const BannerImage: React.FC<{ uri: string; maxHeight: number }> = ({ uri, maxHeight }) => {
  const [aspectRatio, setAspectRatio] = useState(1000 / 850);
  const height = Math.min(maxHeight, SCREEN_WIDTH / aspectRatio);

  return (
    <View style={styles.backgroundImage}>
      <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={25} />
      <Image
        source={{ uri }}
        style={[styles.bannerArtwork, { height }]}
        resizeMode="contain"
        onLoad={({ nativeEvent: { source } }) => {
          if (source.width && source.height) setAspectRatio(source.width / source.height);
        }}
      />
    </View>
  );
};

const HeroHeaderContainerComponent: React.FC<HeroHeaderContainerProps> = ({
  stickyHeaderHeight,
  onHasBannerChange,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // Fruit Mandi phones use exact 1:1 square hero container; other clients use 1000:850 box
  const containerHeight = IS_FRUIT_MANDI
    ? SCREEN_WIDTH <= 600
      ? SCREEN_WIDTH
      : Math.max(340, insets.top + 280)
    : SCREEN_WIDTH * 0.85;

  // Fruit Mandi starts empty and relies on live server truth so deleted banners never show as fallback dummies
  const [sliderImages, setSliderImages] = useState<BannerItem[]>(
    IS_FRUIT_MANDI ? [] : DEFAULT_MAIN_BANNERS,
  );
  const [measuredHeights, setMeasuredHeights] = useState<
    Record<string, number>
  >({});
  const [activeIndex, setActiveIndex] = useState(0);
  const activeIndexRef = useRef(0);
  activeIndexRef.current = activeIndex;
  const isDraggingRef = useRef(false);
  const liveConfirmedRef = useRef(false);
  const lastLiveSyncTimeRef = useRef(0);
  const sliderRef = useRef<React.ComponentRef<typeof ScrollView>>(null);

  useEffect(() => {
    if (IS_FRUIT_MANDI) {
      onHasBannerChange?.(sliderImages.length > 0);
    }
  }, [sliderImages.length, onHasBannerChange]);

  // Measure banner natural heights on Fruit Mandi so taller creatives anchor strictly at the bottom without cropping bottom artwork
  useEffect(() => {
    if (!IS_FRUIT_MANDI) return;
    let isMounted = true;
    sliderImages.forEach((b) => {
      if (!b.uri) return;
      Image.getSize(
        b.uri,
        (w, h) => {
          if (isMounted && w > 0 && h > 0) {
            const scaledHeight = Math.round((SCREEN_WIDTH * h) / w);
            setMeasuredHeights((prev) =>
              prev[b.id] === scaledHeight
                ? prev
                : { ...prev, [b.id]: scaledHeight },
            );
          }
        },
        () => {},
      );
    });
    return () => {
      isMounted = false;
    };
  }, [sliderImages]);

  const syncFruitMandiLive = useCallback((isActive: () => boolean) => {
    fetchLiveMainBanners(true)
      .then(({ items, confirmed }) => {
        if (!isActive() || !confirmed) return;
        liveConfirmedRef.current = true;
        lastLiveSyncTimeRef.current = Date.now();

        if (items.length === 0) {
          setSliderImages([]);
          setActiveIndex(0);
          AsyncStorage.removeItem(MAIN_BANNERS_CACHE_KEY).catch(() => {});
        } else {
          items.forEach((b) => {
            if (b.uri) Image.prefetch(b.uri).catch(() => {});
          });
          setSliderImages(items);
          if (activeIndexRef.current >= items.length) {
            setActiveIndex(0);
            sliderRef.current?.scrollTo({ x: 0, animated: false });
          }
          AsyncStorage.setItem(
            MAIN_BANNERS_CACHE_KEY,
            JSON.stringify(items),
          ).catch(() => {});
        }
      })
      .catch((err) => {
        console.warn("Could not load live main banners:", err);
      });
  }, []);

  // Tell the header and status bar which colour suits the banner on screen
  const activeTheme = sliderImages[activeIndex]?.textTheme ?? 'light';
  useEffect(() => {
    setBannerTheme(activeTheme);
  }, [activeTheme]);

  // Load from local storage cache instantly, then fetch fresh from backend in background
  useEffect(() => {
    let isMounted = true;

    // 1. Instant disk cache read (0ms), guarded so it cannot overwrite already-confirmed live response
    AsyncStorage.getItem(MAIN_BANNERS_CACHE_KEY)
      .then((cached) => {
        if (isMounted && cached && !liveConfirmedRef.current) {
          try {
            const parsed: BannerItem[] = JSON.parse(cached);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setSliderImages(parsed);
            }
          } catch {}
        }
      })
      .catch(() => {});

    // 2. Fetch fresh live banners from backend database
    if (IS_FRUIT_MANDI) {
      syncFruitMandiLive(() => isMounted);
    } else {
      fetchMainBanners()
        .then((banners) => {
          if (isMounted && banners && banners.length > 0) {
            // Pre-fetch images before swapping so user never sees white/blank image
            banners.forEach((b) => {
              if (b.uri) Image.prefetch(b.uri).catch(() => {});
            });

            setSliderImages(banners);
            AsyncStorage.setItem(
              MAIN_BANNERS_CACHE_KEY,
              JSON.stringify(banners),
            ).catch(() => {});
          }
        })
        .catch((err) => {
          console.warn("Could not load main banners:", err);
        });
    }

    return () => {
      isMounted = false;
    };
  }, [syncFruitMandiLive]);

  // Re-sync live banners whenever user focuses Home tab or resumes the app on Fruit Mandi
  useFocusEffect(
    useCallback(() => {
      if (!IS_FRUIT_MANDI) return;
      if (Date.now() - lastLiveSyncTimeRef.current < 1200) return;

      let isMounted = true;
      syncFruitMandiLive(() => isMounted);
      return () => {
        isMounted = false;
      };
    }, [syncFruitMandiLive]),
  );

  useEffect(() => {
    if (!IS_FRUIT_MANDI) return;
    let isMounted = true;
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState !== "active") return;
      if (Date.now() - lastLiveSyncTimeRef.current < 1200) return;
      syncFruitMandiLive(() => isMounted);
    });
    return () => {
      isMounted = false;
      sub.remove();
    };
  }, [syncFruitMandiLive]);

  const handleBannerPress = (banner?: BannerItem) => {
    if (banner?.targetCategory) {
      router.push({
        pathname: "/(tabs)/category",
        params: { categoryId: banner.targetCategory },
      });
    }
  };

  // Auto-scroll slider every 4.5 seconds with drag-protection
  useEffect(() => {
    if (sliderImages.length <= 1) return;
    const timer = setInterval(() => {
      if (isDraggingRef.current) return;
      const nextIndex = (activeIndexRef.current + 1) % sliderImages.length;
      sliderRef.current?.scrollTo({
        x: nextIndex * SCREEN_WIDTH,
        animated: true,
      });
      setActiveIndex(nextIndex);
    }, 4500);

    return () => clearInterval(timer);
  }, [sliderImages.length]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollPosition = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollPosition / SCREEN_WIDTH);
    if (index !== activeIndex && index >= 0 && index < sliderImages.length) {
      setActiveIndex(index);
    }
  };

  const headerSpacerHeight = insets.top + 104;

  // On Fruit Mandi, when no active main banner exists, collapse green hero backdrop and extra spacing completely
  if (IS_FRUIT_MANDI && sliderImages.length === 0) {
    const collapsedHeight =
      stickyHeaderHeight && stickyHeaderHeight > 0
        ? stickyHeaderHeight
        : insets.top + 129;
    return (
      <View
        style={{
          width: "100%",
          height: collapsedHeight,
          backgroundColor: "#FFFFFF",
        }}
      />
    );
  }

  return (
    <View style={[styles.container, { height: containerHeight }]}>
      {/* 1. Background Image Slider */}
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        {sliderImages.length > 0 ? (
          <ScrollView
            ref={sliderRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            scrollEnabled={sliderImages.length > 1}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onScrollBeginDrag={() => {
              isDraggingRef.current = true;
            }}
            onScrollEndDrag={() => {
              isDraggingRef.current = false;
            }}
            onMomentumScrollEnd={(e) => {
              isDraggingRef.current = false;
              handleScroll(e);
            }}
            decelerationRate="fast"
            nestedScrollEnabled={true}
            overScrollMode="never"
            removeClippedSubviews={false}
            style={StyleSheet.absoluteFill}
          >
            {sliderImages.map((item) => {
              if (!IS_FRUIT_MANDI) {
                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.92}
                    onPress={() => handleBannerPress(item)}
                    style={{ width: SCREEN_WIDTH, height: containerHeight }}
                  >
                    <BannerImage uri={item.uri} maxHeight={containerHeight} />
                  </TouchableOpacity>
                );
              }
              const resolvedHeight =
                measuredHeights[item.id] || SCREEN_WIDTH;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.92}
                  onPress={() => handleBannerPress(item)}
                  style={{
                    width: SCREEN_WIDTH,
                    height: containerHeight,
                    overflow: "hidden",
                  }}
                >
                  <Image
                    source={{ uri: item.uri }}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                    blurRadius={25}
                  />
                  <Image
                    source={{ uri: item.uri }}
                    style={{
                      position: "absolute",
                      left: 0,
                      bottom: 0,
                      width: SCREEN_WIDTH,
                      height: resolvedHeight,
                    }}
                    resizeMode="contain"
                    onLoad={({ nativeEvent }) => {
                      const w = nativeEvent?.source?.width;
                      const h = nativeEvent?.source?.height;
                      if (w > 0 && h > 0) {
                        const scaled = Math.round((SCREEN_WIDTH * h) / w);
                        setMeasuredHeights((prev) =>
                          prev[item.id] === scaled
                            ? prev
                            : { ...prev, [item.id]: scaled },
                        );
                      }
                    }}
                  />
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : (
          <LinearGradient
            colors={["#062E1B", "#0A3F26", "#042114"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* Subtle top vignette for status bar readability without darkening the banner artwork */}
        <LinearGradient
          colors={
            activeTheme === "dark"
              ? ["rgba(255, 255, 255, 0.45)", "rgba(255, 255, 255, 0.0)", "rgba(255, 255, 255, 0.0)"]
              : ["rgba(0, 0, 0, 0.35)", "rgba(0, 0, 0, 0.0)", "rgba(0, 0, 0, 0.0)"]
          }
          locations={[0, 0.35, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      </View>

      {/* Content wrapper taking into account the sticky header height */}
      <View
        pointerEvents="box-none"
        style={[styles.contentWrapper, { paddingTop: headerSpacerHeight }]}
      >
        {/* Sleek Centered Pagination Dots */}
        {sliderImages.length > 1 && (
          <View style={styles.paginationDotsWrapper} pointerEvents="none">
            <View style={styles.paginationPill}>
              {sliderImages.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    activeIndex === index
                      ? styles.activeDot
                      : styles.inactiveDot,
                  ]}
                />
              ))}
            </View>
          </View>
        )}
      </View>
    </View>
  );
};

export const HeroHeaderContainer = React.memo(HeroHeaderContainerComponent);

const styles = StyleSheet.create({
  container: {
    width: "100%",
    position: "relative",
    overflow: "hidden",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backgroundImage: {
    width: "100%",
    height: "100%",
  },
  bannerArtwork: {
    position: 'absolute',
    left: 0,
    bottom: 0,
    width: '100%',
  },
  contentWrapper: {
    flex: 1,
    paddingHorizontal: 18,
    paddingBottom: 14,
    justifyContent: "flex-end",
  },
  paginationDotsWrapper: {
    alignItems: "flex-start",
    paddingBottom: 2,
  },
  paginationPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.42)",
    paddingHorizontal: 8,
    paddingVertical: 4.5,
    borderRadius: 12,
    gap: 5,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  activeDot: {
    width: 16,
    backgroundColor: "#FFFFFF",
  },
  inactiveDot: {
    width: 5,
    backgroundColor: "rgba(255, 255, 255, 0.45)",
  },
});
