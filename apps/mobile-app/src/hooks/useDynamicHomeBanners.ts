import { useState, useEffect, useCallback, useRef } from 'react';
import { Image } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import {
  BannerItem,
  HomeBannerSectionType,
  fetchLiveHomeSectionBanners,
} from '@/services/api';

interface UseDynamicHomeBannersOptions {
  sectionType: HomeBannerSectionType;
  cacheKey: string;
  defaultBanners: BannerItem[];
  fetchLegacyBanners: () => Promise<BannerItem[]>;
}

/**
 * Loads home section banners cleanly:
 * - For Fruit Mandi: uses live server truth (hides section & clears cache when deleted/disabled; never shows hardcoded dummies).
 * - For other clients: preserves legacy default + cache behavior unchanged.
 */
export function useDynamicHomeBanners({
  sectionType,
  cacheKey,
  defaultBanners,
  fetchLegacyBanners,
}: UseDynamicHomeBannersOptions): BannerItem[] {
  const [banners, setBanners] = useState<BannerItem[]>(IS_FRUIT_MANDI ? [] : defaultBanners);
  const liveConfirmedRef = useRef(false);
  const lastLiveSyncTimeRef = useRef(0);

  const syncFruitMandiLive = useCallback(
    (isActive: () => boolean) => {
      fetchLiveHomeSectionBanners(sectionType, true)
        .then(({ items, confirmed }) => {
          if (!isActive() || !confirmed) return;
          liveConfirmedRef.current = true;
          lastLiveSyncTimeRef.current = Date.now();
          if (items.length === 0) {
            setBanners([]);
            AsyncStorage.removeItem(cacheKey).catch(() => {});
          } else {
            items.forEach((it) => {
              if (it.uri) Image.prefetch(it.uri).catch(() => {});
            });
            setBanners(items);
            AsyncStorage.setItem(cacheKey, JSON.stringify(items)).catch(() => {});
          }
        })
        .catch(() => {});
    },
    [sectionType, cacheKey]
  );

  useEffect(() => {
    let isMounted = true;

    AsyncStorage.getItem(cacheKey)
      .then((cached) => {
        if (!isMounted || liveConfirmedRef.current || !cached) return;
        try {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setBanners(parsed);
          }
        } catch {}
      })
      .catch(() => {});

    if (IS_FRUIT_MANDI) {
      syncFruitMandiLive(() => isMounted);
    } else {
      fetchLegacyBanners().then((items) => {
        if (isMounted && items && items.length > 0) {
          items.forEach((it) => {
            if (it.uri) Image.prefetch(it.uri).catch(() => {});
          });
          setBanners(items);
          AsyncStorage.setItem(cacheKey, JSON.stringify(items)).catch(() => {});
        }
      });
    }

    return () => {
      isMounted = false;
    };
  }, [cacheKey, fetchLegacyBanners, syncFruitMandiLive]);

  useFocusEffect(
    useCallback(() => {
      if (!IS_FRUIT_MANDI) return;
      if (Date.now() - lastLiveSyncTimeRef.current < 1200) return;

      let isMounted = true;
      syncFruitMandiLive(() => isMounted);
      return () => {
        isMounted = false;
      };
    }, [syncFruitMandiLive])
  );

  return banners;
}
