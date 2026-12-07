import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TextInput,
  Image,
  Dimensions,
  Keyboard,
  Platform,
  StatusBar,
  ActionSheetIOS,
  Alert,
  ActivityIndicator,
  BackHandler,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useCart } from '@/context/CartContext';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { CATEGORY_PRODUCTS, AppProduct } from '@/constants/products';
import { ProductCard } from '@/components/common/ProductCard';
import { CategoryBannerSlider } from '@/components/category/CategoryBannerSlider';
import {
  fetchCategories,
  fetchSubCategories,
  fetchAllSubCategories,
  fetchCategoryProducts,
  fetchCategoryBanners,
  mapSlugToDbId,
  BannerItem,
  SubCategoryItem,
  CategoryItem,
} from '@/services/api';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CATEGORY_DETAIL_SIDEBAR_WIDTH = IS_FRUIT_MANDI ? 92 : 74;
const CATEGORY_DETAIL_RIGHT_PADDING = IS_FRUIT_MANDI ? 8 : 10;
const CATEGORY_BANNER_WIDTH =
  SCREEN_WIDTH - CATEGORY_DETAIL_SIDEBAR_WIDTH - CATEGORY_DETAIL_RIGHT_PADDING * 2;

// 4-Column Grid Dimensions matching the reference screenshot
const GRID_PADDING = 16;
const GRID_GAP = 10;
const TILE_WIDTH = Math.floor((SCREEN_WIDTH - (GRID_PADDING * 2) - (GRID_GAP * 3)) / 4);

// Interface for Category Grid Items (Blinkit-style reference)
interface GridCategoryItem {
  id: string;
  name: string;
  image: string;
  categoryId: string;
  subCategoryId?: string;
  bgTint?: string;
}

interface CategorySection {
  title: string;
  items: GridCategoryItem[];
}

// Category for Left Sidebar in Detail View
interface SidebarCategory {
  id: string;
  name: string;
  iconType: 'all' | 'image';
  image?: string;
}

const DEFAULT_SIDEBAR_CATEGORIES: SidebarCategory[] = [
  { id: 'all', name: 'All Products', iconType: 'all' },
  {
    id: '1',
    name: 'Fresh Vegetables',
    iconType: 'image',
    image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: '2',
    name: 'Fresh Fruits',
    iconType: 'image',
    image: 'https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: '3',
    name: 'Organic Produce',
    iconType: 'image',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: '4',
    name: 'Dry Fruits',
    iconType: 'image',
    image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260924010455.webp',
  },
  {
    id: '5',
    name: 'Seasonal Specials',
    iconType: 'image',
    image: 'https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=150&q=80',
  },
];

const PASTEL_TINTS = [
  '#F0FDF4',
  '#FFF1F2',
  '#FFF7ED',
  '#FFFBEB',
  '#ECFDF5',
  '#FEF2F2',
  '#F5F3FF',
  '#FEF3C7',
];

// Fallback Category Sections (Shown while loading live categories from database)
const INITIAL_GRID_SECTIONS: CategorySection[] = [
  {
    title: 'Fresh Vegetables',
    items: [
      {
        id: 'sub_1',
        name: 'Leafy Greens',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930113750.webp',
        categoryId: '1',
        subCategoryId: '1',
        bgTint: '#ECFDF5',
      },
      {
        id: 'sub_2',
        name: 'Root Vegetables',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114453.webp',
        categoryId: '1',
        subCategoryId: '2',
        bgTint: '#FFF7ED',
      },
      {
        id: 'sub_3',
        name: 'Gourds & Pumpkin',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930114936.webp',
        categoryId: '1',
        subCategoryId: '3',
        bgTint: '#F0FDF4',
      },
      {
        id: 'sub_4',
        name: 'Beans & Peas',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930115959.webp',
        categoryId: '1',
        subCategoryId: '4',
        bgTint: '#ECFDF5',
      },
      {
        id: 'sub_5',
        name: 'Exotic Veggies',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930120322.webp',
        categoryId: '1',
        subCategoryId: '5',
        bgTint: '#F0FDF4',
      },
    ],
  },
  {
    title: 'Fresh Fruits',
    items: [
      {
        id: 'sub_6',
        name: 'Citrus Fruits',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930033209.webp',
        categoryId: '2',
        subCategoryId: '6',
        bgTint: '#FFFBEB',
      },
      {
        id: 'sub_7',
        name: 'Tropical Fruits',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035142.webp',
        categoryId: '2',
        subCategoryId: '7',
        bgTint: '#FFFBEB',
      },
      {
        id: 'sub_8',
        name: 'Fresh Berries',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930035430.webp',
        categoryId: '2',
        subCategoryId: '8',
        bgTint: '#FFF1F2',
      },
      {
        id: 'sub_10',
        name: 'Apples & Pears',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20250930040227.webp',
        categoryId: '2',
        subCategoryId: '10',
        bgTint: '#FEF2F2',
      },
    ],
  },
  {
    title: 'Organic Produce',
    items: [
      {
        id: 'sub_11',
        name: 'Organic Greens',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001082948.webp',
        categoryId: '3',
        subCategoryId: '11',
        bgTint: '#F0FDF4',
      },
      {
        id: 'sub_12',
        name: 'Organic Fruits',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001083340.webp',
        categoryId: '3',
        subCategoryId: '12',
        bgTint: '#FFF1F2',
      },
      {
        id: 'sub_13',
        name: 'Organic Roots',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001092319.webp',
        categoryId: '3',
        subCategoryId: '13',
        bgTint: '#FFF7ED',
      },
      {
        id: 'sub_14',
        name: 'Organic Herbs',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20251001092652.webp',
        categoryId: '3',
        subCategoryId: '14',
        bgTint: '#ECFDF5',
      },
    ],
  },
  {
    title: 'DRY FRUITS',
    items: [
      {
        id: 'cat_4',
        name: 'Dry Fruits & Nuts',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260924010455.webp',
        categoryId: '4',
        bgTint: '#FFFBEB',
      },
      {
        id: 'sub_18',
        name: 'Cashew & Kaju',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260924023737.webp',
        categoryId: '4',
        subCategoryId: '18',
        bgTint: '#FFFBEB',
      },
      {
        id: 'cat_6',
        name: 'Mix Dry Fruits',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260924023033.webp',
        categoryId: '6',
        bgTint: '#FFF7ED',
      },
      {
        id: 'cat_10',
        name: 'Premium Nuts',
        image: 'https://fresh.mtechnova.in/dashboard/api/uploads/20260928042421.png',
        categoryId: '10',
        bgTint: '#FEF3C7',
      },
    ],
  },
];

export default function CategoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    categoryId?: string;
    subCategoryId?: string;
    fromGrid?: string;
    initial?: string;
    reset?: string;
    _ts?: string;
  }>();

  // Determine whether to display the All Categories Grid OR Category Subcategories & Products view
  const hasInitialCategoryParam = Boolean(params.categoryId && params.categoryId.trim() !== '');
  const [isDetailView, setIsDetailView] = useState<boolean>(hasInitialCategoryParam);
  const [isDetailViewOpenedFromGrid, setIsDetailViewOpenedFromGrid] = useState<boolean>(
    params.fromGrid === '1'
  );

  const initialCatId = params.categoryId && params.categoryId.trim() !== '' ? mapSlugToDbId(params.categoryId) : '1';
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCatId);
  const [sidebarCategories, setSidebarCategories] = useState<SidebarCategory[]>(DEFAULT_SIDEBAR_CATEGORIES);
  const sidebarCategoriesRef = useRef<SidebarCategory[]>(sidebarCategories);
  sidebarCategoriesRef.current = sidebarCategories;
  const pendingSubFilterRef = useRef<string | null>(
    params.subCategoryId && params.subCategoryId.trim() !== '' ? params.subCategoryId : null
  );
  const lastSyncedCatRef = useRef<string>(hasInitialCategoryParam ? initialCatId : '');
  const [dbCategories, setDbCategories] = useState<CategoryItem[]>([]);
  const [allSubCategories, setAllSubCategories] = useState<SubCategoryItem[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategoryItem[]>([]);
  const [gridSearchQuery, setGridSearchQuery] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedFilter, setSelectedFilter] = useState<string>(
    params.subCategoryId && params.subCategoryId.trim() !== '' ? params.subCategoryId : 'All'
  );
  const [products, setProducts] = useState<AppProduct[]>([]);
  const [categoryBanners, setCategoryBanners] = useState<BannerItem[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const { totalCount } = useCart();
  const flatListRef = useRef<FlatList<AppProduct>>(null);
  const sidebarScrollRef = useRef<ScrollView>(null);
  const sidebarItemLayouts = useRef<Record<string, number>>({});
  const HERO_HEIGHT = 160;

  // Force dark-content (black icons/text) for the status bar so time, battery & wifi are clearly visible on white background
  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content', true);
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor?.('transparent', true);
        StatusBar.setTranslucent?.(true);
      }
    }, [])
  );

  // Smooth scroll sidebar only when arriving externally (from grid or route params)
  const scrollToSelectedCategory = useCallback((catId: string) => {
    if (!catId) return;

    setTimeout(() => {
      if (!sidebarScrollRef.current) return;
      const y = sidebarItemLayouts.current[catId];
      if (typeof y === 'number') {
        const targetY = Math.max(0, y - 80);
        sidebarScrollRef.current.scrollTo({ y: targetY, animated: true });
      } else {
        const idx = sidebarCategoriesRef.current.findIndex((c) => c.id === catId);
        if (idx >= 0) {
          const estimatedY = Math.max(0, idx * 75 - 80);
          sidebarScrollRef.current.scrollTo({ y: estimatedY, animated: true });
        }
      }
    }, 120);
  }, []);

  // Handle Android Hardware Back Button: If in detail view, return to grid or reset before exiting
  useEffect(() => {
    const onBackPress = () => {
      if (isDetailView) {
        const openedFromGrid = isDetailViewOpenedFromGrid || params.fromGrid === '1';
        if (IS_FRUIT_MANDI && !openedFromGrid) {
          return false;
        }
        setIsDetailView(false);
        setIsDetailViewOpenedFromGrid(false);
        if (openedFromGrid) {
          lastSyncedCatRef.current = '';
          router.setParams({
            categoryId: '',
            subCategoryId: '',
            fromGrid: '',
            initial: 'grid',
            reset: '',
          });
          return true; // handled internally: returns to grid view
        }
        // If opened from home or banner, reset detail view so next tab press opens grid, and let back pop to home
        return false;
      }
      return false;
    };
    const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => subscription.remove();
  }, [isDetailView, isDetailViewOpenedFromGrid, params.fromGrid, router]);

  // Scroll to top whenever category, filter, or search changes in detail view
  useEffect(() => {
    if (isDetailView) {
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
    }
  }, [selectedCategory, selectedFilter, searchQuery, isDetailView]);

  // Pull-to-refresh handler: reload categories and products
  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [cats, subs, catBanners] = await Promise.all([
        fetchCategories(),
        fetchAllSubCategories(),
        IS_FRUIT_MANDI ? fetchCategoryBanners(true) : Promise.resolve([] as BannerItem[]),
      ]);
      if (cats && cats.length > 0) {
        setDbCategories(cats);
        const liveSidebar: SidebarCategory[] = [
          { id: 'all', name: 'All Products', iconType: 'all' },
          ...cats.map((c) => ({
            id: c.id,
            name: c.name,
            iconType: 'image' as const,
            image: c.image,
          })),
        ];
        setSidebarCategories(liveSidebar);
      }
      if (subs && subs.length > 0) {
        setAllSubCategories(subs);
      }
      if (IS_FRUIT_MANDI) {
        setCategoryBanners(catBanners || []);
      }

      if (isDetailView) {
        const [items, activeSubs] = await Promise.all([
          fetchCategoryProducts(selectedCategory),
          selectedCategory !== 'all' ? fetchSubCategories(selectedCategory) : Promise.resolve([]),
        ]);
        if (selectedCategory !== 'all') {
          setSubCategories(activeSubs || []);
        }
        if (items && items.length > 0) {
          setProducts(items);
        }
      }
      await new Promise((r) => setTimeout(r, 600));
    } catch (err) {
      console.warn('Category refresh error:', err);
    } finally {
      setIsRefreshing(false);
    }
  }, [isDetailView, selectedCategory]);

  // 1. Fetch live categories and all subcategories from backend database
  useEffect(() => {
    let isMounted = true;
    Promise.all([
      fetchCategories(),
      fetchAllSubCategories(),
      IS_FRUIT_MANDI ? fetchCategoryBanners() : Promise.resolve([] as BannerItem[]),
    ]).then(([cats, subs, catBanners]) => {
      if (!isMounted) return;
      if (cats && cats.length > 0) {
        setDbCategories(cats);
        const liveSidebar: SidebarCategory[] = [
          { id: 'all', name: 'All Products', iconType: 'all' },
          ...cats.map((c) => ({
            id: c.id,
            name: c.name,
            iconType: 'image' as const,
            image: c.image,
          })),
        ];
        setSidebarCategories(liveSidebar);
      }
      if (subs && subs.length > 0) {
        setAllSubCategories(subs);
      }
      if (IS_FRUIT_MANDI) {
        setCategoryBanners(catBanners || []);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Sync route param changes (e.g. navigation from Home Screen vs Bottom Tab vs Grid)
  useEffect(() => {
    const catId = params.categoryId?.trim();

    // If bottom navbar tab clicked (or reset requested) without explicit categoryId target:
    if ((params.reset || params.initial === 'grid' || !catId) && !catId) {
      lastSyncedCatRef.current = '';
      pendingSubFilterRef.current = null;
      setIsDetailView(false);
      setIsDetailViewOpenedFromGrid(false);
      setGridSearchQuery('');
      setSearchQuery('');
      setSelectedCategory('1');
      setSelectedFilter('All');
      return;
    }

    // If a specific category is targeted (from Home Screen, Banners, Explore All Categories, or page reload):
    if (catId) {
      const mappedId = mapSlugToDbId(catId);
      const nextSubFilter =
        params.subCategoryId && params.subCategoryId.trim() !== '' ? params.subCategoryId : 'All';
      const isFromGrid = params.fromGrid === '1';
      const categoryChanged = lastSyncedCatRef.current !== mappedId;

      lastSyncedCatRef.current = mappedId;
      pendingSubFilterRef.current = nextSubFilter;
      setSelectedCategory(mappedId);
      setIsDetailView(true);
      setIsDetailViewOpenedFromGrid(isFromGrid);
      setSelectedFilter(nextSubFilter);

      if (categoryChanged) {
        scrollToSelectedCategory(mappedId);
      }
    }
  }, [
    params.categoryId,
    params.subCategoryId,
    params.fromGrid,
    params.initial,
    params.reset,
    params._ts,
    scrollToSelectedCategory,
  ]);

  // 3. Fetch products and subcategories when selectedCategory changes in detail view
  useEffect(() => {
    if (!isDetailView) return;

    let isMounted = true;
    setIsLoadingProducts(true);

    const nextFilter =
      pendingSubFilterRef.current ||
      (params.subCategoryId && params.subCategoryId.trim() !== '' ? params.subCategoryId : 'All');
    pendingSubFilterRef.current = null;
    setSelectedFilter(nextFilter);

    // Fetch subcategories
    if (selectedCategory !== 'all') {
      fetchSubCategories(selectedCategory).then((subs) => {
        if (isMounted) setSubCategories(subs);
      });
    } else {
      setSubCategories([]);
    }

    // Fetch category products from database
    fetchCategoryProducts(selectedCategory)
      .then((items) => {
        if (!isMounted) return;
        if (items && items.length > 0) {
          setProducts(items);
        } else {
          // If no products in DB for this category, check fallback
          const fallback = CATEGORY_PRODUCTS.filter(
            (item) =>
              selectedCategory === 'all' ||
              item.categoryId === selectedCategory ||
              (selectedCategory === '1' && (item.categoryId === '1' || item.categoryId === 'vegetables')) ||
              (selectedCategory === '2' && (item.categoryId === '2' || item.categoryId === 'fruits'))
          );
          setProducts(fallback);
        }
      })
      .catch((err) => {
        console.warn('Error fetching category products:', err);
        if (isMounted) setProducts([]);
      })
      .finally(() => {
        if (isMounted) setIsLoadingProducts(false);
      });

    return () => {
      isMounted = false;
    };
  }, [selectedCategory, isDetailView]);

  const handleSelectSidebarCategory = useCallback(
    (catId: string) => {
      if (selectedCategory === catId) return;
      lastSyncedCatRef.current = catId;
      pendingSubFilterRef.current = 'All';
      setSelectedCategory(catId);
      setSelectedFilter('All');
      flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      router.setParams({
        categoryId: catId,
        subCategoryId: '',
        initial: '',
        reset: '',
      });
    },
    [router, selectedCategory]
  );

  const handleSelectFilter = useCallback(
    (nextFilter: string) => {
      pendingSubFilterRef.current = nextFilter;
      setSelectedFilter(nextFilter);
      router.setParams({
        subCategoryId: nextFilter === 'All' ? '' : nextFilter,
      });
    },
    [router]
  );

  // Handle tile press in the All Categories Grid
  const handleGridTilePress = (item: GridCategoryItem) => {
    const targetFilter = item.subCategoryId || 'All';
    lastSyncedCatRef.current = item.categoryId;
    pendingSubFilterRef.current = targetFilter;
    setSelectedCategory(item.categoryId);
    setSelectedFilter(targetFilter);
    setIsDetailViewOpenedFromGrid(true);
    setIsDetailView(true);
    scrollToSelectedCategory(item.categoryId);
    router.setParams({
      categoryId: item.categoryId,
      subCategoryId: item.subCategoryId || '',
      fromGrid: '1',
      initial: '',
      reset: '',
    });
  };

  // Handle back button press in Category Detail View
  const handleDetailBackPress = () => {
    const openedFromGrid = isDetailViewOpenedFromGrid || params.fromGrid === '1';
    if (IS_FRUIT_MANDI && !openedFromGrid && hasInitialCategoryParam) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.push('/(tabs)');
      }
      return;
    }
    setIsDetailView(false);
    setIsDetailViewOpenedFromGrid(false);
    if (openedFromGrid) {
      lastSyncedCatRef.current = '';
      router.setParams({
        categoryId: '',
        subCategoryId: '',
        fromGrid: '',
        initial: 'grid',
        reset: '',
      });
      return;
    }
    if (hasInitialCategoryParam && !openedFromGrid) {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.push('/(tabs)');
      }
    }
  };

  // Compile dynamic grid sections directly from database categories & subcategories
  const gridSections = useMemo(() => {
    let sections: CategorySection[] = [];

    if (dbCategories.length > 0) {
      dbCategories.forEach((cat, catIdx) => {
        // Find subcategories belonging to this category
        const subs = allSubCategories.filter(
          (s) => String(s.underCategory) === String(cat.id)
        );

        if (subs.length > 0) {
          sections.push({
            title: cat.name.trim(),
            items: subs.map((sub, sIdx) => ({
              id: `sub_${sub.id}`,
              name: sub.name,
              image: sub.image || cat.image,
              categoryId: cat.id,
              subCategoryId: sub.id,
              bgTint: PASTEL_TINTS[(catIdx * 3 + sIdx) % PASTEL_TINTS.length],
            })),
          });
        } else {
          // If category has no subcategories, show category itself as a clickable tile
          sections.push({
            title: cat.name.trim(),
            items: [
              {
                id: `cat_${cat.id}`,
                name: cat.name.trim(),
                image: cat.image,
                categoryId: cat.id,
                bgTint: PASTEL_TINTS[catIdx % PASTEL_TINTS.length],
              },
            ],
          });
        }
      });
    } else {
      sections = [...INITIAL_GRID_SECTIONS];
    }

    // Filter by gridSearchQuery if user is searching in Grid View
    if (!gridSearchQuery.trim()) {
      return sections;
    }

    const q = gridSearchQuery.toLowerCase().trim();
    return sections
      .map((sec) => ({
        title: sec.title,
        items: sec.items.filter((item) => item.name.toLowerCase().includes(q)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [dbCategories, allSubCategories, gridSearchQuery]);

  // Dynamic category details for the hero banner in Detail View
  const activeCategoryItem = useMemo(() => {
    return sidebarCategories.find((c) => c.id === selectedCategory);
  }, [sidebarCategories, selectedCategory]);

  const activeSubCategoryItem = useMemo(() => {
    if (
      selectedFilter &&
      selectedFilter !== 'All' &&
      selectedFilter !== 'Offers' &&
      selectedFilter !== 'Under ₹50'
    ) {
      return subCategories.find((s) => s.id === selectedFilter);
    }
    return null;
  }, [subCategories, selectedFilter]);

  const bannerTitle = activeSubCategoryItem
    ? activeSubCategoryItem.name
    : activeCategoryItem && activeCategoryItem.id !== 'all'
    ? activeCategoryItem.name
    : 'All Products';

  const bannerImage =
    activeSubCategoryItem?.image ||
    activeCategoryItem?.image ||
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80';

  // Filter products by search & subcategory filter in Detail View
  const filteredProducts = useMemo(() => {
    return products.filter((item) => {
      let matchesFilter = true;
      if (selectedFilter === 'All') {
        matchesFilter = true;
      } else if (selectedFilter === 'Offers') {
        const discountNum = parseInt(item.discount.replace(/[^0-9]/g, '')) || 0;
        matchesFilter = discountNum >= 15;
      } else if (selectedFilter === 'Under ₹50') {
        matchesFilter = item.price <= 50;
      } else {
        matchesFilter = item.subCategoryId === selectedFilter;
      }

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.weight.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [products, selectedFilter, searchQuery]);

  const renderProductItem = useCallback(({ item }: { item: AppProduct }) => {
    return <ProductCard product={item} variant="category" />;
  }, []);

  const keyExtractor = useCallback((item: AppProduct) => item.id, []);

  const activeCategoryBanners = useMemo(() => {
    if (!IS_FRUIT_MANDI || !categoryBanners || categoryBanners.length === 0) return [];
    if (selectedCategory === 'all') return categoryBanners;

    const categorySpecific = categoryBanners.filter(
      (b) => b.categoryId && b.categoryId !== '0' && b.categoryId === selectedCategory
    );
    if (categorySpecific.length > 0) return categorySpecific;

    const globalBanners = categoryBanners.filter(
      (b) => !b.categoryId || b.categoryId === '0' || b.categoryId.trim() === ''
    );
    return globalBanners.length > 0 ? globalBanners : categoryBanners;
  }, [categoryBanners, selectedCategory]);

  const handleCategoryBannerPress = useCallback(
    (banner: BannerItem) => {
      const targetId =
        banner.categoryId && banner.categoryId !== '0'
          ? banner.categoryId
          : banner.targetCategory
          ? mapSlugToDbId(banner.targetCategory)
          : '';
      if (targetId && targetId !== '0' && targetId !== selectedCategory) {
        handleSelectSidebarCategory(targetId);
        return;
      }
      flatListRef.current?.scrollToOffset({ offset: CATEGORY_BANNER_WIDTH / 2, animated: true });
    },
    [handleSelectSidebarCategory, selectedCategory]
  );

  // Header for Detail View
  const renderDetailHeader = useMemo(() => {
    return (
      <View>
        {IS_FRUIT_MANDI ? (
          <CategoryBannerSlider
            banners={activeCategoryBanners}
            width={CATEGORY_BANNER_WIDTH}
            onBannerPress={handleCategoryBannerPress}
          />
        ) : (
          /* HERO BANNER - ONLY NAME, IMAGE, AND SHOP NOW BUTTON */
          <View style={styles.heroBanner}>
            <LinearGradient
              colors={['#F0FDF4', '#DCFCE7']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.heroGradient}
            >
              <View style={styles.heroTextContent}>
                <Text style={styles.heroTitle} numberOfLines={2}>
                  {bannerTitle}
                </Text>

                <TouchableOpacity
                  style={styles.shopNowButton}
                  activeOpacity={0.85}
                  onPress={() => {
                    flatListRef.current?.scrollToOffset({ offset: HERO_HEIGHT, animated: true });
                  }}
                >
                  <Text style={styles.shopNowText}>Shop Now</Text>
                  <Ionicons name="arrow-forward" size={14} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              <Image
                source={{ uri: bannerImage }}
                style={styles.heroImage}
                resizeMode="cover"
              />
            </LinearGradient>
          </View>
        )}

        {/* SEARCH BAR */}
        <View style={styles.searchBarWrapper}>
          <View style={styles.searchInner}>
            <Ionicons name="search" size={18} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              placeholder="Search products in this category..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              multiline={false}
              numberOfLines={1}
              style={styles.searchInput}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
                <Ionicons name="close-circle" size={16} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.filterIconButton}
            activeOpacity={0.85}
            onPress={() => {
              Keyboard.dismiss();
              const options = ['Cancel', 'All', 'Super Deals', 'Under ₹50'];
              if (Platform.OS === 'ios') {
                ActionSheetIOS.showActionSheetWithOptions(
                  {
                    options,
                    cancelButtonIndex: 0,
                    title: 'Filter Products',
                  },
                  (buttonIndex) => {
                    if (buttonIndex === 1) handleSelectFilter('All');
                    else if (buttonIndex === 2) handleSelectFilter('Offers');
                    else if (buttonIndex === 3) handleSelectFilter('Under ₹50');
                  }
                );
              } else {
                Alert.alert('Filter Products', 'Select a filter', [
                  { text: 'All', onPress: () => handleSelectFilter('All') },
                  { text: 'Super Deals', onPress: () => handleSelectFilter('Offers') },
                  { text: 'Under ₹50', onPress: () => handleSelectFilter('Under ₹50') },
                  { text: 'Cancel', style: 'cancel' },
                ]);
              }
            }}
          >
            <Ionicons name="options" size={17} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* FILTER CHIPS ROW (All, Deals, Under 50, and dynamic Subcategories) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterPillsScroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* All */}
          <TouchableOpacity
            style={[styles.filterPill, selectedFilter === 'All' && styles.filterPillActive]}
            onPress={() => handleSelectFilter('All')}
            activeOpacity={0.75}
          >
            <Ionicons
              name="grid-outline"
              size={13}
              color={selectedFilter === 'All' ? '#065F46' : '#475569'}
            />
            <Text
              style={[
                styles.filterPillText,
                selectedFilter === 'All' && styles.filterPillTextActive,
              ]}
            >
              All
            </Text>
          </TouchableOpacity>

          {/* Super Offers */}
          <TouchableOpacity
            style={[styles.filterPill, selectedFilter === 'Offers' && styles.filterPillActive]}
            onPress={() => handleSelectFilter(selectedFilter === 'Offers' ? 'All' : 'Offers')}
            activeOpacity={0.75}
          >
            <Ionicons name="pricetag" size={13} color="#16A34A" />
            <Text
              style={[
                styles.filterPillText,
                selectedFilter === 'Offers' && styles.filterPillTextActive,
              ]}
            >
              Super Deals
            </Text>
          </TouchableOpacity>

          {/* Under ₹50 */}
          <TouchableOpacity
            style={[styles.filterPill, selectedFilter === 'Under ₹50' && styles.filterPillActive]}
            onPress={() =>
              handleSelectFilter(selectedFilter === 'Under ₹50' ? 'All' : 'Under ₹50')
            }
            activeOpacity={0.75}
          >
            <Ionicons name="flash" size={13} color="#F59E0B" />
            <Text
              style={[
                styles.filterPillText,
                selectedFilter === 'Under ₹50' && styles.filterPillTextActive,
              ]}
            >
              Under ₹50
            </Text>
          </TouchableOpacity>

          {/* Dynamic Live Subcategory Pills from backend */}
          {subCategories.map((sub) => (
            <TouchableOpacity
              key={sub.id}
              style={[styles.filterPill, selectedFilter === sub.id && styles.filterPillActive]}
              onPress={() => handleSelectFilter(selectedFilter === sub.id ? 'All' : sub.id)}
              activeOpacity={0.75}
            >
              <Ionicons
                name="leaf-outline"
                size={13}
                color={selectedFilter === sub.id ? '#065F46' : '#64748B'}
              />
              <Text
                style={[
                  styles.filterPillText,
                  selectedFilter === sub.id && styles.filterPillTextActive,
                ]}
              >
                {sub.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  }, [
    bannerTitle,
    bannerImage,
    searchQuery,
    selectedFilter,
    subCategories,
    activeCategoryBanners,
    handleCategoryBannerPress,
  ]);

  const renderListEmptyComponent = useCallback(() => {
    if (isLoadingProducts) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#065F46" />
          <Text style={styles.loadingText}>Fetching fresh products...</Text>
        </View>
      );
    }
    return (
      <View style={styles.emptyContainer}>
        <View style={styles.emptyIconCircle}>
          <Ionicons name="basket-outline" size={38} color="#94A3B8" />
        </View>
        <Text style={styles.emptyTitle}>No Products Found</Text>
        <Text style={styles.emptySubtitle}>
          {searchQuery
            ? `No items matching "${searchQuery}"`
            : 'Products in this category will be available soon.'}
        </Text>
        {selectedFilter !== 'All' && (
          <TouchableOpacity
            style={styles.clearFilterButton}
            onPress={() => handleSelectFilter('All')}
          >
            <Text style={styles.clearFilterText}>Show All in Category</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }, [isLoadingProducts, searchQuery, selectedFilter]);

  // =========================================================================
  // VIEW MODE 1: ALL CATEGORIES GRID (Blinkit-style reference)
  // =========================================================================
  if (!isDetailView) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

        {/* Clean Pure White Background */}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]} />

        {/* TOP HEADER */}
        <View style={[styles.gridHeaderContainer, { paddingTop: insets.top + 8 }]}>
          <View style={styles.gridHeaderLeft}>
            <Text style={styles.gridHeaderTitle}>Explore All Categories</Text>
          </View>

          {/* Cart Icon */}
          <TouchableOpacity
            style={styles.headerIconButton}
            activeOpacity={0.8}
            onPress={() => router.push('/cart')}
          >
            <Ionicons name="cart-outline" size={21} color="#1E293B" />
            {totalCount > 0 && (
              <View style={styles.cartHeaderBadge}>
                <Text style={styles.cartHeaderBadgeText}>{totalCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* SEARCH BAR IN GRID VIEW */}
        <View style={styles.gridSearchWrapper}>
          <View style={styles.gridSearchInner}>
            <Ionicons name="search" size={18} color="#94A3B8" style={styles.searchIcon} />
            <TextInput
              placeholder="Search categories, fruits, veggies, dry fruits..."
              placeholderTextColor="#94A3B8"
              value={gridSearchQuery}
              onChangeText={setGridSearchQuery}
              style={styles.gridSearchInput}
            />
            {gridSearchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setGridSearchQuery('')} style={{ padding: 4 }}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* CATEGORY GRID SCROLL VIEW */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.gridScrollContent,
            { paddingBottom: insets.bottom + 110 },
          ]}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
        >
          {gridSections.length === 0 ? (
            <View style={styles.emptyGridSearch}>
              <Ionicons name="search-outline" size={40} color="#94A3B8" />
              <Text style={styles.emptyGridSearchTitle}>No categories matched</Text>
              <Text style={styles.emptyGridSearchSub}>
                Try searching with a different term like &quot;fruits&quot;, &quot;vegetables&quot;, or &quot;cashew&quot;
              </Text>
              <TouchableOpacity
                style={styles.clearSearchBtn}
                onPress={() => setGridSearchQuery('')}
              >
                <Text style={styles.clearSearchBtnText}>Clear Search</Text>
              </TouchableOpacity>
            </View>
          ) : (
            gridSections.map((section, sIndex) => (
              <View key={`sec_${sIndex}`} style={styles.sectionContainer}>
                {/* Section Title */}
                <Text style={styles.sectionHeadingTitle}>{section.title}</Text>

                {/* 4-Column Grid of Category Cards */}
                <View style={styles.gridRow}>
                  {section.items.map((item) => (
                    <TouchableOpacity
                      key={item.id}
                      activeOpacity={0.75}
                      onPress={() => handleGridTilePress(item)}
                      style={styles.tileCard}
                    >
                      {/* Rounded Tile Container with Soft Background */}
                      <View
                        style={[
                          styles.tileBox,
                          item.bgTint ? { backgroundColor: item.bgTint } : null,
                        ]}
                      >
                        <Image
                          source={{ uri: item.image }}
                          style={styles.tileImage}
                          resizeMode="cover"
                        />
                      </View>

                      {/* Title Below Tile (2 Lines Centered) */}
                      <Text style={styles.tileLabel} numberOfLines={2}>
                        {item.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    );
  }

  // =========================================================================
  // VIEW MODE 2: CATEGORY SUBCATEGORIES & PRODUCTS DETAIL (Two-Column Layout)
  // =========================================================================
  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* Clean Pure White Background */}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]} />

      {/* TOP HEADER */}
      <View style={[styles.headerContainer, { paddingTop: insets.top + 6 }]}>
        {/* Left: Back Button (Returns to All Categories grid or previous route) */}
        <TouchableOpacity
          style={styles.headerIconButton}
          activeOpacity={0.8}
          onPress={handleDetailBackPress}
        >
          <Ionicons name="arrow-back" size={22} color="#1E293B" />
        </TouchableOpacity>

        {/* Center: Title */}
        <Text style={styles.headerTitle} numberOfLines={1}>
          {activeCategoryItem && activeCategoryItem.id !== 'all'
            ? activeCategoryItem.name
            : 'Categories'}
        </Text>

        {/* Right: Cart Button with Badge */}
        <TouchableOpacity
          style={styles.headerIconButton}
          activeOpacity={0.8}
          onPress={() => router.push('/cart')}
        >
          <Ionicons name="cart-outline" size={21} color="#1E293B" />
          {totalCount > 0 && (
            <View style={styles.cartHeaderBadge}>
              <Text style={styles.cartHeaderBadgeText}>{totalCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* MAIN TWO-COLUMN LAYOUT: Sidebar + Content */}
      <View style={styles.mainContentRow}>
        {/* LEFT VERTICAL CATEGORY SIDEBAR */}
        <View style={styles.sidebarWrapper}>
          <ScrollView
            ref={sidebarScrollRef}
            showsVerticalScrollIndicator={false}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.sidebarScrollContent}
          >
            {sidebarCategories.map((cat) => {
              const isSelected = selectedCategory === cat.id;

              return (
                <TouchableOpacity
                  key={cat.id}
                  activeOpacity={0.7}
                  delayPressIn={0}
                  onLayout={(e) => {
                    sidebarItemLayouts.current[cat.id] = e.nativeEvent.layout.y;
                  }}
                  onPress={() => handleSelectSidebarCategory(cat.id)}
                  style={[
                    styles.sidebarItem,
                    isSelected && styles.sidebarItemSelected,
                  ]}
                >
                  {cat.iconType === 'all' ? (
                    <View
                      style={[
                        styles.sidebarIconBox,
                        isSelected ? styles.sidebarAllActiveBox : styles.sidebarAllBox,
                      ]}
                    >
                      <Ionicons
                        name="basket"
                        size={20}
                        color={isSelected ? '#065F46' : '#F59E0B'}
                      />
                    </View>
                  ) : (
                    <View style={styles.sidebarImgBox}>
                      <Image
                        source={{ uri: cat.image }}
                        style={styles.sidebarImg}
                        resizeMode="cover"
                        fadeDuration={0}
                      />
                    </View>
                  )}

                  <Text
                    style={[
                      styles.sidebarLabel,
                      isSelected && styles.sidebarLabelSelected,
                    ]}
                    numberOfLines={2}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* RIGHT MAIN CONTENT AREA - HIGH PERFORMANCE VIRTUALIZED LIST */}
        <FlatList
          ref={flatListRef}
          style={styles.rightContentScrollView}
          contentContainerStyle={styles.rightContentContainer}
          data={isLoadingProducts ? [] : filteredProducts}
          renderItem={renderProductItem}
          keyExtractor={keyExtractor}
          numColumns={2}
          columnWrapperStyle={styles.columnWrapper}
          ListHeaderComponent={renderDetailHeader}
          ListEmptyComponent={renderListEmptyComponent}
          ListFooterComponent={<View style={{ height: 110 }} />}
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={5}
          updateCellsBatchingPeriod={30}
          removeClippedSubviews={Platform.OS === 'android'}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={['#065F46']}
              tintColor="#065F46"
            />
          }
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  // =========================================================================
  // ALL CATEGORIES GRID VIEW STYLES (Blinkit-style reference)
  // =========================================================================
  gridHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  gridHeaderLeft: {
    flex: 1,
  },
  gridBrandTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#059669',
    letterSpacing: 1,
    marginBottom: 2,
  },
  gridHeaderTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  gridSearchWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  gridSearchInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  gridSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  gridScrollContent: {
    paddingTop: 10,
  },
  sectionContainer: {
    marginBottom: 10,
  },
  sectionHeadingTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    paddingHorizontal: GRID_PADDING,
    marginBottom: 12,
    marginTop: 10,
    letterSpacing: -0.2,
  },
  gridRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
    paddingHorizontal: GRID_PADDING,
  },
  tileCard: {
    width: TILE_WIDTH,
    alignItems: 'center',
    marginBottom: 12,
  },
  tileBox: {
    width: TILE_WIDTH,
    height: TILE_WIDTH,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    padding: 0,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  tileImage: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
  },
  tileLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 14,
    height: 28,
  },
  emptyGridSearch: {
    paddingVertical: 60,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyGridSearchTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 8,
  },
  emptyGridSearchSub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  clearSearchBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#065F46',
    borderRadius: 10,
  },
  clearSearchBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },

  // =========================================================================
  // DETAIL TWO-COLUMN STYLES
  // =========================================================================
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 10,
    backgroundColor: '#FFFFFF',
  },
  headerIconButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
    position: 'relative',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  cartHeaderBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    width: 17,
    height: 17,
    borderRadius: 8.5,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  cartHeaderBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  // Layout Row
  mainContentRow: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
  },
  // Sidebar
  sidebarWrapper: {
    width: CATEGORY_DETAIL_SIDEBAR_WIDTH,
    backgroundColor: '#FFFFFF',
    borderRightWidth: 1,
    borderRightColor: '#F1F5F9',
    paddingVertical: 6,
  },
  sidebarScrollContent: {
    alignItems: 'center',
    gap: 12,
    paddingBottom: 110,
  },
  sidebarItem: {
    alignItems: 'center',
    paddingVertical: IS_FRUIT_MANDI ? 6 : 4,
    paddingHorizontal: IS_FRUIT_MANDI ? 3 : 0,
    width: IS_FRUIT_MANDI ? 80 : 58,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  sidebarItemSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#065F46',
  },
  sidebarIconBox: {
    width: IS_FRUIT_MANDI ? 46 : 40,
    height: IS_FRUIT_MANDI ? 46 : 40,
    borderRadius: IS_FRUIT_MANDI ? 14 : 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarAllBox: {
    backgroundColor: '#F0FDF4',
  },
  sidebarAllActiveBox: {
    backgroundColor: '#D1FAE5',
  },
  sidebarImgBox: {
    width: IS_FRUIT_MANDI ? 46 : 40,
    height: IS_FRUIT_MANDI ? 46 : 40,
    borderRadius: IS_FRUIT_MANDI ? 14 : 14,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 1,
  },
  sidebarImg: {
    width: '100%',
    height: '100%',
  },
  sidebarLabel: {
    fontSize: IS_FRUIT_MANDI ? 10.5 : 10,
    lineHeight: IS_FRUIT_MANDI ? 13 : 12,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 4,
    textAlign: 'center',
  },
  sidebarLabelSelected: {
    color: '#065F46',
    fontWeight: '800',
  },
  // Right Content Area
  rightContentScrollView: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  rightContentContainer: {
    paddingHorizontal: CATEGORY_DETAIL_RIGHT_PADDING,
    paddingTop: 4,
  },
  // Hero Banner
  heroBanner: {
    borderRadius: 22,
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  heroGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    justifyContent: 'space-between',
  },
  heroTextContent: {
    flex: 1,
    marginRight: 10,
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#065F46',
    lineHeight: 22,
    marginBottom: 10,
  },
  shopNowButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#065F46',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 14,
    alignSelf: 'flex-start',
    gap: 5,
  },
  shopNowText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  heroImage: {
    width: 90,
    height: 90,
    borderRadius: 18,
  },
  // Search Bar in Detail View
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
    gap: 8,
  },
  searchInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchIcon: {
    marginRight: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 12.5,
    color: '#1E293B',
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  filterIconButton: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Filter Chips Row
  filterPillsScroll: {
    gap: 8,
    paddingBottom: 10,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 4,
  },
  filterPillActive: {
    backgroundColor: '#E8F5E9',
    borderColor: '#065F46',
  },
  filterPillText: {
    fontSize: 11,
    color: '#475569',
    fontWeight: '600',
  },
  filterPillTextActive: {
    color: '#065F46',
    fontWeight: '700',
  },
  columnWrapper: {
    justifyContent: 'space-between',
  },
  // Loading & Empty States
  loadingContainer: {
    paddingVertical: 50,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#64748B',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyContainer: {
    paddingVertical: 45,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  clearFilterButton: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#065F46',
  },
  clearFilterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
