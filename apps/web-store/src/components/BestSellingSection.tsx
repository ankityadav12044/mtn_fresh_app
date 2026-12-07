import React, { useState, useRef, useEffect } from 'react';
import type { BestSellingCard, SectionHeaderInfo, Product } from '../types';
import { ProductCard } from './ProductCard';
import { ArrowRight, Flame, ChevronLeft, ChevronRight } from 'lucide-react';
import './BestSellingSection.css';

interface BestSellingSectionProps {
  headerInfo?: SectionHeaderInfo;
  cards: BestSellingCard[];
  onSelectCard: (card: BestSellingCard) => void;
  onQuickView: (product: Product) => void;
}

// 6 colorful backgrounds and accents matching the mobile app
const CARD_PALETTES = [
  { bg: '#E8F5E9', accent: '#2E7D32', pillBg: '#C8E6C9', pillText: '#1B5E20' }, // Green
  { bg: '#E3F2FD', accent: '#1565C0', pillBg: '#BBDEFB', pillText: '#0D47A1' }, // Blue
  { bg: '#FFF3E0', accent: '#E65100', pillBg: '#FFE0B2', pillText: '#E65100' }, // Orange
  { bg: '#FCE4EC', accent: '#C62828', pillBg: '#F8BBD0', pillText: '#880E4F' }, // Pink
  { bg: '#F3E5F5', accent: '#6A1B9A', pillBg: '#E1BEE7', pillText: '#4A148C' }, // Purple
  { bg: '#E0F7FA', accent: '#00695C', pillBg: '#B2EBF2', pillText: '#004D40' }, // Teal
];

export const BestSellingSection: React.FC<BestSellingSectionProps> = ({
  headerInfo,
  cards,
  onSelectCard,
  onQuickView,
}) => {
  const activeCards = cards.filter((c) => c.products && c.products.length > 0);
  const [selectedTab, setSelectedTab] = useState<string>('all');
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Products to display based on active tab
  const displayedProducts = React.useMemo(() => {
    if (selectedTab === 'all') {
      const all: Product[] = [];
      const seen = new Set<string>();
      activeCards.forEach((c) => {
        c.products.forEach((p) => {
          if (!seen.has(p.id)) {
            seen.add(p.id);
            all.push(p);
          }
        });
      });
      return all;
    }
    const targetCard = activeCards.find((c) => c.flag === selectedTab);
    return targetCard ? targetCard.products : [];
  }, [activeCards, selectedTab]);

  const checkScroll = () => {
    if (!trackRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = trackRef.current;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 8);
  };

  useEffect(() => {
    checkScroll();
    const el = trackRef.current;
    if (!el) return;

    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    const timer = setTimeout(checkScroll, 150);

    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      clearTimeout(timer);
    };
  }, [displayedProducts]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const containerWidth = trackRef.current.clientWidth;
    const scrollAmount = Math.max(320, containerWidth * 0.65);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (activeCards.length === 0) return null;

  const sectionTitle = headerInfo?.title || 'Best Selling Items';
  const sectionSubtitle = headerInfo?.subtitle || 'Most loved essentials & daily customer favorites';
  const currentCard = activeCards.find((c) => c.flag === selectedTab);

  return (
    <section className="bestselling-section-container">
      {/* Section Header */}
      <div className="shelf-header-row">
        <div className="shelf-title-wrap">
          <div className="shelf-icon-badge bestselling-icon-badge">
            <Flame size={22} />
          </div>
          <div>
            <div className="shelf-title-line">
              <h3 className="shelf-title">{sectionTitle}</h3>
              <span className="shelf-count-tag bestselling-count-tag">
                {displayedProducts.length} Items
              </span>
            </div>
            {sectionSubtitle ? <p className="shelf-subtitle">{sectionSubtitle}</p> : null}
          </div>
        </div>

        {/* Carousel Arrows + See All Action */}
        <div className="shelf-header-actions">
          <div className="shelf-carousel-arrows">
            <button
              type="button"
              className={`shelf-nav-btn ${!canScrollLeft ? 'disabled' : ''}`}
              onClick={() => handleScroll('left')}
              disabled={!canScrollLeft}
              aria-label="Scroll left"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className={`shelf-nav-btn ${!canScrollRight ? 'disabled' : ''}`}
              onClick={() => handleScroll('right')}
              disabled={!canScrollRight}
              aria-label="Scroll right"
            >
              <ChevronRight size={18} />
            </button>
          </div>

          <button
            type="button"
            className="btn-view-all-shelf"
            onClick={() => {
              if (currentCard) {
                onSelectCard(currentCard);
              } else if (activeCards.length > 0) {
                onSelectCard(activeCards[0]);
              }
            }}
          >
            <span>See All ({displayedProducts.length})</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Interactive Best Seller Filter Tabs */}
      <div className="bestselling-tabs-row">
        <button
          type="button"
          className={`bestselling-tab-pill ${selectedTab === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedTab('all')}
        >
          <span>🔥 All Best Sellers</span>
        </button>
        {activeCards.map((c) => (
          <button
            key={c.flag}
            type="button"
            className={`bestselling-tab-pill ${selectedTab === c.flag ? 'active' : ''}`}
            onClick={() => setSelectedTab(c.flag)}
          >
            <span>{c.title}</span>
            <span className="bestselling-tab-count">{c.totalCount}</span>
          </button>
        ))}
      </div>

      {/* Interactive Products Carousel */}
      <div className="shelf-carousel-viewport">
        <div className="shelf-carousel-track" ref={trackRef}>
          {displayedProducts.map((product) => (
            <div key={product.id} className="shelf-product-slide">
              <ProductCard product={product} onQuickView={onQuickView} />
            </div>
          ))}
        </div>
      </div>

      {/* 6 Visual Colorful Category Cards below */}
      <div className="bestselling-cards-grid">
        {activeCards.map((card, idx) => {
          const palette = CARD_PALETTES[idx % CARD_PALETTES.length];
          const displayProducts = card.products.slice(0, 4);
          const moreCount = card.totalCount - 4;

          return (
            <div
              key={card.flag || idx}
              className="bestselling-card"
              style={{ backgroundColor: palette.bg }}
              onClick={() => {
                onSelectCard(card);
              }}
              role="button"
              tabIndex={0}
            >
              {/* Adaptive Product Thumbnails Layout */}
              {displayProducts.length === 1 ? (
                <div className="bestselling-single-thumb-wrap">
                  <div className="bestselling-mini-thumb is-single">
                    <img
                      src={displayProducts[0].image}
                      alt={displayProducts[0].name}
                      loading="lazy"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&auto=format&fit=crop&q=80';
                      }}
                    />
                  </div>
                </div>
              ) : displayProducts.length === 2 ? (
                <div className="bestselling-card-thumb-grid is-two">
                  {displayProducts.slice(0, 2).map((prod, slotIdx) => (
                    <div key={slotIdx} className="bestselling-mini-thumb">
                      <img
                        src={prod.image}
                        alt={prod.name}
                        loading="lazy"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&auto=format&fit=crop&q=80';
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bestselling-card-thumb-grid">
                  {[0, 1, 2, 3].map((slotIdx) => {
                    const prod = displayProducts[slotIdx] || displayProducts[slotIdx % displayProducts.length];
                    return (
                      <div key={slotIdx} className="bestselling-mini-thumb">
                        <img
                          src={prod.image}
                          alt={prod.name}
                          loading="lazy"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=200&auto=format&fit=crop&q=80';
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              )}

              {/* +N More Badge Slot */}
              <div className="bestselling-badge-row">
                {moreCount > 0 && (
                  <span
                    className="bestselling-more-pill"
                    style={{ backgroundColor: palette.pillBg, color: palette.pillText }}
                  >
                    +{moreCount} more
                  </span>
                )}
              </div>

              {/* Dynamic Card Title from Admin Dashboard */}
              <div className="bestselling-card-bottom">
                <span className="bestselling-card-title" title={card.title}>
                  {card.title}
                </span>
                <span className="bestselling-card-arrow" style={{ color: palette.accent }}>
                  <ArrowRight size={14} />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
