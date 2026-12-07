import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { AppProduct } from '@/constants/products';
import { fetchCategoryProducts } from '@/services/api';

interface RecentlyViewedContextType {
  recentlyViewed: AppProduct[];
  addRecentlyViewed: (product: AppProduct) => void;
  clearRecentlyViewed: () => void;
}

const RecentlyViewedContext = createContext<RecentlyViewedContextType | undefined>(undefined);

export const RecentlyViewedProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [recentlyViewed, setRecentlyViewed] = useState<AppProduct[]>([]);
  const hasUserViewedRef = useRef(false);

  // Fetch real initial products from backend database so recently viewed displays real database products
  useEffect(() => {
    let isMounted = true;
    fetchCategoryProducts('all').then((products) => {
      if (isMounted && products && products.length > 0) {
        setRecentlyViewed((prev) => {
          // If user already viewed products during this session, keep them at the top
          if (hasUserViewedRef.current && prev.length > 0) {
            return prev;
          }
          return products.slice(0, 6);
        });
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const addRecentlyViewed = useCallback((product: AppProduct) => {
    if (!product || !product.id) return;
    hasUserViewedRef.current = true;
    setRecentlyViewed((prev) => {
      // Filter out duplicate product by ID or name
      const filtered = prev.filter(
        (item) => item.id !== product.id && item.name.toLowerCase() !== product.name.toLowerCase()
      );
      // Place newly viewed item at index 0 and cap at 10 items max
      return [product, ...filtered].slice(0, 10);
    });
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    setRecentlyViewed([]);
  }, []);

  return (
    <RecentlyViewedContext.Provider
      value={{
        recentlyViewed,
        addRecentlyViewed,
        clearRecentlyViewed,
      }}
    >
      {children}
    </RecentlyViewedContext.Provider>
  );
};

export const useRecentlyViewed = () => {
  const context = useContext(RecentlyViewedContext);
  if (!context) {
    throw new Error('useRecentlyViewed must be used within a RecentlyViewedProvider');
  }
  return context;
};
