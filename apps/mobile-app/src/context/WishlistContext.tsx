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
import { useAuth } from '@/context/AuthContext';
import {
  addToWishlistApi,
  removeFromWishlistApi,
  fetchWishlistApi,
} from '@/services/api';

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  discount?: string;
  image: string;
  weight?: string;
  rating?: number;
  inStock?: boolean;
}

interface WishlistContextType {
  wishlistItems: { [id: string]: WishlistItem };
  addToWishlist: (item: WishlistItem) => void;
  removeFromWishlist: (id: string) => void;
  toggleWishlist: (item: WishlistItem) => void;
  isInWishlist: (id: string) => boolean;
  totalWishlistCount: number;
  clearWishlist: () => void;
  refreshWishlist: () => Promise<void>;
}

const getWishlistStorageKey = (userId?: string) => {
  if (!userId) return '@mtn_fresh_wishlist_guest';
  const cleanId = userId.replace(/[^0-9a-zA-Z_]/g, '');
  return `@mtn_fresh_wishlist_${cleanId || 'guest'}`;
};

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const currentUserId = user?.phone || user?.id || '';
  const storageKey = getWishlistStorageKey(currentUserId);

  const [wishlistItems, setWishlistItems] = useState<{ [id: string]: WishlistItem }>({});
  const isLoadedRef = useRef(false);

  // Helper to persist to AsyncStorage safely
  const persistLocally = useCallback(
    async (items: { [id: string]: WishlistItem }, targetKey = storageKey) => {
      try {
        await AsyncStorage.setItem(targetKey, JSON.stringify(items));
      } catch (err) {
        console.warn('Failed to save wishlist locally:', err);
      }
    },
    [storageKey]
  );

  // Sync / refresh from backend MySQL database
  const syncWithDatabase = useCallback(
    async (userId: string, currentLocal: { [id: string]: WishlistItem }) => {
      if (!userId) return;
      try {
        const dbItems = await fetchWishlistApi(userId);
        if (dbItems && dbItems.length > 0) {
          const dbMap: { [id: string]: WishlistItem } = {};
          dbItems.forEach((it) => {
            dbMap[it.id] = {
              id: it.id,
              name: it.name,
              price: it.price,
              originalPrice: it.originalPrice,
              discount: it.discount,
              image: it.image,
              weight: it.weight,
              inStock: it.inStock,
            };
          });

          // Merge: DB items + current local items (preserving any un-synced local changes)
          const merged = { ...dbMap, ...currentLocal };
          setWishlistItems(merged);
          persistLocally(merged);
        } else if (Object.keys(currentLocal).length > 0) {
          // If DB is empty but we have local items, push local items to DB
          Object.values(currentLocal).forEach((it) => {
            addToWishlistApi(userId, it).catch(() => {});
          });
        }
      } catch (err) {
        console.warn('Failed to sync wishlist from database:', err);
      }
    },
    [persistLocally]
  );

  // Load from local storage immediately on startup or when user changes
  useEffect(() => {
    let isCancelled = false;

    const loadWishlist = async () => {
      try {
        // 1. Read immediate local cache
        const stored = await AsyncStorage.getItem(storageKey);
        let initialItems: { [id: string]: WishlistItem } = stored ? JSON.parse(stored) : {};

        // 2. If logged in, check if there are guest items to migrate
        if (currentUserId) {
          const guestStored = await AsyncStorage.getItem('@mtn_fresh_wishlist_guest');
          if (guestStored) {
            const guestItems: { [id: string]: WishlistItem } = JSON.parse(guestStored);
            if (Object.keys(guestItems).length > 0) {
              initialItems = { ...guestItems, ...initialItems };
              // Clear guest storage and save merged items
              await AsyncStorage.removeItem('@mtn_fresh_wishlist_guest');
              await AsyncStorage.setItem(storageKey, JSON.stringify(initialItems));
            }
          }
        }

        if (!isCancelled) {
          setWishlistItems(initialItems);
          isLoadedRef.current = true;
        }

        // 3. Sync with database in background
        if (currentUserId && !isCancelled) {
          syncWithDatabase(currentUserId, initialItems);
        }
      } catch (err) {
        console.warn('Error loading wishlist:', err);
      }
    };

    loadWishlist();

    return () => {
      isCancelled = true;
    };
  }, [storageKey, currentUserId, syncWithDatabase]);

  const addToWishlist = useCallback(
    (item: WishlistItem) => {
      const fullItem: WishlistItem = {
        ...item,
        inStock: item.inStock ?? true,
      };

      setWishlistItems((prev) => {
        const next = { ...prev, [fullItem.id]: fullItem };
        persistLocally(next);
        return next;
      });

      // Background DB persist
      if (currentUserId) {
        addToWishlistApi(currentUserId, fullItem).catch(() => {});
      }
    },
    [currentUserId, persistLocally]
  );

  const removeFromWishlist = useCallback(
    (id: string) => {
      setWishlistItems((prev) => {
        if (!prev[id]) return prev;
        const copy = { ...prev };
        delete copy[id];
        persistLocally(copy);
        return copy;
      });

      // Background DB persist
      if (currentUserId) {
        removeFromWishlistApi(currentUserId, id).catch(() => {});
      }
    },
    [currentUserId, persistLocally]
  );

  const toggleWishlist = useCallback(
    (item: WishlistItem) => {
      const fullItem: WishlistItem = {
        ...item,
        inStock: item.inStock ?? true,
      };

      let willAdd = false;
      let updatedItems: Record<string, WishlistItem> = {};

      setWishlistItems((prev) => {
        if (prev[fullItem.id]) {
          willAdd = false;
          const copy = { ...prev };
          delete copy[fullItem.id];
          updatedItems = copy;
          return copy;
        } else {
          willAdd = true;
          const next = { ...prev, [fullItem.id]: fullItem };
          updatedItems = next;
          return next;
        }
      });

      // Asynchronously persist to storage & database outside of the React render cycle
      setTimeout(() => {
        persistLocally(updatedItems);
        if (currentUserId) {
          if (willAdd) {
            addToWishlistApi(currentUserId, fullItem).catch(() => {});
          } else {
            removeFromWishlistApi(currentUserId, fullItem.id).catch(() => {});
          }
        }
      }, 0);
    },
    [currentUserId, persistLocally]
  );

  const isInWishlist = useCallback(
    (id: string): boolean => {
      return Boolean(wishlistItems[id]);
    },
    [wishlistItems]
  );

  const clearWishlist = useCallback(() => {
    setWishlistItems({});
    AsyncStorage.removeItem(storageKey).catch(() => {});
  }, [storageKey]);

  const refreshWishlist = useCallback(async () => {
    if (currentUserId) {
      await syncWithDatabase(currentUserId, wishlistItems);
    }
  }, [currentUserId, syncWithDatabase, wishlistItems]);

  const totalWishlistCount = useMemo(() => {
    return Object.keys(wishlistItems).length;
  }, [wishlistItems]);

  const value = useMemo(
    () => ({
      wishlistItems,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      totalWishlistCount,
      clearWishlist,
      refreshWishlist,
    }),
    [
      wishlistItems,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      isInWishlist,
      totalWishlistCount,
      clearWishlist,
      refreshWishlist,
    ]
  );

  return (
    <WishlistContext.Provider value={value}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = (): WishlistContextType => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};
