import React, { useState, useEffect, useMemo } from 'react';
import type { Basket, Product } from '../types';
import { fetchBaskets, fetchProducts, getFullImageUrl } from '../api/api';
import { useCart } from '../context/CartContext';
import {
  ShoppingBag,
  Eye,
  Sparkles,
  X,
  ShieldCheck,
  SlidersHorizontal,
  Lock,
  Plus,
  Minus,
  Check,
  Layers,
  ArrowRight,
  Search,
  RotateCcw
} from 'lucide-react';
import './MyBasketSection.css';

export interface CustomBasketItem {
  id: string | number;
  name: string;
  quantity?: string;
  image?: string;
  multiplier: number; // 0 = excluded, 1 = 1x, 2 = 2x, etc.
  unitPrice: number;
  unitMrp: number;
  isCustomAdded?: boolean;
  replacedItemName?: string;
  replacedItemPrice?: number;
  replacedItemMrp?: number;
}

// Visual image dictionary for basket items so every product has a real photo
export const FOOD_VISUAL_MAP: { [key: string]: string } = {
  apple: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
  seb: 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?w=140&auto=format&fit=crop&q=80',
  anar: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  pomegranate: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  coconut: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=140&auto=format&fit=crop&q=80',
  nariyal: 'https://images.unsplash.com/photo-1544816155-12df9643f363?w=140&auto=format&fit=crop&q=80',
  orange: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  malta: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  santra: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  banana: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
  kela: 'https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?w=140&auto=format&fit=crop&q=80',
  papaya: 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
  papita: 'https://images.unsplash.com/photo-1526318897995-17583a351be7?w=140&auto=format&fit=crop&q=80',
  grapes: 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
  angoor: 'https://images.unsplash.com/photo-1596363505729-4190a9506133?w=140&auto=format&fit=crop&q=80',
  kiwi: 'https://images.unsplash.com/photo-1585059895524-72359e06133a?w=140&auto=format&fit=crop&q=80',
  avocado: 'https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?w=140&auto=format&fit=crop&q=80',
  dragonfruit: 'https://images.unsplash.com/photo-1527325678964-54921661f888?w=140&auto=format&fit=crop&q=80',
  blueberries: 'https://images.unsplash.com/photo-1498557850523-fd3d118b962e?w=140&auto=format&fit=crop&q=80',
  pineapple: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=140&auto=format&fit=crop&q=80',
  ananas: 'https://images.unsplash.com/photo-1550258987-190a2d41a8ba?w=140&auto=format&fit=crop&q=80',
  pears: 'https://images.unsplash.com/photo-1631160299919-6a175aa6d189?w=140&auto=format&fit=crop&q=80',
  nashpati: 'https://images.unsplash.com/photo-1631160299919-6a175aa6d189?w=140&auto=format&fit=crop&q=80',
  potato: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
  aalu: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=140&auto=format&fit=crop&q=80',
  onion: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
  pyaaz: 'https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?w=140&auto=format&fit=crop&q=80',
  tomato: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
  tamatar: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?w=140&auto=format&fit=crop&q=80',
  chilli: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
  mirch: 'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?w=140&auto=format&fit=crop&q=80',
  ginger: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  adrak: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  coriander: 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
  dhaniya: 'https://images.unsplash.com/photo-1588879462719-756ef26e5a60?w=140&auto=format&fit=crop&q=80',
  lemon: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  nimbu: 'https://images.unsplash.com/photo-1582979512210-99b6a53386f9?w=140&auto=format&fit=crop&q=80',
  cauliflower: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
  gobhi: 'https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?w=140&auto=format&fit=crop&q=80',
  spinach: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
  palak: 'https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=140&auto=format&fit=crop&q=80',
  carrot: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=140&auto=format&fit=crop&q=80',
  gajar: 'https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=140&auto=format&fit=crop&q=80',
  peas: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=140&auto=format&fit=crop&q=80',
  matar: 'https://images.unsplash.com/photo-1587735243615-c03f25aaff15?w=140&auto=format&fit=crop&q=80',
  brinjal: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  baingan: 'https://images.unsplash.com/photo-1615485290382-441e4d049cb5?w=140&auto=format&fit=crop&q=80',
  corn: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?w=140&auto=format&fit=crop&q=80',
  dry: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
  badam: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
  cashew: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
  kaju: 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80',
};

export function getProductImage(item: { name: string; image?: string }): string {
  if (item.image && item.image.trim().length > 0) {
    return getFullImageUrl(item.image);
  }
  const lower = (item.name || '').toLowerCase();
  for (const [key, url] of Object.entries(FOOD_VISUAL_MAP)) {
    if (lower.includes(key)) {
      return url;
    }
  }
  return 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
}

// Fallback images for basket types (always show a basket/hamper photo, never a single produce item)
const BASKET_FALLBACK_FESTIVE = '/images/baskets/festive_shagun_hamper.jpg';
const BASKET_FALLBACK_VEGGIE  = '/images/baskets/daily_veggie_basket.jpg';
const BASKET_FALLBACK_DRY     = '/images/baskets/festive_shagun_hamper.jpg';
const BASKET_FALLBACK_DEFAULT = '/images/baskets/daily_veggie_basket.jpg';

export function resolveBasketHeroImage(basket: { name?: string; image?: string; occasion?: string }): string {
  const img = (basket.image || '').trim();
  // If admin provided a custom uploaded image or URL (not a generic Unsplash placeholder)
  if (
    img &&
    !img.includes('photo-1542838132-92c53300491e') &&
    !img.includes('photo-1540420773420-3366772f4999')
  ) {
    return getFullImageUrl(img);
  }

  const name = (basket.name || '').toLowerCase();
  const occ  = (basket.occasion || '').toLowerCase();

  if (
    name.includes('shagun') || name.includes('wedding') ||
    name.includes('festive') || name.includes('fruit') ||
    occ.includes('festival') || occ.includes('fruit')
  ) {
    return BASKET_FALLBACK_FESTIVE;
  }

  if (
    name.includes('dry') || name.includes('nut') || name.includes('badam') ||
    name.includes('kaju') || name.includes('cashew') || name.includes('almond')
  ) {
    return BASKET_FALLBACK_DRY;
  }

  if (
    name.includes('veggie') || name.includes('vegetable') ||
    name.includes('kitchen') || name.includes('daily') ||
    occ.includes('vegetable')
  ) {
    return BASKET_FALLBACK_VEGGIE;
  }

  return BASKET_FALLBACK_DEFAULT;
}

export function convertBasketToProduct(
  basket: Basket,
  customItemsSummary?: string,
  customPrice?: number,
  customMrp?: number,
  customId?: string
): Product {
  const heroImage = resolveBasketHeroImage(basket);
  const basePrice = basket.selling_price;
  const baseMrp = basket.mrp || basket.selling_price;
  const price = customPrice !== undefined ? customPrice : basePrice;
  const mrp = customMrp !== undefined ? customMrp : (customPrice !== undefined ? Math.max(customPrice, baseMrp) : baseMrp);
  const discount = mrp > price && mrp > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;
  const defaultSummary = basket.items && basket.items.length > 0
    ? basket.items.map((it) => `${it.name}${it.quantity ? ` (${it.quantity})` : ''}`).join(', ')
    : 'Assorted farm-fresh produce';
  
  const summary = customItemsSummary || defaultSummary;

  return {
    id: customId || `basket_${basket.id}`,
    name: customId ? `${basket.name} (Customized)` : basket.name,
    image: heroImage,
    images: [heroImage],
    categoryId: 'curated_basket',
    categoryName: basket.occasion || 'My Basket',
    brandName: 'MTN Fresh Curated',
    mrp,
    price,
    discountPercentage: discount,
    unit: 'Combo',
    quantity: basket.weight || `${basket.items.length} Items`,
    inStock: true,
    description: basket.description || `Curated assortment includes: ${summary}`,
    highlights: `Handpicked by MTN Fresh • ${basket.items.length} Farm Items • ${basket.allow_customization ? 'Customized' : 'Fixed Combo'}`,
    variants: [],
    deliveryTime: '15-20 mins',
    productType: 'basket',
    bundleItems: customItemsSummary || JSON.stringify(basket.items || []),
  };
}

export const MyBasketSection: React.FC = () => {
  const [baskets, setBaskets] = useState<Basket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFilter, setSelectedFilter] = useState('All');
  
  // Modal state
  const [modalBasket, setModalBasket] = useState<Basket | null>(null);
  const [customItems, setCustomItems] = useState<CustomBasketItem[]>([]);
  const [storeProducts, setStoreProducts] = useState<Product[]>([]);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [searchTargetIndex, setSearchTargetIndex] = useState<number | null>(null);
  const [productSearchQuery, setProductSearchQuery] = useState('');

  const { addToCart, setIsCartOpen, cart } = useCart();

  useEffect(() => {
    let mounted = true;
    fetchBaskets().then((data) => {
      if (mounted) {
        setBaskets(data);
        setLoading(false);
      }
    });

    fetchProducts('all').then((prods) => {
      if (mounted && Array.isArray(prods)) {
        setStoreProducts(prods);
      }
    });

    return () => {
      mounted = false;
    };
  }, []);

  // When modal basket opens, initialize customized items with their individual unit prices
  useEffect(() => {
    if (modalBasket) {
      const originalCount = (modalBasket.items || []).length || 1;
      const basePrice = modalBasket.selling_price || 0;
      const baseMrp = modalBasket.mrp || basePrice;
      const fallbackUnitPrice = Math.round(basePrice / originalCount);
      const fallbackUnitMrp = Math.max(fallbackUnitPrice, Math.round(baseMrp / originalCount));

      setCustomItems(
        (modalBasket.items || []).map((it, idx) => {
          const itemPrice = (it.price && it.price > 0) ? it.price : (it.selling_price && it.selling_price > 0 ? it.selling_price : fallbackUnitPrice);
          const itemMrp = (it.mrp && it.mrp > 0) ? it.mrp : fallbackUnitMrp;
          return {
            id: idx,
            name: it.name,
            quantity: it.quantity,
            image: it.image,
            multiplier: 1,
            unitPrice: itemPrice,
            unitMrp: Math.max(itemPrice, itemMrp),
          };
        })
      );
      setSearchModalOpen(false);
      setSearchTargetIndex(null);
      setProductSearchQuery('');
    }
  }, [modalBasket]);

  const occasions = ['All', ...Array.from(new Set(baskets.map((b) => b.occasion).filter(Boolean)))];

  const filteredBaskets = selectedFilter === 'All'
    ? baskets
    : baskets.filter((b) => b.occasion === selectedFilter);

  const filteredStoreProducts = useMemo(() => {
    if (!productSearchQuery.trim()) {
      return storeProducts.slice(0, 36);
    }
    const q = productSearchQuery.toLowerCase().trim();
    return storeProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q) ||
        p.brandName?.toLowerCase().includes(q) ||
        p.unit?.toLowerCase().includes(q)
    );
  }, [storeProducts, productSearchQuery]);

  // Real-time Dynamic Basket Price Calculation (Fair Delta Model)
  const dynamicPricing = useMemo(() => {
    if (!modalBasket) {
      return { currentPrice: 0, currentMrp: 0, priceDiff: 0, basePrice: 0, activeCount: 0, isCustomized: false };
    }

    const basePrice = modalBasket.selling_price || 0;
    const baseMrp = modalBasket.mrp || basePrice;
    let priceDelta = 0;
    let mrpDelta = 0;
    let activeCount = 0;
    let isCustomized = false;

    customItems.forEach((it) => {
      if (it.multiplier > 0) {
        activeCount++;
      }

      if (it.isCustomAdded) {
        isCustomized = true;
        if (it.replacedItemName && it.replacedItemPrice !== undefined) {
          // Replaced item: subtract replaced item base price, add new product price * multiplier
          priceDelta += (it.unitPrice * it.multiplier) - it.replacedItemPrice;
          mrpDelta += (it.unitMrp * it.multiplier) - (it.replacedItemMrp || it.replacedItemPrice);
        } else {
          // Extra item added:
          priceDelta += it.unitPrice * it.multiplier;
          mrpDelta += it.unitMrp * it.multiplier;
        }
      } else {
        // Original basket item
        if (it.multiplier === 0) {
          isCustomized = true;
          priceDelta -= it.unitPrice;
          mrpDelta -= it.unitMrp;
        } else if (it.multiplier > 1) {
          isCustomized = true;
          priceDelta += it.unitPrice * (it.multiplier - 1);
          mrpDelta += it.unitMrp * (it.multiplier - 1);
        }
      }
    });

    const currentPrice = Math.max(20, Math.round(basePrice + priceDelta));
    const currentMrp = Math.max(currentPrice, Math.round(baseMrp + mrpDelta));
    const priceDiff = currentPrice - basePrice;

    return {
      currentPrice,
      currentMrp,
      priceDiff,
      basePrice,
      activeCount,
      isCustomized,
    };
  }, [modalBasket, customItems]);

  const handleIncreaseItem = (index: number) => {
    setCustomItems((prev) =>
      prev.map((it, idx) =>
        idx === index ? { ...it, multiplier: Math.min(5, it.multiplier + 1) } : it
      )
    );
  };

  const handleDecreaseItem = (index: number) => {
    const current = customItems[index];
    if (!current) return;

    if (current.multiplier > 1) {
      setCustomItems((prev) =>
        prev.map((it, idx) =>
          idx === index ? { ...it, multiplier: it.multiplier - 1 } : it
        )
      );
    } else if (current.multiplier === 1) {
      // Set multiplier to 0 (remove / exclude)
      setCustomItems((prev) =>
        prev.map((it, idx) =>
          idx === index ? { ...it, multiplier: 0 } : it
        )
      );
    }
  };

  const handleRestoreItem = (index: number) => {
    setCustomItems((prev) =>
      prev.map((it, idx) =>
        idx === index ? { ...it, multiplier: 1 } : it
      )
    );
  };

  const handleSelectReplacementProduct = (prod: Product) => {
    const isReplacing = searchTargetIndex !== null && searchTargetIndex >= 0 && !!customItems[searchTargetIndex];
    const targetItem = isReplacing ? customItems[searchTargetIndex!] : null;

    const prodPrice = prod.price || 0;
    const prodMrp = prod.mrp && prod.mrp > prodPrice ? prod.mrp : prodPrice;

    const newItem: CustomBasketItem = {
      id: `custom_${prod.id}_${Date.now()}`,
      name: prod.name,
      quantity: `${prod.quantity} ${prod.unit}`.trim() || '1 pack',
      image: prod.image,
      multiplier: 1,
      unitPrice: prodPrice,
      unitMrp: prodMrp,
      isCustomAdded: true,
      replacedItemName: targetItem ? targetItem.name : undefined,
      replacedItemPrice: targetItem ? targetItem.unitPrice : undefined,
      replacedItemMrp: targetItem ? targetItem.unitMrp : undefined,
    };

    if (isReplacing) {
      // Replace the item at searchTargetIndex directly with the newly selected product
      setCustomItems((prev) =>
        prev.map((it, idx) => (idx === searchTargetIndex ? newItem : it))
      );
    } else {
      // Add as an additional item to the basket
      setCustomItems((prev) => [...prev, newItem]);
    }

    setSearchModalOpen(false);
    setSearchTargetIndex(null);
    setProductSearchQuery('');
  };

  const handleOrderBasket = (basket: Basket) => {
    const prod = convertBasketToProduct(basket);
    addToCart(prod);
    setIsCartOpen(true);
  };

  const handleOrderCustomizedBasket = (basket: Basket) => {
    if (!basket.allow_customization) {
      handleOrderBasket(basket);
      setModalBasket(null);
      return;
    }

    const activeList = customItems.filter((it) => it.multiplier > 0);
    if (activeList.length === 0) {
      alert('Please keep at least 1 product included in your basket before ordering!');
      return;
    }

    // Build customized summary
    const included = activeList.map((it) => {
      const q = it.quantity ? ` (${it.quantity})` : '';
      const m = it.multiplier > 1 ? ` x${it.multiplier}` : '';
      const rep = it.replacedItemName ? ` [Replaced: ${it.replacedItemName}]` : '';
      return `${it.name}${q}${m}${rep}`;
    });

    const summaryStr = included.join(', ');
    const isCustomized = dynamicPricing.isCustomized;
    const customId = isCustomized ? `basket_${basket.id}_custom_${Date.now()}` : `basket_${basket.id}`;

    const prod = convertBasketToProduct(
      basket,
      summaryStr,
      dynamicPricing.currentPrice,
      dynamicPricing.currentMrp,
      customId
    );
    addToCart(prod);
    setModalBasket(null);
    setIsCartOpen(true);
  };

  const getBasketCartQuantity = (basketId: string | number) => {
    const item = cart.find((c) => c.product.id === `basket_${basketId}`);
    return item ? item.quantity : 0;
  };

  if (!loading && baskets.length === 0) {
    return null;
  }

  return (
    <section className="my-basket-section" id="my-basket">
      <div className="container">
        {/* Luxury Section Header */}
        <div className="basket-header-card">
          <div className="basket-header-content">
            <h2 className="basket-hero-title">
              My Basket <span className="title-gradient-sparkle">Hampers & Combos</span>
            </h2>
          </div>

          {/* Occasion / Category Filter Pills */}
          <div className="basket-filter-pills-bar">
            {occasions.map((occ) => (
              <button
                key={occ}
                className={`basket-filter-chip ${selectedFilter === occ ? 'active' : ''}`}
                onClick={() => setSelectedFilter(occ)}
              >
                <span>{occ === 'All' ? '🧺 All Baskets' : occ}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Baskets Grid */}
        <div className="baskets-grid">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="basket-card-skeleton">
                <div className="skeleton-img-box" />
                <div className="skeleton-line" style={{ width: '65%', height: '20px', margin: '14px 16px 8px' }} />
                <div className="skeleton-line" style={{ width: '40%', height: '14px', margin: '0 16px' }} />
              </div>
            ))
          ) : (
            filteredBaskets.map((basket) => {
              const qty = getBasketCartQuantity(basket.id);
              const savings = basket.mrp > basket.selling_price ? basket.mrp - basket.selling_price : 0;
              const savingsPercent = basket.mrp > basket.selling_price ? Math.round(((basket.mrp - basket.selling_price) / basket.mrp) * 100) : 0;
              const isCustomizable = Boolean(basket.allow_customization);

              return (
                <div
                  key={basket.id}
                  className={`basket-card ${isCustomizable ? 'is-customizable' : 'is-fixed'}`}
                >
                  {/* Visual Top Showcase */}
                  <div className="basket-showcase-wrap" onClick={() => setModalBasket(basket)}>
                    <img
                      src={resolveBasketHeroImage(basket)}
                      alt={basket.name}
                      className="basket-primary-img"
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/baskets/daily_veggie_basket.jpg';
                      }}
                    />

                    {/* Gradient Overlay */}
                    <div className="basket-img-gradient" />

                    {/* Top Floating Badge Row */}
                    <div className="basket-floating-top">
                      {/* Occasion Tag */}
                      <span className="floating-occasion-badge">
                        {basket.occasion || 'Fresh Combo'}
                      </span>

                      {/* Admin Customization Mode Pill */}
                      {isCustomizable ? (
                        <span className="floating-mode-badge customizable">
                          <SlidersHorizontal size={11} />
                          <span>Customizable</span>
                        </span>
                      ) : (
                        <span className="floating-mode-badge fixed">
                          <Lock size={11} />
                          <span>100% Fixed Combo</span>
                        </span>
                      )}
                    </div>

                    {/* Bottom Floating Info Over Image */}
                    <div className="basket-floating-bottom">
                      {savingsPercent > 0 && (
                        <div className="floating-savings-ribbon">
                          <span>{savingsPercent}% OFF</span>
                        </div>
                      )}

                      {basket.weight && (
                        <div className="floating-weight-chip">
                          <Layers size={12} />
                          <span>{basket.weight}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="basket-card-main">
                    <div className="basket-title-row">
                      <h3 className="basket-card-name" onClick={() => setModalBasket(basket)}>
                        {basket.name}
                      </h3>
                    </div>

                    {basket.description && (
                      <p className="basket-card-desc">
                        {basket.description}
                      </p>
                    )}

                    {/* ✨ Handpicked Assortment Visual Showcase Tray */}
                    <div className="basket-visual-assortment-tray">
                      <div className="assortment-tray-header">
                        <div className="tray-header-left">
                          <Sparkles size={13} className="sparkle-gold" />
                          <span>Handpicked Assortment ({basket.items?.length || 0} Items):</span>
                        </div>
                        <button
                          type="button"
                          className="tray-peek-link"
                          onClick={() => setModalBasket(basket)}
                        >
                          <span>Peek Inside</span>
                          <ArrowRight size={11} />
                        </button>
                      </div>

                      <div className="assortment-items-grid">
                        {basket.items && basket.items.length > 0 ? (
                          (() => {
                            const total = basket.items.length;
                            const showMore = total > 8;
                            const displayed = showMore ? basket.items.slice(0, 7) : basket.items.slice(0, 8);
                            const remaining = total - 7;

                            return (
                              <>
                                {displayed.map((it, idx) => {
                                  const itemImg = getProductImage(it);
                                  return (
                                    <div
                                      key={idx}
                                      className="assortment-item-card"
                                      onClick={() => setModalBasket(basket)}
                                      title={`${it.name} - ${it.quantity || '1 pack'}`}
                                    >
                                      <div className="item-card-thumb-wrap">
                                        <img
                                          src={itemImg}
                                          alt={it.name}
                                          className="item-card-img"
                                          loading="lazy"
                                          onError={(e) => {
                                            const target = e.target as HTMLImageElement;
                                            const lower = (it.name || '').toLowerCase();
                                            let fallback = 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
                                            for (const [key, url] of Object.entries(FOOD_VISUAL_MAP)) {
                                              if (lower.includes(key)) {
                                                fallback = url;
                                                break;
                                              }
                                            }
                                            target.src = fallback;
                                          }}
                                        />
                                        {it.quantity && (
                                          <span className="item-card-qty-badge">{it.quantity}</span>
                                        )}
                                      </div>
                                      <span className="item-card-name">{it.name}</span>
                                    </div>
                                  );
                                })}

                                {showMore && (
                                  <div
                                    className="assortment-item-card assortment-more-card"
                                    onClick={() => setModalBasket(basket)}
                                    title={`View all ${total} items`}
                                  >
                                    <div className="item-card-thumb-wrap more-thumb-wrap">
                                      <span className="more-count">+{remaining}</span>
                                    </div>
                                    <span className="item-card-name more-text">More Items</span>
                                  </div>
                                )}
                              </>
                            );
                          })()
                        ) : (
                          <div className="assortment-item-empty">Assorted fresh seasonal produce</div>
                        )}
                      </div>
                    </div>

                    {/* Price and Action Section */}
                    <div className="basket-action-row">
                      <div className="basket-price-container">
                        <div className="price-main-line">
                          <span className="current-price">₹{basket.selling_price.toFixed(0)}</span>
                          {basket.mrp > basket.selling_price && (
                            <span className="original-mrp">₹{basket.mrp.toFixed(0)}</span>
                          )}
                        </div>
                        {savings > 0 && (
                          <div className="you-save-text">
                            You Save ₹{savings.toFixed(0)}
                          </div>
                        )}
                      </div>

                      <div className="basket-cta-group">
                        <button
                          type="button"
                          className="btn-quick-inspect"
                          onClick={() => setModalBasket(basket)}
                          title="View Full Item Details"
                        >
                          <Eye size={15} />
                        </button>

                        <button
                          type="button"
                          className={`btn-order-basket ${qty > 0 ? 'in-cart' : ''} ${isCustomizable ? 'btn-customizable' : ''}`}
                          onClick={() => {
                            if (isCustomizable) {
                              setModalBasket(basket);
                            } else {
                              handleOrderBasket(basket);
                            }
                          }}
                        >
                          {isCustomizable ? (
                            <>
                              <SlidersHorizontal size={14} />
                              <span>{qty > 0 ? `In Cart (${qty})` : 'Customize'}</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={14} />
                              <span>{qty > 0 ? `In Cart (${qty})` : 'Order Basket'}</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Luxury Interactive Basket Modal */}
      {modalBasket && (
        <div className="basket-modal-backdrop" onClick={() => setModalBasket(null)}>
          <div className="basket-modal-container" onClick={(e) => e.stopPropagation()}>
            {/* Modal Close Button */}
            <button
              className="basket-modal-close"
              onClick={() => setModalBasket(null)}
              aria-label="Close Modal"
            >
              <X size={18} />
            </button>

            <div className="basket-modal-layout">
              {/* Left Column: Hamper Image & Badges */}
              <div className="basket-modal-media">
                <div className="modal-img-frame">
                  <img src={resolveBasketHeroImage(modalBasket)} alt={modalBasket.name} />
                  <div className="modal-img-overlay" />
                  
                  <div className="modal-img-badges">
                    <span className="modal-badge-occasion">{modalBasket.occasion || 'Fresh Basket'}</span>
                    {modalBasket.weight && (
                      <span className="modal-badge-weight">{modalBasket.weight}</span>
                    )}
                  </div>
                </div>

                {/* Quality & Assurance Card */}
                <div className="modal-trust-card">
                  <ShieldCheck size={22} className="text-emerald" />
                  <div>
                    <h4 className="trust-title">100% Quality Assurance</h4>
                    <p className="trust-desc">
                      Every item in this package is handpicked, quality-inspected, and securely packed before dispatch.
                    </p>
                  </div>
                </div>

                {/* Admin Mode Explainer */}
                <div className={`modal-mode-explainer ${modalBasket.allow_customization ? 'customizable' : 'fixed'}`}>
                  {modalBasket.allow_customization ? (
                    <>
                      <SlidersHorizontal size={18} />
                      <div>
                        <strong>Live Dynamic Customization:</strong>
                        <p>Adjust item quantities, remove or swap items. The price recalculates live in real-time!</p>
                      </div>
                    </>
                  ) : (
                    <>
                      <Lock size={18} />
                      <div>
                        <strong>Curated Value Package:</strong>
                        <p>Specially curated combination for maximum savings and guaranteed authentic quality.</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Right Column: Title, Items List & Pricing */}
              <div className="basket-modal-content">
                <div className="modal-title-section">
                  <h3 className="modal-main-title">{modalBasket.name}</h3>
                  {modalBasket.description && (
                    <p className="modal-desc-text">{modalBasket.description}</p>
                  )}
                </div>

                {/* Itemized Breakdown Table / List */}
                <div className="modal-items-breakdown-card">
                  <div className="breakdown-header">
                    <h4>
                      Included Products ({modalBasket.items?.length || 0})
                    </h4>
                    {modalBasket.allow_customization ? (
                      <span className="breakdown-mode-tag can-edit">
                        <SlidersHorizontal size={12} /> Click + / - to customize
                      </span>
                    ) : (
                      <span className="breakdown-mode-tag is-locked">
                        <Lock size={12} /> Fixed items
                      </span>
                    )}
                  </div>

                  <div className="breakdown-items-list">
                    {customItems && customItems.length > 0 ? (
                      customItems.map((it, idx) => {
                        const multiplier = it.multiplier ?? 1;
                        const isIncluded = multiplier > 0;

                        return (
                          <div
                            key={it.id ?? idx}
                            className={`breakdown-item-row ${!isIncluded ? 'excluded' : ''}`}
                          >
                            <div className="breakdown-item-info">
                              <div className={`item-check-icon ${isIncluded ? 'active' : ''}`}>
                                <Check size={12} />
                              </div>
                              <img
                                src={getProductImage(it)}
                                alt={it.name}
                                className="breakdown-item-thumb"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  const lower = (it.name || '').toLowerCase();
                                  let fallback = 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
                                  for (const [key, url] of Object.entries(FOOD_VISUAL_MAP)) {
                                    if (lower.includes(key)) {
                                      fallback = url;
                                      break;
                                    }
                                  }
                                  target.src = fallback;
                                }}
                              />
                              <div className="breakdown-item-meta">
                                <div className="breakdown-item-name-row">
                                  <span className="breakdown-item-name">{it.name}</span>
                                  {it.unitPrice > 0 && (
                                    <span className="item-unit-val">₹{it.unitPrice}</span>
                                  )}
                                  {it.replacedItemName && (
                                    <span className="replacement-badge">
                                      Replaced: {it.replacedItemName}
                                    </span>
                                  )}
                                </div>
                                {it.quantity && (
                                  <span className="breakdown-item-qty">Pack: {it.quantity}</span>
                                )}
                                {!isIncluded && (
                                  <div className="excluded-item-actions">
                                    <button
                                      type="button"
                                      className="btn-replace-item-chip"
                                      onClick={() => {
                                        setSearchTargetIndex(idx);
                                        setSearchModalOpen(true);
                                      }}
                                    >
                                      <Search size={11} /> Replace Product
                                    </button>
                                    <button
                                      type="button"
                                      className="btn-restore-item-chip"
                                      onClick={() => handleRestoreItem(idx)}
                                    >
                                      <RotateCcw size={11} /> Restore
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Stepper if customizable, or fixed tag if locked */}
                            {modalBasket.allow_customization ? (
                              <div className="custom-stepper-control">
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  onClick={() => handleDecreaseItem(idx)}
                                  title={multiplier === 1 ? 'Remove item (gives replacement option)' : 'Decrease item'}
                                >
                                  <Minus size={12} />
                                </button>
                                <span className={`stepper-count ${multiplier === 0 ? 'zero' : ''}`}>
                                  {multiplier === 0 ? '0x (Off)' : `${multiplier}x`}
                                </span>
                                <button
                                  type="button"
                                  className="stepper-btn"
                                  onClick={() => handleIncreaseItem(idx)}
                                  title="Increase item"
                                >
                                  <Plus size={12} />
                                </button>
                              </div>
                            ) : (
                              <div className="fixed-item-badge">
                                <span>Included</span>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="no-items-text">No items listed in this basket.</p>
                    )}
                  </div>

                  {modalBasket.allow_customization && (
                    <div className="add-more-produce-bar">
                      <button
                        type="button"
                        className="btn-add-custom-item"
                        onClick={() => {
                          setSearchTargetIndex(null);
                          setSearchModalOpen(true);
                        }}
                      >
                        <Plus size={15} />
                        <span>Search & Add Another Product</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Modal Footer / Checkout Action */}
                <div className="modal-checkout-footer">
                  <div className="modal-price-box">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="modal-price-label">
                        {dynamicPricing.isCustomized ? 'Customized Basket Price' : 'Package Deal Price'}
                      </span>
                      {dynamicPricing.isCustomized && (
                        <span className={`modal-diff-badge ${dynamicPricing.priceDiff > 0 ? 'diff-up' : dynamicPricing.priceDiff < 0 ? 'diff-down' : 'diff-neutral'}`}>
                          {dynamicPricing.priceDiff > 0 ? `+₹${dynamicPricing.priceDiff}` : dynamicPricing.priceDiff < 0 ? `-₹${Math.abs(dynamicPricing.priceDiff)}` : 'Same Price'}
                        </span>
                      )}
                    </div>
                    <div className="modal-price-figures">
                      <span className="modal-selling-price">₹{dynamicPricing.currentPrice}</span>
                      {dynamicPricing.currentMrp > dynamicPricing.currentPrice && (
                        <span className="modal-mrp-price">₹{dynamicPricing.currentMrp}</span>
                      )}
                    </div>
                    {dynamicPricing.currentMrp > dynamicPricing.currentPrice && (
                      <span className="modal-savings-pill">
                        Save ₹{dynamicPricing.currentMrp - dynamicPricing.currentPrice} ({Math.round(((dynamicPricing.currentMrp - dynamicPricing.currentPrice) / dynamicPricing.currentMrp) * 100)}% OFF)
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    className="modal-order-btn"
                    onClick={() => handleOrderCustomizedBasket(modalBasket)}
                  >
                    <span>Order Basket Now</span>
                    <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}


      {/* Product Search & Select Modal */}
      {searchModalOpen && (
        <div className="product-search-modal-backdrop" onClick={() => setSearchModalOpen(false)}>
          <div className="product-search-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="product-search-header">
              <div>
                <span className="search-modal-kicker">
                  {searchTargetIndex !== null && customItems[searchTargetIndex]
                    ? `Replacing: ${customItems[searchTargetIndex].name}`
                    : 'Add Extra Farm Produce'}
                </span>
                <h3 className="search-modal-title">Search & Add Product</h3>
              </div>
              <button
                type="button"
                className="search-modal-close"
                onClick={() => setSearchModalOpen(false)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="search-input-wrapper">
              <Search size={18} className="search-input-icon" />
              <input
                type="text"
                placeholder="Search fruits, vegetables, dry fruits by name..."
                value={productSearchQuery}
                onChange={(e) => setProductSearchQuery(e.target.value)}
                autoFocus
                className="product-search-input"
              />
              {productSearchQuery && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setProductSearchQuery('')}
                >
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="search-results-container">
              {filteredStoreProducts.length > 0 ? (
                <div className="search-products-grid">
                  {filteredStoreProducts.map((prod) => (
                    <div key={prod.id} className="search-prod-card">
                      <img
                        src={prod.image || getProductImage(prod)}
                        alt={prod.name}
                        className="search-prod-img"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=140&auto=format&fit=crop&q=80';
                        }}
                      />
                      <div className="search-prod-info">
                        <span className="search-prod-name">{prod.name}</span>
                        <span className="search-prod-meta">
                          {prod.quantity} {prod.unit}
                          {prod.categoryName ? ` • ${prod.categoryName}` : ''}
                        </span>
                        <span className="search-prod-price">₹{prod.price}</span>
                      </div>
                      <button
                        type="button"
                        className="search-prod-add-btn"
                        onClick={() => handleSelectReplacementProduct(prod)}
                      >
                        <Plus size={14} /> Add
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="search-no-results">
                  <p>No products found matching "{productSearchQuery}"</p>
                  <span>Try searching for generic terms like apple, banana, tomato, etc.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export default MyBasketSection;
