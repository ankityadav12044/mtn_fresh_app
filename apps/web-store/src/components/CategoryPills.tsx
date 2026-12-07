import React, { useState, useEffect } from 'react';
import type { Category } from '../types';
import { ChevronDown, ChevronUp } from 'lucide-react';
import './CategoryPills.css';

interface CategoryPillsProps {
  categories: Category[];
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  categories,
  selectedCategory,
  onSelectCategory,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  // Default visible limit: 20 items (2 full rows of ~10 items each)
  const INITIAL_LIMIT = 20;
  const hasMore = categories.length > INITIAL_LIMIT;
  const remainingCount = categories.length - INITIAL_LIMIT;

  // Auto-expand if the user has selected a category that falls beyond the initial limit
  useEffect(() => {
    if (selectedCategory && selectedCategory !== 'all') {
      const selectedIndex = categories.findIndex((c) => c.id === selectedCategory);
      if (selectedIndex >= INITIAL_LIMIT) {
        setIsExpanded(true);
      }
    }
  }, [selectedCategory, categories]);

  const displayedCategories = isExpanded ? categories : categories.slice(0, INITIAL_LIMIT);

  return (
    <section className="categories-section">
      <div className="container">
        <div className="section-header">
          <div className="header-title-wrap">
            <h2 className="section-title">Shop by Category</h2>
            <p className="section-subtitle">Freshly curated farm categories for your daily kitchen needs</p>
          </div>
        </div>

        <div className={`category-grid-container ${isExpanded ? 'is-expanded' : ''}`}>
          {/* Dynamic Categories */}
          {displayedCategories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                className={`category-item-btn ${isSelected ? 'active' : ''}`}
                onClick={() => onSelectCategory(isSelected ? 'all' : cat.id)}
                title={cat.name}
              >
                <div className="category-tile">
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src =
                        'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=300&auto=format&fit=crop&q=80';
                    }}
                  />
                </div>
                <span className="category-label">{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* 'See More / Show Less' Toggle Button when categories exceed 2 lines */}
        {hasMore && (
          <div className="categories-expand-wrap">
            <button
              type="button"
              className="btn-categories-toggle"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <span>{isExpanded ? 'Show Less' : `See More (+${remainingCount} More)`}</span>
              {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
