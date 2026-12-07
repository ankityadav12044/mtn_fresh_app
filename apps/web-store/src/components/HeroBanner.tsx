import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import type { Banner } from '../types';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './HeroBanner.css';

interface HeroBannerProps {
  banners: Banner[];
  onSelectCategory?: (id: string) => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ banners, onSelectCategory }) => {
  const [trackIndex, setTrackIndex] = useState(1);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const isSlidingRef = useRef(false);
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  // If admin turned off banners or none are uploaded, do not render
  if (!banners || banners.length === 0) {
    return null;
  }

  const activeBanners = banners;
  const total = activeBanners.length;

  // Infinite Carousel: clone last slide at start and first slide at end
  const extendedBanners = useMemo(() => {
    if (total <= 1) return activeBanners;
    return [activeBanners[total - 1], ...activeBanners, activeBanners[0]];
  }, [activeBanners, total]);

  // Current active dot index (0 to total - 1)
  const activeDotIndex = total > 1 ? ((trackIndex - 1 + total) % total) : 0;

  const handleNext = useCallback(() => {
    if (isSlidingRef.current) return;
    isSlidingRef.current = true;
    setIsTransitioning(true);
    setTrackIndex((prev) => prev + 1);
  }, []);

  const handlePrev = useCallback(() => {
    if (isSlidingRef.current) return;
    isSlidingRef.current = true;
    setIsTransitioning(true);
    setTrackIndex((prev) => prev - 1);
  }, []);

  // Seamless Infinite Loop Reset on Transition End
  const handleTransitionEnd = () => {
    isSlidingRef.current = false;
    if (trackIndex >= total + 1) {
      // Slid forward to first slide clone -> instantly jump to real first slide (index 1)
      setIsTransitioning(false);
      setTrackIndex(1);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    } else if (trackIndex <= 0) {
      // Slid backward to last slide clone -> instantly jump to real last slide (index total)
      setIsTransitioning(false);
      setTrackIndex(total);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setIsTransitioning(true);
        });
      });
    }
  };

  // Auto-play timer: 5 seconds per slide (keeps sliding continuously without pausing on mouse hover)
  useEffect(() => {
    if (total <= 1) return;

    const interval = setInterval(() => {
      handleNext();
    }, 5000);

    return () => clearInterval(interval);
  }, [total, handleNext]);

  // Touch Swipe support for touchscreens and mobile browsers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    const minSwipeDistance = 50;
    if (diff > minSwipeDistance) {
      handleNext();
    } else if (diff < -minSwipeDistance) {
      handlePrev();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  const handleDotClick = (i: number) => {
    if (isSlidingRef.current) return;
    isSlidingRef.current = true;
    setIsTransitioning(true);
    setTrackIndex(i + 1);
  };

  const handleBannerClick = (banner: Banner) => {
    if (onSelectCategory && banner.targetCategory) {
      onSelectCategory(banner.targetCategory);
    }
    const productSec = document.getElementById('products-section');
    if (productSec) productSec.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section className="hero-section">
      {/* Curved Full-Width Hero Banner */}
      <div
        className="hero-slide-card"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Seamless Infinite Sliding Track with GPU Acceleration */}
        <div
          className="hero-slider-track"
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translate3d(-${trackIndex * 100}%, 0, 0)`,
            transition: isTransitioning
              ? 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)'
              : 'none',
          }}
        >
          {extendedBanners.map((banner, index) => {
            const isActive = index === trackIndex;
            return (
              <div
                key={`${banner.id || 'b'}-${index}`}
                className={`hero-slide-item ${isActive ? 'active' : ''}`}
                onClick={() => handleBannerClick(banner)}
              >
                <img
                  src={banner.image}
                  alt={banner.title || 'MTN Fresh Banner'}
                  className="hero-banner-img"
                  loading={index <= 2 ? 'eager' : 'lazy'}
                  onError={(e) => {
                    (e.target as HTMLImageElement).src =
                      'https://images.unsplash.com/photo-1542838132-92c53300491e?w=1400&auto=format&fit=crop&q=80';
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Slider Controls (only shown if multiple banners exist) */}
        {total > 1 && (
          <>
            <button
              type="button"
              className="slider-arrow prev"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              aria-label="Previous Slide"
            >
              <ChevronLeft size={24} />
            </button>
            <button
              type="button"
              className="slider-arrow next"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              aria-label="Next Slide"
            >
              <ChevronRight size={24} />
            </button>

            {/* Left-Aligned Micro-animated Dots with Solid White Progress */}
            <div className="slider-dots" onClick={(e) => e.stopPropagation()}>
              {activeBanners.map((_, i) => {
                const isDotActive = i === activeDotIndex;
                return (
                  <button
                    key={i}
                    type="button"
                    aria-label={`Go to slide ${i + 1}`}
                    className={`dot ${isDotActive ? 'active' : ''}`}
                    onClick={() => handleDotClick(i)}
                  >
                    {isDotActive && (
                      <span
                        key={`prog-${activeDotIndex}`}
                        className="dot-progress"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </section>
  );
};
