import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { Product, ProductVariant, Category, SubCategory, BestSellingCard } from '../types';
import { useCart } from '../context/CartContext';
import { fetchProductVariants, fetchDeliverySlotSettings, getCachedDeliveryTime } from '../api/api';
import {
  ArrowLeft,
  Sparkles,
  Plus,
  Minus,
  CheckCircle2,
  Share2,
  ChevronRight,
  ChevronLeft,
  Info,
  Clock,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import './ProductDetailPage.css';

interface ProductDetailPageProps {
  product: Product;
  allProducts: Product[];
  categories: Category[];
  subCategories: SubCategory[];
  bestSellingCards?: BestSellingCard[];
  onBack: () => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory?: (categoryId: string) => void;
  onNavigateToBasket?: () => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  product,
  allProducts,
  categories,
  subCategories,
  bestSellingCards,
  onBack,
  onSelectProduct,
  onSelectCategory,
}) => {
  const { cart, addToCart, updateQuantity } = useCart();

  // Active Image & Gallery State
  const [activeImage, setActiveImage] = useState<string>(product.image);
  const [variants, setVariants] = useState<ProductVariant[]>(product.variants || []);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'description' | 'highlights'>('description');

  // Zoom magnifier state
  const [isZooming, setIsZooming] = useState<boolean>(false);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // Horizontal carousel refs
  const thumbnailsRef = useRef<HTMLDivElement>(null);
  const similarCarouselRef = useRef<HTMLDivElement>(null);

  // Dynamic Delivery Time (synced directly with admin dashboard delivery slot settings)
  const [deliveryTimeText, setDeliveryTimeText] = useState<string>(() => {
    return product.deliveryTime || getCachedDeliveryTime() || '10 - 15 Mins';
  });

  // Scroll to top on mount or product change + load fresh settings
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setActiveImage(product.image);
    setSelectedVariant(null);

    let isMounted = true;

    // Fetch real variants from database if available
    fetchProductVariants(product.id).then((vars) => {
      if (isMounted && vars && vars.length > 0) {
        setVariants(vars);
        setSelectedVariant(vars[0]);
      } else if (isMounted) {
        setVariants(product.variants || []);
      }
    });

    // Always fetch latest delivery time setting set by admin in dashboard
    fetchDeliverySlotSettings(true).then((settings) => {
      if (isMounted && settings?.quick_delivery_time_text) {
        setDeliveryTimeText(settings.quick_delivery_time_text);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [product.id]);

  // Gallery images (create multi-angle presentation if only 1 image)
  const galleryImages: string[] = useMemo(() => {
    if (product.images && product.images.length > 1) {
      return product.images;
    }
    return [product.image];
  }, [product]);

  // Derived category & subcategory info
  const category = categories.find((c) => String(c.id) === String(product.categoryId));
  const subCategory = subCategories.find((s) => String(s.id) === String(product.subCategoryId));

  // Determine active price, MRP, and pack size based on selected variant
  const currentPrice = selectedVariant ? selectedVariant.price : product.price;
  const currentMrp = selectedVariant ? selectedVariant.mrp : product.mrp;
  const currentQuantity = selectedVariant ? selectedVariant.quantity : product.quantity;
  const currentUnit = selectedVariant ? selectedVariant.unit : product.unit;

  const discountPercentage =
    currentMrp > currentPrice && currentMrp > 0
      ? Math.round(((currentMrp - currentPrice) / currentMrp) * 100)
      : product.discountPercentage || 0;

  // Cart item matching
  const cartItem = cart.find((item) => item.product.id === product.id);
  const quantityInCart = cartItem ? cartItem.quantity : 0;

  // Dynamic Superfast Delivery Header (e.g. "Superfast 10 - 15 Mins Delivery")
  const deliveryHeading = useMemo(() => {
    const raw = (deliveryTimeText || product.deliveryTime || '10 - 15 Mins').trim();
    if (!raw) return 'Superfast 10 - 15 Mins Delivery';

    // If admin already entered the complete phrase
    if (/^superfast\s+/i.test(raw) && /\s+delivery$/i.test(raw)) {
      return raw;
    }

    // Clean partial prefix/suffix
    let time = raw
      .replace(/^superfast\s*/i, '')
      .replace(/^instant\s*/i, '')
      .replace(/^quick\s*/i, '')
      .replace(/\s*delivery$/i, '')
      .trim();

    // If admin entered plain digits like "15" or "10-15"
    if (/^\d+(\s*-\s*\d+)?$/.test(time)) {
      time = `${time} Mins`;
    }

    return `Superfast ${time} Delivery`;
  }, [deliveryTimeText, product.deliveryTime]);

  // Helper to parse dashboard JSON strings safely
  const parseDashboardItems = (
    rawVal: any,
    titleKey: 'htitle' | 'ititle',
    descKey: 'hdescription' | 'idescription',
    defaultTitle: string
  ): { title: string; description: string }[] => {
    if (!rawVal) return [];

    let str = String(rawVal).trim();
    if (!str) return [];

    // Strip multiple layers of quotes / JSON encoding if present
    for (let i = 0; i < 3; i++) {
      const trimmed = str.trim();
      if (
        trimmed === '[]' ||
        trimmed === '""' ||
        trimmed === "''" ||
        trimmed === 'null' ||
        trimmed === 'undefined' ||
        trimmed === '{}'
      ) {
        return [];
      }

      if (
        (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
        (trimmed.startsWith("'") && trimmed.endsWith("'"))
      ) {
        try {
          const unwrapped = JSON.parse(trimmed);
          if (typeof unwrapped === 'string') {
            str = unwrapped;
            continue;
          } else if (Array.isArray(unwrapped)) {
            return unwrapped
              .map((item: any) => {
                if (typeof item === 'object' && item !== null) {
                  const t = (item[titleKey] || item.title || item.name || '').toString().trim();
                  const d = (item[descKey] || item.description || item.desc || item.value || '').toString().trim();
                  if (t || d) return { title: t || defaultTitle, description: d };
                } else if (typeof item === 'string') {
                  const clean = item.trim();
                  if (clean && clean !== '[]' && clean !== '{}') {
                    return { title: defaultTitle, description: clean };
                  }
                }
                return null;
              })
              .filter(Boolean) as { title: string; description: string }[];
          }
        } catch {
          str = trimmed.slice(1, -1);
        }
      } else {
        break;
      }
    }

    const finalTrimmed = str.trim();
    if (
      !finalTrimmed ||
      finalTrimmed === '[]' ||
      finalTrimmed === '""' ||
      finalTrimmed === "''" ||
      finalTrimmed === 'null' ||
      finalTrimmed === 'undefined' ||
      finalTrimmed === '{}'
    ) {
      return [];
    }

    // Try parsing as array
    if (finalTrimmed.startsWith('[') && finalTrimmed.endsWith(']')) {
      try {
        const arr = JSON.parse(finalTrimmed);
        if (Array.isArray(arr) && arr.length > 0) {
          return arr
            .map((item: any) => {
              if (typeof item === 'object' && item !== null) {
                const t = (item[titleKey] || item.title || item.name || '').toString().trim();
                const d = (item[descKey] || item.description || item.desc || item.value || '').toString().trim();
                if (t || d) return { title: t || defaultTitle, description: d };
              } else if (typeof item === 'string') {
                const clean = item.trim();
                if (clean && clean !== '[]' && clean !== '{}') {
                  return { title: defaultTitle, description: clean };
                }
              }
              return null;
            })
            .filter(Boolean) as { title: string; description: string }[];
        }
      } catch {}
      return [];
    }

    // If it is a real string (not JSON brackets)
    if (!finalTrimmed.startsWith('{') && !finalTrimmed.startsWith('[')) {
      return [{ title: defaultTitle, description: finalTrimmed }];
    }

    return [];
  };

  // Parse Dashboard Highlights JSON or Fallback
  const parsedDashboardHighlights = useMemo<{ title: string; description: string }[]>(() => {
    return parseDashboardItems(product.highlights, 'htitle', 'hdescription', 'Highlight');
  }, [product.highlights]);

  // Parse Dashboard Information / Details JSON or Fallback
  const parsedDashboardInfo = useMemo<{ title: string; description: string }[]>(() => {
    return parseDashboardItems(product.description, 'ititle', 'idescription', 'Detail');
  }, [product.description]);

  // Handle image mouse move for magnifier zoom
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setZoomPos({ x, y });
  };

  // Handle share click
  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  // Handle Add to cart with current variant
  const handleAdd = () => {
    const productToAdd: Product = {
      ...product,
      price: currentPrice,
      mrp: currentMrp,
      quantity: currentQuantity,
      unit: currentUnit,
      selectedVariant: selectedVariant || undefined,
    };
    addToCart(productToAdd);
  };

  // Thumbnail scrolling
  const scrollThumbnails = (direction: 'left' | 'right') => {
    if (thumbnailsRef.current) {
      const scrollAmount = direction === 'left' ? -120 : 120;
      thumbnailsRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Best Selling Items products carousel
  const bestSellingProducts = useMemo(() => {
    if (bestSellingCards && bestSellingCards.length > 0) {
      const all: Product[] = [];
      const seen = new Set<string>();
      bestSellingCards.forEach((c) => {
        (c.products || []).forEach((p) => {
          if (p.id !== product.id && !seen.has(p.id)) {
            seen.add(p.id);
            all.push(p);
          }
        });
      });
      if (all.length > 0) {
        return all;
      }
    }
    return allProducts.filter((p) => p.id !== product.id).slice(0, 16);
  }, [bestSellingCards, allProducts, product.id]);

  // Carousel scroll controls
  const scrollSimilar = (direction: 'left' | 'right') => {
    if (similarCarouselRef.current) {
      const scrollAmount = direction === 'left' ? -300 : 300;
      similarCarouselRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  // Informational Tabs (1. Description, 2. Key Highlights)
  const renderTabsContainer = () => (
    <div className="pdp-tabs-container">
      <div className="pdp-tab-headers">
        <button
          className={`pdp-tab-btn ${activeTab === 'description' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('description')}
        >
          <Info size={15} />
          <span>Description</span>
        </button>
        <button
          className={`pdp-tab-btn ${activeTab === 'highlights' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('highlights')}
        >
          <Sparkles size={15} />
          <span>Key Highlights</span>
        </button>
      </div>

      <div className="pdp-tab-content">
        {activeTab === 'description' && (
          <div className="pdp-tab-pane description-pane">
            {parsedDashboardInfo.length > 0 ? (
              <div className="pdp-dashboard-info-list">
                {parsedDashboardInfo.map((info, i) => (
                  <div key={i} className="pdp-info-row">
                    <strong>{info.title}:</strong> <span>{info.description}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="pdp-description-text">
                Carefully sourced from verified quality suppliers and handled under strict hygiene standards. Packaged to seal in authentic freshness, rich natural flavors, and wholesome nutritional value.
              </p>
            )}
          </div>
        )}

        {activeTab === 'highlights' && (
          <div className="pdp-tab-pane highlights-pane">
            <ul className="pdp-highlights-list">
              {parsedDashboardHighlights.length > 0 ? (
                parsedDashboardHighlights.map((hl, i) => (
                  <li key={i}>
                    <CheckCircle2 size={16} className="hl-check" />
                    <div>
                      <strong>{hl.title}:</strong> {hl.description}
                    </div>
                  </li>
                ))
              ) : (
                (() => {
                  const catLower = (category?.name || '').toLowerCase();
                  const nameLower = (product.name || '').toLowerCase();
                  const isDry =
                    catLower.includes('dry') ||
                    catLower.includes('nut') ||
                    catLower.includes('snack') ||
                    nameLower.includes('kaju') ||
                    nameLower.includes('badam') ||
                    nameLower.includes('almond') ||
                    nameLower.includes('cashew') ||
                    nameLower.includes('walnut') ||
                    nameLower.includes('raisin');

                  if (isDry) {
                    return (
                      <>
                        <li>
                          <CheckCircle2 size={16} className="hl-check" />
                          <div>
                            <strong>Premium Quality Grade:</strong> Selected from finest batches for authentic taste and rich texture.
                          </div>
                        </li>
                        <li>
                          <CheckCircle2 size={16} className="hl-check" />
                          <div>
                            <strong>Hygienically Packed:</strong> Sealed in food-grade packaging to protect natural freshness and crunch.
                          </div>
                        </li>
                        <li>
                          <CheckCircle2 size={16} className="hl-check" />
                          <div>
                            <strong>Wholesome Nutrition:</strong> Rich in natural energy, healthy fats, and dietary essentials.
                          </div>
                        </li>
                      </>
                    );
                  }

                  return (
                    <>
                      <li>
                        <CheckCircle2 size={16} className="hl-check" />
                        <div>
                          <strong>Authentic Fresh Sourcing:</strong> Sourced directly from trusted growers to preserve peak freshness.
                        </div>
                      </li>
                      <li>
                        <CheckCircle2 size={16} className="hl-check" />
                        <div>
                          <strong>Hygienically Graded:</strong> Thoroughly inspected to ensure clean, unadulterated quality.
                        </div>
                      </li>
                      <li>
                        <CheckCircle2 size={16} className="hl-check" />
                        <div>
                          <strong>Nutrient Retention:</strong> Preserves essential vitamins, natural dietary fibers, and minerals.
                        </div>
                      </li>
                    </>
                  );
                })()
              )}
            </ul>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="product-detail-page animate-fade-in">
      <div className="container pdp-container">
        {/* Top Minimal Back & Share Bar */}
        <div className="pdp-top-bar">
          <button className="btn-pdp-back" onClick={onBack} title="Back to previous page">
            <ArrowLeft size={16} />
            <span>Back</span>
          </button>
          <button className="btn-pdp-share" onClick={handleShare} title="Share product link">
            <Share2 size={15} />
            <span>{isCopied ? 'Link Copied!' : 'Share'}</span>
          </button>
        </div>

        {/* Main 2-Column Product Showcase */}
        <div className="pdp-main-grid">
          {/* Left Column: Clean Media Stage & Thumbnails Strip */}
          <div className="pdp-left-col">
            <div className="pdp-image-stage-wrap">
              {/* Main Image Stage */}
              <div
                className="pdp-img-stage"
                ref={imageContainerRef}
                onMouseEnter={() => setIsZooming(true)}
                onMouseLeave={() => setIsZooming(false)}
                onMouseMove={handleMouseMove}
              >
                <img
                  src={activeImage}
                  alt={product.name}
                  className="pdp-main-image"
                  style={{
                    transformOrigin: `${zoomPos.x}% ${zoomPos.y}%`,
                    transform: isZooming ? 'scale(1.6)' : 'scale(1)',
                  }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80';
                  }}
                />
              </div>

              {/* Thumbnails Gallery with Scroll Arrow */}
              {galleryImages.length > 1 && (
                <div className="pdp-gallery-strip-container">
                  <div className="pdp-gallery-strip" ref={thumbnailsRef}>
                    {galleryImages.map((img, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className={`pdp-gallery-thumb ${activeImage === img ? 'is-active' : ''}`}
                        onClick={() => setActiveImage(img)}
                      >
                        <img src={img} alt={`${product.name} view ${idx + 1}`} />
                      </button>
                    ))}
                  </div>
                  {galleryImages.length > 4 && (
                    <button
                      type="button"
                      className="pdp-gallery-next-btn"
                      onClick={() => scrollThumbnails('right')}
                      aria-label="Next images"
                    >
                      <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Informational Tabs (Shifted directly below Product Image as requested) */}
            {renderTabsContainer()}
          </div>

          {/* Right Column: Clean Blinkit-Style Typography & Buying Strip */}
          <div className="pdp-right-col">
            {/* Minimal Breadcrumb */}
            <div className="pdp-mini-breadcrumb">
              <button onClick={onBack} className="mini-breadcrumb-link">
                Home
              </button>
              {category && (
                <>
                  <span className="mini-breadcrumb-slash">/</span>
                  <button
                    onClick={() => onSelectCategory && onSelectCategory(category.id)}
                    className="mini-breadcrumb-link"
                  >
                    {category.name}
                  </button>
                </>
              )}
              {subCategory && (
                <>
                  <span className="mini-breadcrumb-slash">/</span>
                  <span className="mini-breadcrumb-text">{subCategory.name}</span>
                </>
              )}
              <span className="mini-breadcrumb-slash">/</span>
              <span className="mini-breadcrumb-current">{product.name}</span>
            </div>

            {/* Product Title Row */}
            <div className="pdp-title-row">
              <h1 className="pdp-title">{product.name}</h1>
            </div>

            {/* Unit Selection Strip (Blinkit Card Style) */}
            <div className="pdp-unit-selection-block">
              <span className="pdp-unit-heading">Select Unit</span>
              <div className="pdp-unit-cards-row">
                {variants.length > 0 ? (
                  variants.map((v) => {
                    const isSelected = selectedVariant?.vid === v.vid;
                    const vDiscount =
                      v.mrp > v.price && v.mrp > 0
                        ? Math.round(((v.mrp - v.price) / v.mrp) * 100)
                        : 0;

                    return (
                      <button
                        key={v.vid}
                        type="button"
                        className={`pdp-unit-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedVariant(v)}
                      >
                        {vDiscount > 0 && (
                          <span className="pdp-unit-card-badge">{vDiscount}% OFF</span>
                        )}
                        <span className="unit-card-size">
                          {v.quantity} {v.unit}
                        </span>
                        <div className="unit-card-price-line">
                          <span className="unit-card-price">₹{v.price.toFixed(0)}</span>
                          {v.mrp > v.price && (
                            <span className="unit-card-mrp">₹{v.mrp.toFixed(0)}</span>
                          )}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="pdp-unit-card is-selected single-unit">
                    {discountPercentage > 0 && (
                      <span className="pdp-unit-card-badge">{discountPercentage}% OFF</span>
                    )}
                    <span className="unit-card-size">
                      {currentQuantity} {currentUnit}
                    </span>
                    <div className="unit-card-price-line">
                      <span className="unit-card-price">₹{currentPrice.toFixed(0)}</span>
                      {currentMrp > currentPrice && (
                        <span className="unit-card-mrp">₹{currentMrp.toFixed(0)}</span>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Price & Add-to-Cart Row (Right beside each other) */}
            <div className="pdp-buy-strip">
              <div className="pdp-price-stack">
                <span className="pdp-weight-sub">
                  {currentQuantity} {currentUnit}
                </span>
                <div className="pdp-price-digits-row">
                  <span className="pdp-current-price">₹{currentPrice.toFixed(0)}</span>
                  {currentMrp > currentPrice && (
                    <span className="pdp-old-mrp">MRP ₹{currentMrp.toFixed(0)}</span>
                  )}
                  {discountPercentage > 0 && (
                    <span className="pdp-blue-discount-pill">
                      {discountPercentage}% OFF
                    </span>
                  )}
                  {quantityInCart === 0 ? (
                    <button className="btn-blinkit-add" onClick={handleAdd}>
                      Add to cart
                    </button>
                  ) : (
                    <div className="blinkit-stepper">
                      <button
                        onClick={() => updateQuantity(product.id, quantityInCart - 1)}
                        aria-label="Decrease quantity"
                      >
                        <Minus size={13} color="#FFFFFF" strokeWidth={3} />
                      </button>
                      <span className="stepper-val">{quantityInCart}</span>
                      <button
                        onClick={() => updateQuantity(product.id, quantityInCart + 1)}
                        aria-label="Increase quantity"
                      >
                        <Plus size={13} color="#FFFFFF" strokeWidth={3} />
                      </button>
                    </div>
                  )}
                </div>
                <span className="pdp-tax-caption">(Inclusive of all taxes)</span>
              </div>
            </div>

            {/* Quality & Service Guarantees (Universal without Brand Name) */}
            <div className="pdp-why-shop-block">
              <h3 className="why-shop-heading">Quality & Service Guarantees</h3>

              <div className="why-shop-list">
                <div className="why-shop-item">
                  <div className="why-shop-icon-box yellow">
                    <Clock size={20} />
                  </div>
                  <div className="why-shop-text">
                    <h4>{deliveryHeading}</h4>
                    <p>
                      Directly dispatched to your doorstep from your nearest local fulfillment dark store.
                    </p>
                  </div>
                </div>

                <div className="why-shop-item">
                  <div className="why-shop-icon-box green">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="why-shop-text">
                    <h4>100% Quality Inspected</h4>
                    <p>
                      Hygienically handled, fresh batches with verified best quality and freshness standards.
                    </p>
                  </div>
                </div>

                <div className="why-shop-item">
                  <div className="why-shop-icon-box golden">
                    <RotateCcw size={20} />
                  </div>
                  <div className="why-shop-text">
                    <h4>Hassle-Free Instant Replacement</h4>
                    <p>
                      Doorstep exchange or immediate refund guarantee if you are not completely satisfied.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Best Selling Items Carousel */}
        {bestSellingProducts.length > 0 && (
          <section className="pdp-similar-section">
            <div className="pdp-similar-header">
              <div>
                <h3 className="similar-title">Best Selling Items</h3>
                <p className="similar-subtitle">
                  Most loved essentials & daily customer favorites
                </p>
              </div>

              <div className="similar-nav-arrows">
                <button
                  className="arrow-btn"
                  onClick={() => scrollSimilar('left')}
                  title="Scroll left"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  className="arrow-btn"
                  onClick={() => scrollSimilar('right')}
                  title="Scroll right"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="similar-products-carousel" ref={similarCarouselRef}>
              {bestSellingProducts.map((simProd) => {
                const simCartItem = cart.find((i) => i.product.id === simProd.id);
                const simQty = simCartItem ? simCartItem.quantity : 0;

                return (
                  <div
                    key={simProd.id}
                    className="similar-product-card"
                    onClick={() => onSelectProduct(simProd)}
                  >
                    <div className="sim-img-wrap">
                      <img
                        src={simProd.image}
                        alt={simProd.name}
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80';
                        }}
                      />
                      {simProd.discountPercentage > 0 && (
                        <span className="sim-discount-badge">
                          {simProd.discountPercentage}% OFF
                        </span>
                      )}
                    </div>

                    <div className="sim-body">
                      <span className="sim-weight">
                        {simProd.quantity} {simProd.unit}
                      </span>
                      <h4 className="sim-name" title={simProd.name}>
                        {simProd.name}
                      </h4>

                      <div className="sim-footer">
                        <div className="sim-price-stack">
                          <span className="sim-price">₹{simProd.price.toFixed(0)}</span>
                          {simProd.mrp > simProd.price && (
                            <span className="sim-mrp">₹{simProd.mrp.toFixed(0)}</span>
                          )}
                        </div>

                        <div
                          className="sim-action"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {simQty === 0 ? (
                            <button
                              className="btn-sim-add"
                              onClick={(e) => {
                                e.stopPropagation();
                                addToCart(simProd);
                              }}
                            >
                              ADD
                            </button>
                          ) : (
                            <div className="sim-stepper">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(simProd.id, simQty - 1);
                                }}
                              >
                                <Minus size={11} color="#FFFFFF" strokeWidth={3.2} />
                              </button>
                              <span>{simQty}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(simProd.id, simQty + 1);
                                }}
                              >
                                <Plus size={11} color="#FFFFFF" strokeWidth={3.2} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Sticky Mobile Bottom Bar */}
        <div className="pdp-mobile-sticky-bar">
          <div className="mobile-bar-thumb">
            <img src={activeImage} alt={product.name} />
          </div>
          <div className="mobile-bar-info">
            <span className="mobile-bar-title">{product.name}</span>
            <div className="mobile-bar-price">
              <strong>₹{currentPrice.toFixed(0)}</strong>
              {currentMrp > currentPrice && <s>₹{currentMrp.toFixed(0)}</s>}
              <span className="mobile-pack">({currentQuantity} {currentUnit})</span>
            </div>
          </div>
          <div className="mobile-bar-action">
            {quantityInCart === 0 ? (
              <button className="btn-mobile-add" onClick={handleAdd}>
                ADD
              </button>
            ) : (
              <div className="mobile-stepper">
                <button onClick={() => updateQuantity(product.id, quantityInCart - 1)}>
                  <Minus size={13} color="#FFFFFF" strokeWidth={3.2} />
                </button>
                <span>{quantityInCart}</span>
                <button onClick={() => updateQuantity(product.id, quantityInCart + 1)}>
                  <Plus size={13} color="#FFFFFF" strokeWidth={3.2} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
