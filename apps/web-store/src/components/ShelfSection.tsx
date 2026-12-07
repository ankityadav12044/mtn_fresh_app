import React, { useRef, useState, useEffect } from 'react';
import type { Product } from '../types';
import { ProductCard } from './ProductCard';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import './ShelfSection.css';

interface ShelfSectionProps {
  id?: string;
  title: string;
  subtitle?: string;
  iconThumb?: string;
  icon?: React.ReactNode;
  badgeText?: string;
  products: Product[];
  onSeeAll?: () => void;
  seeAllText?: string;
  onQuickView: (product: Product) => void;
}

export const ShelfSection: React.FC<ShelfSectionProps> = ({
  id,
  title,
  subtitle,
  iconThumb,
  icon,
  badgeText,
  products,
  onSeeAll,
  seeAllText,
  onQuickView,
}) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Check scroll position to enable/disable arrow buttons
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

    // Initial check after images load
    const timer = setTimeout(checkScroll, 200);

    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
      clearTimeout(timer);
    };
  }, [products]);

  const handleScroll = (direction: 'left' | 'right') => {
    if (!trackRef.current) return;
    const containerWidth = trackRef.current.clientWidth;
    const scrollAmount = Math.max(320, containerWidth * 0.65);
    trackRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (!products || products.length === 0) return null;

  return (
    <section className="shelf-section-card" id={id}>
      {/* Shelf Header */}
      <div className="shelf-header-row">
        <div className="shelf-title-wrap">
          {iconThumb ? (
            <div className="shelf-category-thumb">
              <img
                src={iconThumb}
                alt={title}
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&auto=format&fit=crop&q=80';
                }}
              />
            </div>
          ) : icon ? (
            <div className="shelf-icon-badge">{icon}</div>
          ) : null}
          <div>
            <div className="shelf-title-line">
              <h3 className="shelf-title">{title}</h3>
              <span className="shelf-count-tag">{badgeText || `${products.length} Items`}</span>
            </div>
            {subtitle ? <p className="shelf-subtitle">{subtitle}</p> : null}
          </div>
        </div>

        {/* Shelf Action Buttons: Arrows + See All */}
        <div className="shelf-header-actions">
          {/* Carousel Arrows */}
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

          {/* See All Button */}
          {onSeeAll && (
            <button type="button" className="btn-view-all-shelf" onClick={onSeeAll}>
              <span>{seeAllText || `See All (${products.length})`}</span>
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Interactive Horizontal Product Track */}
      <div className="shelf-carousel-viewport">
        <div className="shelf-carousel-track" ref={trackRef}>
          {products.map((product) => (
            <div key={product.id} className="shelf-product-slide">
              <ProductCard product={product} onQuickView={onQuickView} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
