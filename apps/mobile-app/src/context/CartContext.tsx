import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import {
  addToCartApi,
  updateCartQuantityApi,
  removeFromCartApi,
  fetchCartFromDbApi,
  syncUserCartApi,
} from '@/services/api';

export interface CartItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  image: string;
  weight?: string;
  quantity: number;
  category?: string;
  bundleItems?: string[];
}

interface CartContextType {
  items: { [id: string]: CartItem };
  addToCart: (product: {
    id: string;
    name: string;
    price: number;
    originalPrice?: number;
    image: string;
    weight?: string;
    category?: string;
    bundleItems?: string[];
  }) => void;
  removeFromCart: (id: string) => void;
  updateItemQuantity: (
    product: {
      id: string;
      name: string;
      price: number;
      originalPrice?: number;
      image: string;
      weight?: string;
      category?: string;
      bundleItems?: string[];
    },
    targetQty: number
  ) => void;
  getItemQuantity: (id: string) => number;
  getProductTotalQuantity: (productId: string) => number;
  totalCount: number;
  totalPrice: number;
  totalSavings: number;
  recentImages: string[];
  clearCart: () => void;
  refreshCart: () => Promise<void>;
  isLoading: boolean;
}

const getCartStorageKey = (userId?: string) => {
  if (!userId) return '@mtn_fresh_cart_guest';
  const cleanId = userId.replace(/[^0-9a-zA-Z_]/g, '');
  return `@mtn_fresh_cart_${cleanId || 'guest'}`;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const currentUserId = user?.id || user?.phone || '';
  const storageKey = getCartStorageKey(currentUserId);

  const [items, setItems] = useState<{ [id: string]: CartItem }>({});
  const [recentImageOrder, setRecentImageOrder] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const isLoadedRef = useRef(false);
  const isSyncingDbRef = useRef(false);
  const persistTimerRef = useRef<any>(null);
  const prevUserIdRef = useRef<string>(currentUserId);

  // Clear in-memory cart immediately when user logs out
  useEffect(() => {
    if (prevUserIdRef.current && !currentUserId) {
      setItems({});
      setRecentImageOrder([]);
      AsyncStorage.removeItem('@mtn_fresh_cart_guest').catch(() => {});
    }
    prevUserIdRef.current = currentUserId;
  }, [currentUserId]);

  // Helper to persist in device storage safely (debounced to avoid blocking rapid taps)
  const persistLocally = useCallback(
    (cartItems: { [id: string]: CartItem }, targetKey = storageKey) => {
      if (persistTimerRef.current) {
        clearTimeout(persistTimerRef.current);
      }
      persistTimerRef.current = setTimeout(async () => {
        try {
          await AsyncStorage.setItem(targetKey, JSON.stringify(cartItems));
          // If user is logged in, sync entire cart payload to MySQL DB across all devices
          if (currentUserId) {
            syncUserCartApi(currentUserId, Object.values(cartItems)).catch(() => {});
          }
        } catch (err) {
          console.warn('Failed to save cart locally:', err);
        }
      }, 200);
    },
    [storageKey, currentUserId]
  );

  // Sync / refresh from backend MySQL database
  const syncFromDatabase = useCallback(
    async (userId: string, currentLocal: { [id: string]: CartItem }) => {
      if (!userId || isSyncingDbRef.current) return;
      isSyncingDbRef.current = true;
      try {
        const dbRows = await fetchCartFromDbApi(userId);
        if (dbRows && dbRows.length > 0) {
          const dbMap: { [id: string]: CartItem } = {};
          dbRows.forEach((row) => {
            const hasVariant = row.vid && row.vid !== '0' && row.vid !== 'null' && row.vid !== '';
            const key = hasVariant ? `${row.p_id}_v${row.vid}` : String(row.p_id);
            const qty = parseInt(String(row.nop || 1), 10) || 1;
            const price = parseFloat(String(row.selling_price || 0)) || 0;
            const mrp = parseFloat(String(row.mrp || 0)) || price;

            dbMap[key] = {
              id: key,
              name: row.name || 'Product',
              price,
              originalPrice: mrp > price ? mrp : undefined,
              image: row.image_path || '',
              weight: row.quantity || row.unit || undefined,
              quantity: qty,
            };
          });

          // Merge: DB items + current local items (preserving local un-synced items)
          const merged = { ...dbMap };
          for (const [k, v] of Object.entries(currentLocal)) {
            if (!merged[k]) {
              merged[k] = v;
              addToCartApi(userId, v).catch(() => {});
            }
          }

          setItems(merged);
          persistLocally(merged);

          const images = Object.values(merged)
            .map((it) => it.image)
            .filter(Boolean);
          setRecentImageOrder(images.slice(0, 10));
        } else if (Object.keys(currentLocal).length > 0) {
          // If DB is empty but we have local items, push local items to DB
          Object.values(currentLocal).forEach((it) => {
            addToCartApi(userId, it).catch(() => {});
          });
        }
      } catch (err) {
        console.warn('Failed to sync cart from DB:', err);
      } finally {
        isSyncingDbRef.current = false;
      }
    },
    [persistLocally]
  );

  // Load from local storage immediately on startup or when user logs in/out
  useEffect(() => {
    let isCancelled = false;

    const loadCart = async () => {
      setIsLoading(true);
      try {
        // 1. Read immediate local cache for current user / guest
        const stored = await AsyncStorage.getItem(storageKey);
        let initialItems: { [id: string]: CartItem } = stored ? JSON.parse(stored) : {};

        // 2. If user just logged in, check if guest cart had items and merge!
        if (currentUserId) {
          const guestStored = await AsyncStorage.getItem('@mtn_fresh_cart_guest');
          if (guestStored) {
            try {
              const guestItems: { [id: string]: CartItem } = JSON.parse(guestStored);
              if (Object.keys(guestItems).length > 0) {
                initialItems = { ...guestItems, ...initialItems };
                await AsyncStorage.removeItem('@mtn_fresh_cart_guest');
                await AsyncStorage.setItem(storageKey, JSON.stringify(initialItems));
              }
            } catch {}
          }
        }

        if (!isCancelled) {
          setItems(initialItems);
          const images = Object.values(initialItems)
            .map((it) => it.image)
            .filter(Boolean);
          setRecentImageOrder(images.slice(0, 10));
          isLoadedRef.current = true;
        }

        // 3. Sync with database in background for logged-in user
        if (currentUserId && !isCancelled) {
          await syncFromDatabase(currentUserId, initialItems);
        }
      } catch (err) {
        console.warn('Error loading cart:', err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadCart();

    return () => {
      isCancelled = true;
    };
  }, [storageKey, currentUserId, syncFromDatabase]);

  const addToCart = useCallback(
    (product: {
      id: string;
      name: string;
      price: number;
      originalPrice?: number;
      image: string;
      weight?: string;
      category?: string;
      bundleItems?: string[];
    }) => {
      setItems((prev) => {
        const existing = prev[product.id];
        const newQty = existing ? existing.quantity + 1 : 1;
        const updatedItem: CartItem = {
          id: product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          weight: product.weight,
          category: product.category,
          quantity: newQty,
          bundleItems: product.bundleItems || existing?.bundleItems,
        };
        const next = {
          ...prev,
          [product.id]: updatedItem,
        };

        // 1. Persist to AsyncStorage immediately (Zero delay)
        persistLocally(next);

        // 2. Sync to Database in background if logged in
        if (currentUserId) {
          if (existing) {
            updateCartQuantityApi(currentUserId, product.id, newQty).catch(() => {});
          } else {
            addToCartApi(currentUserId, updatedItem).catch(() => {});
          }
        }

        return next;
      });

      // Update recent images order (keep latest image at front, deduplicate)
      setRecentImageOrder((prev) => {
        const filtered = prev.filter((url) => url !== product.image);
        return [product.image, ...filtered].slice(0, 10);
      });
    },
    [currentUserId, persistLocally]
  );

  const removeFromCart = useCallback(
    (id: string) => {
      setItems((prev) => {
        const existing = prev[id];
        if (!existing) return prev;

        if (existing.quantity <= 1) {
          const copy = { ...prev };
          delete copy[id];

          persistLocally(copy);

          if (currentUserId) {
            removeFromCartApi(currentUserId, id).catch(() => {});
          }

          // Clean up image from recent images if no longer in cart
          const remainingImages = Object.values(copy).map((it) => it.image);
          setRecentImageOrder((rPrev) =>
            rPrev.filter((img) => remainingImages.includes(img))
          );

          return copy;
        }

        const newQty = existing.quantity - 1;
        const next = {
          ...prev,
          [id]: {
            ...existing,
            quantity: newQty,
          },
        };

        persistLocally(next);

        if (currentUserId) {
          updateCartQuantityApi(currentUserId, id, newQty).catch(() => {});
        }

        return next;
      });
    },
    [currentUserId, persistLocally]
  );

  const updateItemQuantity = useCallback(
    (
      product: {
        id: string;
        name: string;
        price: number;
        originalPrice?: number;
        image: string;
        weight?: string;
        category?: string;
        bundleItems?: string[];
      },
      targetQty: number
    ) => {
      if (targetQty <= 0) {
        removeFromCart(product.id);
        return;
      }

      setItems((prev) => {
        const existing = prev[product.id];
        const updatedItem: CartItem = {
          id: product.id,
          name: product.name,
          price: product.price,
          originalPrice: product.originalPrice,
          image: product.image,
          weight: product.weight,
          category: product.category,
          quantity: targetQty,
          bundleItems: product.bundleItems || existing?.bundleItems,
        };
        const next = {
          ...prev,
          [product.id]: updatedItem,
        };

        persistLocally(next);

        if (currentUserId) {
          if (existing) {
            updateCartQuantityApi(currentUserId, product.id, targetQty).catch(() => {});
          } else {
            addToCartApi(currentUserId, updatedItem).catch(() => {});
          }
        }

        return next;
      });

      // Update recent images order
      setRecentImageOrder((prev) => {
        const filtered = prev.filter((url) => url !== product.image);
        return [product.image, ...filtered].slice(0, 10);
      });
    },
    [currentUserId, persistLocally, removeFromCart]
  );

  const getItemQuantity = useCallback(
    (id: string): number => {
      return items[id]?.quantity || 0;
    },
    [items]
  );

  const getProductTotalQuantity = useCallback(
    (productId: string): number => {
      let count = 0;
      const prefix = `${productId}_v`;
      for (const [key, item] of Object.entries(items)) {
        if (key === productId || key.startsWith(prefix)) {
          count += item.quantity;
        }
      }
      return count;
    },
    [items]
  );

  const clearCart = useCallback(() => {
    setItems({});
    setRecentImageOrder([]);
    persistLocally({});
  }, [persistLocally]);

  const refreshCart = useCallback(async () => {
    if (currentUserId) {
      await syncFromDatabase(currentUserId, items);
    }
  }, [currentUserId, syncFromDatabase, items]);

  const totalCount = useMemo(() => {
    return Object.values(items).reduce((acc, item) => acc + item.quantity, 0);
  }, [items]);

  const totalPrice = useMemo(() => {
    return Object.values(items).reduce((acc, item) => acc + item.price * item.quantity, 0);
  }, [items]);

  const totalSavings = useMemo(() => {
    return Object.values(items).reduce((acc, item) => {
      if (item.originalPrice && item.originalPrice > item.price) {
        return acc + (item.originalPrice - item.price) * item.quantity;
      }
      return acc;
    }, 0);
  }, [items]);

  // Derive up to 3 latest active product images
  const recentImages = useMemo(() => {
    const activeImages = new Set(Object.values(items).map((it) => it.image));
    const ordered = recentImageOrder.filter((img) => activeImages.has(img));
    // If some items in cart are not in order, append them
    Object.values(items).forEach((it) => {
      if (!ordered.includes(it.image)) {
        ordered.push(it.image);
      }
    });
    return ordered.slice(0, 3);
  }, [items, recentImageOrder]);

  const value = useMemo(
    () => ({
      items,
      addToCart,
      removeFromCart,
      updateItemQuantity,
      getItemQuantity,
      getProductTotalQuantity,
      totalCount,
      totalPrice,
      totalSavings,
      recentImages,
      clearCart,
      refreshCart,
      isLoading,
    }),
    [
      items,
      addToCart,
      removeFromCart,
      updateItemQuantity,
      getItemQuantity,
      getProductTotalQuantity,
      totalCount,
      totalPrice,
      totalSavings,
      recentImages,
      clearCart,
      refreshCart,
      isLoading,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
