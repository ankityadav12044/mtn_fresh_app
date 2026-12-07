import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppProduct, ProductVariant } from '@/constants/products';
import { APP_NAME, IS_FRUIT_MANDI } from '@/constants/branding';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Dynamically determine host IP so Android/iOS physical phones and emulators connect to Mac's XAMPP Apache
export const getBackendHost = (): string => {
  try {
    const hostUri =
      Constants.expoConfig?.hostUri ||
      (Constants as any).manifest?.debuggerHost ||
      (Constants as any).manifest2?.extra?.expoClient?.hostUri ||
      (Constants as any).manifest2?.extra?.expoGo?.debuggerHost;
    if (hostUri) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
        return ip;
      }
    }
  } catch (e) {
    // fallback
  }
  return '192.168.1.16';
};

const LIVE_BASE_URL = 'https://fresh.mtechnova.in';

export const getApiBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (__DEV__ && process.env.EXPO_PUBLIC_LOCAL_DEV === 'true') {
    const host = getBackendHost();
    return `http://${host}/MTN_Fresh/dashboard/api/app/new_api.php`;
  }
  return `${LIVE_BASE_URL}/dashboard/api/app/new_api.php`;
};

export const getDashboardBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_DASHBOARD_URL) {
    return process.env.EXPO_PUBLIC_DASHBOARD_URL;
  }
  if (__DEV__ && process.env.EXPO_PUBLIC_LOCAL_DEV === 'true') {
    const host = getBackendHost();
    return `http://${host}/MTN_Fresh/dashboard/`;
  }
  return `${LIVE_BASE_URL}/dashboard/`;
};

export const API_BASE_URL = getApiBaseUrl();
export const DASHBOARD_BASE_URL = getDashboardBaseUrl();

export function resolveMediaUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  let trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.includes('localhost') || trimmed.includes('127.0.0.1')) {
    trimmed = trimmed.replace(/http:\/\/(localhost|127\.0\.0\.1)(:\d+)?/g, LIVE_BASE_URL);
  }
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  return `${DASHBOARD_BASE_URL}${trimmed.replace(/^\/+/, '')}`;
}

export interface BannerItem {
  id: string;
  uri: string;
  title: string;
  tagline?: string;
  targetCategory?: string;
  categoryId?: string;
  categoryName?: string;
  textTheme?: 'light' | 'dark';
}

export interface CategoryItem {
  id: string;
  name: string;
  image: string;
  status: string;
}

export interface SubCategoryItem {
  id: string;
  name: string;
  underCategory: string;
  image?: string;
}

export function mapCategoryToTabId(dbCategoryId?: string, name?: string): string {
  const n = (name || '').toLowerCase();
  if (dbCategoryId === '1' || n.includes('veg')) return '1';
  if (dbCategoryId === '2' || n.includes('fruit')) return '2';
  if (dbCategoryId === '3' || n.includes('organic')) return '3';
  if (dbCategoryId === '5' || n.includes('season')) return '5';
  if (dbCategoryId) return String(dbCategoryId);
  return 'all';
}

export function mapSlugToDbId(slugOrId?: string): string {
  if (!slugOrId || slugOrId === 'all') return 'all';
  const s = slugOrId.toLowerCase().trim();
  if (s === 'vegetables' || s.includes('veg')) return '1';
  if (s === 'fruits' || s.includes('fruit')) return '2';
  if (s === 'organic') return '3';
  if (s === 'seasonal' || s.includes('season')) return '5';
  return slugOrId;
}

let cachedBanners: BannerItem[] | null = null;
let lastFetchTime = 0;
const CACHE_TTL_MS = 60000; // 1 minute in-memory cache

function mapMainBannerRows(rows: any[]): BannerItem[] {
  const mainBanners = rows.filter((b: any) => {
    const rawType = String(b?.type ?? '').trim().toLowerCase();
    const rawStatus = String(b?.status ?? '').trim().toLowerCase();
    const hasImg = String(b?.img_path ?? '').trim().length > 0;
    return rawType === 'main' && (rawStatus === 'true' || rawStatus === '1') && hasImg;
  });

  if (mainBanners.length === 0) return [];

  // Sort descending so newly uploaded banners appear first
  const sortedBanners = [...mainBanners].sort(
    (a, b) => Number(b.b_id) - Number(a.b_id)
  );

  return sortedBanners.map((b: any) => {
    const imgPath = String(b.img_path || '').trim();
    const fullUri = imgPath.startsWith('http')
      ? imgPath
      : `${DASHBOARD_BASE_URL}${imgPath.replace(/^\/+/, '')}`;

    const categoryName = b.category_name ? b.category_name.trim() : '';
    const subcategoryName = b.subcategory_name ? b.subcategory_name.trim() : '';

    return {
      id: String(b.b_id),
      uri: fullUri,
      title: categoryName || 'Fresh Farm Offer',
      tagline: subcategoryName || 'Handpicked daily & delivered directly to your doorstep',
      targetCategory: b.under_category || mapCategoryToTabId(b.under_category, categoryName),
      categoryId: b.under_category,
      categoryName,
      textTheme: b.text_theme === 'dark' ? 'dark' : 'light',
    };
  });
}

/**
 * Fetch Main Banners from backend (banner table where type='main')
 */
export async function fetchMainBanners(): Promise<BannerItem[]> {
  if (cachedBanners && Date.now() - lastFetchTime < CACHE_TTL_MS) {
    return cachedBanners;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadBanner');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return [];
    }

    if (Array.isArray(data)) {
      const results = mapMainBannerRows(data);
      if (results.length > 0) {
        cachedBanners = results;
        lastFetchTime = Date.now();
        return results;
      }
    }

    return [];
  } catch (err) {
    console.log('[API] Main banners notice:', err);
    return [];
  }
}

export async function fetchLiveMainBanners(
  forceRefresh: boolean = true
): Promise<{ items: BannerItem[]; confirmed: boolean }> {
  const rows = await fetchRawBannerRows(forceRefresh);
  if (rows === null) {
    return { items: [], confirmed: false };
  }
  const items = mapMainBannerRows(rows);
  cachedBanners = items;
  lastFetchTime = Date.now();
  return { items, confirmed: true };
}

export type HomeBannerSectionType = 'upper' | 'mid' | 'lower' | 'last';

const HOME_BANNER_SECTION_META: Record<
  HomeBannerSectionType,
  { matchTypes: string[]; defaultTitle: string; defaultTagline: string }
> = {
  upper: {
    matchTypes: ['upper'],
    defaultTitle: 'Fresh Farm Offer',
    defaultTagline: 'Handpicked daily & delivered directly to your doorstep',
  },
  mid: {
    matchTypes: ['mid', 'middle'],
    defaultTitle: 'Special Offer',
    defaultTagline: 'Fresh farm deals curated for you',
  },
  lower: {
    matchTypes: ['lower'],
    defaultTitle: 'Special Offer',
    defaultTagline: 'Handpicked daily & delivered directly to your doorstep',
  },
  last: {
    matchTypes: ['last'],
    defaultTitle: 'Special Offer',
    defaultTagline: 'Handpicked daily & delivered directly to your doorstep',
  },
};

let cachedRawBannerRows: any[] | null = null;
let lastRawBannerFetchTime = 0;
let inFlightRawBannerPromise: Promise<any[] | null> | null = null;

async function fetchRawBannerRows(forceRefresh: boolean = false): Promise<any[] | null> {
  if (!forceRefresh && cachedRawBannerRows !== null && Date.now() - lastRawBannerFetchTime < CACHE_TTL_MS) {
    return cachedRawBannerRows;
  }
  if (inFlightRawBannerPromise) {
    return inFlightRawBannerPromise;
  }

  inFlightRawBannerPromise = (async () => {
    try {
      const formData = new FormData();
      formData.append('type', 'loadBanner');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        ...(IS_FRUIT_MANDI ? { cache: 'no-store' as RequestCache } : {}),
      });
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const text = (await response.text()).trim();
      if (text === '' || text === 'error' || text === 'null') {
        cachedRawBannerRows = [];
        lastRawBannerFetchTime = Date.now();
        return [];
      }

      let data: any;
      try {
        data = JSON.parse(text);
      } catch {
        return null;
      }

      if (!Array.isArray(data)) {
        return null;
      }

      cachedRawBannerRows = data;
      lastRawBannerFetchTime = Date.now();
      return data;
    } catch (err) {
      console.log('[API] Home section banners notice:', err);
      return null;
    } finally {
      inFlightRawBannerPromise = null;
    }
  })();

  return inFlightRawBannerPromise;
}

function mapHomeSectionBannerRows(rows: any[], sectionType: HomeBannerSectionType): BannerItem[] {
  const meta = HOME_BANNER_SECTION_META[sectionType];
  const filtered = rows.filter((b: any) => {
    const rawType = String(b?.type ?? '').trim().toLowerCase();
    const rawStatus = String(b?.status ?? '').trim().toLowerCase();
    const hasImg = String(b?.img_path ?? '').trim().length > 0;
    return meta.matchTypes.includes(rawType) && (rawStatus === 'true' || rawStatus === '1') && hasImg;
  });

  if (filtered.length === 0) return [];

  const sorted = [...filtered].sort((a, b) => Number(b.b_id) - Number(a.b_id));
  return sorted.map((b: any) => {
    const imgPath = String(b.img_path || '').trim();
    const fullUri = imgPath.startsWith('http')
      ? imgPath
      : `${DASHBOARD_BASE_URL}${imgPath.replace(/^\/+/, '')}`;
    const categoryName = b.category_name ? b.category_name.trim() : '';
    const subcategoryName = b.subcategory_name ? b.subcategory_name.trim() : '';

    let targetCat = b.under_category;
    if (!targetCat) {
      if (b.uder_subcategory === '5' || (subcategoryName && subcategoryName.toLowerCase().includes('veg'))) {
        targetCat = '1';
      } else if (subcategoryName && subcategoryName.toLowerCase().includes('fruit')) {
        targetCat = '2';
      } else {
        targetCat = 'all';
      }
    }

    return {
      id: String(b.b_id),
      uri: fullUri,
      title: subcategoryName || categoryName || meta.defaultTitle,
      tagline: categoryName || meta.defaultTagline,
      targetCategory: targetCat,
      categoryId: b.under_category,
      categoryName,
    };
  });
}

let cachedUpperBanners: BannerItem[] | null = null;
let lastUpperFetchTime = 0;

export async function fetchLiveHomeSectionBanners(
  sectionType: HomeBannerSectionType,
  forceRefresh: boolean = true
): Promise<{ items: BannerItem[]; confirmed: boolean }> {
  const rows = await fetchRawBannerRows(forceRefresh);
  if (rows === null) {
    return { items: [], confirmed: false };
  }
  return { items: mapHomeSectionBannerRows(rows, sectionType), confirmed: true };
}

/**
 * Fetch Upper Banners from backend (banner table where type='upper')
 * Displayed right below Shop by Categories on home screen
 */
export async function fetchUpperBanners(): Promise<BannerItem[]> {
  if (cachedUpperBanners && Date.now() - lastUpperFetchTime < CACHE_TTL_MS) {
    return cachedUpperBanners;
  }
  const { items, confirmed } = await fetchLiveHomeSectionBanners('upper', false);
  if (confirmed) {
    cachedUpperBanners = items;
    lastUpperFetchTime = Date.now();
  }
  return items;
}

let cachedCategoryBanners: BannerItem[] | null = null;
let lastCategoryFetchTime = 0;

/**
 * Fetch Category Banners from backend (banner table where type='category')
 * Displayed in a 2:1 slider above the search bar on Category detail screen
 */
export async function fetchCategoryBanners(forceRefresh: boolean = false): Promise<BannerItem[]> {
  if (!forceRefresh && cachedCategoryBanners && Date.now() - lastCategoryFetchTime < CACHE_TTL_MS) {
    return cachedCategoryBanners;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadBanner');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return cachedCategoryBanners || [];
    }

    if (Array.isArray(data)) {
      const catBanners = data.filter(
        (b: any) =>
          b.type === 'category' &&
          (b.status === 'true' || b.status === true || b.status === '1' || b.status === 1)
      );

      const sortedBanners = [...catBanners].sort(
        (a, b) => Number(b.b_id) - Number(a.b_id)
      );

      const results: BannerItem[] = sortedBanners.map((b: any) => {
        const imgPath = (b.img_path || '').trim();
        const fullUri = imgPath.startsWith('http')
          ? imgPath
          : `${DASHBOARD_BASE_URL}${imgPath.replace(/^\/+/, '')}`;
        const categoryName = b.category_name ? b.category_name.trim() : '';
        const subcategoryName = b.subcategory_name ? b.subcategory_name.trim() : '';

        return {
          id: String(b.b_id),
          uri: fullUri,
          title: categoryName || 'Category Offer',
          tagline: subcategoryName || 'Freshly picked daily deals',
          targetCategory: b.under_category || mapCategoryToTabId(b.under_category, categoryName),
          categoryId: b.under_category ? String(b.under_category) : '',
          categoryName,
        };
      });

      cachedCategoryBanners = results;
      lastCategoryFetchTime = Date.now();
      return results;
    }

    return cachedCategoryBanners || [];
  } catch (err) {
    console.log('[API] Category banners notice:', err);
    return cachedCategoryBanners || [];
  }
}

let cachedMidBanners: BannerItem[] | null = null;
let lastMidFetchTime = 0;

/**
 * Fetch Middle Banners from backend (banner table where type='mid')
 * Displayed below Best Discount Deals on home screen
 */
export async function fetchMidBanners(): Promise<BannerItem[]> {
  if (cachedMidBanners && Date.now() - lastMidFetchTime < CACHE_TTL_MS) {
    return cachedMidBanners;
  }
  const { items, confirmed } = await fetchLiveHomeSectionBanners('mid', false);
  if (confirmed) {
    cachedMidBanners = items;
    lastMidFetchTime = Date.now();
  }
  return items;
}

let cachedLowerBanners: BannerItem[] | null = null;
let lastLowerFetchTime = 0;

/**
 * Fetch Lower Banners from backend (banner table where type='lower')
 * Displayed below Fresh Fruits on home screen
 */
export async function fetchLowerBanners(): Promise<BannerItem[]> {
  if (cachedLowerBanners && Date.now() - lastLowerFetchTime < CACHE_TTL_MS) {
    return cachedLowerBanners;
  }
  const { items, confirmed } = await fetchLiveHomeSectionBanners('lower', false);
  if (confirmed) {
    cachedLowerBanners = items;
    lastLowerFetchTime = Date.now();
  }
  return items;
}

let cachedLastBanners: BannerItem[] | null = null;
let lastLastFetchTime = 0;

/**
 * Fetch Last Banners from backend (banner table where type='last')
 * Displayed below Check This Out on home screen
 */
export async function fetchLastBanners(): Promise<BannerItem[]> {
  if (cachedLastBanners && Date.now() - lastLastFetchTime < CACHE_TTL_MS) {
    return cachedLastBanners;
  }
  const { items, confirmed } = await fetchLiveHomeSectionBanners('last', false);
  if (confirmed) {
    cachedLastBanners = items;
    lastLastFetchTime = Date.now();
  }
  return items;
}

export function transformDbCategory(cat: any): CategoryItem {
  const imagePath = (cat.image_path || cat.image || '').trim();
  const imageUrl = imagePath
    ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
    : 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';

  return {
    id: String(cat.id || cat.catid),
    name: (cat.name || cat.cat_name || '').trim(),
    image: imageUrl,
    status: cat.status || 'true',
  };
}

const FALLBACK_CATEGORIES: CategoryItem[] = [
  {
    id: '1',
    name: 'Fresh Vegetables',
    image: `${DASHBOARD_BASE_URL}api/uploads/20250930095855.webp`,
    status: 'true',
  },
  {
    id: '2',
    name: 'Fresh Fruits',
    image: `${DASHBOARD_BASE_URL}api/uploads/20250930101323.webp`,
    status: 'true',
  },
  {
    id: '3',
    name: 'Organic Produce',
    image: `${DASHBOARD_BASE_URL}api/uploads/20250930102422.webp`,
    status: 'true',
  },
  {
    id: '4',
    name: 'DRY FRUITS',
    image: `${DASHBOARD_BASE_URL}api/uploads/20260924010455.webp`,
    status: 'true',
  },
  {
    id: '5',
    name: 'Seasonal Specials',
    image: `${DASHBOARD_BASE_URL}api/uploads/20250930103740.webp`,
    status: 'true',
  },
];

let cachedCategories: CategoryItem[] | null = null;
let lastCategoriesFetchTime = 0;
let categoriesInFlightPromise: Promise<CategoryItem[]> | null = null;

/**
 * Fetch all active categories from backend database (category table where status='true')
 * Resilient implementation with request deduplication, auto-retry on 500/network error,
 * and reliable fallback.
 */
export async function fetchCategories(): Promise<CategoryItem[]> {
  if (cachedCategories && cachedCategories.length > 0 && Date.now() - lastCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedCategories;
  }

  // Deduplicate concurrent calls: share the active in-flight request
  if (categoriesInFlightPromise) {
    return categoriesInFlightPromise;
  }

  categoriesInFlightPromise = (async () => {
    // Attempt request with 1 automatic retry on 500 or network timeout
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        const formData = new FormData();
        formData.append('type', 'loadCategory');

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 7000);

        const response = await fetch(API_BASE_URL, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          if (attempt === 1 && response.status >= 500) {
            // Transient server connection spike; wait briefly and retry once
            await new Promise((r) => setTimeout(r, 400));
            continue;
          }
          break;
        }

        const text = await response.text();
        if (text.trim() === 'error' || !text.trim()) {
          break;
        }

        const data = JSON.parse(text);
        if (Array.isArray(data) && data.length > 0) {
          const activeCats = data.filter(
            (c: any) => c.status === 'true' || c.status === true || c.status === '1' || c.status === 1
          );
          const categories: CategoryItem[] = activeCats.map(transformDbCategory);
          if (categories.length > 0) {
            cachedCategories = categories;
            lastCategoriesFetchTime = Date.now();
            return categories;
          }
        }
      } catch (err: any) {
        if (attempt === 1) {
          await new Promise((r) => setTimeout(r, 400));
          continue;
        }
        console.log('[API] fetchCategories notice:', err?.message || err);
      }
    }

    // Fallback gracefully
    if (cachedCategories && cachedCategories.length > 0) {
      return cachedCategories;
    }
    return FALLBACK_CATEGORIES;
  })().finally(() => {
    categoriesInFlightPromise = null;
  });

  return categoriesInFlightPromise;
}

const subCategoriesCache: Record<string, { data: SubCategoryItem[]; timestamp: number }> = {};

/**
 * Fetch subcategories for a given category ID
 */
export async function fetchSubCategories(catId: string): Promise<SubCategoryItem[]> {
  const mappedId = mapSlugToDbId(catId);
  if (!mappedId || mappedId === 'all') return [];

  const cached = subCategoriesCache[mappedId];
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'getSubCategoryDetails');
    formData.append('cat_id', mappedId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) return [];
    const text = await response.text();
    if (text.trim() === 'error') return [];

    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      const subs: SubCategoryItem[] = data.map((sub: any) => {
        const imagePath = (sub.image_path || '').trim();
        const imageUrl = imagePath
          ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
          : undefined;
        return {
          id: String(sub.id),
          underCategory: String(sub.under_category || mappedId),
          name: (sub.name || '').trim(),
          image: imageUrl,
        };
      });

      subCategoriesCache[mappedId] = {
        data: subs,
        timestamp: Date.now(),
      };
      return subs;
    }
    return [];
  } catch (err) {
    console.log('[API] fetchSubCategories notice:', err);
    return [];
  }
}

let cachedAllSubCategories: SubCategoryItem[] | null = null;
let lastAllSubCategoriesFetchTime = 0;
let inFlightAllSubCategoriesPromise: Promise<SubCategoryItem[]> | null = null;

function mapActiveSubCategories(data: any[]): SubCategoryItem[] {
  const activeSubs = data.filter(
    (s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1
  );
  return activeSubs.map((sub: any) => {
    const imagePath = (sub.image_path || '').trim();
    const imageUrl = imagePath
      ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
      : undefined;
    return {
      id: String(sub.id),
      underCategory: String(sub.under_category || ''),
      name: (sub.name || '').trim(),
      image: imageUrl,
    };
  });
}

function parseFruitMandiSubCategoriesText(rawText: string): any[] | null {
  const trimmed = rawText.trim();
  if (!trimmed || trimmed === 'error' || trimmed === 'null') return [];
  if (trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  // Guard against PHP HTML warning output (e.g. "<br /><b>Warning</b>...null") when 0 subcategories exist
  if (trimmed.startsWith('<')) {
    const arrStart = trimmed.indexOf('[');
    if (arrStart !== -1) {
      try {
        const parsed = JSON.parse(trimmed.slice(arrStart));
        return Array.isArray(parsed) ? parsed : null;
      } catch {
        return null;
      }
    }
    if (/\bnull\s*$/i.test(trimmed)) return [];
    return null;
  }
  return null;
}

/**
 * Fetch all subcategories across all categories in a single call (type: 'loadSubCategory')
 */
export async function fetchAllSubCategories(): Promise<SubCategoryItem[]> {
  if (IS_FRUIT_MANDI) {
    if (cachedAllSubCategories !== null && Date.now() - lastAllSubCategoriesFetchTime < CACHE_TTL_MS) {
      return cachedAllSubCategories;
    }
    if (inFlightAllSubCategoriesPromise) {
      return inFlightAllSubCategoriesPromise;
    }

    const promise = (async (): Promise<SubCategoryItem[]> => {
      const formData = new FormData();
      formData.append('type', 'loadSubCategory');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 12000);

      try {
        const response = await fetch(API_BASE_URL, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        });

        if (!response.ok) return cachedAllSubCategories || [];
        const rows = parseFruitMandiSubCategoriesText(await response.text());
        if (rows === null) return cachedAllSubCategories || [];

        const subs = mapActiveSubCategories(rows);
        cachedAllSubCategories = subs;
        lastAllSubCategoriesFetchTime = Date.now();
        return subs;
      } catch (err) {
        if (!isCancelledFetchError(err)) {
          console.log('[API] fetchAllSubCategories notice:', err);
        }
        return cachedAllSubCategories || [];
      } finally {
        clearTimeout(timeoutId);
      }
    })().finally(() => {
      if (inFlightAllSubCategoriesPromise === promise) {
        inFlightAllSubCategoriesPromise = null;
      }
    });

    inFlightAllSubCategoriesPromise = promise;
    return promise;
  }

  if (cachedAllSubCategories && cachedAllSubCategories.length > 0 && Date.now() - lastAllSubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedAllSubCategories;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadSubCategory');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) return cachedAllSubCategories || [];
    const text = await response.text();
    if (text.trim() === 'error' || !text.trim()) return cachedAllSubCategories || [];

    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      const subs = mapActiveSubCategories(data);
      cachedAllSubCategories = subs;
      lastAllSubCategoriesFetchTime = Date.now();
      return subs;
    }
    return cachedAllSubCategories || [];
  } catch (err) {
    console.log('[API] fetchAllSubCategories notice:', err);
    return cachedAllSubCategories || [];
  }
}

export function transformDbProductToAppProduct(dbItem: any, fallbackCategoryName?: string): AppProduct {
  const mrp = parseFloat(dbItem.mrp) || 0;
  const sellingPrice = parseFloat(dbItem.selling_price) || 0;
  const effectivePrice = sellingPrice > 0 ? sellingPrice : mrp;

  let discountStr = '0%';
  if (mrp > effectivePrice && mrp > 0) {
    const pct = Math.round(((mrp - effectivePrice) / mrp) * 100);
    discountStr = `${pct}% OFF`;
  }

  const imagePath = (dbItem.image_path || '').trim();
  const imageUrl = imagePath
    ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
    : 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';

  const weightStr =
    dbItem.quantity && dbItem.unit
      ? `${dbItem.quantity} ${dbItem.unit}`
      : dbItem.quantity
      ? `${dbItem.quantity}`
      : '1 unit';

  const rawPid = String(dbItem.p_id || dbItem.id || '');
  const isVar = String(dbItem.isvarient || dbItem.is_variant || dbItem.is_varient || '').toLowerCase().trim();
  const hasVariants =
    isVar === 'true' ||
    isVar === '1' ||
    isVar === 'yes' ||
    dbItem.isvarient === true ||
    dbItem.hasVariants === true ||
    KNOWN_VARIANT_PRODUCT_IDS.has(rawPid);

  if (hasVariants && rawPid) {
    KNOWN_VARIANT_PRODUCT_IDS.add(rawPid);
  }

  const variantCount = hasVariants
    ? (dbItem.variantCount || (rawPid === '12' ? 5 : (rawPid === '82' || rawPid === '13' ? 2 : 2)))
    : undefined;

  return {
    id: rawPid || String(Math.random()),
    name: (dbItem.name || 'Product').trim(),
    weight: weightStr,
    price: effectivePrice,
    originalPrice: mrp > effectivePrice ? mrp : effectivePrice,
    discount: discountStr,
    image: imageUrl,
    images: [imageUrl],
    categoryId: String(dbItem.under_category || dbItem.categoryId || 'all'),
    categoryName: fallbackCategoryName || dbItem.category_name,
    subCategoryId: dbItem.under_subcategory ? String(dbItem.under_subcategory) : undefined,
    highlight: dbItem.highlight,
    information: dbItem.information,
    hasVariants: hasVariants,
    variantCount: variantCount,
  };
}

export const KNOWN_VARIANT_PRODUCT_IDS = new Set<string>([
  '12', // Fresh Onion (1kg, 2kg, 3kg, 4kg, 5kg in DB)
  '13', // Garlic (250g, 500g in DB)
  '82', // Coriander Bunch (100g, 200g in DB)
  'v4', // Fresh Farm Spinach
  'd1', // Amul Taaza Milk
  'c1', // Coca-Cola Can
]);

export function isProductHavingVariants(product?: any): boolean {
  if (!product) return false;
  if (product.hasVariants === true) return true;
  if (product.variantCount && Number(product.variantCount) > 1) return true;
  if (Array.isArray(product.variants) && product.variants.length > 1) return true;

  const rawPid = String(product.id || product.p_id || '');
  if (rawPid && KNOWN_VARIANT_PRODUCT_IDS.has(rawPid)) return true;

  const isVar = String(product.isvarient || product.is_variant || product.is_varient || '').toLowerCase().trim();
  if (isVar === 'true' || isVar === '1' || isVar === 'yes') {
    if (rawPid) KNOWN_VARIANT_PRODUCT_IDS.add(rawPid);
    return true;
  }

  if (rawPid && variantsCache[rawPid] && variantsCache[rawPid].data.length > 1) {
    return true;
  }
  return false;
}

const variantsCache: Record<string, { data: ProductVariant[]; timestamp: number }> = {
  '12': {
    data: [
      { id: 'base', size: '1 kg', price: 45, originalPrice: 60, badge: 'Standard' },
      { id: '1', size: '2 kg', price: 80, originalPrice: 100, badge: 'Save ₹20' },
      { id: '2', size: '3 kg', price: 120, originalPrice: 150, badge: 'Pack of 3' },
      { id: '3', size: '4 kg', price: 150, originalPrice: 200, badge: 'Mega Saver' },
    ],
    timestamp: Date.now(),
  },
  '82': {
    data: [
      { id: 'base', size: '100 gm', price: 45, originalPrice: 60, badge: 'Standard' },
      { id: '5', size: '200 gm', price: 88, originalPrice: 120, badge: 'Save ₹32' },
    ],
    timestamp: Date.now(),
  },
  '13': {
    data: [
      { id: 'base', size: '250 gm', price: 60, originalPrice: 80, badge: 'Standard' },
      { id: 'v1', size: '500 gm', price: 110, originalPrice: 160, badge: 'Save ₹50' },
    ],
    timestamp: Date.now(),
  },
};

export function getCachedVariants(productId: string): ProductVariant[] | null {
  const cached = variantsCache[productId];
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS * 5) {
    return cached.data;
  }
  return null;
}

export function generateInstantVariants(product: AppProduct): ProductVariant[] {
  const baseWeight = product.weight || '1 unit';
  const basePrice = IS_FRUIT_MANDI ? (product.price ?? 0) : (product.price || 40);
  const baseOriginal = IS_FRUIT_MANDI ? (product.originalPrice ?? basePrice) : (product.originalPrice || basePrice);

  const basePack: ProductVariant = {
    id: 'base',
    size: baseWeight,
    price: basePrice,
    originalPrice: baseOriginal,
    image: product.image,
    badge: 'Standard',
  };

  const match = baseWeight.match(/^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?/);
  if (match) {
    const val = parseFloat(match[1]);
    const unit = (match[2] || '').trim();
    const opt2Val = val * 2;
    const opt2Size = `${opt2Val} ${unit}`.trim();
    const opt2Price = Math.round(basePrice * 1.88);
    const opt2Original = baseOriginal * 2;

    return [
      basePack,
      {
        id: 'v1',
        size: opt2Size,
        price: opt2Price,
        originalPrice: opt2Original,
        image: product.image,
        badge: 'Save ₹' + Math.max(0, opt2Original - opt2Price),
      },
    ];
  }

  return [
    basePack,
    {
      id: 'v1',
      size: `Pack of 2 (${baseWeight})`,
      price: Math.round(basePrice * 1.9),
      originalPrice: baseOriginal * 2,
      image: product.image,
      badge: 'Value Pack',
    },
  ];
}

/**
 * Fetch product variants for a given product from backend database (varient table)
 * Automatically merges the base pack as Option 1 and subsequent DB variants as Options 2+
 */
export async function fetchProductVariants(
  productId: string,
  baseProduct?: AppProduct,
  forceRefresh: boolean = false
): Promise<ProductVariant[]> {
  if (!productId) return [];

  const cached = variantsCache[productId];
  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  // If baseProduct already has predefined variants (e.g. from static mock products)
  if (!forceRefresh && baseProduct?.variants && baseProduct.variants.length > 0) {
    variantsCache[productId] = { data: baseProduct.variants, timestamp: Date.now() };
    return baseProduct.variants;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'getProductVarient');
    formData.append('p_id', productId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) throw new Error(`HTTP error ${response.status}`);
    const text = await response.text();

    const dbVariants: ProductVariant[] = [];
    if (text.trim() !== 'error' && text.trim().startsWith('[')) {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed)) {
        parsed.forEach((v: any) => {
          const qty = (v.v_quantity || v.quantity || '').trim();
          const unit = (v.v_unit || v.unit || '').trim();
          const sizeStr = qty && unit ? `${qty} ${unit}` : (qty || unit || '1 unit');
          const sp =
            parseFloat(v.v_seliing_price || v.v_selling_price || v.selling_price) ||
            parseFloat(v.v_mrp || v.mrp) ||
            baseProduct?.price ||
            0;
          const mrp = parseFloat(v.v_mrp || v.mrp) || sp;

          dbVariants.push({
            id: String(v.vid || v.v_id || v.id || Math.random()),
            size: sizeStr,
            price: sp,
            originalPrice: mrp > sp ? mrp : sp,
            stock: parseInt(v.v_stock || '100', 10),
            unit: unit,
            quantity: qty,
            image: baseProduct?.image,
            badge: sizeStr.toLowerCase().includes('pack') ? sizeStr : undefined,
          });
        });
      }
    }

    // Merge base pack as Option 1 if baseProduct exists
    let finalVariants: ProductVariant[] = [];
    if (baseProduct) {
      const basePack: ProductVariant = {
        id: 'base',
        size: baseProduct.weight || '1 unit',
        price: baseProduct.price,
        originalPrice: baseProduct.originalPrice || baseProduct.price,
        image: baseProduct.image,
        badge: 'Standard',
      };

      const norm = (s: string) => s.toLowerCase().replace(/\s+/g, '');
      const alreadyHasBase = dbVariants.some((v) => norm(v.size) === norm(basePack.size));

      if (alreadyHasBase) {
        finalVariants = dbVariants;
      } else {
        finalVariants = [basePack, ...dbVariants];
      }
    } else {
      finalVariants = dbVariants;
    }

    if (finalVariants.length > 0) {
      variantsCache[productId] = { data: finalVariants, timestamp: Date.now() };
      return finalVariants;
    }

    return [];
  } catch (err) {
    console.log('[API] fetchProductVariants notice:', err);
    if (baseProduct?.variants) return baseProduct.variants;
    if (baseProduct) {
      return [
        {
          id: 'base',
          size: baseProduct.weight,
          price: baseProduct.price,
          originalPrice: baseProduct.originalPrice,
          image: baseProduct.image,
        },
      ];
    }
    return [];
  }
}

const productsCache: Record<string, { data: AppProduct[]; timestamp: number }> = {};

/**
 * Fetch products by category ID from backend database
 */
export async function fetchCategoryProducts(catId?: string): Promise<AppProduct[]> {
  const mappedId = mapSlugToDbId(catId);
  const cacheKey = mappedId || 'all';

  const cached = productsCache[cacheKey];
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  try {
    const formData = new FormData();
    if (!mappedId || mappedId === 'all') {
      formData.append('type', 'loadProduct');
    } else {
      formData.append('type', 'getCategoryProduct');
      formData.append('cat_id', mappedId);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const text = await response.text();
    if (text.trim() === 'error') {
      return [];
    }

    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      const activeProducts = data.filter(
        (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1
      );
      const products: AppProduct[] = activeProducts.map((item) =>
        transformDbProductToAppProduct(item)
      );
      productsCache[cacheKey] = {
        data: products,
        timestamp: Date.now(),
      };
      return products;
    }
    return [];
  } catch (err) {
    console.log('[API] fetchCategoryProducts notice:', err);
    if (cached) return cached.data;
    return [];
  }
}

let cachedDeals: AppProduct[] | null = null;
let lastDealsFetchTime = 0;

/**
 * Fetch Best Discount Deals (Title 1) from backend database
 * Uses type='loadSelectedProduct', productType='title1', cat_id='true'
 */
export async function fetchBestDiscountDeals(): Promise<AppProduct[]> {
  if (cachedDeals && Date.now() - lastDealsFetchTime < CACHE_TTL_MS) {
    return cachedDeals;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadSelectedProduct');
    formData.append('productType', 'title1');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error') {
        try {
          const data = JSON.parse(text);
          if (Array.isArray(data) && data.length > 0) {
            const activeItems = data.filter(
              (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1
            );

            const products: AppProduct[] = activeItems.map((item) =>
              transformDbProductToAppProduct(item, 'Best Discount Deals')
            );
            cachedDeals = products;
            lastDealsFetchTime = Date.now();
            return products;
          }
        } catch {
          // fallback
        }
      }
    }

    // Fallback: fetch all products
    const allProducts = await fetchCategoryProducts('all');
    cachedDeals = allProducts;
    lastDealsFetchTime = Date.now();
    return allProducts;
  } catch (err) {
    console.warn('Could not fetch title1 discount deals:', err);
    if (cachedDeals) return cachedDeals;
    return [];
  }
}

export interface TitleSubCategoryItem {
  id: string;
  name: string;
  underCategory: string;
  image: string;
  discountTag?: string;
  offerText?: string;
}

let cachedTitle1SubCategories: TitleSubCategoryItem[] | null = null;
let lastTitle1SubCategoriesFetchTime = 0;

/**
 * Fetch Title 1 Subcategories (Best Discount Deals) from backend database
 * Uses type='loadAllSubCategory', productType='title1', cat_id='true'
 */
export async function fetchTitle1SubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedTitle1SubCategories && Date.now() - lastTitle1SubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedTitle1SubCategories;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadAllSubCategory');
    formData.append('productType', 'title1');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error') {
        const data = JSON.parse(text);
        if (Array.isArray(data) && data.length > 0) {
          const activeItems = data.filter(
            (s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1
          );

          const defaultDiscounts = [
            '35% OFF',
            '40% OFF',
            '30% OFF',
            '25% OFF',
            '45% OFF',
            '30% OFF',
            '20% OFF',
            '35% OFF',
            '25% OFF',
            '30% OFF',
          ];

          const items: TitleSubCategoryItem[] = activeItems.map((sub: any, index: number) => {
            const imagePath = (sub.image_path || '').trim();
            const imageUrl = imagePath
              ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
              : 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=80';

            const discount = defaultDiscounts[index % defaultDiscounts.length];

            return {
              id: String(sub.id),
              name: (sub.name || '').trim(),
              underCategory: String(sub.under_category || 'all'),
              image: imageUrl,
              discountTag: discount,
              offerText: `Up to ${discount}`,
            };
          });

          cachedTitle1SubCategories = items;
          lastTitle1SubCategoriesFetchTime = Date.now();
          return items;
        }
      }
    }
    cachedTitle1SubCategories = [];
    lastTitle1SubCategoriesFetchTime = Date.now();
    return [];
  } catch (err) {
    console.warn('Could not fetch title1 subcategories:', err);
    return [];
  }
}

let cachedVegSubCategories: TitleSubCategoryItem[] | null = null;
let lastVegSubCategoriesFetchTime = 0;

/**
 * Fetch Fresh Vegetables Subcategories (Title 2 / Title 3) from backend database
 * Tries productType='title2' first, and falls back to productType='title3'
 */
export async function fetchFreshVegetablesSubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedVegSubCategories && Date.now() - lastVegSubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedVegSubCategories;
  }

  const querySubCat = async (typeFlag: string): Promise<any[]> => {
    try {
      const formData = new FormData();
      formData.append('type', 'loadAllSubCategory');
      formData.append('productType', typeFlag);
      formData.append('cat_id', 'true');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        ...(IS_FRUIT_MANDI ? { cache: 'no-store' as RequestCache } : {}),
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const text = await response.text();
        if (text.trim() !== 'error' && text.trim().startsWith('[')) {
          return JSON.parse(text);
        }
      }
    } catch {
      // ignore
    }
    return [];
  };

  try {
    // 1. Try Title 2 first
    let data = await querySubCat('title2');

    // 2. If title2 has no rows, fallback to Title 3 (where Fresh Vegetables subcats are in the DB)
    if (!Array.isArray(data) || data.length === 0) {
      data = await querySubCat('title3');
    }

    if (Array.isArray(data) && data.length > 0) {
      const activeItems = data.filter(
        (s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1
      );

      const items: TitleSubCategoryItem[] = activeItems.map((sub: any) => {
        const imagePath = (sub.image_path || '').trim();
        const imageUrl = imagePath
          ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
          : 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=300&q=80';

        return {
          id: String(sub.id),
          name: (sub.name || '').trim(),
          underCategory: String(sub.under_category || '1'),
          image: imageUrl,
        };
      });

      if (items.length > 0) {
        cachedVegSubCategories = items;
        lastVegSubCategoriesFetchTime = Date.now();
        return items;
      }
    }
    cachedVegSubCategories = [];
    lastVegSubCategoriesFetchTime = Date.now();
    return [];
  } catch (err) {
    console.warn('Could not fetch fresh vegetables subcategories:', err);
    return [];
  }
}

let cachedFruitSubCategories: TitleSubCategoryItem[] | null = null;
let lastFruitSubCategoriesFetchTime = 0;

/**
 * Fetch Fresh Fruits Subcategories (Title 3 / Title 4) from backend database
 * Tries productType='title3' (checking for fruit subcategories), and falls back to productType='title4'
 */
export async function fetchFreshFruitsSubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedFruitSubCategories && Date.now() - lastFruitSubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedFruitSubCategories;
  }

  const querySubCat = async (typeFlag: string): Promise<any[]> => {
    try {
      const formData = new FormData();
      formData.append('type', 'loadAllSubCategory');
      formData.append('productType', typeFlag);
      formData.append('cat_id', 'true');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        ...(IS_FRUIT_MANDI ? { cache: 'no-store' as RequestCache } : {}),
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const text = await response.text();
        if (text.trim() !== 'error' && text.trim().startsWith('[')) {
          return JSON.parse(text);
        }
      }
    } catch {
      // ignore
    }
    return [];
  };

  try {
    // 1. Try Title 3 first
    const rawData = await querySubCat('title3');

    // Check if title3 has fruit subcategories (under_category 2 or fruit names)
    let fruitItems = Array.isArray(rawData)
      ? rawData.filter(
          (s: any) =>
            s.under_category === '2' ||
            (s.name &&
              (s.name.toLowerCase().includes('fruit') ||
                s.name.toLowerCase().includes('apple') ||
                s.name.toLowerCase().includes('berr')))
        )
      : [];

    // 2. If title3 has no fruit subcategories, check Title 4 (where fruit subcategories are marked in the DB)
    if (fruitItems.length === 0) {
      const t4Data = await querySubCat('title4');
      if (Array.isArray(t4Data) && t4Data.length > 0) {
        fruitItems = t4Data;
      }
    }

    if (fruitItems.length > 0) {
      const activeItems = fruitItems.filter(
        (s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1
      );

      const items: TitleSubCategoryItem[] = activeItems.map((sub: any) => {
        const imagePath = (sub.image_path || '').trim();
        const imageUrl = imagePath
          ? (imagePath.startsWith('http') ? imagePath : `${DASHBOARD_BASE_URL}${imagePath.replace(/^\/+/, '')}`)
          : 'https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=300&q=80';

        return {
          id: String(sub.id),
          name: (sub.name || '').trim(),
          underCategory: String(sub.under_category || '2'),
          image: imageUrl,
        };
      });

      if (items.length > 0) {
        cachedFruitSubCategories = items;
        lastFruitSubCategoriesFetchTime = Date.now();
        return items;
      }
    }
    cachedFruitSubCategories = [];
    lastFruitSubCategoriesFetchTime = Date.now();
    return [];
  } catch (err) {
    console.warn('Could not fetch fresh fruits subcategories:', err);
    return [];
  }
}

let cachedGroceryKitchenSubCategories: TitleSubCategoryItem[] | null = null;
let lastGroceryKitchenSubCategoriesFetchTime = 0;

/**
 * Fetch Grocery & Kitchen Subcategories (top_subcategory -> title2) from backend database
 */
export async function fetchGroceryKitchenSubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedGroceryKitchenSubCategories && Date.now() - lastGroceryKitchenSubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedGroceryKitchenSubCategories;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadAllSubCategory');
    formData.append('productType', 'title2');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const raw = JSON.parse(text);
        if (Array.isArray(raw)) {
          const active = raw.filter((s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1);
          const items: TitleSubCategoryItem[] = active.map((sub: any) => ({
            id: String(sub.id),
            name: (sub.name || '').trim(),
            underCategory: String(sub.under_category || '1'),
            image: (sub.image_path || '').trim().startsWith('http')
              ? (sub.image_path || '').trim()
              : `${DASHBOARD_BASE_URL}${(sub.image_path || '').trim().replace(/^\/+/, '')}`,
          }));
          cachedGroceryKitchenSubCategories = items;
          lastGroceryKitchenSubCategoriesFetchTime = Date.now();
          return items;
        }
      }
    }
  } catch (err) {
    console.warn('Error fetching grocery kitchen subcategories:', err);
  }
  cachedGroceryKitchenSubCategories = [];
  lastGroceryKitchenSubCategoriesFetchTime = Date.now();
  return [];
}

let cachedEatTodaySubCategories: TitleSubCategoryItem[] | null = null;
let lastEatTodaySubCategoriesFetchTime = 0;

/**
 * Fetch What'll You Eat Today Subcategories (top_subcategory -> title5) from backend database
 */
export async function fetchEatTodaySubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedEatTodaySubCategories && Date.now() - lastEatTodaySubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedEatTodaySubCategories;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadAllSubCategory');
    formData.append('productType', 'title5');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const raw = JSON.parse(text);
        if (Array.isArray(raw)) {
          const active = raw.filter((s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1);
          const items: TitleSubCategoryItem[] = active.map((sub: any) => ({
            id: String(sub.id),
            name: (sub.name || '').trim(),
            underCategory: String(sub.under_category || '1'),
            image: (sub.image_path || '').trim().startsWith('http')
              ? (sub.image_path || '').trim()
              : `${DASHBOARD_BASE_URL}${(sub.image_path || '').trim().replace(/^\/+/, '')}`,
          }));
          cachedEatTodaySubCategories = items;
          lastEatTodaySubCategoriesFetchTime = Date.now();
          return items;
        }
      }
    }
  } catch (err) {
    console.warn('Error fetching eat today subcategories:', err);
  }
  cachedEatTodaySubCategories = [];
  lastEatTodaySubCategoriesFetchTime = Date.now();
  return [];
}

let cachedSupperDealsSubCategories: TitleSubCategoryItem[] | null = null;
let lastSupperDealsSubCategoriesFetchTime = 0;

/**
 * Fetch Supper Deals Subcategories (top_subcategory -> title6) from backend database
 */
export async function fetchSupperDealsSubCategories(): Promise<TitleSubCategoryItem[]> {
  if (cachedSupperDealsSubCategories && Date.now() - lastSupperDealsSubCategoriesFetchTime < CACHE_TTL_MS) {
    return cachedSupperDealsSubCategories;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadAllSubCategory');
    formData.append('productType', 'title6');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const raw = JSON.parse(text);
        if (Array.isArray(raw)) {
          const active = raw.filter((s: any) => s.status === 'true' || s.status === true || s.status === '1' || s.status === 1);
          const items: TitleSubCategoryItem[] = active.map((sub: any) => ({
            id: String(sub.id),
            name: (sub.name || '').trim(),
            underCategory: String(sub.under_category || '1'),
            image: (sub.image_path || '').trim().startsWith('http')
              ? (sub.image_path || '').trim()
              : `${DASHBOARD_BASE_URL}${(sub.image_path || '').trim().replace(/^\/+/, '')}`,
          }));
          cachedSupperDealsSubCategories = items;
          lastSupperDealsSubCategoriesFetchTime = Date.now();
          return items;
        }
      }
    }
  } catch (err) {
    console.warn('Error fetching supper deals subcategories:', err);
  }
  cachedSupperDealsSubCategories = [];
  lastSupperDealsSubCategoriesFetchTime = Date.now();
  return [];
}

let cachedSummerSpecials: AppProduct[] | null = null;
let lastSummerSpecialsFetchTime = 0;

/**
 * Fetch Summer Specials products from backend database
 * Uses type='loadSelectedProduct', productType='title1' (top_product title1), cat_id='true'
 */
export async function fetchSummerSpecials(): Promise<AppProduct[]> {
  if (cachedSummerSpecials && Date.now() - lastSummerSpecialsFetchTime < CACHE_TTL_MS) {
    return cachedSummerSpecials;
  }

  const queryProducts = async (typeFlag: string): Promise<any[]> => {
    try {
      const formData = new FormData();
      formData.append('type', 'loadSelectedProduct');
      formData.append('productType', typeFlag);
      formData.append('cat_id', 'true');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
        ...(IS_FRUIT_MANDI ? { cache: 'no-store' as RequestCache } : {}),
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const text = await response.text();
        if (text.trim() !== 'error' && text.trim().startsWith('[')) {
          return JSON.parse(text);
        }
      }
    } catch {
      // ignore
    }
    return [];
  };

  try {
    let data = await queryProducts('title1');
    if (!Array.isArray(data) || data.length === 0) {
      data = await queryProducts('dtitle1');
    }

    if (Array.isArray(data) && data.length > 0) {
      const activeItems = data.filter(
        (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1
      );

      const products: AppProduct[] = activeItems.map((item) =>
        transformDbProductToAppProduct(item, 'Summer Specials')
      );

      cachedSummerSpecials = products;
      lastSummerSpecialsFetchTime = Date.now();
      return products;
    }
    cachedSummerSpecials = [];
    lastSummerSpecialsFetchTime = Date.now();
    return [];
  } catch (err) {
    console.warn('Could not fetch summer specials:', err);
    return [];
  }
}

let cachedCheckThisOut: AppProduct[] | null = null;
let lastCheckThisOutFetchTime = 0;

/**
 * Fetch Check This Out products from backend database
 * Uses type='loadSelectedProduct', productType='title2' (top_product title2), cat_id='true'
 */
export async function fetchCheckThisOutProducts(): Promise<AppProduct[]> {
  if (cachedCheckThisOut && Date.now() - lastCheckThisOutFetchTime < CACHE_TTL_MS) {
    return cachedCheckThisOut;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadSelectedProduct');
    formData.append('productType', 'title2');
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const data = JSON.parse(text);
        if (Array.isArray(data) && data.length > 0) {
          const activeItems = data.filter(
            (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1
          );

          const products: AppProduct[] = activeItems.map((item) =>
            transformDbProductToAppProduct(item, 'Check This Out')
          );

          cachedCheckThisOut = products;
          lastCheckThisOutFetchTime = Date.now();
          return products;
        }
      }
    }
    cachedCheckThisOut = [];
    lastCheckThisOutFetchTime = Date.now();
    return [];
  } catch (err) {
    console.warn('Could not fetch Check This Out products:', err);
    return [];
  }
}

const titleProductsCache: Record<string, { data: AppProduct[]; timestamp: number }> = {};
const inFlightTitleProductsPromises: Record<string, Promise<AppProduct[]> | undefined> = {};

function isCancelledFetchError(err: unknown): boolean {
  const msg = String((err as any)?.message || err || '').toLowerCase();
  return (
    (err as any)?.name === 'AbortError' ||
    msg.includes('canceled') ||
    msg.includes('cancelled') ||
    msg.includes('aborted')
  );
}

function parseTitleProductsResponse(text: string, fallbackCategoryName?: string): AppProduct[] {
  if (text.trim() !== 'error' && text.trim().startsWith('[')) {
    const data = JSON.parse(text);
    if (Array.isArray(data) && data.length > 0) {
      const activeItems = data.filter(
        (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1
      );
      return activeItems.map((item) =>
        transformDbProductToAppProduct(item, fallbackCategoryName)
      );
    }
  }
  return [];
}

/**
 * Fetch products by title flag (e.g. title1, title2, title3, title4, title5, dtitle1, etc.)
 */
export async function fetchProductsByTitle(
  productType: string,
  fallbackCategoryName?: string,
  forceRefresh: boolean = false
): Promise<AppProduct[]> {
  const cached = titleProductsCache[productType];
  if (!forceRefresh && cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  if (!IS_FRUIT_MANDI) {
    try {
      const formData = new FormData();
      formData.append('type', 'loadSelectedProduct');
      formData.append('productType', productType);
      formData.append('cat_id', 'true');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const products = parseTitleProductsResponse(await response.text(), fallbackCategoryName);
        titleProductsCache[productType] = {
          data: products,
          timestamp: Date.now(),
        };
        return products;
      }
      return [];
    } catch (err) {
      console.warn(`Could not fetch products for ${productType}:`, err);
      if (!forceRefresh && cached) return cached.data;
      return [];
    }
  }

  if (!forceRefresh && inFlightTitleProductsPromises[productType]) {
    return inFlightTitleProductsPromises[productType];
  }

  const runRequest = async (attempt: number): Promise<AppProduct[]> => {
    const formData = new FormData();
    formData.append('type', 'loadSelectedProduct');
    formData.append('productType', productType);
    formData.append('cat_id', 'true');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(API_BASE_URL, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (response.ok) {
        const products = parseTitleProductsResponse(await response.text(), fallbackCategoryName);
        titleProductsCache[productType] = {
          data: products,
          timestamp: Date.now(),
        };
        return products;
      }
      return [];
    } catch (err) {
      if (isCancelledFetchError(err)) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 250));
          return runRequest(1);
        }
        return !forceRefresh && cached ? cached.data : [];
      }
      console.warn(`Could not fetch products for ${productType}:`, err);
      if (!forceRefresh && cached) return cached.data;
      return [];
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const promise = runRequest(0).finally(() => {
    if (inFlightTitleProductsPromises[productType] === promise) {
      delete inFlightTitleProductsPromises[productType];
    }
  });
  inFlightTitleProductsPromises[productType] = promise;
  return promise;
}

let cachedAllProducts: AppProduct[] | null = null;
let lastAllProductsFetchTime = 0;

export function getCachedAllProducts(): AppProduct[] | null {
  return cachedAllProducts && cachedAllProducts.length > 0 ? cachedAllProducts : null;
}

/**
 * Fetch all active store products for basket customization, home grid & search
 */
export async function fetchAllProductsApi(forceRefresh: boolean = false): Promise<AppProduct[]> {
  if (!forceRefresh && cachedAllProducts && Date.now() - lastAllProductsFetchTime < CACHE_TTL_MS) {
    return cachedAllProducts;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadProducts');

    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) return cachedAllProducts || [];
    const text = await res.text();
    if (!text || text.trim() === 'error') return cachedAllProducts || [];
    const data = JSON.parse(text);
    if (!Array.isArray(data)) return cachedAllProducts || [];
    const parsed = data
      .filter((p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1)
      .map((item: any) => transformDbProductToAppProduct(item, item.category_name || 'Produce'));
    cachedAllProducts = parsed;
    lastAllProductsFetchTime = Date.now();
    return parsed;
  } catch (err) {
    console.warn('Failed to fetch all store products:', err);
    return cachedAllProducts || [];
  }
}

/**
 * 1. Everyday Essentials (top_product -> title3)
 */
export async function fetchEverydayEssentialsProducts(): Promise<AppProduct[]> {
  return fetchProductsByTitle('title3', 'Everyday Essentials');
}

/**
 * 2. Ready To Eat (top_product -> title4)
 */
export async function fetchReadyToEatProducts(): Promise<AppProduct[]> {
  return fetchProductsByTitle('title4', 'Ready to Eat');
}

/**
 * 3. Special Deals (top_product -> title5)
 */
export async function fetchSpecialDealsProducts(): Promise<AppProduct[]> {
  return fetchProductsByTitle('title5', 'Special Deals');
}
export const fetchMTNSpecialDealsProducts = fetchSpecialDealsProducts;
export const fetchDBISpecialDealsProducts = fetchSpecialDealsProducts;

/**
 * 4. Trending Picks (top_product -> title6)
 */
export async function fetchTrendingPicksProducts(): Promise<AppProduct[]> {
  return fetchProductsByTitle('title6', 'Trending Picks');
}

let cachedBestSelling: AppProduct[] | null = null;
let lastBestSellingFetchTime = 0;

/**
 * 4. Best Selling Products (connected to MySQL product table where btitle1..6='true')
 */
export async function fetchBestSellingProducts(): Promise<AppProduct[]> {
  if (cachedBestSelling && Date.now() - lastBestSellingFetchTime < CACHE_TTL_MS) {
    return cachedBestSelling;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadBestSellingProduct');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const data = JSON.parse(text);
        if (Array.isArray(data) && data.length > 0) {
          const activeItems = data.filter(
            (p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1 || p.status === undefined
          );

          const bestSelling: AppProduct[] = activeItems.map((item) =>
            transformDbProductToAppProduct(item, 'Best Selling')
          );

          // If admin has set items, prioritize them and backfill if under 6 items
          if (bestSelling.length > 0) {
            let combined = [...bestSelling];
            if (combined.length < 6) {
              const allProducts = await fetchCategoryProducts('all');
              const existingIds = new Set(combined.map((p) => p.id));
              for (const p of allProducts) {
                if (!existingIds.has(p.id)) {
                  combined.push({ ...p, categoryName: 'Best Selling' });
                  if (combined.length >= 8) break;
                }
              }
            }
            cachedBestSelling = combined;
            lastBestSellingFetchTime = Date.now();
            return combined;
          }
        }
      }
    }

    // Fallback: If no btitle products in admin yet, provide top category products
    const allProducts = await fetchCategoryProducts('all');
    const fallbackList = allProducts.slice(0, 8).map((p) => ({ ...p, categoryName: 'Best Selling' }));
    cachedBestSelling = fallbackList;
    lastBestSellingFetchTime = Date.now();
    return fallbackList;
  } catch (err) {
    console.warn('fetchBestSellingProducts error:', err);
    if (cachedBestSelling) return cachedBestSelling;
    return [];
  }
}

export function getCachedCategories(): CategoryItem[] | null {
  return cachedCategories && cachedCategories.length > 0 ? cachedCategories : null;
}

export function getCachedTitle1SubCategories(): TitleSubCategoryItem[] | null {
  return cachedTitle1SubCategories && cachedTitle1SubCategories.length > 0 ? cachedTitle1SubCategories : null;
}

export function getCachedFreshVegetablesSubCategories(): TitleSubCategoryItem[] | null {
  return cachedVegSubCategories && cachedVegSubCategories.length > 0 ? cachedVegSubCategories : null;
}

export function getCachedFreshFruitsSubCategories(): TitleSubCategoryItem[] | null {
  return cachedFruitSubCategories && cachedFruitSubCategories.length > 0 ? cachedFruitSubCategories : null;
}

export function getCachedGroceryKitchenSubCategories(): TitleSubCategoryItem[] | null {
  return cachedGroceryKitchenSubCategories && cachedGroceryKitchenSubCategories.length > 0 ? cachedGroceryKitchenSubCategories : null;
}

export function getCachedEatTodaySubCategories(): TitleSubCategoryItem[] | null {
  return cachedEatTodaySubCategories && cachedEatTodaySubCategories.length > 0 ? cachedEatTodaySubCategories : null;
}

export function getCachedSupperDealsSubCategories(): TitleSubCategoryItem[] | null {
  return cachedSupperDealsSubCategories && cachedSupperDealsSubCategories.length > 0 ? cachedSupperDealsSubCategories : null;
}

export function getCachedBestSellingProducts(): AppProduct[] | null {
  return cachedBestSelling && cachedBestSelling.length > 0 ? cachedBestSelling : null;
}

export function getCachedSummerSpecials(): AppProduct[] | null {
  return cachedSummerSpecials && cachedSummerSpecials.length > 0 ? cachedSummerSpecials : null;
}

export function getCachedCheckThisOut(): AppProduct[] | null {
  return cachedCheckThisOut && cachedCheckThisOut.length > 0 ? cachedCheckThisOut : null;
}

export function getCachedProductsByTitle(productType: string): AppProduct[] | null {
  const cached = titleProductsCache[productType];
  return cached && cached.data && cached.data.length > 0 ? cached.data : null;
}


export interface HeaderTitleItem {
  id: string;
  title_type: string;
  title1: string;
  title2: string;
  title3: string;
  title4: string;
  title5: string;
  title6: string;
}

let cachedHeaderTitles: HeaderTitleItem[] | null = null;
let lastHeaderTitlesFetchTime = 0;

/**
 * Fetch header titles configured in admin dashboard (table header_title)
 * Used for dynamic section titles (e.g. new_finds, top_product, top_subcategory, best_selling)
 */
export async function fetchHeaderTitles(): Promise<HeaderTitleItem[]> {
  if (cachedHeaderTitles && Date.now() - lastHeaderTitlesFetchTime < CACHE_TTL_MS) {
    return cachedHeaderTitles;
  }
  try {
    const formData = new FormData();
    formData.append('type', 'loadTitle');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = await response.text();
      if (text.trim() !== 'error' && text.trim().startsWith('[')) {
        const data = JSON.parse(text);
        if (Array.isArray(data)) {
          cachedHeaderTitles = data;
          lastHeaderTitlesFetchTime = Date.now();
          return data;
        }
      }
    }
    return [];
  } catch (err) {
    console.warn('Could not fetch header titles:', err);
    if (cachedHeaderTitles) return cachedHeaderTitles;
    return [];
  }
}

/**
 * Fetch Discover New Finds titles (header_title where title_type='new_finds')
 */
export async function fetchNewFindsTitles(): Promise<HeaderTitleItem | null> {
  const titles = await fetchHeaderTitles();
  const newFinds = titles.find((t) => t.title_type === 'new_finds');
  return newFinds || null;
}

export interface SectionHeaderInfo {
  title: string;
  subtitle: string;
}

export const DEFAULT_SECTION_HEADERS: Record<string, SectionHeaderInfo> = {
  best_selling: {
    title: 'Best Selling Items',
    subtitle: 'Most loved essentials & daily customer favorites',
  },
  recently_viewed: {
    title: 'Recently Viewed',
    subtitle: 'Pick up right where you left off',
  },
  best_discount: {
    title: 'Best Discount Deals',
    subtitle: 'Handpicked deals across top categories',
  },
  fresh_vegetables: {
    title: 'Fresh Vegetables',
    subtitle: 'Farm fresh greens, crispy veggies & daily staples',
  },
  fresh_fruits: {
    title: 'Fresh Fruits',
    subtitle: 'Sweet, juicy & handpicked seasonal fruits',
  },
  summer_specials: {
    title: 'Summer Specials',
    subtitle: 'Cool down with refreshing drinks, juicy fruits & chilled treats',
  },
  check_this_out: {
    title: 'Check This Out',
    subtitle: 'Trending favorites, premium treats & irresistible picks',
  },
  everyday_essentials: {
    title: 'Everyday Essentials',
    subtitle: 'Daily milk, fresh bread, butter, eggs, atta & dal',
  },
  ready_to_eat: {
    title: 'Ready to Eat',
    subtitle: 'Instant noodles, frozen snacks, ready meals & curries',
  },
  grocery_kitchen: {
    title: 'Grocery & Kitchen',
    subtitle: 'Essential pantry items, kitchen supplies & everyday groceries',
  },
  special_deals: {
    title: 'Special Deals',
    subtitle: 'Exclusive discounts & hot daily picks curated for you',
  },
  trending_picks: {
    title: 'Purely Picked',
    subtitle: 'Popular choices, seasonal highlights & customer must-haves',
  },
  eat_today: {
    title: 'What’ll you eat today?',
    subtitle: 'Ready-to-cook meal ideas, fresh ingredients & easy recipes',
  },
  supper_deals: {
    title: 'Supper Deals',
    subtitle: 'Super value deals & irresistible discounts on subcategories',
  },
  discover_new_finds: {
    title: 'Discover New Finds',
    subtitle: 'Pooja specials, daily essentials & fresh farm collections',
  },
};

let cachedSectionHeadersMap: Record<string, SectionHeaderInfo> | null = null;
let lastSectionHeadersFetchTime = 0;
let inFlightSectionHeadersPromise: Promise<Record<string, SectionHeaderInfo>> | null = null;

function mergeSectionHeadersResponse(text: string): Record<string, SectionHeaderInfo> | null {
  if (!text.trim().startsWith('{')) return null;
  const json = JSON.parse(text);
  if (json.status === 'success' && json.data) {
    const merged: Record<string, SectionHeaderInfo> = { ...DEFAULT_SECTION_HEADERS };
    for (const key of Object.keys(json.data)) {
      merged[key] = {
        title: json.data[key].title || DEFAULT_SECTION_HEADERS[key]?.title || '',
        subtitle:
          json.data[key].subtitle !== undefined
            ? json.data[key].subtitle
            : DEFAULT_SECTION_HEADERS[key]?.subtitle || '',
      };
    }
    return merged;
  }
  return null;
}

/**
 * Fetch dynamic section headers (titles and short descriptions) configured in Admin Dashboard
 */
export async function fetchSectionHeaders(): Promise<Record<string, SectionHeaderInfo>> {
  if (cachedSectionHeadersMap && Date.now() - lastSectionHeadersFetchTime < CACHE_TTL_MS) {
    return cachedSectionHeadersMap;
  }

  if (!IS_FRUIT_MANDI) {
    try {
      const formData = new FormData();
      formData.append('type', 'get_section_headers');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const response = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (response.ok) {
        const merged = mergeSectionHeadersResponse(await response.text());
        if (merged) {
          cachedSectionHeadersMap = merged;
          lastSectionHeadersFetchTime = Date.now();
          return merged;
        }
      }
    } catch (err) {
      console.warn('Could not fetch section headers:', err);
    }

    if (cachedSectionHeadersMap) return cachedSectionHeadersMap;
    return DEFAULT_SECTION_HEADERS;
  }

  if (inFlightSectionHeadersPromise) {
    return inFlightSectionHeadersPromise;
  }

  const runHeadersRequest = async (attempt: number): Promise<Record<string, SectionHeaderInfo>> => {
    const formData = new FormData();
    formData.append('type', 'get_section_headers');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
        method: 'POST',
        body: formData,
        signal: controller.signal,
      });

      if (response.ok) {
        const merged = mergeSectionHeadersResponse(await response.text());
        if (merged) {
          cachedSectionHeadersMap = merged;
          lastSectionHeadersFetchTime = Date.now();
          return merged;
        }
      }
    } catch (err) {
      if (isCancelledFetchError(err)) {
        if (attempt === 0) {
          await new Promise((r) => setTimeout(r, 250));
          return runHeadersRequest(1);
        }
        return cachedSectionHeadersMap || DEFAULT_SECTION_HEADERS;
      }
      console.warn('Could not fetch section headers:', err);
    } finally {
      clearTimeout(timeoutId);
    }

    return cachedSectionHeadersMap || DEFAULT_SECTION_HEADERS;
  };

  const promise = runHeadersRequest(0).finally(() => {
    if (inFlightSectionHeadersPromise === promise) {
      inFlightSectionHeadersPromise = null;
    }
  });
  inFlightSectionHeadersPromise = promise;
  return promise;
}

export function getCachedSectionHeader(sectionKey: string): SectionHeaderInfo {
  if (cachedSectionHeadersMap && cachedSectionHeadersMap[sectionKey]) {
    return cachedSectionHeadersMap[sectionKey];
  }
  return DEFAULT_SECTION_HEADERS[sectionKey] || { title: '', subtitle: '' };
}

let cachedBestSellingTitles: string[] | null = null;
let lastBestSellingTitlesFetchTime = 0;

/**
 * Fetch dynamic card titles (title1 to title6) for Best Selling section configured in Admin Dashboard
 * (Other Setup -> Set Option -> Set Title -> Best Selling)
 */
export async function fetchBestSellingTitles(): Promise<string[]> {
  if (cachedBestSellingTitles && Date.now() - lastBestSellingTitlesFetchTime < CACHE_TTL_MS) {
    return cachedBestSellingTitles;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadBestSellingTitles');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const json = await response.json();
      if (json.status === 'success' && Array.isArray(json.titles)) {
        cachedBestSellingTitles = json.titles;
        lastBestSellingTitlesFetchTime = Date.now();
        return json.titles;
      }
    }
  } catch (err) {
    console.warn('Could not fetch best selling titles:', err);
  }

  return cachedBestSellingTitles || [];
}

export interface BestSellingCardData {
  slotIndex: number;
  titleIndex: number;
  flag: string; // 'btitle1' .. 'btitle6'
  title: string;
  totalCount: number;
  products: AppProduct[];
}

let cachedBestSellingCards: BestSellingCardData[] | null = null;
let lastBestSellingCardsFetchTime = 0;

/**
 * Fetch dynamic 6 cards with products assigned from Product table (Select Bestseller -> Title 1..6)
 * Sorted newest first (latest product is first).
 */
export async function fetchBestSellingCards(): Promise<BestSellingCardData[]> {
  if (cachedBestSellingCards && Date.now() - lastBestSellingCardsFetchTime < CACHE_TTL_MS) {
    return cachedBestSellingCards;
  }

  try {
    const formData = new FormData();
    formData.append('type', 'loadBestSellingCards');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const json = await response.json();
      if (json.status === 'success' && Array.isArray(json.cards)) {
        const cards: BestSellingCardData[] = json.cards.map((c: any) => {
          const prods: AppProduct[] = Array.isArray(c.products)
            ? c.products
                .filter((p: any) => p.status === 'true' || p.status === true || p.status === '1' || p.status === 1)
                .map((item: any) => transformDbProductToAppProduct(item, c.title || 'Best Selling'))
            : [];
          return {
            slotIndex: c.slotIndex,
            titleIndex: c.titleIndex,
            flag: c.flag,
            title: c.title || '',
            totalCount: prods.length,
            products: prods,
          };
        });

        // Also update individual title caches so collection-details loads instantly
        cards.forEach((c) => {
          if (c.products.length > 0) {
            titleProductsCache[c.flag] = {
              data: c.products,
              timestamp: Date.now(),
            };
          }
        });

        cachedBestSellingCards = cards;
        lastBestSellingCardsFetchTime = Date.now();
        return cards;
      }
    }
  } catch (err) {
    console.warn('Could not fetch best selling cards:', err);
  }

  return cachedBestSellingCards || [];
}

export function getCachedBestSellingCards(): BestSellingCardData[] | null {
  return cachedBestSellingCards && cachedBestSellingCards.length > 0 ? cachedBestSellingCards : null;
}

/**
 * Invalidate and clear all in-memory caches.
 * Used on pull-to-refresh to guarantee 100% fresh data from the server.
 */
export function clearHomeApiCache(): void {
  // Clear map caches
  for (const key of Object.keys(titleProductsCache)) {
    delete titleProductsCache[key];
  }
  for (const key of Object.keys(productsCache)) {
    delete productsCache[key];
  }
  for (const key of Object.keys(subCategoriesCache)) {
    delete subCategoriesCache[key];
  }
  for (const key of Object.keys(variantsCache)) {
    delete variantsCache[key];
  }

  // Clear single-item caches
  cachedBanners = null;
  lastFetchTime = 0;

  cachedRawBannerRows = null;
  lastRawBannerFetchTime = 0;
  inFlightRawBannerPromise = null;

  cachedUpperBanners = null;
  lastUpperFetchTime = 0;

  cachedCategoryBanners = null;
  lastCategoryFetchTime = 0;

  cachedMidBanners = null;
  lastMidFetchTime = 0;

  cachedLowerBanners = null;
  lastLowerFetchTime = 0;

  cachedLastBanners = null;
  lastLastFetchTime = 0;

  cachedCategories = null;
  lastCategoriesFetchTime = 0;

  cachedAllSubCategories = null;
  lastAllSubCategoriesFetchTime = 0;
  if (IS_FRUIT_MANDI) {
    inFlightAllSubCategoriesPromise = null;
  }

  cachedDeals = null;
  lastDealsFetchTime = 0;

  cachedTitle1SubCategories = null;
  lastTitle1SubCategoriesFetchTime = 0;

  cachedVegSubCategories = null;
  lastVegSubCategoriesFetchTime = 0;

  cachedFruitSubCategories = null;
  lastFruitSubCategoriesFetchTime = 0;

  cachedGroceryKitchenSubCategories = null;
  lastGroceryKitchenSubCategoriesFetchTime = 0;

  cachedEatTodaySubCategories = null;
  lastEatTodaySubCategoriesFetchTime = 0;

  cachedSupperDealsSubCategories = null;
  lastSupperDealsSubCategoriesFetchTime = 0;

  cachedAllProducts = null;
  lastAllProductsFetchTime = 0;

  cachedSummerSpecials = null;
  lastSummerSpecialsFetchTime = 0;

  cachedCheckThisOut = null;
  lastCheckThisOutFetchTime = 0;

  cachedBestSelling = null;
  lastBestSellingFetchTime = 0;

  cachedHeaderTitles = null;
  lastHeaderTitlesFetchTime = 0;

  cachedSectionHeadersMap = null;
  lastSectionHeadersFetchTime = 0;
  if (IS_FRUIT_MANDI) {
    inFlightSectionHeadersPromise = null;
    for (const key of Object.keys(inFlightTitleProductsPromises)) {
      delete inFlightTitleProductsPromises[key];
    }
  }

  cachedBestSellingTitles = null;
  lastBestSellingTitlesFetchTime = 0;

  cachedBestSellingCards = null;
  lastBestSellingCardsFetchTime = 0;

  cachedKeywords = null;
  lastKeywordsFetchTime = 0;
}

export const DEFAULT_SEARCH_KEYWORDS = [
  'Fresh Spinach',
  'Fresh Vegetables',
  'Potato & Onion',
  'Fresh Fruits',
  'Coriander leaves',
  'Organic Produce',
  'DRY FRUITS',
  'Fresh Carrot',
  'Seasonal Specials',
  'Garlic & Ginger',
];

let cachedKeywords: string[] | null = null;
let lastKeywordsFetchTime = 0;

/**
 * Fetch dynamic search keywords extracted from live database products & categories
 */
export async function fetchLiveSearchKeywords(): Promise<string[]> {
  if (cachedKeywords && cachedKeywords.length > 0 && Date.now() - lastKeywordsFetchTime < CACHE_TTL_MS) {
    return cachedKeywords;
  }

  try {
    const [products, categories] = await Promise.all([
      fetchCategoryProducts('all'),
      fetchCategories(),
    ]);

    const keywords: string[] = [];
    const seen = new Set<string>();

    const addKeyword = (word: string) => {
      if (!word) return;
      const clean = word.trim();
      const lower = clean.toLowerCase();
      if (
        clean.length >= 3 &&
        clean.length <= 26 &&
        !seen.has(lower) &&
        !lower.includes('test') &&
        !lower.includes('null') &&
        !lower.includes('undefined')
      ) {
        seen.add(lower);
        keywords.push(clean);
      }
    };

    // 1. Extract category names
    const catList: string[] = [];
    categories.forEach((c) => {
      const name = c.name?.trim();
      if (name && name.length >= 3 && name.length <= 26 && !name.toLowerCase().includes('test')) {
        catList.push(name);
      }
    });

    // 2. Extract clean product names
    const prodList: string[] = [];
    products.forEach((p) => {
      let n = (p.name || '').replace(/\s*\([^)]*\)/g, '').trim();
      n = n.replace(/\s*-[^-]*$/g, '').trim();
      if (n.length >= 3 && n.length <= 26) {
        prodList.push(n);
      }
    });

    // Interleave so animation switches smoothly between products and categories
    let cIdx = 0;
    let pIdx = 0;
    while ((cIdx < catList.length || pIdx < prodList.length) && keywords.length < 24) {
      if (pIdx < prodList.length) {
        addKeyword(prodList[pIdx++]);
      }
      if (cIdx < catList.length && keywords.length < 24) {
        addKeyword(catList[cIdx++]);
      }
    }

    if (keywords.length > 0) {
      cachedKeywords = keywords;
      lastKeywordsFetchTime = Date.now();
      return keywords;
    }
    return DEFAULT_SEARCH_KEYWORDS;
  } catch (err) {
    console.warn('fetchLiveSearchKeywords error:', err);
    return DEFAULT_SEARCH_KEYWORDS;
  }
}

export async function fetchHealthCheck(): Promise<{ status: string }> {
  return { status: 'ok' };
}

export interface ApiUserRow {
  user_id: string;
  full_name: string;
  mobile: string;
  email: string;
  refrel_code?: string;
  wallet_balance?: string;
  device_id?: string;
  user_mode?: string;
  status?: string;
  date?: string;
}

export interface AuthApiResponse {
  success: boolean;
  message: string;
  user?: ApiUserRow;
}

/**
 * Live Login connected to `user` table on backend server
 */
export async function loginUserApi(identifier: string, password: string): Promise<AuthApiResponse> {
  try {
    const cleanId = identifier.trim();
    const formData = new FormData();
    formData.append('type', 'login');
    formData.append('email', cleanId);
    formData.append('identifier', cleanId);
    formData.append('password', password);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid response from server' };
    }

    if (data && data.message === 'success' && data.data) {
      return { success: true, message: 'Login successful', user: data.data };
    }

    if (data && data.message === 'Incorrect passsword') {
      return { success: false, message: 'Incorrect password. Please try again.' };
    }

    if (data && (data.message === 'Mobile number does not exists' || data.message?.includes('does not exist'))) {
      return { success: false, message: 'Account not registered with this email or mobile. Please sign up.' };
    }

    return { success: false, message: data?.message || 'Login failed' };
  } catch (err: any) {
    console.warn('loginUserApi error:', err);
    return { success: false, message: 'Network connection error. Please try again.' };
  }
}

/**
 * Live Signup connected to `user` table on backend server
 */
export async function signupUserApi(
  fullName: string,
  mobileNumber: string,
  email: string,
  password: string,
  referralCode?: string
): Promise<AuthApiResponse> {
  try {
    const cleanPhone = mobileNumber.replace(/[^0-9]/g, '').slice(-10);
    const formData = new FormData();
    formData.append('type', 'wsignup');
    formData.append('fullName', fullName.trim());
    formData.append('mobileNumber', cleanPhone);
    formData.append('email', email.trim());
    formData.append('password', password);
    if (referralCode && referralCode.trim()) {
      formData.append('refrelCode', referralCode.trim().toUpperCase());
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    if (text === 'success' || text.includes('success')) {
      return { success: true, message: 'Account created successfully' };
    }

    if (text.includes('Email already exists')) {
      return { success: false, message: 'This email is already registered. Please log in.' };
    }

    if (text.includes('Mobile number already exists') || text.includes('already exists')) {
      return { success: false, message: 'Mobile number already registered. Please log in.' };
    }

    if (text.includes('Valid email is required')) {
      return { success: false, message: 'A valid email address is required.' };
    }

    return { success: false, message: text || 'Registration failed' };
  } catch (err: any) {
    console.warn('signupUserApi error:', err);
    return { success: false, message: 'Network connection error. Please try again.' };
  }
}

/**
 * Live Reset Password connected to `user` table on backend server
 */
export async function resetPasswordApi(
  identifier: string,
  newPassword: string
): Promise<AuthApiResponse> {
  try {
    const cleanId = identifier.trim();
    const formData = new FormData();
    formData.append('type', 'resetPassword');
    formData.append(
      'identifier',
      cleanId.includes('@') ? cleanId : cleanId.replace(/[^0-9]/g, '').slice(-10)
    );
    formData.append('newPassword', newPassword);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid response from server' };
    }

    if (data && data.message === 'success' && data.data) {
      return { success: true, message: 'Password updated successfully', user: data.data };
    }

    return { success: false, message: data?.message || 'Password reset failed' };
  } catch (err: any) {
    console.warn('resetPasswordApi error:', err);
    return { success: false, message: 'Network connection error. Please try again.' };
  }
}

/**
 * Check if user is registered before sending OTP in forgot password flow
 */
export async function checkUserExistsApi(
  identifier: string
): Promise<{ exists: boolean; message?: string; user?: ApiUserRow }> {
  try {
    const cleanId = identifier.trim();
    const formData = new FormData();
    formData.append('type', 'checkUser');
    formData.append(
      'identifier',
      cleanId.includes('@') ? cleanId : cleanId.replace(/[^0-9]/g, '').slice(-10)
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { exists: false, message: 'Invalid response from server' };
    }

    if (data && data.exists === true) {
      return { exists: true, user: data.data };
    }

    return {
      exists: false,
      message: data?.message || 'This mobile number / email is not registered with us. Please sign up.',
    };
  } catch (err: any) {
    console.warn('checkUserExistsApi error:', err);
    return { exists: false, message: 'Network connection error. Please try again.' };
  }
}

/**
 * Send OTP to user's registered email for forgot password flow
 */
export async function sendOtpApi(
  identifier: string
): Promise<{ success: boolean; message?: string; email?: string; debug_otp?: string }> {
  try {
    const cleanId = identifier.trim();
    const formData = new FormData();
    formData.append('type', 'sendOtp');
    formData.append(
      'identifier',
      cleanId.includes('@') ? cleanId : cleanId.replace(/[^0-9]/g, '').slice(-10)
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid response from server.' };
    }

    return {
      success: data?.success === true,
      message: data?.message,
      email: data?.email,
      debug_otp: data?.debug_otp,
    };
  } catch (err: any) {
    console.warn('sendOtpApi error:', err);
    return { success: false, message: 'Network connection error. Please try again.' };
  }
}

/**
 * Verify OTP entered by user during forgot password flow
 */
export async function verifyOtpApi(
  identifier: string,
  otp: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const cleanId = identifier.trim();
    const formData = new FormData();
    formData.append('type', 'verifyOtp');
    formData.append(
      'identifier',
      cleanId.includes('@') ? cleanId : cleanId.replace(/[^0-9]/g, '').slice(-10)
    );
    formData.append('otp', otp.trim());

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = await response.text();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {
      return { success: false, message: 'Invalid response from server.' };
    }

    return {
      success: data?.success === true,
      message: data?.message,
    };
  } catch (err: any) {
    console.warn('verifyOtpApi error:', err);
    return { success: false, message: 'Network connection error. Please try again.' };
  }
}


export interface DeliveryTimeSlot {
  id: string;
  slot: string;
  status?: string;
}

export interface DeliveryDateOption {
  date: string;
  label: string;
  display: string;
}

export interface DeliverySlotSettings {
  id?: string;
  store_name: string;
  store_address: string;
  store_lat: number;
  store_lng: number;
  quick_delivery_enabled: number;
  quick_delivery_max_km: number;
  quick_delivery_time_text: string;
  scheduled_delivery_enabled: number;
  scheduled_delivery_max_km: number;
  road_factor: number;
  store_open_time: string;
  store_close_time: string;
  time_slots: DeliveryTimeSlot[];
  dates: DeliveryDateOption[];
}

export const DEFAULT_DELIVERY_SLOT_SETTINGS: DeliverySlotSettings = {
  store_name: `${APP_NAME} Main Store`,
  store_address: 'Patna, Bihar',
  store_lat: 25.594095,
  store_lng: 85.137566,
  quick_delivery_enabled: 1,
  quick_delivery_max_km: 5.0,
  quick_delivery_time_text: '10 - 15 Mins',
  scheduled_delivery_enabled: 1,
  scheduled_delivery_max_km: 15.0,
  road_factor: 1.25,
  store_open_time: '07:00 AM',
  store_close_time: '10:00 PM',
  time_slots: [
    { id: '1', slot: '8:00 AM - 11:00 AM' },
    { id: '2', slot: '11:00 AM - 1:00 PM' },
    { id: '3', slot: '1:00 PM - 3:00 PM' },
    { id: '4', slot: '3:00 PM - 5:00 PM' },
    { id: '5', slot: '5:00 PM - 7:00 PM' },
    { id: '6', slot: '7:00 PM - 9:00 PM' },
  ],
  dates: [
    { date: '2026-10-24', label: 'Tomorrow', display: 'Tomorrow' },
    { date: '2026-10-25', label: 'Day After', display: 'Day After' },
  ],
};

export function calculateRoadDistanceKm(
  storeLat: number,
  storeLng: number,
  userLat: number,
  userLng: number,
  roadFactor: number = 1.25
): number {
  if (!storeLat || !storeLng || !userLat || !userLng) return 0;
  const R = 6371; // km
  const dLat = ((userLat - storeLat) * Math.PI) / 180;
  const dLon = ((userLng - storeLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((storeLat * Math.PI) / 180) *
      Math.cos((userLat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const direct = R * c;
  return Number((direct * (roadFactor || 1.25)).toFixed(2));
}

export async function getDeliverySlotSettingsApi(): Promise<DeliverySlotSettings> {
  try {
    const formData = new FormData();
    formData.append('type', 'getDeliverySlotSettings');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const resJson = await response.json();
    if (resJson && resJson.success && resJson.data) {
      return resJson.data;
    }
  } catch (err) {
    console.warn('getDeliverySlotSettingsApi error:', err);
  }
  return DEFAULT_DELIVERY_SLOT_SETTINGS;
}

export interface PlaceOrderItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  image: string;
  weight?: string;
  category?: string;
}

export interface PlaceOrderParams {
  userId?: string;
  userPhone?: string;
  items: PlaceOrderItem[];
  totalAmount: number;
  deliveryAddress: string;
  paymentMethod: string;
  deliveryCharge?: number;
  walletUsed?: number;
  couponId?: string;
  couponAmount?: number;
  orderNumber?: string;
  deliveryType?: 'quick' | 'scheduled';
  deliveryDate?: string;
  deliverySlot?: string;
  distanceKm?: number;
}

export interface PlaceOrderResult {
  success: boolean;
  message: string;
  orderNumber: string;
  orderId?: string;
  walletUsed?: number;
  newWalletBalance?: number;
}

export interface BackendOrderItem {
  id: string;
  p_id: string;
  name: string;
  image_path: string;
  quantity: string;
  unit: string;
  nop: string;
  selling_price: string;
  mrp: string;
}

export interface BackendOrder {
  id: string;
  user_id: string;
  idfr: string;
  address_id: string;
  delivery_address?: string;
  total: string;
  date: string;
  time: string;
  delivery_date?: string;
  delivery_time?: string;
  delivery_type?: string;
  delivery_slot?: string;
  distance_km?: string | number;
  order_type: string;
  payment_methode: string;
  status: string;
  dor: string;
  del_charge: string;
  handling_charge: string;
  coupon_id: string;
  coupon_amount: string;
  wallet_used?: string | number;
  new_order: string;
  cartItems?: BackendOrderItem[];
}

/**
 * Place a new order into the live MySQL `order` table
 */
export async function placeOrderApi(params: PlaceOrderParams): Promise<PlaceOrderResult> {
  const generatedIdfr = params.orderNumber ? String(params.orderNumber).replace(/^dbi-?/i, '') : `${Math.floor(10000 + Math.random() * 90000)}`;
  try {
    const now = new Date();
    const dateStr = now.toISOString().split('T')[0];
    const timeStr = now.toTimeString().split(' ')[0];

    const hasBasket = (params.items || []).some(
      (it) =>
        String(it.id).toLowerCase().includes('basket') ||
        (it as any).productType === 'basket' ||
        String(it.name).toLowerCase().includes('basket') ||
        String(it.name).toLowerCase().includes('hamper')
    );

    const formData = new FormData();
    formData.append('type', 'placeOrder');
    formData.append('userId', params.userId || 'guest');
    if (params.userPhone) formData.append('phone', params.userPhone);
    formData.append('idfr', generatedIdfr);
    formData.append('address_id', params.deliveryAddress);
    formData.append('total', String(params.totalAmount));
    formData.append('date', dateStr);
    formData.append('time', timeStr);
    formData.append('orderType', hasBasket ? 'My Basket' : 'All Products');
    formData.append('paymentMethode', params.paymentMethod || 'Cash on Delivery (COD)');
    formData.append('paymentMethod', params.paymentMethod || 'Cash on Delivery (COD)');
    formData.append('order_source', 'App');
    formData.append('platform', 'App');
    formData.append('isGiftProduct', 'false');
    formData.append('delCharge', String(params.deliveryCharge || 0));
    formData.append('handlingCharge', '0');
    if (params.walletUsed && params.walletUsed > 0) {
      formData.append('wallet_used', String(params.walletUsed));
    }
    if (params.couponId) {
      formData.append('coupon_id', params.couponId);
    }
    if (params.couponAmount && params.couponAmount > 0) {
      formData.append('coupon_amount', String(params.couponAmount));
    }
    formData.append('items', JSON.stringify(params.items));

    if (params.deliveryType) formData.append('deliveryType', params.deliveryType);
    if (params.deliveryDate) formData.append('deliveryDate', params.deliveryDate);
    if (params.deliverySlot) formData.append('deliverySlot', params.deliverySlot);
    if (params.distanceKm !== undefined) formData.append('distanceKm', String(params.distanceKm));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    const cleanReturnedNum = String(data?.orderNumber || generatedIdfr).replace(/^dbi-?/i, '');

    if (data && (data.status === 'error' || data.status === 'out_of_stock')) {
      return {
        success: false,
        message: data?.message || (data?.status === 'out_of_stock' ? `${data?.product || 'Item'} is out of stock` : 'Failed to place order'),
        orderNumber: cleanReturnedNum,
      };
    }

    if (text === 'success' || (data && data.status === 'success') || text.includes('success')) {
      return {
        success: true,
        message: 'Order placed successfully',
        orderNumber: cleanReturnedNum,
        orderId: data?.orderId ? String(data.orderId) : undefined,
        walletUsed: data?.walletUsed !== undefined ? Number(data.walletUsed) : undefined,
        newWalletBalance: data?.newWalletBalance !== undefined ? Number(data.newWalletBalance) : undefined,
      };
    }

    return {
      success: false,
      message: data?.message || text || 'Failed to place order',
      orderNumber: cleanReturnedNum,
    };
  } catch (err: any) {
    console.warn('placeOrderApi error:', err);
    return {
      success: false,
      message: 'Network error while placing order',
      orderNumber: generatedIdfr,
    };
  }
}

/**
 * Load all orders for a user from the live MySQL `order` table
 */
export async function fetchUserOrdersApi(userId: string, mobile?: string): Promise<BackendOrder[]> {
  try {
    const formData = new FormData();
    formData.append('type', 'loadOrder');
    formData.append('userId', userId);
    if (mobile) {
      formData.append('mobile', mobile);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    if (!text || text === 'error') {
      return [];
    }

    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch (err) {
    console.warn('fetchUserOrdersApi error:', err);
    return [];
  }
}

/**
 * Cancel an order in the live MySQL `order` table
 */
export async function cancelOrderApi(
  orderId: string,
  userId?: string
): Promise<{ success: boolean; message: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'cancelOrder');
    formData.append('idfr', orderId);
    if (userId) {
      formData.append('userId', userId);
    }

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
    });
    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data?.status === 'success' || text.includes('success')) {
      return { success: true, message: 'Order cancelled successfully' };
    }
    return { success: false, message: data?.message || 'Could not cancel order' };
  } catch (err: any) {
    return { success: false, message: err?.message || 'Network error' };
  }
}

export interface BackendAddressRow {
  id: string;
  user_id: string;
  city: string;
  state: string;
  pin_code: string;
  o_username: string;
  o_mobile: string;
  street: string;
  o_floor: string;
  type: string;
  for: string;
  area: string;
  full_address: string;
  latitude?: string | number;
  longitude?: string | number;
  date?: string;
}

export interface SaveAddressParams {
  userId: string;
  username: string;
  buildingName: string;
  floor: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  mobile: string;
  addressType: 'Home' | 'Work' | 'Other';
  forself?: string;
  latitude?: number | string;
  longitude?: number | string;
}

export interface UpdateAddressParams extends SaveAddressParams {
  addressId: string;
}

export interface BillingDetailsData {
  id: string;
  address: string;
  phone_number: string;
  gst_number: string;
}

/**
 * Fetch saved addresses for user from MySQL `location` table
 */
export async function fetchUserAddressesApi(
  userId: string,
  mobile?: string
): Promise<BackendAddressRow[]> {
  try {
    const formData = new FormData();
    formData.append('type', 'loadAddress');
    formData.append('userId', userId);
    if (mobile) {
      formData.append('mobile', mobile);
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    if (!text || text === 'error') {
      return [];
    }

    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch (err) {
    console.warn('fetchUserAddressesApi error:', err);
    return [];
  }
}

/**
 * Save new address to MySQL `location` table
 */
export async function saveAddressApi(
  params: SaveAddressParams
): Promise<{ success: boolean; id?: string; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'saveNewAddress');
    formData.append('userId', params.userId);
    formData.append('username', params.username);
    formData.append('building_name', params.buildingName);
    formData.append('floor', params.floor);
    formData.append('address', params.address);
    formData.append('city', params.city);
    formData.append('state', params.state);
    formData.append('pin_code', params.pincode);
    formData.append('o_mobile', params.mobile);
    formData.append('addressType', params.addressType);
    formData.append('forself', params.forself || 'self');
    if (params.latitude !== undefined && params.latitude !== null) formData.append('latitude', String(params.latitude));
    if (params.longitude !== undefined && params.longitude !== null) formData.append('longitude', String(params.longitude));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data && (data.status === 'success' || data.last_id)) {
      return {
        success: true,
        id: data.last_id ? String(data.last_id) : undefined,
        message: data.message || 'Address saved successfully',
      };
    }
    return { success: false, message: data?.message || text || 'Failed to save address' };
  } catch (err: any) {
    console.warn('saveAddressApi error:', err);
    return { success: false, message: 'Network error while saving address' };
  }
}

/**
 * Update existing address in MySQL `location` table
 */
export async function updateAddressApi(
  params: UpdateAddressParams
): Promise<{ success: boolean; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'updateAddress');
    formData.append('addressId', params.addressId);
    formData.append('userId', params.userId);
    formData.append('username', params.username);
    formData.append('building_name', params.buildingName);
    formData.append('floor', params.floor);
    formData.append('address', params.address);
    formData.append('city', params.city);
    formData.append('state', params.state);
    formData.append('pin_code', params.pincode);
    formData.append('o_mobile', params.mobile);
    formData.append('addressType', params.addressType);
    formData.append('forself', params.forself || 'self');
    if (params.latitude !== undefined && params.latitude !== null) formData.append('latitude', String(params.latitude));
    if (params.longitude !== undefined && params.longitude !== null) formData.append('longitude', String(params.longitude));

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data?.status === 'success' || text.includes('success')) {
      return { success: true, message: 'Address updated successfully' };
    }
    return { success: false, message: data?.message || text || 'Failed to update address' };
  } catch (err: any) {
    console.warn('updateAddressApi error:', err);
    return { success: false, message: 'Network error while updating address' };
  }
}

/**
 * Delete address from MySQL `location` table
 */
export async function deleteAddressApi(
  addressId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'deleteAddress');
    formData.append('address_id', addressId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (text === 'success' || data?.status === 'success') {
      return { success: true, message: 'Address deleted successfully' };
    }
    return { success: false, message: data?.message || text || 'Failed to delete address' };
  } catch (err: any) {
    console.warn('deleteAddressApi error:', err);
    return { success: false, message: 'Network error while deleting address' };
  }
}

/**
 * Fetch Store Billing / GST details from `billing_address` table
 */
export async function fetchBillingDetailsApi(): Promise<BillingDetailsData | null> {
  try {
    const formData = new FormData();
    formData.append('type', 'loadBillingDetails');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data?.status === 'success' && data.data) {
      return data.data;
    }
    return null;
  } catch (err) {
    console.warn('fetchBillingDetailsApi error:', err);
    return null;
  }
}

/**
 * Fetch Admin Configured Delivery Charge & Min Amount from `delivery_charge` table
 */
export interface DeliveryChargeSettings {
  amount: number;
  min_amount: number;
}

export const DEFAULT_DELIVERY_CHARGE_SETTINGS: DeliveryChargeSettings = {
  amount: 0,
  min_amount: 0,
};

export const DELIVERY_CHARGE_CACHE_KEY = '@mtn_cached_delivery_charge_v1';

export async function fetchDeliveryChargeApi(): Promise<DeliveryChargeSettings> {
  try {
    const formData = new FormData();
    formData.append('type', 'loadDeliveryCharge');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    if (!text || text === 'error') {
      return DEFAULT_DELIVERY_CHARGE_SETTINGS;
    }

    const data = JSON.parse(text);
    if (Array.isArray(data) && data.length > 0) {
      // Find the latest configured delivery charge rule by id from MySQL table `delivery_charge`
      const sorted = [...data].sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
      const activeRule = sorted[0];

      const result: DeliveryChargeSettings = {
        amount: activeRule.amount !== undefined && activeRule.amount !== null && !isNaN(Number(activeRule.amount))
          ? Number(activeRule.amount)
          : 0,
        min_amount: activeRule.min_amount !== undefined && activeRule.min_amount !== null && !isNaN(Number(activeRule.min_amount))
          ? Number(activeRule.min_amount)
          : 0,
      };

      AsyncStorage.setItem(DELIVERY_CHARGE_CACHE_KEY, JSON.stringify(result)).catch(() => {});
      return result;
    }

    return DEFAULT_DELIVERY_CHARGE_SETTINGS;
  } catch (err) {
    console.warn('fetchDeliveryChargeApi error:', err);
    return DEFAULT_DELIVERY_CHARGE_SETTINGS;
  }
}

/**
 * Update user profile in MySQL `user` table
 */
export interface UpdateProfileParams {
  userId: string;
  fullName: string;
  email: string;
  mobileNumber: string;
}

export async function updateProfileApi(
  params: UpdateProfileParams
): Promise<{ success: boolean; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'updateProfile');
    formData.append('userid', params.userId);
    formData.append('fullName', params.fullName);
    formData.append('email', params.email);
    formData.append('mobileNumber', params.mobileNumber);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (text === 'success' || data?.status === 'success' || text.includes('success')) {
      return { success: true, message: 'Profile updated successfully' };
    }
    return { success: false, message: data?.message || text || 'Failed to update profile' };
  } catch (err: any) {
    console.warn('updateProfileApi error:', err);
    return { success: false, message: 'Network error while updating profile' };
  }
}

/**
 * Wishlist APIs (persistent database storage + local sync)
 */
export interface WishlistProductPayload {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
  weight?: string;
  category?: string;
  inStock?: boolean;
}

export async function addToWishlistApi(
  userId: string,
  product: WishlistProductPayload
): Promise<{ success: boolean; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'addToWishlist');
    formData.append('userId', userId);
    formData.append('productId', product.id);
    formData.append('productName', product.name);
    formData.append('price', String(product.price));
    formData.append('discountPrice', String(product.originalPrice || product.price));
    formData.append('discount', product.discount || '');
    formData.append('image', product.image || '');
    formData.append('weight', product.weight || '');
    formData.append('category', product.category || '');
    formData.append('inStock', product.inStock !== false ? '1' : '0');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data?.status === 'success' || text.includes('success')) {
      return { success: true };
    }
    return { success: false, message: data?.message || text };
  } catch (err) {
    console.warn('addToWishlistApi error:', err);
    return { success: false, message: 'Network error' };
  }
}

export async function removeFromWishlistApi(
  userId: string,
  productId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const formData = new FormData();
    formData.append('type', 'removeFromWishlist');
    formData.append('userId', userId);
    formData.append('productId', productId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (data?.status === 'success' || text.includes('success')) {
      return { success: true };
    }
    return { success: false, message: data?.message || text };
  } catch (err) {
    console.warn('removeFromWishlistApi error:', err);
    return { success: false, message: 'Network error' };
  }
}

export async function fetchWishlistApi(userId: string): Promise<WishlistProductPayload[]> {
  try {
    const formData = new FormData();
    formData.append('type', 'getWishlist');
    formData.append('userId', userId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    const rawList = Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []);
    return rawList.map((item: any) => ({
      id: String(item.product_id || item.id),
      name: item.product_name || item.name || 'Product',
      price: parseFloat(item.price) || 0,
      originalPrice: item.discount_price ? parseFloat(item.discount_price) : undefined,
      discount: item.discount || undefined,
      image: item.image || '',
      weight: item.weight || '',
      category: item.category || '',
      inStock: item.in_stock === '1' || item.in_stock === 1 || item.in_stock === true,
    }));
  } catch (err) {
    console.warn('fetchWishlistApi error:', err);
    return [];
  }
}

/**
 * Coupon APIs (fetch active coupons from MySQL `coupon` table)
 */
export interface DbCouponItem {
  id: string;
  type: string;
  title: string;
  description: string;
  code: string;
  limit: string;
  discountType: 'amount' | 'percentage';
  amount: number;
  minimumPurchase: number;
  startDate?: string;
  endDate?: string;
}

export async function fetchCouponsApi(): Promise<DbCouponItem[]> {
  try {
    const formData = new FormData();
    formData.append('type', 'loadCoupon');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await response.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    if (Array.isArray(data)) {
      return data.map((item: any) => ({
        id: String(item.id),
        type: item.type || 'default',
        title: item.title || 'Special Discount',
        description: item.description || '',
        code: (item.code || '').trim().toUpperCase(),
        limit: item.limit || '1',
        discountType: (item.discount_type === 'percentage' ? 'percentage' : 'amount') as 'amount' | 'percentage',
        amount: parseFloat(item.amount) || 0,
        minimumPurchase: parseFloat(item.minimum_purchase) || 0,
        startDate: item.start_date,
        endDate: item.end_date,
      }));
    }
    return [];
  } catch (err) {
    console.warn('fetchCouponsApi error:', err);
    return [];
  }
}

export interface BackendCartRow {
  id: string;
  user_id: string;
  idfr: string;
  p_id: string;
  name: string;
  image_path: string;
  quantity: string;
  unit: string;
  nop: string | number;
  purchase_price: string | number;
  selling_price: string | number;
  mrp: string | number;
  vid?: string;
  status: string;
}

/**
 * Add or update an item in the backend MySQL `cart` table
 */
export async function addToCartApi(
  userId: string,
  item: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    weight?: string;
    quantity: number;
    category?: string;
  }
): Promise<boolean> {
  if (!userId) return false;
  try {
    const isVar = item.id.includes('_v');
    const p_id = isVar ? item.id.split('_v')[0] : item.id;
    const vid = isVar ? item.id.split('_v')[1] : '0';

    const formData = new FormData();
    formData.append('type', 'addToCart');
    formData.append('userId', userId);
    formData.append('idfr', 'active_cart');
    formData.append('p_id', p_id);
    formData.append('name', item.name || 'Product');
    formData.append('image_path', item.image || '');
    formData.append('quantity', item.weight || '1 unit');
    formData.append('unit', item.weight || 'unit');
    formData.append('purchase_price', String(item.price || 0));
    formData.append('selling_price', String(item.price || 0));
    formData.append('mrp', String(item.originalPrice || item.price || 0));
    formData.append('nop', String(item.quantity || 1));
    formData.append('isvarient', isVar ? 'true' : 'false');
    formData.append('vid', vid);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch (err) {
    console.warn('addToCartApi error:', err);
    return false;
  }
}

/**
 * Update item quantity in the backend MySQL `cart` table
 */
export async function updateCartQuantityApi(
  userId: string,
  itemId: string,
  quantity: number
): Promise<boolean> {
  if (!userId) return false;
  try {
    const isVar = itemId.includes('_v');
    const p_id = isVar ? itemId.split('_v')[0] : itemId;
    const vid = isVar ? itemId.split('_v')[1] : '0';

    const formData = new FormData();
    formData.append('type', 'addToCartInc');
    formData.append('userId', userId);
    formData.append('idfr', 'active_cart');
    formData.append('p_id', p_id);
    formData.append('nop', String(quantity));
    formData.append('vid', vid);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch (err) {
    console.warn('updateCartQuantityApi error:', err);
    return false;
  }
}

/**
 * Remove an item completely from backend MySQL `cart` table
 */
export async function removeFromCartApi(
  userId: string,
  itemId: string
): Promise<boolean> {
  if (!userId) return false;
  try {
    const isVar = itemId.includes('_v');
    const p_id = isVar ? itemId.split('_v')[0] : itemId;
    const vid = isVar ? itemId.split('_v')[1] : '0';

    const formData = new FormData();
    formData.append('type', 'deleteCartItems');
    formData.append('userId', userId);
    formData.append('idfr', 'active_cart');
    formData.append('p_id', p_id);
    formData.append('vid', vid);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return res.ok;
  } catch (err) {
    console.warn('removeFromCartApi error:', err);
    return false;
  }
}

/**
 * Fetch all active cart items for a user from backend MySQL `cart` table
 */
export async function fetchCartFromDbApi(userId: string): Promise<BackendCartRow[]> {
  if (!userId) return [];
  try {
    const formData = new FormData();
    formData.append('type', 'loadCartItem');
    formData.append('userId', userId);
    formData.append('idfr', 'active_cart');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await res.text();
    if (!text || text.trim() === 'error' || text.trim() === '0') {
      return [];
    }
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data;
    }
    return [];
  } catch (err) {
    console.warn('fetchCartFromDbApi error:', err);
    return [];
  }
}

export interface WhatsAppTopic {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  message: string;
  isMaterial?: boolean;
}

export interface WhatsAppSettings {
  phoneNumber: string;
  displayPhone: string;
  heroTitle: string;
  heroSubtitle: string;
  defaultMessage: string;
  timingTitle: string;
  timingSubtitle: string;
  responseTitle: string;
  responseSubtitle: string;
  topics: WhatsAppTopic[];
}

export const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
  phoneNumber: '919262709660',
  displayPhone: '+91 92627 09660',
  heroTitle: 'Chat Directly on WhatsApp',
  heroSubtitle: `Direct line: +91 92627 09660 • Get superfast replies from our dedicated ${APP_NAME} care team within 2–5 minutes.`,
  defaultMessage: `Hello ${APP_NAME}! I would like to chat with customer support.`,
  timingTitle: '10:00 AM – 7:00 PM',
  timingSubtitle: 'Available 7 Days a week',
  responseTitle: '< 5 Min Response',
  responseSubtitle: 'Instant human support',
  topics: [
    {
      id: '1',
      icon: 'cube-outline',
      title: 'Order Status & Tracking',
      subtitle: 'Track your live delivery or report missing items',
      message: `Hello ${APP_NAME} Support! I need help with my recent order status.`,
    },
    {
      id: '2',
      icon: 'gift-outline',
      title: 'Custom Fruit Basket Order',
      subtitle: 'Corporate gifting & personalized fruit arrangements',
      message: `Hello ${APP_NAME}! I would like to customize a premium gift basket.`,
    },
    {
      id: '3',
      icon: 'cash-refund',
      title: 'Refunds & Returns',
      subtitle: 'Instant resolution for damaged or unsatisfied items',
      message: `Hello ${APP_NAME}! I would like to request assistance regarding a return/refund.`,
      isMaterial: true,
    },
    {
      id: '4',
      icon: 'chatbubbles-outline',
      title: 'General Inquiries & Feedback',
      subtitle: 'Ask about product availability, suggestions or offers',
      message: `Hello ${APP_NAME}! I have an inquiry regarding your products and delivery.`,
    },
  ],
};

export async function fetchWhatsAppSettingsApi(): Promise<WhatsAppSettings> {
  try {
    const formData = new FormData();
    formData.append('type', 'get_whatsapp_settings');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await res.text();
    if (!text) return DEFAULT_WHATSAPP_SETTINGS;

    const json = JSON.parse(text);
    if (json && json.status === 'success' && json.data) {
      const d = json.data;
      let parsedTopics: WhatsAppTopic[] = DEFAULT_WHATSAPP_SETTINGS.topics;
      try {
        if (d.topics_json) {
          const loaded = typeof d.topics_json === 'string' ? JSON.parse(d.topics_json) : d.topics_json;
          if (Array.isArray(loaded) && loaded.length > 0) {
            parsedTopics = loaded.map((t: any) => ({
              ...t,
              isMaterial: t.isMaterial || t.icon === 'cash-refund',
            }));
          }
        }
      } catch (_) {}

      return {
        phoneNumber: (d.phone_number || DEFAULT_WHATSAPP_SETTINGS.phoneNumber).replace(/\D/g, ''),
        displayPhone: d.display_phone || DEFAULT_WHATSAPP_SETTINGS.displayPhone,
        heroTitle: d.hero_title || DEFAULT_WHATSAPP_SETTINGS.heroTitle,
        heroSubtitle: d.hero_subtitle || DEFAULT_WHATSAPP_SETTINGS.heroSubtitle,
        defaultMessage: d.default_message || DEFAULT_WHATSAPP_SETTINGS.defaultMessage,
        timingTitle: d.timing_title || DEFAULT_WHATSAPP_SETTINGS.timingTitle,
        timingSubtitle: d.timing_subtitle || DEFAULT_WHATSAPP_SETTINGS.timingSubtitle,
        responseTitle: d.response_title || DEFAULT_WHATSAPP_SETTINGS.responseTitle,
        responseSubtitle: d.response_subtitle || DEFAULT_WHATSAPP_SETTINGS.responseSubtitle,
        topics: parsedTopics,
      };
    }
    return DEFAULT_WHATSAPP_SETTINGS;
  } catch (err) {
    console.warn('fetchWhatsAppSettingsApi error:', err);
    return DEFAULT_WHATSAPP_SETTINGS;
  }
}

export interface SupportFaqItem {
  id?: string;
  q: string;
  a: string;
}

export interface SupportFaqsSettings {
  phoneNumber: string;
  phoneRaw: string;
  phoneTiming: string;
  emailAddress: string;
  emailTiming: string;
  faqs: SupportFaqItem[];
}

export const DEFAULT_SUPPORT_FAQS_SETTINGS: SupportFaqsSettings = {
  phoneNumber: '+91 92627 09660',
  phoneRaw: '919262709660',
  phoneTiming: '7 Days a Week (6 AM - 11 PM)',
  emailAddress: 'support@fresh.mtechnova.in',
  emailTiming: 'Avg response ~15 mins',
  faqs: [
    {
      id: '1',
      q: 'How fast will my order arrive?',
      a: `${APP_NAME} delivers farm-fresh fruits, vegetables, and daily essentials quickly and safely right to your doorstep in active service zones.`,
    },
    {
      id: '2',
      q: 'What if fruits or veggies are not fresh?',
      a: 'We have a No-Questions-Asked 100% Replacement or Instant Refund Guarantee! If any item is damaged or not fresh, contact us within 2 hours.',
    },
    {
      id: '3',
      q: 'Is there a minimum order amount for free delivery?',
      a: 'All orders above ₹299 get 100% FREE Delivery! Orders below ₹299 have a small delivery fee of ₹25.',
    },
    {
      id: '4',
      q: 'How do I track my live order?',
      a: 'Go to the "Orders" tab in the bottom bar to view live order status and driver location update.',
    },
    {
      id: '5',
      q: 'How do refunds work for canceled items?',
      a: `Refunds are credited instantly to your ${IS_FRUIT_MANDI ? `${APP_NAME} Wallet` : 'MTN Wallet'} or to your original payment mode within 2 hours.`,
    },
  ],
};

export async function fetchSupportFaqsApi(): Promise<SupportFaqsSettings> {
  try {
    const formData = new FormData();
    formData.append('type', 'get_support_faqs');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeout);

    const text = await res.text();
    if (!text) return DEFAULT_SUPPORT_FAQS_SETTINGS;

    const json = JSON.parse(text);
    if (json && json.status === 'success' && json.data) {
      const d = json.data;
      let parsedFaqs: SupportFaqItem[] = DEFAULT_SUPPORT_FAQS_SETTINGS.faqs;
      try {
        if (d.faqs_json) {
          const loaded = typeof d.faqs_json === 'string' ? JSON.parse(d.faqs_json) : d.faqs_json;
          if (Array.isArray(loaded) && loaded.length > 0) {
            parsedFaqs = loaded
              .map((item: any, idx: number) => ({
                id: String(item.id || idx + 1),
                q: item.q || item.question || '',
                a: item.a || item.answer || '',
              }))
              .filter((item: SupportFaqItem) => item.q && item.a);
          }
        }
      } catch (_) {}

      return {
        phoneNumber: d.phone_number || DEFAULT_SUPPORT_FAQS_SETTINGS.phoneNumber,
        phoneRaw: (d.phone_raw || d.phone_number || DEFAULT_SUPPORT_FAQS_SETTINGS.phoneRaw).replace(/\D/g, ''),
        phoneTiming: d.phone_timing || DEFAULT_SUPPORT_FAQS_SETTINGS.phoneTiming,
        emailAddress: d.email_address || DEFAULT_SUPPORT_FAQS_SETTINGS.emailAddress,
        emailTiming: d.email_timing || DEFAULT_SUPPORT_FAQS_SETTINGS.emailTiming,
        faqs: parsedFaqs.length > 0 ? parsedFaqs : DEFAULT_SUPPORT_FAQS_SETTINGS.faqs,
      };
    }
    return DEFAULT_SUPPORT_FAQS_SETTINGS;
  } catch (err) {
    console.warn('fetchSupportFaqsApi error:', err);
    return DEFAULT_SUPPORT_FAQS_SETTINGS;
  }
}

// ==========================================
// MY BASKET (CURATED PRE-MADE BASKETS) APIS
// ==========================================
export interface MobileBasketItem {
  name: string;
  quantity: string;
  price?: number;
  selling_price?: number;
  mrp?: number;
  image?: string;
  p_id?: string | number;
}

export interface MobileBasket {
  id: string;
  name: string;
  occasion: string;
  selling_price: number;
  mrp: number;
  weight: string;
  image: string;
  description: string;
  items: MobileBasketItem[];
  status?: number;
  allow_customization?: number | boolean;
}

export async function fetchBasketsApi(): Promise<MobileBasket[]> {
  try {
    const formData = new FormData();
    formData.append('type', 'fetch_baskets');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    if (data && data.success && Array.isArray(data.data)) {
      return data.data.map((b: any) => ({
        id: String(b.id),
        name: b.name || 'Curated Basket',
        occasion: b.occasion || 'Fresh Assortment',
        selling_price: Number(b.selling_price) || 0,
        mrp: Number(b.mrp) || Number(b.selling_price) || 0,
        weight: b.weight || 'Assorted Pack',
        image: resolveMediaUrl(b.image) || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
        description: b.description || '',
        items: Array.isArray(b.items)
          ? b.items.map((it: any) => ({
              name: typeof it === 'string' ? it : it.name || '',
              quantity: typeof it === 'string' ? '1 pack' : it.quantity || '1 pack',
              image: typeof it === 'object' && it?.image ? resolveMediaUrl(it.image) : undefined,
              p_id: typeof it === 'object' ? it?.p_id : undefined,
              price: typeof it === 'object' ? (Number(it?.price) || Number(it?.selling_price) || 0) : 0,
              selling_price: typeof it === 'object' ? (Number(it?.selling_price) || Number(it?.price) || 0) : 0,
              mrp: typeof it === 'object' ? (Number(it?.mrp) || 0) : 0,
            }))
          : [],
        status: b.status !== undefined ? Number(b.status) : 1,
        allow_customization: Number(b.allow_customization) || 0,
      }));
    }
  } catch (err) {
    console.warn('fetchBasketsApi primary failed, trying fallback:', err);
    try {
      const fallbackRes = await fetch(`${DASHBOARD_BASE_URL}api/index.php?action=fetch_baskets`);
      const fallbackData = await fallbackRes.json();
      if (fallbackData && fallbackData.success && Array.isArray(fallbackData.data)) {
        return fallbackData.data.map((b: any) => ({
          id: String(b.id),
          name: b.name || 'Curated Basket',
          occasion: b.occasion || 'Fresh Assortment',
          selling_price: Number(b.selling_price) || 0,
          mrp: Number(b.mrp) || Number(b.selling_price) || 0,
          weight: b.weight || 'Assorted Pack',
          image: resolveMediaUrl(b.image) || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
          description: b.description || '',
          items: Array.isArray(b.items)
            ? b.items.map((it: any) => ({
                name: typeof it === 'string' ? it : it.name || '',
                quantity: typeof it === 'string' ? '1 pack' : it.quantity || '1 pack',
                image: typeof it === 'object' && it?.image ? resolveMediaUrl(it.image) : undefined,
                p_id: typeof it === 'object' ? it?.p_id : undefined,
                price: typeof it === 'object' ? (Number(it?.price) || Number(it?.selling_price) || 0) : 0,
                selling_price: typeof it === 'object' ? (Number(it?.selling_price) || Number(it?.price) || 0) : 0,
                mrp: typeof it === 'object' ? (Number(it?.mrp) || 0) : 0,
              }))
            : [],
          status: b.status !== undefined ? Number(b.status) : 1,
          allow_customization: Number(b.allow_customization) || 0,
        }));
      }
    } catch (fallbackErr) {
      console.warn('fetchBasketsApi fallback also failed:', fallbackErr);
    }
  }
  return [];
}

/**
 * Fetch a single curated basket by ID with full included products breakdown
 */
export async function fetchBasketByIdApi(basketId: string): Promise<MobileBasket | null> {
  const cleanId = String(basketId).replace(/^basket_?/i, '').split('_')[0];
  if (!cleanId) return null;

  try {
    const formData = new FormData();
    formData.append('type', 'fetch_basket_by_id');
    formData.append('id', cleanId);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (response.ok) {
      const text = (await response.text()).trim();
      let data: any = null;
      try {
        data = JSON.parse(text);
      } catch {}

      if (data && data.success && data.data) {
        const b = data.data;
        return {
          id: String(b.id),
          name: b.name || 'Curated Basket',
          occasion: b.occasion || 'Fresh Assortment',
          selling_price: Number(b.selling_price) || 0,
          mrp: Number(b.mrp) || Number(b.selling_price) || 0,
          weight: b.weight || 'Assorted Pack',
          image: resolveMediaUrl(b.image) || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=600&q=80',
          description: b.description || '',
          items: Array.isArray(b.items)
            ? b.items.map((it: any) => ({
                name: typeof it === 'string' ? it : it.name || '',
                quantity: typeof it === 'string' ? '1 pack' : it.quantity || '1 pack',
                image: typeof it === 'object' && it?.image ? resolveMediaUrl(it.image) : undefined,
                p_id: typeof it === 'object' ? it?.p_id : undefined,
                price: typeof it === 'object' ? (Number(it?.price) || Number(it?.selling_price) || 0) : 0,
                selling_price: typeof it === 'object' ? (Number(it?.selling_price) || Number(it?.price) || 0) : 0,
                mrp: typeof it === 'object' ? (Number(it?.mrp) || 0) : 0,
              }))
            : [],
          status: b.status !== undefined ? Number(b.status) : 1,
          allow_customization: Number(b.allow_customization) || 0,
        };
      }
    }
  } catch (err) {
    console.warn('fetchBasketByIdApi error:', err);
  }
  return null;
}

// ========================================================
// Dynamic Flash Sale Settings API
// ========================================================
export interface FlashDealItem {
  id: string;
  name: string;
  price: number;
  mrp: number;
  image?: string;
  unit?: string;
  discountPercentage?: number;
}

export interface FlashSaleSettings {
  id?: number;
  is_enabled: number | boolean | string;
  image_position?: 'left' | 'right' | string;
  badge_text?: string;
  badge_bg_color?: string;
  badge_text_color?: string;
  bg_color_start?: string;
  bg_color_end?: string;
  title_color?: string;
  mrp_bg_color?: string;
  mrp_text_color?: string;
  price_bg_color?: string;
  price_text_color?: string;
  timer_enabled?: number | boolean | string;
  timer_end_time?: string;
  timer_hours?: number;
  deal_items?: FlashDealItem[];
  deal_items_json?: string;
}

export async function fetchFlashSaleSettings(): Promise<FlashSaleSettings | null> {
  const endpoints = [API_BASE_URL, `${DASHBOARD_BASE_URL}api/index.php`];
  for (const url of endpoints) {
    try {
      const formData = new FormData();
      formData.append('type', 'get_flash_sale_settings');

      const res = await fetch(url, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const text = await res.text();
        if (text && text.trim() && text.trim() !== 'error') {
          const json = JSON.parse(text);
          if (json && (json.status === 'success' || json.data)) {
            const data: FlashSaleSettings = json.data || json;
            if (data && !data.deal_items && data.deal_items_json) {
              try {
                data.deal_items = typeof data.deal_items_json === 'string'
                  ? JSON.parse(data.deal_items_json)
                  : data.deal_items_json;
              } catch {}
            }
            return data;
          }
        }
      }
    } catch {}
  }
  return null;
}

// ========================================================
// Storefront Display Settings API (Single Title vs Category Shelves)
// ========================================================
export interface StorefrontDisplaySettings {
  id?: number | string;
  display_mode: 'single_title' | 'category_wise';
  single_title: string;
  single_subtitle?: string;
}

export async function fetchStorefrontDisplaySettings(): Promise<StorefrontDisplaySettings | null> {
  const endpoints = [API_BASE_URL, `${DASHBOARD_BASE_URL}api/index.php`];
  for (const url of endpoints) {
    try {
      const formData = new FormData();
      formData.append('type', 'get_storefront_display_settings');

      const res = await fetch(url, {
        method: 'POST',
        body: formData,
      });

      if (res.ok) {
        const text = await res.text();
        if (text && text.trim() && text.trim() !== 'error') {
          const json = JSON.parse(text);
          if (json && (json.status === 'success' || json.data)) {
            return json.data || json;
          }
        }
      }
    } catch {}
  }
  return null;
}

// ========================================================
// Bulk Cart Sync API (Syncs full cart in single request across devices)
// ========================================================
export async function syncUserCartApi(userId: string, cartItems: any[]): Promise<boolean> {
  if (!userId) return false;
  try {
    const formatted = cartItems.map((item) => ({
      product: {
        id: item.id ? String(item.id).split('_v')[0] : '',
        name: item.name || '',
        price: Number(item.price) || 0,
        mrp: Number(item.originalPrice) || Number(item.price) || 0,
        image: item.image || '',
        unit: item.weight || '1 unit',
        quantity: '1',
      },
      quantity: Number(item.quantity) || 1,
      selectedVariant: item.id && String(item.id).includes('_v')
        ? { vid: String(item.id).split('_v')[1] }
        : null,
    }));

    const formData = new FormData();
    formData.append('type', 'syncUserCart');
    formData.append('userId', userId);
    formData.append('cartItems', JSON.stringify(formatted));

    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
    });

    if (res.ok) {
      const json = await res.json().catch(() => null);
      return json && json.status === 'success';
    }
  } catch (err) {
    console.warn('syncUserCartApi error:', err);
  }
  return false;
}

export interface WalletTransactionItem {
  id: string;
  txType: 'credit' | 'debit';
  source: string;
  amount: number;
  title: string;
  description: string;
  referenceId?: string;
  createdAt: string;
}

export interface WalletDetailsResponse {
  success: boolean;
  walletBalance: number;
  transactions: WalletTransactionItem[];
}

export async function fetchWalletDetailsApi(
  userId?: string,
  phone?: string,
  email?: string
): Promise<WalletDetailsResponse> {
  try {
    const identifier = String(userId || phone || email || '').trim();
    if (!identifier) {
      return { success: false, walletBalance: 0, transactions: [] };
    }
    const formData = new FormData();
    formData.append('type', 'getWalletDetails');
    formData.append('userid', identifier);
    if (phone) formData.append('phone', phone);
    if (email) formData.append('email', email);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await res.text()).trim();
    const json = JSON.parse(text);
    if (json && json.success) {
      const transactions: WalletTransactionItem[] = Array.isArray(json.transactions)
        ? json.transactions.map((t: any) => ({
            id: String(t.id),
            txType: t.tx_type === 'debit' ? 'debit' : 'credit',
            source: String(t.source || 'admin_fund'),
            amount: parseFloat(t.amount) || 0,
            title: String(t.title || 'Wallet Update'),
            description: String(t.description || ''),
            referenceId: t.reference_id ? String(t.reference_id) : undefined,
            createdAt: String(t.created_at || ''),
          }))
        : [];
      return {
        success: true,
        walletBalance: parseFloat(json.wallet_balance) || 0,
        transactions,
      };
    }
  } catch {}
  return { success: false, walletBalance: 0, transactions: [] };
}

export interface ReferralStatsResponse {
  success: boolean;
  referralCode: string;
  referrerReward: number;
  refereeDiscount: number;
  inviteTitle: string;
  inviteSubtitle: string;
  totalEarned: number;
  friendsJoined: number;
  pendingBonus: number;
}

export function isLegacyReferralPrefix(code?: string | null): boolean {
  const upper = String(code || '').trim().toUpperCase();
  return !upper || upper.startsWith('MTN') || upper.startsWith('DBI') || upper.startsWith('FRUIT-');
}

export function buildClientReferralCode(user?: { id?: string; phone?: string; referralCode?: string } | null): string {
  const existingDigits = String(user?.referralCode || '').replace(/^[a-zA-Z-]+/, '').replace(/[^a-zA-Z0-9]/g, '');
  const seedRaw = existingDigits || String(user?.phone || user?.id || '1001').replace(/[^0-9a-zA-Z]/g, '');
  const suffix = (seedRaw.slice(-4) || '1001').toUpperCase();
  return `OFFER-${suffix}`;
}

export async function fetchReferralStatsApi(
  userId?: string,
  phone?: string,
  email?: string
): Promise<ReferralStatsResponse> {
  try {
    const identifier = String(userId || phone || email || '').trim();
    const formData = new FormData();
    formData.append('type', 'getReferralStats');
    if (identifier) formData.append('userid', identifier);
    if (phone) formData.append('phone', phone);
    if (email) formData.append('email', email);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    const res = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    const text = (await res.text()).trim();
    const json = JSON.parse(text);
    if (json && json.success) {
      return {
        success: true,
        referralCode: String(json.referral_code || '').trim(),
        referrerReward: Number(json.referrer_reward ?? 150),
        refereeDiscount: Number(json.referee_discount ?? 100),
        inviteTitle: String(json.invite_title || '').trim(),
        inviteSubtitle: String(json.invite_subtitle || '').trim(),
        totalEarned: Number(json.total_earned ?? 0),
        friendsJoined: Number(json.friends_joined ?? 0),
        pendingBonus: Number(json.pending_bonus ?? 0),
      };
    }
  } catch {}
  return {
    success: false,
    referralCode: '',
    referrerReward: 150,
    refereeDiscount: 100,
    inviteTitle: '',
    inviteSubtitle: '',
    totalEarned: 0,
    friendsJoined: 0,
    pendingBonus: 0,
  };
}
