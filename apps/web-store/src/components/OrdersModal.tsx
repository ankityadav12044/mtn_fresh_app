import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { fetchUserOrders, validateReorderItemsApi } from '../api/api';
import type { Order, Product } from '../types';
import {
  X,
  Package,
  Clock,
  MapPin,
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Truck,
  ShoppingBag,
  RotateCcw,
  Gift,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import './OrdersModal.css';

const parseBundleItems = (raw?: string | any[]): Array<{ name: string; quantity?: string }> => {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .map((name) => ({ name }));
};

export const OrdersModal: React.FC = () => {
  const { user, isOrdersModalOpen, setIsOrdersModalOpen, openTrackingModal } = useAuth();
  const { addMultipleToCart, setIsCartOpen } = useCart();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'all' | 'active' | 'completed'>('all');
  const [reorderingOrderId, setReorderingOrderId] = useState<string | null>(null);
  const [reorderFeedback, setReorderFeedback] = useState<{
    orderId: string;
    type: 'success' | 'warning' | 'error';
    message: string;
  } | null>(null);
  const [expandedBasketOrderId, setExpandedBasketOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (isOrdersModalOpen && user) {
      loadOrders();
    }
  }, [isOrdersModalOpen, user]);

  const loadOrders = async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const data = await fetchUserOrders(user.user_id || user.mobile, user.mobile);
      setOrders(data);
    } catch (err) {
      console.warn('Failed to load orders', err);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleBasketExpand = (orderId: string) => {
    setExpandedBasketOrderId((prev) => (prev === orderId ? null : orderId));
  };

  const handleReorder = async (order: Order) => {
    if (!order.items || order.items.length === 0) {
      setReorderFeedback({
        orderId: order.id,
        type: 'error',
        message: 'No item records found in this order to reorder.',
      });
      return;
    }

    setReorderingOrderId(order.id);
    setReorderFeedback(null);

    try {
      // 1. Live stock and current prices verification from backend
      const valResult = await validateReorderItemsApi(order.items);

      if (!valResult.success && (!valResult.items || valResult.items.length === 0)) {
        setReorderFeedback({
          orderId: order.id,
          type: 'error',
          message: valResult.message || 'Unable to check live stock and prices right now.',
        });
        setReorderingOrderId(null);
        return;
      }

      const availableItems = (valResult.items || []).filter((it) => it.available);

      if (availableItems.length === 0) {
        setReorderFeedback({
          orderId: order.id,
          type: 'error',
          message: 'Sorry! All items from this order are currently out of stock.',
        });
        setReorderingOrderId(null);
        return;
      }

      // 2. Prepare items for active cart with real-time validated prices & stock
      const cartProductsToAdd = availableItems.map((it) => {
        const isBasket =
          it.product_type === 'basket' ||
          String(it.id).includes('basket') ||
          String(it.name).toLowerCase().includes('basket');

        const prod: Product = {
          id: String(it.id),
          name: it.name,
          image: it.image || '',
          images: it.image ? [it.image] : [],
          categoryId: 'all',
          mrp: it.currentMrp || it.currentPrice,
          price: it.currentPrice,
          discountPercentage:
            it.currentMrp > it.currentPrice
              ? Math.max(0, Math.round(((it.currentMrp - it.currentPrice) / it.currentMrp) * 100))
              : 0,
          unit: it.unit || (isBasket ? '1 basket' : '1 unit'),
          quantity: String(it.quantity || '1'),
          inStock: true,
          variants: [],
          productType: isBasket ? 'basket' : 'regular',
          bundleItems: it.bundle_items,
        };

        return {
          product: prod,
          quantity: it.nop || 1,
        };
      });

      addMultipleToCart(cartProductsToAdd);

      let feedbackMsg = `${availableItems.length} item${availableItems.length > 1 ? 's' : ''} added to your cart!`;
      if (valResult.unavailableCount && valResult.unavailableCount > 0) {
        feedbackMsg += ` (${valResult.unavailableCount} item was unavailable)`;
      } else if (valResult.anyPriceChanged) {
        feedbackMsg += ` (Updated to today's live price)`;
      }

      setReorderFeedback({
        orderId: order.id,
        type: valResult.unavailableCount ? 'warning' : 'success',
        message: feedbackMsg,
      });

      // Smooth transition: close orders modal and slide-in cart drawer
      setTimeout(() => {
        setIsOrdersModalOpen(false);
        setIsCartOpen(true);
      }, 500);
    } catch (err: any) {
      setReorderFeedback({
        orderId: order.id,
        type: 'error',
        message: err.message || 'Error occurred while processing reorder.',
      });
    } finally {
      setReorderingOrderId(null);
    }
  };

  if (!isOrdersModalOpen || !user) return null;

  const getStatusBadge = (status: string) => {
    const s = (status || 'pending').toLowerCase();
    if (s.includes('deliver') || s === 'completed') {
      return (
        <span className="order-status-pill status-delivered">
          <CheckCircle2 size={12} /> Delivered
        </span>
      );
    }
    if (s.includes('dispatch') || s.includes('out')) {
      return (
        <span className="order-status-pill status-dispatch">
          <Truck size={12} /> Out for Delivery
        </span>
      );
    }
    if (s.includes('confirm')) {
      return (
        <span className="order-status-pill status-confirmed">
          <CheckCircle2 size={12} /> Confirmed
        </span>
      );
    }
    if (s.includes('cancel')) {
      return (
        <span className="order-status-pill status-cancelled">
          <AlertCircle size={12} /> Cancelled
        </span>
      );
    }
    return (
      <span className="order-status-pill status-pending">
        <Clock size={12} /> Preparing Order
      </span>
    );
  };

  const filteredOrders = orders.filter((o) => {
    const s = (o.status || 'pending').toLowerCase();
    const isCompleted = s.includes('deliver') || s === 'completed';
    if (activeTab === 'active') return !isCompleted && !s.includes('cancel');
    if (activeTab === 'completed') return isCompleted;
    return true;
  });

  return (
    <div className="orders-modal-backdrop" onClick={() => setIsOrdersModalOpen(false)}>
      <div className="orders-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="orders-modal-header">
          <div className="orders-header-title">
            <Package size={22} className="orders-header-icon" />
            <div>
              <h3>My Orders</h3>
              <p className="orders-header-sub">Track live deliveries and view past invoices</p>
            </div>
          </div>
          <button
            className="orders-close-btn"
            onClick={() => setIsOrdersModalOpen(false)}
            title="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* Status Filter Tabs */}
        <div className="orders-filter-tabs">
          <button
            type="button"
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            All Orders ({orders.length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            Active Deliveries ({orders.filter((o) => !o.status?.toLowerCase().includes('deliver') && !o.status?.toLowerCase().includes('cancel')).length})
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === 'completed' ? 'active' : ''}`}
            onClick={() => setActiveTab('completed')}
          >
            Past Delivered ({orders.filter((o) => o.status?.toLowerCase().includes('deliver') || o.status?.toLowerCase() === 'completed').length})
          </button>
        </div>

        {/* Content Body */}
        <div className="orders-modal-body">
          {isLoading ? (
            <div className="orders-loading-state">
              <div className="orders-spinner" />
              <p>Fetching your fresh orders...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="orders-empty-state">
              <div className="empty-icon-wrap">
                <ShoppingBag size={48} />
              </div>
              <h4>No orders found</h4>
              <p>
                {activeTab === 'all'
                  ? "You haven't placed any farm-fresh orders yet."
                  : `No ${activeTab} orders right now.`}
              </p>
              <button
                type="button"
                className="btn-start-shopping"
                onClick={() => setIsOrdersModalOpen(false)}
              >
                Browse Farm Produce
              </button>
            </div>
          ) : (
            <div className="orders-list">
              {filteredOrders.map((order) => {
                const cleanId = String(order.idfr || order.id).replace(/[^0-9]/g, '');
                const s = (order.status || 'pending').toLowerCase();
                const isDelivered = s.includes('deliver') || s === 'completed';

                const isBasketOrder =
                  String(order.order_type).toLowerCase().includes('basket') ||
                  (order.items || []).some(
                    (it) =>
                      String(it.product_type).toLowerCase() === 'basket' ||
                      String(it.p_id || it.id).toLowerCase().includes('basket') ||
                      String(it.name).toLowerCase().includes('basket') ||
                      String(it.name).toLowerCase().includes('hamper')
                  );

                const basketItem = isBasketOrder
                  ? (order.items || []).find(
                      (it) =>
                        String(it.product_type).toLowerCase() === 'basket' ||
                        String(it.p_id || it.id).toLowerCase().includes('basket') ||
                        String(it.name).toLowerCase().includes('basket') ||
                        String(it.name).toLowerCase().includes('hamper')
                    ) || order.items?.[0]
                  : null;

                const bundleItems = basketItem ? parseBundleItems(basketItem.bundle_items) : [];
                const isExpanded = expandedBasketOrderId === order.id;

                return (
                  <div key={order.id} className="order-history-card">
                    {/* Order Top Meta */}
                    <div className="order-card-top">
                      <div className="order-id-meta">
                        <span className="order-id-label">Order #{cleanId}</span>
                        <span className="order-timestamp">
                          {order.date} {order.time ? `• ${order.time}` : ''}
                        </span>
                      </div>
                      <div className="order-badges-wrap">
                        {/* 1. Distinct Order Type Badge */}
                        <span
                          className={`order-type-badge ${isBasketOrder ? 'badge-basket' : 'badge-grocery'}`}
                        >
                          {isBasketOrder ? (
                            <>
                              <Gift size={12} /> My Basket
                            </>
                          ) : (
                            <>
                              <ShoppingBag size={12} /> All Products
                            </>
                          )}
                        </span>
                        {/* 2. Order Status Badge */}
                        {getStatusBadge(order.status)}
                      </div>
                    </div>

                    {/* Delivery & Payment Pills */}
                    <div className="order-card-chips">
                      <div className="order-chip">
                        <Clock size={13} />
                        <span>
                          {order.delivery_type === 'quick'
                            ? '⚡ Quick Delivery (10-15m)'
                            : `${order.delivery_date || 'Scheduled'} (${order.delivery_slot || 'Morning'})`}
                        </span>
                      </div>
                      <div className="order-chip">
                        <CreditCard size={13} />
                        <span>{order.payment_methode || 'Cash on Delivery'}</span>
                      </div>
                    </div>

                    {/* Address snippet */}
                    {order.address_id && (
                      <div className="order-address-snippet">
                        <MapPin size={13} />
                        <span>{order.address_id}</span>
                      </div>
                    )}

                    {/* Items Section: Distinct for Basket vs All Products */}
                    {isBasketOrder && basketItem ? (
                      <div className="order-basket-item-box">
                        <div className="order-basket-main-row">
                          <div className="order-basket-thumb-wrap">
                            {basketItem.image ? (
                              <img src={basketItem.image} alt={basketItem.name} />
                            ) : (
                              <div className="basket-placeholder-icon">
                                <Gift size={22} />
                              </div>
                            )}
                          </div>
                          <div className="order-basket-info">
                            <h4 className="order-basket-title">{basketItem.name}</h4>
                            <p className="order-basket-sub">
                              {basketItem.weight || 'Gift Basket'} • Qty: {basketItem.nop || 1}
                            </p>
                          </div>
                          {bundleItems.length > 0 && (
                            <button
                              type="button"
                              className="btn-toggle-basket-contents"
                              onClick={() => toggleBasketExpand(order.id)}
                            >
                              <span>{bundleItems.length} Items</span>
                              {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                            </button>
                          )}
                        </div>

                        {/* Collapsible Included Fruits / Items in Basket */}
                        {isExpanded && bundleItems.length > 0 && (
                          <div className="basket-contents-dropdown animate-fadeIn">
                            <span className="basket-contents-label">Includes in this Hamper:</span>
                            <div className="basket-contents-chips">
                              {bundleItems.map((bIt, bIdx) => (
                                <span key={bIdx} className="basket-content-chip">
                                  {bIt.name} {bIt.quantity ? `(${bIt.quantity})` : ''}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ) : order.items && order.items.length > 0 ? (
                      <div className="order-items-snippet">
                        <div className="order-items-thumbs">
                          {order.items.slice(0, 4).map((item, idx) => (
                            <div key={idx} className="order-item-thumb-box" title={item.name}>
                              {item.image ? (
                                <img src={item.image} alt={item.name} />
                              ) : (
                                <div className="thumb-placeholder">{item.name[0]}</div>
                              )}
                              <span className="thumb-qty-badge">{item.nop}x</span>
                            </div>
                          ))}
                          {order.items.length > 4 && (
                            <span className="more-items-chip">+{order.items.length - 4} more</span>
                          )}
                        </div>
                        <div className="order-items-text-summary">
                          {order.items.map((i) => `${i.name} (${i.nop}x)`).join(', ')}
                        </div>
                      </div>
                    ) : null}

                    {/* Reorder feedback banner (price change, out of stock alert) */}
                    {reorderFeedback && reorderFeedback.orderId === order.id && (
                      <div className={`reorder-feedback-alert feedback-${reorderFeedback.type} animate-fadeIn`}>
                        {reorderFeedback.type === 'error' ? (
                          <AlertCircle size={15} />
                        ) : reorderFeedback.type === 'warning' ? (
                          <AlertTriangle size={15} />
                        ) : (
                          <CheckCircle2 size={15} />
                        )}
                        <span>{reorderFeedback.message}</span>
                      </div>
                    )}

                    {/* Order Footer with Track & Reorder Buttons */}
                    <div className="order-card-footer">
                      <div className="order-footer-actions">
                        <button
                          type="button"
                          className="btn-track-order-pill"
                          onClick={() => openTrackingModal(order)}
                        >
                          <Truck size={14} />
                          <span>Track Order</span>
                        </button>

                        {/* REORDER BUTTON: ONLY visible when status is DELIVERED */}
                        {isDelivered && (
                          <button
                            type="button"
                            className={`btn-reorder-pill ${isBasketOrder ? 'btn-reorder-basket' : ''}`}
                            disabled={reorderingOrderId === order.id}
                            onClick={() => handleReorder(order)}
                            title="Reorder this delivery with current live prices"
                          >
                            {reorderingOrderId === order.id ? (
                              <>
                                <Loader2 size={13} className="spin-icon" />
                                <span>Checking Stock...</span>
                              </>
                            ) : (
                              <>
                                <RotateCcw size={13} />
                                <span>{isBasketOrder ? 'Reorder Basket' : 'Reorder Items'}</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>

                      <div className="order-total-block">
                        <span className="order-total-label">Total Amount</span>
                        <span className="order-total-val">₹{Math.round(order.total)}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
