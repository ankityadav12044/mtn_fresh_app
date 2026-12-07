import React, { createContext, useContext, useState, useCallback } from 'react';
import { AppProduct, ProductVariant } from '@/constants/products';
import { fetchProductVariants, getCachedVariants, generateInstantVariants } from '@/services/api';

interface VariantModalContextType {
  isVisible: boolean;
  product: AppProduct | null;
  variants: ProductVariant[];
  isLoading: boolean;
  openVariantModal: (product: AppProduct) => void;
  closeVariantModal: () => void;
}

const VariantModalContext = createContext<VariantModalContextType | undefined>(undefined);

export const VariantModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isVisible, setIsVisible] = useState(false);
  const [product, setProduct] = useState<AppProduct | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const openVariantModal = useCallback(async (selectedProduct: AppProduct) => {
    setProduct(selectedProduct);

    // 1. Immediately resolve variants in 0ms (from product, from cache, or instant generated)
    let initialVariants: ProductVariant[] = [];

    if (selectedProduct.variants && selectedProduct.variants.length > 0) {
      initialVariants = selectedProduct.variants;
    } else {
      const cached = getCachedVariants(selectedProduct.id);
      if (cached && cached.length > 0) {
        initialVariants = cached;
      }
    }

    if (!initialVariants || initialVariants.length === 0) {
      initialVariants = generateInstantVariants(selectedProduct);
    }

    // Set variants synchronously so UI renders all cards the exact moment the popup opens!
    setVariants(initialVariants);
    setIsVisible(true);
    setIsLoading(false);

    // 2. Silent background live database refresh to verify database without dropping user taps
    try {
      const fetched = await fetchProductVariants(selectedProduct.id, selectedProduct, true);
      if (fetched && fetched.length > 0) {
        setVariants((prev) => {
          // Check if any variant's price, size, or originalPrice changed in MySQL
          const isIdentical =
            prev &&
            prev.length === fetched.length &&
            prev.every((p, idx) => {
              const f = fetched[idx];
              return (
                f &&
                p.id === f.id &&
                p.price === f.price &&
                p.originalPrice === f.originalPrice &&
                p.size === f.size
              );
            });

          if (isIdentical) {
            return prev; // Same data, keep existing to preserve active touch responders
          }
          return fetched; // Live updated prices from MySQL database!
        });
      }
    } catch (err) {
      console.log('[VariantModal] fetch error:', err);
    }
  }, []);

  const closeVariantModal = useCallback(() => {
    setIsVisible(false);
  }, []);

  return (
    <VariantModalContext.Provider
      value={{
        isVisible,
        product,
        variants,
        isLoading,
        openVariantModal,
        closeVariantModal,
      }}
    >
      {children}
    </VariantModalContext.Provider>
  );
};

export const useVariantModal = () => {
  const context = useContext(VariantModalContext);
  if (!context) {
    throw new Error('useVariantModal must be used within a VariantModalProvider');
  }
  return context;
};
