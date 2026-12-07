import React from 'react';
import type { Banner } from '../types';
import './PromoBannerStrip.css';

interface PromoBannerStripProps {
  banners: Banner[];
  onSelectCategory?: (categoryId: string) => void;
}

export const PromoBannerStrip: React.FC<PromoBannerStripProps> = ({
  banners,
  onSelectCategory,
}) => {
  if (!banners || banners.length === 0) return null;

  const handleClick = (banner: Banner) => {
    if (banner.targetCategory && onSelectCategory) {
      onSelectCategory(banner.targetCategory);
    }
  };

  return (
    <div className={`promo-banner-strip-container banner-count-${Math.min(banners.length, 3)}`}>
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="promo-banner-card"
          onClick={() => handleClick(banner)}
          role="button"
          tabIndex={0}
        >
          <img
            src={banner.image}
            alt={banner.title || 'Special Promotion'}
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80';
            }}
          />
          <div className="promo-banner-overlay" />
        </div>
      ))}
    </div>
  );
};
