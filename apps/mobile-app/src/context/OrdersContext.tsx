import React, { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCart } from './CartContext';
import { useAuth } from './AuthContext';
import {
  placeOrderApi,
  fetchUserOrdersApi,
  cancelOrderApi,
  BackendOrder,
  PlaceOrderItem,
  resolveMediaUrl,
  fetchAllProductsApi,
  fetchBasketsApi,
  fetchWalletDetailsApi,
  MobileBasket,
} from '@/services/api';
import { AppProduct } from '@/constants/products';
import { IS_FRUIT_MANDI } from '@/constants/branding';

export interface ReorderResult {
  success: boolean;
  totalRequested: number;
  addedCount: number;
  alreadyInCartCount: number;
  allAlreadyInCart: boolean;
  outOfStockCount: number;
  priceChangedCount: number;
  message: string;
  itemsAdded: {
    name: string;
    oldPrice: number;
    newPrice: number;
    quantity: number;
    wasAlreadyInCart?: boolean;
  }[];
}

export interface OrderItem {
  id: string;
  name: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  image: string;
  weight?: string;
  category?: string;
  productType?: 'basket' | 'regular' | string;
  bundleItems?: string | null;
}

export function isBasketOrderItem(item: any): boolean {
  if (!item) return false;
  const idStr = String(item.id || '').toLowerCase();
  const nameStr = String(item.name || '').toLowerCase();
  const catStr = String(item.category || '').toLowerCase();
  const pType = String(item.productType || '').toLowerCase();
  return (
    pType === 'basket' ||
    idStr.startsWith('basket') ||
    idStr.includes('basket_') ||
    catStr.includes('basket') ||
    nameStr.includes('basket') ||
    nameStr.includes('hamper')
  );
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string;
  status: 'Pending' | 'Confirmed' | 'Packing' | 'Out for Delivery' | 'Delivered' | 'Cancelled';
  statusColor: string;
  items: OrderItem[];
  totalAmount: number;
  itemCount: number;
  deliveryAddress: string;
  paymentMethod: string;
  deliveryTime?: string;
  deliveryDate?: string;
  scheduledTime?: string;
  deliveryType?: 'quick' | 'scheduled';
  deliverySlot?: string;
  distanceKm?: number;
  deliveryCharge?: number;
  handlingCharge?: number;
  couponAmount?: number;
  couponId?: string;
  walletUsed?: number;
}

interface OrdersContextType {
  orders: Order[];
  isLoading: boolean;
  addOrder: (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'date'> & {
      deliveryCharge?: number;
      walletUsed?: number;
      couponId?: string;
      couponAmount?: number;
    }
  ) => Promise<Order>;
  reorder: (orderId: string) => Promise<ReorderResult>;
  cancelOrder: (orderId: string) => Promise<boolean>;
  refreshOrders: () => Promise<void>;
  totalOrdersCount: number;
}

const ORDERS_STORAGE_KEY = '@mtn_fresh_orders_v1';

function mapBackendOrderToOrder(b: BackendOrder): Order {
  const statusLower = (b.status || 'pending').toLowerCase().trim();
  let status: Order['status'] = 'Pending';
  let statusColor = '#D97706';

  if (statusLower === 'delivered' || statusLower === 'completed' || statusLower === 'complete') {
    status = 'Delivered';
    statusColor = '#059669';
  } else if (statusLower === 'cancelled' || statusLower === 'canceled' || statusLower === 'rejected') {
    status = 'Cancelled';
    statusColor = '#EF4444';
  } else if (statusLower === 'out for delivery' || statusLower === 'out_for_delivery' || statusLower === 'outfordelivery' || statusLower === 'dispatched') {
    status = 'Out for Delivery';
    statusColor = '#0284C7';
  } else if (statusLower === 'packing' || statusLower === 'packaging' || statusLower === 'processing') {
    status = 'Packing';
    statusColor = '#D97706';
  } else if (statusLower === 'confirmed' || statusLower === 'shipped' || statusLower === 'accepted') {
    status = 'Confirmed';
    statusColor = '#059669';
  } else if (statusLower === 'pending') {
    status = 'Pending';
    statusColor = '#D97706';
  } else {
    status = 'Pending';
    statusColor = '#D97706';
  }

  const itemsMap = new Map<string, OrderItem>();
  (b.cartItems || []).forEach((ci: any) => {
    const rawId = String(ci.p_id || ci.id);
    const isBasket =
      ci.product_type === 'basket' ||
      rawId.toLowerCase().startsWith('basket') ||
      rawId.toLowerCase().includes('basket_');

    if (!itemsMap.has(rawId)) {
      const resolvedImg = resolveMediaUrl(ci.image_path) || 'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=400&q=80';
      itemsMap.set(rawId, {
        id: rawId,
        name: ci.name || (isBasket ? 'My Basket Combo' : 'Grocery Item'),
        price: Number(ci.selling_price) || 0,
        originalPrice: Number(ci.mrp) || Number(ci.selling_price) || 0,
        quantity: Number(ci.nop) || 1,
        image: resolvedImg,
        weight: ci.quantity ? `${ci.quantity} ${ci.unit && ci.unit !== 'unit' ? ci.unit : ''}`.trim() : undefined,
        productType: isBasket ? 'basket' : (ci.product_type || 'regular'),
        bundleItems: ci.bundle_items || null,
      });
    }
  });
  const items: OrderItem[] = Array.from(itemsMap.values());

  let formattedDate = b.dor || `${b.date || ''} ${b.time || ''}`.trim();
  if (!formattedDate) {
    formattedDate = 'Recently Placed';
  }

  // Delivery schedule formatting (set by admin in dashboard)
  let deliveryTimeText = status === 'Delivered' ? 'Delivered' : 'Delivering soon';
  if (status === 'Cancelled') {
    deliveryTimeText = 'Cancelled';
  } else if (b.delivery_date || b.delivery_time) {
    const rawD = (b.delivery_date || '').trim();
    const rawT = (b.delivery_time || '').trim();

    let friendlyDate = rawD;
    try {
      if (rawD && rawD.includes('-')) {
        const parts = rawD.split('-');
        if (parts.length === 3) {
          const dt = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
          friendlyDate = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
        }
      }
    } catch {}

    let friendlyTime = rawT;
    try {
      if (rawT && rawT.includes(':')) {
        const [hh, mm] = rawT.split(':');
        const h = parseInt(hh, 10);
        const ampm = h >= 12 ? 'PM' : 'AM';
        const formattedH = h % 12 || 12;
        friendlyTime = `${formattedH}:${mm} ${ampm}`;
      }
    } catch {}

    if (b.delivery_type === 'quick') {
      deliveryTimeText = `⚡ Quick Delivery (${b.delivery_slot || '10 - 15 Mins'})`;
    } else if (b.delivery_type === 'scheduled' || b.delivery_slot) {
      deliveryTimeText = `📅 Scheduled: ${friendlyDate ? friendlyDate + ' • ' : ''}${b.delivery_slot || friendlyTime}`;
    } else if (friendlyDate && friendlyTime) {
      deliveryTimeText = `Delivery: ${friendlyDate} at ${friendlyTime}`;
    } else if (friendlyDate) {
      deliveryTimeText = `Delivery by: ${friendlyDate}`;
    } else if (friendlyTime) {
      deliveryTimeText = `Delivery at: ${friendlyTime}`;
    }
  }

  return {
    id: String(b.id || b.idfr),
    orderNumber: b.idfr ? String(b.idfr).replace(/^dbi-?/i, '') : String(b.id),
    date: formattedDate,
    status,
    statusColor,
    items,
    totalAmount: Number(b.total) || 0,
    itemCount: items.reduce((sum, it) => sum + it.quantity, 0) || 1,
    deliveryAddress: b.delivery_address || b.address_id || 'Delivery Address',
    paymentMethod: b.payment_methode || 'Cash on Delivery',
    deliveryTime: deliveryTimeText,
    deliveryDate: b.delivery_date,
    scheduledTime: b.delivery_time || b.delivery_slot,
    deliveryType: (b.delivery_type as 'quick' | 'scheduled') || (b.delivery_slot && b.delivery_slot.includes(':') ? 'scheduled' : 'quick'),
    deliverySlot: b.delivery_slot,
    distanceKm: b.distance_km ? Number(b.distance_km) : undefined,
    deliveryCharge: Number(b.del_charge) || 0,
    handlingCharge: Number(b.handling_charge) || 0,
    couponAmount: Number(b.coupon_amount) || 0,
    couponId: b.coupon_id ? String(b.coupon_id) : undefined,
    walletUsed: b.wallet_used ? Number(b.wallet_used) : undefined,
  };
}

const OrdersContext = createContext<OrdersContextType | undefined>(undefined);

export const OrdersProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { addToCart, items: cartItems } = useCart();
  const { user, isLoggedIn, syncLocalWalletBalance } = useAuth();
  const isFetchingRef = useRef(false);

  const userId = user?.id;
  const userPhone = user?.phone;

  // Save to local storage for quick cached access
  const persistOrders = async (list: Order[]) => {
    try {
      await AsyncStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
    } catch (err) {
      console.warn('Failed to save orders locally:', err);
    }
  };

  // Fetch live orders from backend `order` table
  const fetchLiveOrders = useCallback(async () => {
    const targetUserId = userId || (isLoggedIn && userPhone ? userPhone : null);
    if (!targetUserId) {
      setOrders([]);
      return;
    }

    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);

    try {
      const cleanPhone = userPhone ? userPhone.replace(/[^0-9]/g, '') : undefined;
      const backendOrders = await fetchUserOrdersApi(targetUserId, cleanPhone);

      if (Array.isArray(backendOrders) && backendOrders.length > 0) {
        const mappedOrders = backendOrders.map(mapBackendOrderToOrder);
        setOrders(mappedOrders);
        persistOrders(mappedOrders);
      } else {
        setOrders([]);
      }
    } catch (err) {
      console.warn('Error loading live orders:', err);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [userId, userPhone, isLoggedIn]);

  useEffect(() => {
    fetchLiveOrders();
  }, [fetchLiveOrders]);

  // Place a new order into live MySQL `order` table
  const addOrder = async (
    orderData: Omit<Order, 'id' | 'orderNumber' | 'date'> & {
      deliveryCharge?: number;
      walletUsed?: number;
      couponId?: string;
      couponAmount?: number;
    }
  ): Promise<Order> => {
    const randomNum = Math.floor(10000 + Math.random() * 90000);
    const generatedOrderNumber = `${randomNum}`;
    const nowStr = 'Just Now';

    const optimisticOrder: Order = {
      ...orderData,
      id: `ord_${Date.now()}`,
      orderNumber: generatedOrderNumber,
      date: nowStr,
      status: 'Pending',
      statusColor: '#D97706',
    };

    // Immediately update local state so user sees order instantly
    setOrders((prev) => {
      const updated = [optimisticOrder, ...prev];
      persistOrders(updated);
      return updated;
    });

    // Call live backend API to insert into `order` and `cart` MySQL tables
    try {
      const targetUserId = user?.id || (user?.phone ? user.phone.replace(/[^0-9]/g, '') : '');
      const apiItems: PlaceOrderItem[] = orderData.items.map((it) => ({
        id: it.id,
        name: it.name,
        price: it.price,
        originalPrice: it.originalPrice,
        quantity: it.quantity,
        image: it.image,
        weight: it.weight,
        category: it.category,
      }));

      const res = await placeOrderApi({
        userId: targetUserId,
        userPhone: user?.phone,
        items: apiItems,
        totalAmount: orderData.totalAmount,
        deliveryAddress: orderData.deliveryAddress,
        paymentMethod: orderData.paymentMethod,
        deliveryCharge: orderData.deliveryCharge || 0,
        walletUsed: IS_FRUIT_MANDI ? orderData.walletUsed : undefined,
        couponId: orderData.couponId,
        couponAmount: orderData.couponAmount,
        orderNumber: generatedOrderNumber,
        deliveryType: orderData.deliveryType,
        deliveryDate: orderData.deliveryDate,
        deliverySlot: orderData.deliverySlot,
        distanceKm: orderData.distanceKm,
      });

      if (IS_FRUIT_MANDI && !res.success && orderData.walletUsed && orderData.walletUsed > 0) {
        setOrders((prev) => {
          const rolledBack = prev.filter((o) => o.id !== optimisticOrder.id);
          persistOrders(rolledBack);
          return rolledBack;
        });
        throw new Error(res.message || 'Unable to process wallet payment for this order.');
      }

      if (res.success && res.orderNumber) {
        const cleanOrderNum = String(res.orderNumber).replace(/^dbi-?/i, '');
        optimisticOrder.orderNumber = cleanOrderNum;
        if (res.orderId) {
          optimisticOrder.id = String(res.orderId);
        }
        if (IS_FRUIT_MANDI && res.newWalletBalance !== undefined) {
          syncLocalWalletBalance(res.newWalletBalance);
        } else if (IS_FRUIT_MANDI && orderData.walletUsed && orderData.walletUsed > 0) {
          fetchWalletDetailsApi(user?.id, user?.phone, user?.email)
            .then((w) => {
              if (w.success) syncLocalWalletBalance(w.walletBalance);
            })
            .catch(() => {});
        }
        setOrders((prev) => {
          const updated = prev.map((o) =>
            o.id === optimisticOrder.id ? { ...o, orderNumber: cleanOrderNum, id: res.orderId ? String(res.orderId) : o.id } : o
          );
          persistOrders(updated);
          return updated;
        });
      }
    } catch (err) {
      if (IS_FRUIT_MANDI && orderData.walletUsed && orderData.walletUsed > 0) {
        throw err;
      }
      console.warn('Live order placement background error:', err);
    }

    return optimisticOrder;
  };

  const reorder = async (orderId: string): Promise<ReorderResult> => {
    const targetOrder = orders.find((o) => o.id === orderId || o.orderNumber === orderId);
    if (!targetOrder || targetOrder.items.length === 0) {
      return {
        success: false,
        totalRequested: 0,
        addedCount: 0,
        alreadyInCartCount: 0,
        allAlreadyInCart: false,
        outOfStockCount: 0,
        priceChangedCount: 0,
        message: 'Order not found or has no items.',
        itemsAdded: [],
      };
    }

    // 1. Fetch live product catalog & live baskets in parallel to verify today's active prices and stock
    let liveCatalog: AppProduct[] = [];
    let liveBaskets: MobileBasket[] = [];

    try {
      const [cat, bsk] = await Promise.all([
        fetchAllProductsApi(),
        fetchBasketsApi().catch(() => []),
      ]);
      liveCatalog = cat || [];
      liveBaskets = bsk || [];
    } catch (e) {
      console.warn('reorder: failed to fetch live catalog, fallback to order prices', e);
    }

    // Fast lookup maps
    const productMap = new Map<string, AppProduct>();
    const productNameMap = new Map<string, AppProduct>();

    liveCatalog.forEach((p) => {
      productMap.set(String(p.id).toLowerCase(), p);
      if (p.name) {
        productNameMap.set(p.name.trim().toLowerCase(), p);
      }
    });

    const basketMap = new Map<string, MobileBasket>();
    const basketNameMap = new Map<string, MobileBasket>();

    liveBaskets.forEach((b) => {
      basketMap.set(String(b.id).toLowerCase(), b);
      if (b.name) {
        basketNameMap.set(b.name.trim().toLowerCase(), b);
      }
    });

    let addedCount = 0;
    let alreadyInCartCount = 0;
    let outOfStockCount = 0;
    let priceChangedCount = 0;
    const itemsAdded: ReorderResult['itemsAdded'] = [];

    for (const item of targetOrder.items) {
      const rawId = String(item.id || '').trim().toLowerCase();
      const cleanName = (item.name || '').trim().toLowerCase();
      const isBasketItem =
        rawId.startsWith('basket_') ||
        rawId.startsWith('custom_basket_') ||
        Boolean(item.productType === 'basket') ||
        cleanName.includes('basket');

      let currentPrice = Number(item.price) || 0;
      let currentOriginalPrice = item.originalPrice !== undefined ? Number(item.originalPrice) : undefined;
      let isAvailable = true;
      let resolvedImage = item.image;
      let resolvedWeight = item.weight;
      let resolvedCategory = item.category;

      if (isBasketItem) {
        // Match basket by ID or Name
        const basketCleanId = rawId.replace(/^custom_basket_|^basket_/i, '');
        const matchedBasket = basketMap.get(basketCleanId) || basketNameMap.get(cleanName);

        if (matchedBasket) {
          isAvailable = Number(matchedBasket.status) === 1;
          if (matchedBasket.selling_price && Number(matchedBasket.selling_price) > 0) {
            currentPrice = Number(matchedBasket.selling_price);
          }
          if (matchedBasket.mrp && Number(matchedBasket.mrp) > 0) {
            currentOriginalPrice = Number(matchedBasket.mrp);
          }
          if (matchedBasket.image) resolvedImage = matchedBasket.image;
          if (matchedBasket.weight) resolvedWeight = matchedBasket.weight;
        }
      } else {
        // Normal grocery product - match by clean ID or Name
        const cleanProdId = rawId.includes('_v')
          ? rawId.split('_v')[0]
          : rawId.includes('_')
          ? rawId.split('_')[0]
          : rawId;
        const cleanNameNoParen = cleanName.replace(/\s*\([^)]*\)\s*$/, '').trim();

        const matchedProduct =
          productMap.get(rawId) ||
          productMap.get(cleanProdId) ||
          productNameMap.get(cleanName) ||
          (cleanNameNoParen ? productNameMap.get(cleanNameNoParen) : undefined);

        if (matchedProduct) {
          // Check stock on product or variant if present
          const rawStock = (matchedProduct as any).stock ?? (matchedProduct as any).v_stock;
          const rawInStock = (matchedProduct as any).inStock;
          if (rawInStock === false || (rawStock !== undefined && Number(rawStock) <= 0)) {
            isAvailable = false;
          }
          // Get today's active price
          if (matchedProduct.price !== undefined && Number(matchedProduct.price) > 0) {
            currentPrice = Number(matchedProduct.price);
          }
          if (matchedProduct.originalPrice !== undefined && Number(matchedProduct.originalPrice) > 0) {
            currentOriginalPrice = Number(matchedProduct.originalPrice);
          }
          if (matchedProduct.image) resolvedImage = matchedProduct.image;
          if (matchedProduct.weight) resolvedWeight = matchedProduct.weight;
          if (matchedProduct.categoryName) resolvedCategory = matchedProduct.categoryName;
        } else if (IS_FRUIT_MANDI && liveCatalog.length > 0) {
          isAvailable = false;
        }
      }

      // If item is completely out of stock in today's active inventory, skip it
      if (!isAvailable) {
        outOfStockCount++;
        continue;
      }

      // Check if price changed compared to original order
      if (Math.abs(currentPrice - (Number(item.price) || 0)) > 0.01) {
        priceChangedCount++;
      }

      // OPTION 1: Check if product is ALREADY present in the active cart
      let wasAlreadyInCart = false;
      for (const [cKey, cItem] of Object.entries(cartItems || {})) {
        if (!cItem || cItem.quantity <= 0) continue;
        const cKeyLower = String(cKey).toLowerCase();
        const cNameLower = (cItem.name || '').trim().toLowerCase();

        if (
          cKeyLower === rawId ||
          cKeyLower === rawId.split('_v')[0] ||
          rawId === cKeyLower.split('_v')[0] ||
          (cleanName.length > 2 && cNameLower === cleanName)
        ) {
          wasAlreadyInCart = true;
          break;
        }
      }

      const qty = item.quantity && item.quantity > 0 ? item.quantity : 1;

      if (wasAlreadyInCart) {
        // Do NOT duplicate quantity in cart!
        alreadyInCartCount++;
        itemsAdded.push({
          name: item.name,
          oldPrice: Number(item.price) || 0,
          newPrice: currentPrice,
          quantity: qty,
          wasAlreadyInCart: true,
        });
      } else {
        // Add fresh item into cart with today's live price
        for (let i = 0; i < qty; i++) {
          addToCart({
            id: item.id,
            name: item.name,
            price: currentPrice, // TODAY'S LIVE PRICE!
            originalPrice: currentOriginalPrice,
            image: resolvedImage,
            weight: resolvedWeight,
            category: resolvedCategory,
          });
        }

        addedCount++;
        itemsAdded.push({
          name: item.name,
          oldPrice: Number(item.price) || 0,
          newPrice: currentPrice,
          quantity: qty,
          wasAlreadyInCart: false,
        });
      }
    }

    const allAlreadyInCart = targetOrder.items.length > 0 && alreadyInCartCount === targetOrder.items.length;

    if (addedCount === 0 && outOfStockCount > 0 && alreadyInCartCount === 0) {
      return {
        success: false,
        totalRequested: targetOrder.items.length,
        addedCount: 0,
        alreadyInCartCount: 0,
        allAlreadyInCart: false,
        outOfStockCount,
        priceChangedCount,
        message: 'All items in this order are currently out of stock.',
        itemsAdded: [],
      };
    }

    let summaryMessage = '';
    if (allAlreadyInCart) {
      summaryMessage = 'All items from this order are already in your cart.';
    } else if (alreadyInCartCount > 0) {
      summaryMessage = `${addedCount} items added to cart (${alreadyInCartCount} were already in cart).`;
    } else {
      summaryMessage = `${addedCount} items added to cart with today's live rates.`;
    }

    return {
      success: true,
      totalRequested: targetOrder.items.length,
      addedCount,
      alreadyInCartCount,
      allAlreadyInCart,
      outOfStockCount,
      priceChangedCount,
      message: summaryMessage,
      itemsAdded,
    };
  };

  const cancelOrder = async (orderId: string): Promise<boolean> => {
    const targetUserId = user?.id || (user?.phone ? user.phone.replace(/[^0-9]/g, '') : '');
    try {
      await cancelOrderApi(orderId, targetUserId);
    } catch (err) {
      console.warn('cancelOrderApi error:', err);
    }

    setOrders((prev) => {
      const updated = prev.map((o) =>
        o.id === orderId || o.orderNumber === orderId ? { ...o, status: 'Cancelled' as const, statusColor: '#EF4444' } : o
      );
      persistOrders(updated);
      return updated;
    });

    if (IS_FRUIT_MANDI) {
      fetchWalletDetailsApi(user?.id, user?.phone, user?.email)
        .then((w) => {
          if (w.success) syncLocalWalletBalance(w.walletBalance);
        })
        .catch(() => {});
    }
    return true;
  };

  const refreshOrders = useCallback(async () => {
    await fetchLiveOrders();
  }, [fetchLiveOrders]);

  const totalOrdersCount = useMemo(() => orders.length, [orders]);

  const contextValue = useMemo<OrdersContextType>(
    () => ({
      orders,
      isLoading,
      addOrder,
      reorder,
      cancelOrder,
      refreshOrders,
      totalOrdersCount,
    }),
    [orders, isLoading, addOrder, reorder, cancelOrder, refreshOrders, totalOrdersCount]
  );

  return <OrdersContext.Provider value={contextValue}>{children}</OrdersContext.Provider>;
};

export const useOrders = (): OrdersContextType => {
  const context = useContext(OrdersContext);
  if (!context) {
    throw new Error('useOrders must be used within an OrdersProvider');
  }
  return context;
};
