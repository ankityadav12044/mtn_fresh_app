import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import type { Product, CartItem } from '../types';
import { getFullImageUrl, syncUserCartApi, fetchUserCartApi } from '../api/api';
import { useAuth } from './AuthContext';

// Sanitize cart item image URLs (e.g. resolve stale paths or normalize domain endpoints)
function fixCartItemImage(item: CartItem): CartItem {
  if (!item?.product) return item;
  let img = item.product.image || '';
  if (!img) return item;

  // If stored image URL contains old /DBI-project/MTN_Fresh/ prefix, normalize it
  if (img.includes('/DBI-project/MTN_Fresh/dashboard/') || img.includes('/DBI-project/MTN-Fresh/dashboard/')) {
    img = getFullImageUrl(img);
  } else if (img.startsWith('/') && !img.startsWith('/images/baskets/')) {
    img = getFullImageUrl(img);
  }

  return { ...item, product: { ...item.product, image: img } };
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (product: Product) => void;
  addMultipleToCart: (items: { product: Product; quantity: number }[]) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalAmount: number;
  totalMrp: number;
  totalSavings: number;
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const userId = user ? String(user.user_id || user.mobile || '') : '';
  const syncTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('dbifresh_cart');
      if (!saved) return [];
      const parsed: CartItem[] = JSON.parse(saved);
      // Fix stale/broken image paths (e.g., local /images/baskets/... from old sessions)
      return parsed.map(fixCartItemImage);
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);

  // 1. When user logs in or initial loads with active user: Fetch & merge cart from database
  useEffect(() => {
    if (!userId) return;

    let isMounted = true;
    fetchUserCartApi(userId).then((serverCart) => {
      if (!isMounted) return;

      setCart((currentLocalCart) => {
        if (!serverCart || serverCart.length === 0) {
          // If server cart is empty but user already has items in local cart, sync them up to database
          if (currentLocalCart.length > 0) {
            syncUserCartApi(userId, currentLocalCart);
          }
          return currentLocalCart;
        }

        // Merge server cart with current local cart
        const merged = [...serverCart];
        for (const localItem of currentLocalCart) {
          const idx = merged.findIndex(
            (m) =>
              String(m.product.id) === String(localItem.product.id) &&
              String(m.selectedVariant?.vid || '0') === String(localItem.selectedVariant?.vid || '0')
          );
          if (idx === -1) {
            merged.push(localItem);
          } else {
            // Keep the maximum quantity between local and server
            merged[idx] = {
              ...merged[idx],
              quantity: Math.max(merged[idx].quantity, localItem.quantity),
            };
          }
        }

        // Persist merged cart locally and to database
        try {
          localStorage.setItem('dbifresh_cart', JSON.stringify(merged));
        } catch {}
        syncUserCartApi(userId, merged);
        return merged;
      });
    });

    return () => {
      isMounted = false;
    };
  }, [userId]);

  // 2. Automatically sync cart changes to database when logged in (debounced by 400ms)
  useEffect(() => {
    try {
      localStorage.setItem('dbifresh_cart', JSON.stringify(cart));
    } catch (e) {
      console.warn('Could not save cart to localStorage', e);
    }

    if (userId) {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
      syncTimeoutRef.current = setTimeout(() => {
        syncUserCartApi(userId, cart);
      }, 400);
    }

    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, [cart, userId]);

  // Listen to logout or global cart clear event (clears local UI, leaves database intact for restore on login)
  useEffect(() => {
    const handleGlobalClearCart = () => {
      setCart([]);
      setIsCartOpen(false);
      try {
        localStorage.removeItem('dbifresh_cart');
      } catch {}
    };
    window.addEventListener('dbi_clear_cart', handleGlobalClearCart);
    return () => window.removeEventListener('dbi_clear_cart', handleGlobalClearCart);
  }, []);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const addMultipleToCart = (newItems: { product: Product; quantity: number }[]) => {
    setCart((prev) => {
      let updated = [...prev];
      for (const item of newItems) {
        const existingIdx = updated.findIndex((it) => it.product.id === item.product.id);
        if (existingIdx !== -1) {
          updated[existingIdx] = {
            ...updated[existingIdx],
            quantity: updated[existingIdx].quantity + (item.quantity || 1),
            product: item.product,
          };
        } else {
          updated.push({
            product: item.product,
            quantity: item.quantity || 1,
          });
        }
      }
      return updated;
    });
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item))
    );
  };

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.removeItem('dbifresh_cart');
    } catch {}
    if (userId) {
      syncUserCartApi(userId, []);
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalMrp = cart.reduce(
    (sum, item) => sum + (item.product.mrp || item.product.price) * item.quantity,
    0
  );
  const totalSavings = Math.max(0, totalMrp - totalAmount);

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        addMultipleToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalAmount,
        totalMrp,
        totalSavings,
        isCartOpen,
        setIsCartOpen,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
