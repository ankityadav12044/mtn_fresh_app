import React, { useState, useEffect, useMemo, useRef } from "react";
import type { Product, FlashSaleSettings } from "../types";
import { fetchFlashSaleSettings, getFullImageUrl } from "../api/api";
import { Clock, ArrowRight, Sparkles } from "lucide-react";
import "./MobileFlashSale.css";

interface MobileFlashSaleProps {
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  onExploreDeals?: () => void;
}

export const MobileFlashSale: React.FC<MobileFlashSaleProps> = ({
  onSelectProduct,
  onExploreDeals,
}) => {
  // 1. Dynamic Admin Settings state (supports LocalStorage fallback + API sync)
  const [settings, setSettings] = useState<FlashSaleSettings | null>(() => {
    try {
      const cached = localStorage.getItem("mtn_flash_sale_settings");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let isMounted = true;

    // Load from backend API
    fetchFlashSaleSettings().then((data) => {
      if (isMounted && data) {
        setSettings(data);
        try {
          localStorage.setItem("mtn_flash_sale_settings", JSON.stringify(data));
        } catch {}
      }
    });

    // Listen for cross-tab updates when admin clicks Save in dashboard
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "mtn_flash_sale_settings" && e.newValue) {
        try {
          setSettings(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("storage", handleStorageChange);

    return () => {
      isMounted = false;
      window.removeEventListener("storage", handleStorageChange);
    };
  }, []);

  // 2. ONLY display products explicitly configured by Admin in Flash Sale settings
  const saleItems: Product[] = useMemo(() => {
    if (
      settings?.deal_items &&
      Array.isArray(settings.deal_items) &&
      settings.deal_items.length > 0
    ) {
      return settings.deal_items.map((it, idx) => {
        const itemPrice = Number(it.price) || 0;
        const itemMrp = Number(it.mrp) || Math.round(itemPrice * 1.35);
        const itemDiscount =
          it.discountPercentage ||
          (itemMrp > itemPrice
            ? Math.round(((itemMrp - itemPrice) / itemMrp) * 100)
            : 35);
        const itemImage = it.image
          ? getFullImageUrl(it.image)
          : "https://images.unsplash.com/photo-1553279768-865429fa0078?w=260&auto=format&fit=crop&q=80";
        return {
          id: it.id || `custom-deal-${idx}`,
          name: it.name,
          price: itemPrice,
          mrp: itemMrp,
          discountPercentage: itemDiscount,
          image: itemImage,
          images: [itemImage],
          unit: it.unit || "1 unit",
          quantity: "1",
          categoryId: "1",
          inStock: true,
          variants: [],
        };
      });
    }

    // Strict Mode: Do NOT display arbitrary store catalog products if admin didn't add any deals
    return [];
  }, [settings?.deal_items]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [animatingPair, setAnimatingPair] = useState<{
    prev: number;
    next: number;
  } | null>(null);
  const animTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // 3. Continuous Vertical Waterfall Reel Animation (Every 3.6s: Top-In -> Center Hold -> Bottom-Out)
  useEffect(() => {
    if (!saleItems || saleItems.length <= 1) return;

    const interval = setInterval(() => {
      const nextIdx = (currentIndex + 1) % saleItems.length;
      setAnimatingPair({ prev: currentIndex, next: nextIdx });

      // After transition duration (520ms), finalize to next item
      animTimeoutRef.current = setTimeout(() => {
        setCurrentIndex(nextIdx);
        setAnimatingPair(null);
      }, 520);
    }, 3600);

    return () => {
      clearInterval(interval);
      if (animTimeoutRef.current) clearTimeout(animTimeoutRef.current);
    };
  }, [currentIndex, saleItems]);

  // 4. Configurable Countdown Timer (Counts down to admin set time or midnight)
  const [timeLeft, setTimeLeft] = useState({
    hours: "02",
    minutes: "45",
    seconds: "18",
  });
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const updateCountdown = () => {
      const now = new Date();
      let targetTime = new Date();

      if (settings?.timer_end_time) {
        const parsedTarget = new Date(settings.timer_end_time);
        if (!isNaN(parsedTarget.getTime())) {
          if (parsedTarget.getTime() <= now.getTime()) {
            setIsExpired(true);
            setTimeLeft({ hours: "00", minutes: "00", seconds: "00" });
            return;
          }
          targetTime = parsedTarget;
        } else {
          // Midnight fallback if custom time passed
          targetTime.setHours(23, 59, 59, 999);
        }
      } else {
        // Default midnight
        targetTime.setHours(23, 59, 59, 999);
      }

      const diff = targetTime.getTime() - now.getTime();
      if (diff <= 0) {
        setIsExpired(true);
        setTimeLeft({ hours: "00", minutes: "00", seconds: "00" });
        return;
      }

      setIsExpired(false);
      const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const m = Math.floor((diff / (1000 * 60)) % 60);
      const s = Math.floor((diff / 1000) % 60);

      setTimeLeft({
        hours: String(h).padStart(2, "0"),
        minutes: String(m).padStart(2, "0"),
        seconds: String(s).padStart(2, "0"),
      });
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [settings?.timer_end_time]);

  // Check if disabled by Admin
  if (
    settings &&
    (settings.is_enabled === 0 || settings.is_enabled === false)
  ) {
    return null;
  }

  // If there are no flash sale items configured by admin, DO NOT display banner
  if (!saleItems || saleItems.length === 0) {
    return null;
  }

  // Auto-hide when countdown timer is enabled and time has expired
  const showTimer =
    settings?.timer_enabled !== 0 && settings?.timer_enabled !== false;
  if (showTimer && isExpired) {
    return null;
  }

  const activeProduct = saleItems[currentIndex] || saleItems[0];
  if (!activeProduct) {
    return null;
  }

  const calculatedMrp =
    activeProduct.mrp && activeProduct.mrp > activeProduct.price
      ? activeProduct.mrp
      : Math.round(activeProduct.price * 1.35);

  const discountVal =
    activeProduct.discountPercentage ||
    Math.round(((calculatedMrp - activeProduct.price) / calculatedMrp) * 100);

  const handleClick = () => {
    if (activeProduct && onSelectProduct) {
      onSelectProduct(activeProduct);
    } else if (onExploreDeals) {
      onExploreDeals();
    }
  };

  // Dynamic CSS variables from Admin settings or MTN Fresh brand colors (#065F46)
  const customStyles: React.CSSProperties = {
    "--card-bg-start": settings?.bg_color_start || "#065F46",
    "--card-bg-end": settings?.bg_color_end || "#047857",
    "--badge-bg": settings?.badge_bg_color || "#EF4444",
    "--badge-color": settings?.badge_text_color || "#FFFFFF",
    "--title-color": settings?.title_color || "#FFFFFF",
    "--mrp-bg": settings?.mrp_bg_color || "#1E293B",
    "--mrp-color": settings?.mrp_text_color || "#E2E8F0",
    "--price-bg": settings?.price_bg_color || "#FBBF24",
    "--price-color": settings?.price_text_color || "#1E293B",
  } as React.CSSProperties;

  const badgeTitle = settings?.badge_text || "TOP DEALS";

  return (
    <div className="mobile-flash-sale-wrapper">
      <div
        className="mobile-flash-sale-card"
        style={customStyles}
        onClick={handleClick}
        role="button"
        tabIndex={0}
      >
        {/* Ambient Glow Effects */}
        <div className="flash-ambient-glow glow-1"></div>
        <div className="flash-ambient-glow glow-2"></div>

        {/* LEFT SECTION: Header Badge, Screenshot-1 Price Badges, Title, Timer & CTA */}
        <div className="flash-sale-left">
          {/* Top Row: Dynamic Badge + Live Countdown */}
          <div className="flash-sale-header-row">
            <span className="flash-sale-badge">
              <Sparkles size={11} className="badge-sparkle-icon" />
              <span>{badgeTitle}</span>
            </span>

            {showTimer && (
              <div className="flash-sale-timer-wrap">
                <Clock size={12} />
                <span>
                  {timeLeft.hours}h : {timeLeft.minutes}m : {timeLeft.seconds}s
                </span>
              </div>
            )}
          </div>

          {/* Screenshot-1 Style Signature Price Showcase: Dark MRP Pill + Bold Yellow Price Box */}
          <div className="flash-sale-pricing-badges-row">
            {/* 1. Strikethrough MRP Pill (Screenshot 1 dark pill style) */}
            <div className="flash-sale-mrp-pill" title="Original MRP">
              <span className="mrp-strikethrough">₹{calculatedMrp}</span>
            </div>

            {/* 2. Prominent Selling Price Box (Screenshot 1 yellow rounded box style) */}
            <div className="flash-sale-price-box" title="Deal Price">
              <span className="price-currency">₹</span>
              <span className="price-val">{activeProduct.price}</span>
            </div>

            {/* 3. Discount Percentage Chip */}
            <div className="flash-sale-discount-tag">{discountVal}% OFF</div>
          </div>

          {/* Dynamic Product Title (Synced with image animation) */}
          <div className="flash-sale-title-wrap">
            <h4
              key={activeProduct.id || currentIndex}
              className="flash-sale-prod-name text-anim"
            >
              {activeProduct.name || "Special Farm Fresh Deal"}
            </h4>
          </div>

          {/* Bottom Action Row: Unit + Claim CTA */}
          <div className="flash-sale-bottom-row">
            {activeProduct.unit && (
              <span className="flash-sale-unit-tag">{activeProduct.unit}</span>
            )}
            <div className="flash-sale-cta">
              <span>Claim Deal</span>
              <ArrowRight size={12} strokeWidth={2.8} />
            </div>
          </div>
        </div>

        {/* RIGHT SECTION: Vertical Portrait Window with Top-to-Bottom Waterfall Animation */}
        <div className="flash-sale-right">
          <div className="flash-sale-img-discount-badge">
            {discountVal}% OFF
          </div>

          <div className="reel-stage">
            {animatingPair ? (
              <>
                {/* 1. Previous Item Sliding Out to BOTTOM */}
                <div
                  key={`exit-${animatingPair.prev}`}
                  className="reel-item reel-exit"
                >
                  <img
                    src={saleItems[animatingPair.prev]?.image}
                    alt={saleItems[animatingPair.prev]?.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=260&auto=format&fit=crop&q=80";
                    }}
                  />
                </div>

                {/* 2. Next Item Dropping In from TOP */}
                <div
                  key={`enter-${animatingPair.next}`}
                  className="reel-item reel-enter"
                >
                  <img
                    src={saleItems[animatingPair.next]?.image}
                    alt={saleItems[animatingPair.next]?.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=260&auto=format&fit=crop&q=80";
                    }}
                  />
                </div>
              </>
            ) : (
              /* 3. Resting Active Item in Center */
              <div
                key={`active-${currentIndex}`}
                className="reel-item reel-active"
              >
                <img
                  src={activeProduct.image}
                  alt={activeProduct.name}
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=260&auto=format&fit=crop&q=80";
                  }}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
