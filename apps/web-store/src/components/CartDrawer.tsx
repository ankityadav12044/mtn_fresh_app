import React, { useState, useEffect, useRef } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import {
  X,
  ShoppingBag,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Tag,
  Trash2,
  CheckCircle2,
  Clock,
  Zap,
  Calendar,
  AlertTriangle,
  MapPin,
  Crosshair,
  Loader2,
  CreditCard,
  Banknote,
  Package,
} from 'lucide-react';
import {
  fetchDeliverySlotSettings,
  DEFAULT_DELIVERY_SLOT_SETTINGS,
  calculateRoadDistanceKm,
  fetchUserAddresses,
  saveUserAddress,
  placeOrderApi,
  fetchCoupons,
} from '../api/api';
import type { DeliverySlotSettings, UserAddress, PlaceOrderParams, Coupon } from '../types';
import './CartDrawer.css';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    updateQuantity,
    removeFromCart,
    clearCart,
    totalItems,
    totalAmount,
    totalSavings,
  } = useCart();

  const { user, isAuthenticated, openLoginModal, openOrdersModal } = useAuth();

  // Drawer View State: 'cart' | 'checkout' | 'success'
  const [drawerView, setDrawerView] = useState<'cart' | 'checkout' | 'success'>('cart');

  const [promoCode, setPromoCode] = useState('');
  const [discountApplied, setDiscountApplied] = useState(0);
  const [promoMessage, setPromoMessage] = useState('');
  const [availableCoupons, setAvailableCoupons] = useState<Coupon[]>([]);

  // Delivery slot states
  const [slotSettings, setSlotSettings] = useState<DeliverySlotSettings>(DEFAULT_DELIVERY_SLOT_SETTINGS);
  const [userDistance, setUserDistance] = useState<number | null>(null);
  const [deliveryAddressLabel, setDeliveryAddressLabel] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('user_delivery_address');
      return saved && saved !== 'Detect Delivery Location' ? saved : '';
    } catch {
      return '';
    }
  });
  const [isDetectingLocation, setIsDetectingLocation] = useState<boolean>(false);
  const [locationStatus, setLocationStatus] = useState<string>('');
  const [deliveryType, setDeliveryType] = useState<'quick' | 'scheduled'>('quick');
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlot, setSelectedSlot] = useState<string>('');

  // Checkout Specific States
  const [savedAddresses, setSavedAddresses] = useState<UserAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [showNewAddressForm, setShowNewAddressForm] = useState<boolean>(false);
  const [newHouseNo, setNewHouseNo] = useState<string>('');
  const [newStreet, setNewStreet] = useState<string>('');
  const [newArea, setNewArea] = useState<string>('');
  const [newLandmark, setNewLandmark] = useState<string>('');
  const [newCity, setNewCity] = useState<string>('');
  const [newPinCode, setNewPinCode] = useState<string>('');
  const [newAddressType, setNewAddressType] = useState<'Home' | 'Office' | 'Other'>('Home');
  const [isSavingAddress, setIsSavingAddress] = useState<boolean>(false);

  // Payment Method Selection: 'COD' or 'Online' (Direct - No Wallet)
  const [paymentMethod, setPaymentMethod] = useState<'Cash on Delivery (COD)' | 'Online Payment (UPI / Cards)'>('Cash on Delivery (COD)');

  // Order Placement Processing
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string>('');
  const [placedOrderInfo, setPlacedOrderInfo] = useState<{
    orderNumber: string;
    address: string;
    paymentMethod: string;
    deliveryTiming: string;
    total: number;
  } | null>(null);

  // Refs for guaranteed scroll control
  const drawerPanelRef = useRef<HTMLDivElement>(null);
  const checkoutContentRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to top when switching to checkout view
  useEffect(() => {
    if (drawerView === 'checkout') {
      if (checkoutContentRef.current) checkoutContentRef.current.scrollTop = 0;
      if (drawerPanelRef.current) drawerPanelRef.current.scrollTop = 0;
    }
  }, [drawerView]);

  // Reset drawer view when cart is opened or closed, and auto-prefill copied coupon
  useEffect(() => {
    if (!isCartOpen) {
      if (drawerView !== 'success') {
        setDrawerView('cart');
      }
      setOrderError('');
    } else {
      try {
        const copied = localStorage.getItem('dbi_copied_coupon');
        if (copied && !promoCode) {
          setPromoCode(copied);
        }
      } catch {}
    }
  }, [isCartOpen]);

  // Load Delivery Slot Settings & Dynamic Coupons on mount
  useEffect(() => {
    fetchCoupons().then((list) => {
      if (Array.isArray(list)) setAvailableCoupons(list);
    }).catch(() => {});

    fetchDeliverySlotSettings().then((settings) => {
      if (settings) {
        setSlotSettings(settings);
        if (settings.dates && settings.dates.length > 0) {
          setSelectedDate(settings.dates[0].date);
        }
        if (settings.time_slots && settings.time_slots.length > 0) {
          setSelectedSlot(settings.time_slots[0].slot);
        }

        // Only restore previous coordinates if user is currently logged in!
        if (user && (user.user_id || user.mobile)) {
          try {
            const savedCoords = localStorage.getItem('user_live_coords');
            if (savedCoords) {
              const parsed = JSON.parse(savedCoords);
              if (parsed.lat && parsed.lng) {
                const dist = calculateRoadDistanceKm(
                  settings.store_lat || 25.594095,
                  settings.store_lng || 85.137566,
                  parsed.lat,
                  parsed.lng,
                  settings.road_factor || 1.25
                );
                setUserDistance(dist);
                return;
              }
            }
          } catch {
            // ignore
          }
        }

        // Guest / Default state: Clean null distance without fake km
        setUserDistance(null);
        setDeliveryType('quick');
      }
    });
  }, [user]);

  // Reset location & distance when user logs out or is guest
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setUserDistance(null);
      setDeliveryType('quick');
      setDeliveryAddressLabel('');
      setLocationStatus('');
      setSavedAddresses([]);
      setSelectedAddressId('');
    }
  }, [isAuthenticated, user]);

  // Listen to address change events across components (Navbar, ProfileModal)
  useEffect(() => {
    const onAddrUpdate = (e: any) => {
      if (e?.detail?.address) {
        setDeliveryAddressLabel(e.detail.address);
      } else {
        const saved = localStorage.getItem('user_delivery_address');
        if (saved && saved !== 'Detect Delivery Location') {
          setDeliveryAddressLabel(saved);
        } else if (!isAuthenticated) {
          setDeliveryAddressLabel('');
        }
      }
      if (e?.detail?.distance !== undefined) {
        setUserDistance(e.detail.distance);
      }
    };
    window.addEventListener('dbi_address_updated', onAddrUpdate);
    return () => window.removeEventListener('dbi_address_updated', onAddrUpdate);
  }, [isAuthenticated]);

  // Load User Addresses when user logs in or switches to checkout
  useEffect(() => {
    if (user && (user.user_id || user.mobile)) {
      loadAddresses();
    }
  }, [user, drawerView]);

  const loadAddresses = async () => {
    if (!user) return;
    try {
      const addrs = await fetchUserAddresses(user.user_id || user.mobile, user.mobile);
      setSavedAddresses(addrs);
      if (addrs.length > 0) {
        setSelectedAddressId(addrs[0].id);
        setShowNewAddressForm(false);
        const primary = addrs[0];
        const label = primary.area ? `${primary.area}, ${primary.city || 'Patna'}` : primary.fullAddress;
        setDeliveryAddressLabel(label);
        try {
          localStorage.setItem('user_delivery_address', label);
          window.dispatchEvent(new CustomEvent('dbi_address_updated', { detail: { address: label } }));
        } catch {}
      } else {
        setShowNewAddressForm(true);
      }
    } catch (err) {
      console.warn('Failed to fetch addresses', err);
    }
  };

  // GPS Auto-detect
  const handleDetectLocation = (explicitSettings?: DeliverySlotSettings) => {
    if (!navigator.geolocation) {
      setLocationStatus('⚠️ Geolocation not supported by your browser');
      return;
    }
    setIsDetectingLocation(true);
    setLocationStatus('📍 Detecting live GPS...');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const uLat = pos.coords.latitude;
        const uLng = pos.coords.longitude;
        const currentSettings = explicitSettings || slotSettings;
        const sLat = currentSettings.store_lat || 25.594095;
        const sLng = currentSettings.store_lng || 85.137566;
        const factor = currentSettings.road_factor || 1.25;

        const calculated = calculateRoadDistanceKm(sLat, sLng, uLat, uLng, factor);
        setUserDistance(calculated);
        setIsDetectingLocation(false);
        const label = `Live GPS (${calculated} km from store)`;
        setDeliveryAddressLabel(label);
        setLocationStatus(`✅ GPS detected: ${calculated} km from store`);

        try {
          localStorage.setItem('user_live_coords', JSON.stringify({ lat: uLat, lng: uLng, distance: calculated }));
          localStorage.setItem('user_delivery_address', label);
          window.dispatchEvent(
            new CustomEvent('dbi_address_updated', { detail: { address: label, distance: calculated } })
          );
        } catch {
          // ignore
        }

        setTimeout(() => setLocationStatus(''), 4000);
      },
      (err) => {
        setIsDetectingLocation(false);
        if (err?.code === 1) {
          setLocationStatus('⚠️ Location permission denied.');
        } else {
          setLocationStatus('⚠️ Unable to fetch GPS location.');
        }
        setTimeout(() => setLocationStatus(''), 4000);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  // Automatically trigger GPS detection whenever user enters / opens cart drawer
  useEffect(() => {
    if (isCartOpen) {
      handleDetectLocation();
    }
  }, [isCartOpen]);

  const quickLimit = Number(slotSettings.quick_delivery_max_km) || 5.0;
  const scheduledLimit = Number(slotSettings.scheduled_delivery_max_km) || 15.0;

  // Real eligibility: if distance not measured yet (guest/no GPS), default to quick delivery eligible
  const isQuickEligible =
    userDistance === null || (userDistance <= quickLimit && Boolean(slotSettings.quick_delivery_enabled));
  const isScheduledEligible =
    userDistance === null || (userDistance <= scheduledLimit && Boolean(slotSettings.scheduled_delivery_enabled));
  const isOutOfRange = userDistance !== null && userDistance > scheduledLimit;

  // Auto-switch to scheduled if distance exceeds quick limit
  useEffect(() => {
    if (userDistance !== null && !isQuickEligible && isScheduledEligible) {
      setDeliveryType('scheduled');
    }
  }, [isQuickEligible, isScheduledEligible, userDistance]);

  if (!isCartOpen) return null;

  const FREE_DELIVERY_THRESHOLD = 199;
  const isFreeDelivery = totalAmount >= FREE_DELIVERY_THRESHOLD;
  const amountNeededForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - totalAmount);
  const deliveryFee = totalItems > 0 ? (isFreeDelivery ? 0 : 25) : 0;
  const handlingFee = totalItems > 0 ? 4 : 0;
  const grandTotal = Math.max(0, totalAmount + deliveryFee + handlingFee - discountApplied);

  const handleApplyPromo = () => {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return;

    // Check dynamic coupons from database first
    const matched = availableCoupons.find((c) => c.code.toUpperCase() === clean);
    if (matched) {
      if (matched.minimum_purchase > 0 && totalAmount < matched.minimum_purchase) {
        setPromoMessage(`⚠️ Minimum order value of ₹${matched.minimum_purchase} required for ${matched.code}.`);
        setDiscountApplied(0);
        return;
      }
      const disc = matched.discount_type === 'percentage'
        ? Math.round((totalAmount * matched.amount) / 100)
        : matched.amount;
      setDiscountApplied(disc);
      setPromoMessage(`🎉 ${matched.code} applied! You saved ₹${disc}.`);
      return;
    }

    // Fallback static codes
    if (clean === 'MTNFRESH100' && totalAmount >= 299) {
      setDiscountApplied(100);
      setPromoMessage('🎉 MTNFRESH100 applied! You saved ₹100.');
    } else if (clean === 'FIRST50' && totalAmount >= 149) {
      setDiscountApplied(50);
      setPromoMessage('🎉 FIRST50 applied! You saved ₹50.');
    } else if (clean === 'FRESH20' || clean === 'MTN50' || clean === 'DBI50') {
      const disc = (clean === 'MTN50' || clean === 'DBI50') ? 50 : Math.round(totalAmount * 0.1);
      setDiscountApplied(disc);
      setPromoMessage(`🎉 ${clean} applied! You saved ₹${disc}.`);
    } else {
      setPromoMessage('❌ Invalid coupon or minimum cart value not met.');
      setDiscountApplied(0);
    }
  };

  // Step 1: Click "Proceed to Checkout" from Cart
  const handleProceedToCheckout = () => {
    if (isOutOfRange) return;

    // CHECK LOGIN: If user is not logged in, ask to login first!
    if (!isAuthenticated || !user) {
      openLoginModal();
      return;
    }

    setOrderError('');
    setDrawerView('checkout');

    // Immediate guaranteed scroll reset so user never has to scroll up
    requestAnimationFrame(() => {
      if (checkoutContentRef.current) checkoutContentRef.current.scrollTop = 0;
      if (drawerPanelRef.current) drawerPanelRef.current.scrollTop = 0;
    });
  };

  // Save New Address
  const handleSaveNewAddress = async () => {
    if (!user) return;
    if (!newStreet.trim() && !newArea.trim()) {
      setOrderError('Please enter street or area name.');
      return;
    }
    setIsSavingAddress(true);
    setOrderError('');
    try {
      const res = await saveUserAddress({
        userId: user.user_id || user.mobile,
        username: user.full_name || 'Customer',
        mobile: user.mobile,
        houseNo: newHouseNo,
        buildingName: newStreet,
        area: newArea,
        landmark: newLandmark,
        city: newCity.trim() || 'Patna',
        state: 'Bihar',
        pinCode: newPinCode.trim() || '800001',
        addressType: newAddressType,
      });

      if (res.success && res.address) {
        setSavedAddresses((prev) => [res.address!, ...prev]);
        setSelectedAddressId(res.address.id);
        setShowNewAddressForm(false);
        const label = res.address.area ? `${res.address.area}, ${res.address.city || 'Patna'}` : res.address.fullAddress;
        setDeliveryAddressLabel(label);
        try {
          localStorage.setItem('user_delivery_address', label);
          window.dispatchEvent(new CustomEvent('dbi_address_updated', { detail: { address: label } }));
        } catch {}
        setNewHouseNo('');
        setNewStreet('');
        setNewArea('');
        setNewLandmark('');
        setNewCity('');
        setNewPinCode('');
      } else {
        setOrderError(res.message || 'Failed to save address');
      }
    } catch (err: any) {
      setOrderError(err.message || 'Error saving address');
    } finally {
      setIsSavingAddress(false);
    }
  };

  // Step 2: Final Place Order (Save to Database)
  const handleFinalPlaceOrder = async () => {
    if (!user) {
      openLoginModal();
      return;
    }

    // Determine delivery address string
    let finalAddressText = '';
    const chosen = savedAddresses.find((a) => a.id === selectedAddressId);
    if (chosen) {
      finalAddressText = chosen.fullAddress;
    } else if (newStreet.trim() || newArea.trim()) {
      finalAddressText = [newHouseNo, newStreet, newLandmark, newArea, newCity.trim() || 'Patna', newPinCode.trim()]
        .filter(Boolean)
        .join(', ');
    } else if (savedAddresses.length > 0) {
      finalAddressText = savedAddresses[0].fullAddress;
    } else {
      setOrderError('⚠️ Please select or enter a delivery address.');
      return;
    }

    setIsPlacingOrder(true);
    setOrderError('');

    const deliveryTimingText =
      deliveryType === 'quick'
        ? `⚡ Quick Delivery (${slotSettings.quick_delivery_time_text || '10 - 15 Mins'})`
        : `📅 ${slotSettings.dates.find((d) => d.date === selectedDate)?.display || selectedDate || 'Tomorrow'} • ${selectedSlot || 'Morning Slot'}`;

    try {
      const orderPayload: PlaceOrderParams = {
        userId: String(user.user_id || user.mobile),
        deliveryAddress: finalAddressText,
        totalAmount: grandTotal,
        paymentMethod: paymentMethod,
        deliveryCharge: deliveryFee,
        deliveryType: deliveryType,
        deliveryDate: deliveryType === 'quick' ? 'Today' : selectedDate || 'Tomorrow',
        deliverySlot: deliveryType === 'quick' ? (slotSettings.quick_delivery_time_text || '10-15 Mins') : selectedSlot || 'Morning Slot',
        distanceKm: userDistance ?? 0,
        couponId: discountApplied > 0 ? promoCode : undefined,
        couponAmount: discountApplied > 0 ? discountApplied : undefined,
        items: cart.map((item) => ({
          id: String(item.product.id),
          p_id: String(item.product.id),
          name: item.product.name,
          image: item.product.image,
          image_path: item.product.image,
          weight: `${item.product.quantity} ${item.product.unit}`,
          quantity: item.quantity,
          nop: item.quantity,
          price: item.product.price,
          selling_price: item.product.price,
          originalPrice: item.product.mrp,
          mrp: item.product.mrp,
          productType: (item.product as any).productType || (String(item.product.id).toLowerCase().includes('basket') ? 'basket' : 'regular'),
          bundleItems: (item.product as any).bundleItems || (item.product as any).items || undefined,
        })),
      };

      const res = await placeOrderApi(orderPayload);

      if (res.success) {
        // Only numeric order number (NO 'DBI-')
        const pureNumberId = String(res.orderNumber || Math.floor(100000 + Math.random() * 900000)).replace(/[^0-9]/g, '');

        setPlacedOrderInfo({
          orderNumber: pureNumberId,
          address: finalAddressText,
          paymentMethod: paymentMethod,
          deliveryTiming: deliveryTimingText,
          total: grandTotal,
        });

        clearCart();
        setDrawerView('success');
      } else {
        setOrderError(res.message || 'Unable to place order. Please try again.');
      }
    } catch (err: any) {
      setOrderError(err.message || 'Something went wrong while placing your order.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const selectedAddressObj = savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0];

  return (
    <div className="cart-backdrop" onClick={() => setIsCartOpen(false)}>
      <div className="cart-drawer-panel" ref={drawerPanelRef} onClick={(e) => e.stopPropagation()}>
        {/* ========================================================
            HEADER
            ======================================================== */}
        <div className="drawer-header">
          <div className="drawer-title-box">
            {drawerView === 'checkout' ? (
              <>
                <button
                  type="button"
                  className="checkout-header-btn"
                  onClick={() => setDrawerView('cart')}
                  title="Back to Cart"
                >
                  <ArrowLeft size={18} />
                </button>
                <div>
                  <h3>Checkout</h3>
                  <p className="items-count-text">Confirm Delivery & Payment</p>
                </div>
              </>
            ) : drawerView === 'success' ? (
              <div>
                <h3>Order Confirmed</h3>
                <p className="items-count-text">Thank you for ordering fresh</p>
              </div>
            ) : (
              <>
                <ShoppingBag size={22} className="bag-icon" />
                <div>
                  <h3>My Cart</h3>
                  <p className="items-count-text">
                    {totalItems} {totalItems === 1 ? 'item' : 'items'} in your cart
                  </p>
                </div>
              </>
            )}
          </div>
          <button className="btn-close-drawer" onClick={() => setIsCartOpen(false)}>
            <X size={20} />
          </button>
        </div>

        {/* ========================================================
            VIEW 1: ORDER SUCCESS
            ======================================================== */}
        {drawerView === 'success' && placedOrderInfo ? (
          <div className="order-success-view animate-fade-in">
            <div className="success-icon-box">
              <CheckCircle2 size={64} />
            </div>
            <h2>Order Placed Successfully!</h2>
            <p>Your order is confirmed and being prepared farm-fresh for you.</p>

            {/* Pure numeric Order ID (NO 'DBI-') */}
            <div className="success-badge">Order ID: #{placedOrderInfo.orderNumber}</div>

            {/* Order Details Card */}
            <div className="order-success-details-card">
              <div className="success-detail-row">
                <Clock size={16} />
                <span>
                  <strong>Delivery:</strong> {placedOrderInfo.deliveryTiming}
                </span>
              </div>
              <div className="success-detail-row">
                <MapPin size={16} />
                <span>
                  <strong>Address:</strong> {placedOrderInfo.address}
                </span>
              </div>
              <div className="success-detail-row">
                <CreditCard size={16} />
                <span>
                  <strong>Payment:</strong> {placedOrderInfo.paymentMethod}
                </span>
              </div>
              <div className="success-detail-row">
                <Package size={16} />
                <span>
                  <strong>Amount Paid:</strong> ₹{Math.round(placedOrderInfo.total)}
                </span>
              </div>
            </div>

            {/* Actions: View My Orders or Continue */}
            <div className="success-actions-row">
              <button
                type="button"
                className="btn-view-orders-cta"
                onClick={() => {
                  setIsCartOpen(false);
                  setDrawerView('cart');
                  openOrdersModal();
                }}
              >
                View My Orders
              </button>
              <button
                type="button"
                className="btn-continue-shopping"
                onClick={() => {
                  setDrawerView('cart');
                  setIsCartOpen(false);
                }}
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : drawerView === 'checkout' ? (
          /* ========================================================
             VIEW 2: CHECKOUT (ADDRESS & PAYMENT)
             ======================================================== */
          <>
            <div className="checkout-panel-content" ref={checkoutContentRef}>
              {/* Error Alert */}
              {orderError && (
                <div className="checkout-error-banner animate-shake">
                  {orderError}
                </div>
              )}

              {/* 1. Delivery Address Card */}
              <div className="checkout-section-card">
                <div className="checkout-section-title">
                  <div className="checkout-section-title-left">
                    <MapPin size={18} className="checkout-section-icon" />
                    <h4>Delivery Address</h4>
                  </div>
                  {savedAddresses.length > 0 && (
                    <button
                      type="button"
                      className="btn-toggle-new-addr"
                      onClick={() => setShowNewAddressForm(!showNewAddressForm)}
                    >
                      {showNewAddressForm ? 'Cancel' : '+ Add New'}
                    </button>
                  )}
                </div>

                {/* Saved addresses options */}
                {!showNewAddressForm && savedAddresses.length > 0 && (
                  <div className="saved-addresses-list">
                    {savedAddresses.map((addr) => (
                      <div
                        key={addr.id}
                        className={`address-option-card ${selectedAddressId === addr.id ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedAddressId(addr.id);
                          const label = addr.area ? `${addr.area}, ${addr.city || 'Patna'}` : addr.fullAddress;
                          setDeliveryAddressLabel(label);
                          try {
                            localStorage.setItem('user_delivery_address', label);
                            window.dispatchEvent(
                              new CustomEvent('dbi_address_updated', { detail: { address: label } })
                            );
                          } catch {}
                        }}
                      >
                        <div className="addr-radio-dot-wrap">
                          {selectedAddressId === addr.id && <div className="addr-radio-dot" />}
                        </div>
                        <div className="addr-meta">
                          <span className="addr-type-pill">{addr.label || addr.type || 'Home'}</span>
                          <p className="addr-text">{addr.fullAddress}</p>
                          {addr.o_mobile && (
                            <span className="addr-contact">Contact: +91 {addr.o_mobile}</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* New address input form */}
                {showNewAddressForm && (
                  <div className="new-address-form animate-fade-in">
                    <div className="form-group-dual">
                      <input
                        type="text"
                        placeholder="Flat / House No. / Floor"
                        className="checkout-input"
                        value={newHouseNo}
                        onChange={(e) => setNewHouseNo(e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Street / Building Name *"
                        className="checkout-input"
                        value={newStreet}
                        onChange={(e) => setNewStreet(e.target.value)}
                      />
                    </div>
                    <div className="form-group-dual">
                      <input
                        type="text"
                        placeholder="Area / Locality *"
                        className="checkout-input"
                        value={newArea}
                        onChange={(e) => setNewArea(e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Landmark (Optional)"
                        className="checkout-input"
                        value={newLandmark}
                        onChange={(e) => setNewLandmark(e.target.value)}
                      />
                    </div>
                    <div className="form-group-dual">
                      <input
                        type="text"
                        placeholder="City"
                        className="checkout-input"
                        value={newCity}
                        onChange={(e) => setNewCity(e.target.value)}
                      />
                      <input
                        type="text"
                        placeholder="Pincode"
                        className="checkout-input"
                        value={newPinCode}
                        onChange={(e) => setNewPinCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                        maxLength={6}
                      />
                    </div>
                    <div className="addr-type-chips">
                      {(['Home', 'Office', 'Other'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          className={`type-chip ${newAddressType === t ? 'active' : ''}`}
                          onClick={() => setNewAddressType(t)}
                        >
                          {t === 'Home' ? '🏠 Home' : t === 'Office' ? '🏢 Office' : '📍 Other'}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="btn-save-addr-chip"
                      onClick={handleSaveNewAddress}
                      disabled={isSavingAddress}
                    >
                      {isSavingAddress ? 'Saving Address...' : 'Save & Select Address'}
                    </button>
                  </div>
                )}
              </div>

              {/* 2. Delivery Timing Review */}
              <div className="checkout-section-card">
                <div className="checkout-section-title">
                  <div className="checkout-section-title-left">
                    <Clock size={18} className="checkout-section-icon" />
                    <h4>Delivery Schedule</h4>
                  </div>
                </div>
                <div className="checkout-slot-summary">
                  {deliveryType === 'quick' ? <Zap size={18} /> : <Calendar size={18} />}
                  <div>
                    <strong>
                      {deliveryType === 'quick'
                        ? `⚡ Quick Delivery (${slotSettings.quick_delivery_time_text || '10 - 15 Mins'})`
                        : `📅 ${slotSettings.dates.find((d) => d.date === selectedDate)?.display || selectedDate || 'Tomorrow'} (${selectedSlot || 'Morning Slot'})`}
                    </strong>
                    <span>
                      {userDistance !== null ? `Distance from store: ~${userDistance} km` : '⚡ Express Patna Delivery Service'}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Payment Method (Direct - NO WALLET) */}
              <div className="checkout-section-card">
                <div className="checkout-section-title">
                  <div className="checkout-section-title-left">
                    <CreditCard size={18} className="checkout-section-icon" />
                    <h4>Payment Method</h4>
                  </div>
                </div>

                <div className="payment-methods-group">
                  {/* Option 1: Cash on Delivery */}
                  <div
                    className={`payment-method-card ${
                      paymentMethod === 'Cash on Delivery (COD)' ? 'selected' : ''
                    }`}
                    onClick={() => setPaymentMethod('Cash on Delivery (COD)')}
                  >
                    <div className="payment-card-left">
                      <div className="payment-method-icon">
                        <Banknote size={20} />
                      </div>
                      <div className="payment-card-meta">
                        <h5>Cash on Delivery (COD)</h5>
                        <p>Pay cash or UPI scan at your doorstep</p>
                      </div>
                    </div>
                    <div className="addr-radio-dot-wrap">
                      {paymentMethod === 'Cash on Delivery (COD)' && <div className="addr-radio-dot" />}
                    </div>
                  </div>

                  {/* Option 2: Online Payment */}
                  <div
                    className={`payment-method-card ${
                      paymentMethod === 'Online Payment (UPI / Cards)' ? 'selected' : ''
                    }`}
                    onClick={() => setPaymentMethod('Online Payment (UPI / Cards)')}
                  >
                    <div className="payment-card-left">
                      <div className="payment-method-icon">
                        <CreditCard size={20} />
                      </div>
                      <div className="payment-card-meta">
                        <h5>Online Payment (UPI / QR / Cards)</h5>
                        <p>Instant UPI, Google Pay, PhonePe, Cards or NetBanking</p>
                      </div>
                    </div>
                    <div className="addr-radio-dot-wrap">
                      {paymentMethod === 'Online Payment (UPI / Cards)' && <div className="addr-radio-dot" />}
                    </div>
                  </div>
                </div>
              </div>

              {/* 4. Bill Details in Checkout */}
              <div className="bill-summary-card">
                <h4>Order Summary</h4>
                <div className="bill-row">
                  <span>Items Total ({totalItems})</span>
                  <span>₹{totalAmount.toFixed(0)}</span>
                </div>
                <div className="bill-row">
                  <span>Delivery Fee</span>
                  <span>{isFreeDelivery ? <span className="free-text">FREE</span> : `₹${deliveryFee}`}</span>
                </div>
                <div className="bill-row">
                  <span>Handling Fee</span>
                  <span>₹{handlingFee}</span>
                </div>
                {discountApplied > 0 && (
                  <div className="bill-row discount-row">
                    <span>Coupon Discount</span>
                    <span>-₹{discountApplied}</span>
                  </div>
                )}
                <div className="bill-divider"></div>
                <div className="bill-row grand-total-row">
                  <span>Total Payable</span>
                  <span className="grand-price">₹{grandTotal.toFixed(0)}</span>
                </div>
              </div>
            </div>

            {/* Checkout Action Footer */}
            <div className="drawer-footer">
              <button
                type="button"
                className="btn-proceed-checkout"
                onClick={handleFinalPlaceOrder}
                disabled={isPlacingOrder}
              >
                <div className="checkout-btn-text">
                  <span className="checkout-amount">₹{grandTotal.toFixed(0)}</span>
                  <span className="checkout-sub">PAY VIA {paymentMethod === 'Cash on Delivery (COD)' ? 'COD' : 'ONLINE'}</span>
                </div>
                <div className="checkout-btn-action">
                  {isPlacingOrder ? (
                    <>
                      <Loader2 size={18} className="spin-icon" />
                      <span>Placing Order...</span>
                    </>
                  ) : (
                    <>
                      <span>Place Order</span>
                      <ArrowRight size={18} />
                    </>
                  )}
                </div>
              </button>
            </div>
          </>
        ) : cart.length === 0 ? (
          /* ========================================================
             EMPTY CART STATE
             ======================================================== */
          <div className="empty-cart-view">
            <div className="empty-cart-icon">
              <ShoppingBag size={54} />
            </div>
            <h3>Your cart is empty!</h3>
            <p>Explore our fresh farm vegetables and sweet fruits to add items.</p>
            <button className="btn-browse-fresh" onClick={() => setIsCartOpen(false)}>
              Browse Fresh Products
            </button>
          </div>
        ) : (
          /* ========================================================
             VIEW 3: CART ITEMS & SLOT SELECTION
             ======================================================== */
          <>
            <div className="drawer-scroll-content">
              {/* Free Delivery Bar */}
              <div className="delivery-progress-card">
                {isFreeDelivery ? (
                  <div className="free-delivery-unlocked">
                    <span className="unlocked-icon">🎉</span>
                    <span>
                      Yay! You unlocked <strong>FREE Delivery</strong>
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="delivery-notice">
                      Add <strong>₹{amountNeededForFree.toFixed(0)}</strong> more to get{' '}
                      <strong>FREE Delivery</strong>
                    </p>
                    <div className="progress-bar-track">
                      <div
                        className="progress-bar-fill"
                        style={{
                          width: `${Math.min(100, (totalAmount / FREE_DELIVERY_THRESHOLD) * 100)}%`,
                        }}
                      ></div>
                    </div>
                  </>
                )}
              </div>

              {/* Cart Items List */}
              <div className="cart-items-list">
                {cart.map((item) => (
                  <div key={item.product.id} className="cart-item-row">
                    <div className="item-thumbnail">
                      <img
                        src={item.product.image}
                        alt={item.product.name}
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          if (!target.dataset.fallback) {
                            target.dataset.fallback = '1';
                            const isBasket =
                              item.product.productType === 'basket' ||
                              String(item.product.id).startsWith('basket_') ||
                              (item.product.categoryId && String(item.product.categoryId).includes('basket'));
                            if (isBasket) {
                              target.src = '/images/baskets/daily_veggie_basket.jpg';
                              return;
                            }
                            const name = (item.product.name || '').toLowerCase();
                            let fb = 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=140&auto=format&fit=crop&q=80';
                            if (name.includes('dry') || name.includes('nut') || name.includes('almond') || name.includes('badam') || name.includes('kaju') || name.includes('cashew')) {
                              fb = 'https://images.unsplash.com/photo-1508061253366-f7da158b6d46?w=140&auto=format&fit=crop&q=80';
                            } else if (name.includes('fruit') || name.includes('shagun') || name.includes('festive')) {
                              fb = 'https://images.unsplash.com/photo-1611059685886-b35e6e9d4df6?w=140&auto=format&fit=crop&q=80';
                            } else if (name.includes('veggie') || name.includes('vegetable') || name.includes('sabzi')) {
                              fb = 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=140&auto=format&fit=crop&q=80';
                            }
                            target.src = fb;
                          }
                        }}
                      />
                    </div>
                    <div className="item-info">
                      <h4 className="item-name">{item.product.name}</h4>
                      {item.product.description &&
                        item.product.description.startsWith('Curated assortment includes:') && (
                          <span
                            className="item-basket-summary"
                            style={{
                              fontSize: '11px',
                              color: '#059669',
                              display: 'block',
                              marginTop: '2px',
                              lineHeight: '1.3',
                            }}
                          >
                            {item.product.description.replace('Curated assortment includes: ', '')}
                          </span>
                        )}
                      <span className="item-pack">
                        {item.product.quantity} {item.product.unit}
                      </span>
                      <div className="item-price-tag">
                        <span className="current-price">₹{item.product.price.toFixed(0)}</span>
                        {item.product.mrp > item.product.price && (
                          <span className="old-mrp">₹{item.product.mrp.toFixed(0)}</span>
                        )}
                      </div>
                    </div>

                    {/* Quantity Stepper */}
                    <div className="item-stepper-wrap">
                      <div className="cart-stepper">
                        <button onClick={() => updateQuantity(item.product.id, item.quantity - 1)}>
                          <Minus size={13} />
                        </button>
                        <span>{item.quantity}</span>
                        <button onClick={() => updateQuantity(item.product.id, item.quantity + 1)}>
                          <Plus size={13} />
                        </button>
                      </div>
                      <button
                        className="btn-remove-item"
                        title="Remove"
                        onClick={() => removeFromCart(item.product.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Delivery Slot & Schedule Card */}
              <div className="web-delivery-slot-card">
                <div className="web-slot-header">
                  <div className="web-slot-title-wrap">
                    <div className="web-slot-icon-box">
                      <Clock size={16} />
                    </div>
                    <div>
                      <h4>Delivery Timing & Slot</h4>
                      {userDistance !== null ? (
                        <p className="web-distance-hint">
                          Distance: <strong>{userDistance} km</strong> from store
                        </p>
                      ) : (
                        <p className="web-distance-hint">
                          ⚡ Express doorstep delivery across Patna
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className={`web-zone-tag ${
                      userDistance === null || userDistance <= quickLimit
                        ? 'zone-green'
                        : userDistance <= scheduledLimit
                        ? 'zone-amber'
                        : 'zone-red'
                    }`}
                  >
                    {userDistance === null ? (
                      <>
                        <Zap size={11} /> Quick Service Active
                      </>
                    ) : userDistance <= quickLimit ? (
                      <>
                        <Zap size={11} /> Within {quickLimit} km
                      </>
                    ) : userDistance <= scheduledLimit ? (
                      <>
                        <Calendar size={11} /> {quickLimit} - {scheduledLimit} km Zone
                      </>
                    ) : (
                      <>
                        <AlertTriangle size={11} /> Out of Range (&gt;{scheduledLimit} km)
                      </>
                    )}
                  </div>
                </div>

                {/* Clean Customer Location Bar */}
                <div className="web-customer-location-bar">
                  <div
                    className="web-loc-info"
                    style={{ cursor: 'pointer' }}
                    onClick={() => {
                      if (!isAuthenticated || !user) {
                        openLoginModal();
                      } else {
                        handleProceedToCheckout();
                      }
                    }}
                  >
                    <MapPin size={14} className="web-loc-pin-icon" />
                    {selectedAddressObj ? (
                      <span className="web-loc-label" title={selectedAddressObj.fullAddress}>
                        Delivering to: <strong>{selectedAddressObj.area || selectedAddressObj.city || selectedAddressObj.type || 'Saved Address'}</strong>
                      </span>
                    ) : deliveryAddressLabel && deliveryAddressLabel !== 'Detect Delivery Location' ? (
                      <span className="web-loc-label" title={deliveryAddressLabel}>
                        Delivering to: <strong>{deliveryAddressLabel}</strong>
                      </span>
                    ) : (
                      <span className="web-loc-label web-loc-placeholder">
                        📍 Tap to select or add delivery address
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn-loc-change-chip"
                      onClick={() => {
                        if (!isAuthenticated || !user) {
                          openLoginModal();
                        } else {
                          handleProceedToCheckout();
                        }
                      }}
                      title="Select or change address"
                    >
                      {selectedAddressObj || (deliveryAddressLabel && deliveryAddressLabel !== 'Detect Delivery Location')
                        ? 'Change'
                        : '+ Add'}
                    </button>
                    <button
                      type="button"
                      className="btn-recheck-gps"
                      onClick={() => handleDetectLocation()}
                      disabled={isDetectingLocation}
                      title="Detect GPS location"
                    >
                      {isDetectingLocation ? (
                        <>
                          <Loader2 size={12} className="spin-icon" /> Locating...
                        </>
                      ) : (
                        <>
                          <Crosshair size={12} /> GPS
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {locationStatus && (
                  <div className="web-loc-mini-alert">
                    <span>{locationStatus}</span>
                  </div>
                )}

                {/* If out of range */}
                {isOutOfRange ? (
                  <div className="web-out-of-range-banner">
                    <AlertTriangle size={18} className="warn-icon" />
                    <div>
                      <h5>Delivery Not Available</h5>
                      <p>
                        Selected location is <strong>{userDistance} km</strong> away. We deliver up to{' '}
                        {scheduledLimit} km from our store. Please select a closer address.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="web-slot-options-group">
                    {/* Option 1: Quick Delivery */}
                    <div
                      className={`web-slot-option-box ${
                        deliveryType === 'quick' && isQuickEligible ? 'selected' : ''
                      } ${!isQuickEligible ? 'disabled' : ''}`}
                      onClick={() => {
                        if (isQuickEligible) setDeliveryType('quick');
                      }}
                    >
                      <div className="web-slot-radio-wrap">
                        <div className="web-radio-circle">
                          {deliveryType === 'quick' && isQuickEligible && <div className="web-radio-dot" />}
                        </div>
                        <div className="web-slot-text-content">
                          <div className="web-slot-headline">
                            <span className="web-slot-name">⚡ Quick Delivery</span>
                            {isQuickEligible ? (
                              <span className="web-quick-tag">
                                {slotSettings.quick_delivery_time_text || '10 - 15 Mins'}
                              </span>
                            ) : (
                              <span className="web-disabled-tag">Not Available (&gt;{quickLimit}km)</span>
                            )}
                          </div>
                          <p className="web-slot-subtext">
                            {isQuickEligible
                              ? `Delivery to your door in ${slotSettings.quick_delivery_time_text || '10 - 15 Mins'}`
                              : `Quick delivery is only within ${quickLimit} km. Your location is ${userDistance} km away.`}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Option 2: Scheduled Delivery */}
                    <div
                      className={`web-slot-option-box ${deliveryType === 'scheduled' ? 'selected' : ''}`}
                      onClick={() => setDeliveryType('scheduled')}
                    >
                      <div className="web-slot-radio-wrap">
                        <div className="web-radio-circle">
                          {deliveryType === 'scheduled' && <div className="web-radio-dot" />}
                        </div>
                        <div className="web-slot-text-content">
                          <div className="web-slot-headline">
                            <span className="web-slot-name">📅 Select Delivery Schedule</span>
                            {!isQuickEligible && (
                              <span className="web-active-zone-tag">AVAILABLE FOR YOUR ZONE</span>
                            )}
                          </div>
                          <p className="web-slot-subtext">
                            Choose your preferred date and operational time slot
                          </p>
                        </div>
                      </div>

                      {deliveryType === 'scheduled' && (
                        <div className="web-scheduled-selectors">
                          <div className="web-selector-row">
                            <label>Delivery Date:</label>
                            <select
                              value={selectedDate}
                              onChange={(e) => setSelectedDate(e.target.value)}
                              className="web-slot-dropdown"
                            >
                              {(slotSettings.dates || []).map((d) => (
                                <option key={d.date} value={d.date}>
                                  {d.display}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="web-selector-row">
                            <label>Time Slot:</label>
                            <select
                              value={selectedSlot}
                              onChange={(e) => setSelectedSlot(e.target.value)}
                              className="web-slot-dropdown"
                            >
                              {(slotSettings.time_slots || []).map((ts) => (
                                <option key={ts.id} value={ts.slot}>
                                  {ts.slot}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Promo Code Box */}
              <div className="promo-box">
                <div className="promo-input-row">
                  <Tag size={16} className="tag-icon" />
                  <input
                    type="text"
                    placeholder="Enter Promo Code (e.g. FRESH20)"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                  />
                  <button className="btn-apply-promo" onClick={handleApplyPromo}>
                    Apply
                  </button>
                </div>
                {promoMessage && <p className="promo-msg">{promoMessage}</p>}
              </div>

              {/* Bill Details */}
              <div className="bill-summary-card">
                <h4>Bill Details</h4>
                <div className="bill-row">
                  <span>Items Total</span>
                  <span>₹{totalAmount.toFixed(0)}</span>
                </div>
                <div className="bill-row">
                  <span>Delivery Fee</span>
                  <span>
                    {isFreeDelivery ? <span className="free-text">FREE</span> : `₹${deliveryFee}`}
                  </span>
                </div>
                <div className="bill-row">
                  <span>Handling Fee</span>
                  <span>₹{handlingFee}</span>
                </div>
                {discountApplied > 0 && (
                  <div className="bill-row discount-row">
                    <span>Coupon Discount</span>
                    <span>-₹{discountApplied}</span>
                  </div>
                )}
                {totalSavings > 0 && (
                  <div className="bill-row savings-row">
                    <span>Total Savings</span>
                    <span>₹{(totalSavings + discountApplied).toFixed(0)}</span>
                  </div>
                )}

                <div className="bill-divider"></div>

                <div className="bill-row grand-total-row">
                  <span>To Pay</span>
                  <span className="grand-price">₹{grandTotal.toFixed(0)}</span>
                </div>
              </div>

              {/* Trust Banner */}
              <div className="checkout-trust-banner">
                <ShieldCheck size={18} className="trust-icon" />
                <span>100% Contactless & Safe Delivery Guarantee</span>
              </div>
            </div>

            {/* Sticky Footer: Proceed to Checkout Button */}
            <div className="drawer-footer">
              {/* Delivery Address Row in Cart Footer (Blinkit / Mobile App style) */}
              <div
                className="drawer-footer-address-bar"
                onClick={() => {
                  if (!isAuthenticated || !user) {
                    openLoginModal();
                  } else {
                    handleProceedToCheckout();
                  }
                }}
              >
                <div className="footer-address-col-left">
                  <div className="footer-address-icon-bubble">
                    <MapPin size={16} />
                  </div>
                  <div className="footer-address-meta">
                    <span className="footer-address-header-text">
                      Delivering to{' '}
                      <strong>
                        {selectedAddressObj
                          ? selectedAddressObj.label || selectedAddressObj.type || 'Home'
                          : deliveryAddressLabel && deliveryAddressLabel !== 'Detect Delivery Location'
                          ? deliveryAddressLabel.split(',')[0]
                          : 'Delivery Address'}
                      </strong>
                    </span>
                    <span
                      className="footer-address-subtext"
                      title={selectedAddressObj?.fullAddress || deliveryAddressLabel}
                    >
                      {selectedAddressObj
                        ? selectedAddressObj.fullAddress
                        : deliveryAddressLabel && deliveryAddressLabel !== 'Detect Delivery Location'
                        ? deliveryAddressLabel
                        : 'Tap here to add or select delivery address'}
                    </span>
                  </div>
                </div>
                <button type="button" className="footer-address-action-btn">
                  {selectedAddressObj || (deliveryAddressLabel && deliveryAddressLabel !== 'Detect Delivery Location')
                    ? 'Change'
                    : '+ Add'}
                </button>
              </div>

              <button
                className={`btn-proceed-checkout ${isOutOfRange ? 'btn-disabled' : ''}`}
                onClick={() => {
                  if (!isOutOfRange) handleProceedToCheckout();
                }}
                disabled={isOutOfRange}
              >
                <div className="checkout-btn-text">
                  <span className="checkout-amount">₹{grandTotal.toFixed(0)}</span>
                  <span className="checkout-sub">TOTAL PAYABLE</span>
                </div>
                <div className="checkout-btn-action">
                  <span>
                    {isOutOfRange
                      ? 'Out of Delivery Range'
                      : !isAuthenticated
                      ? 'Login to Order'
                      : savedAddresses.length === 0
                      ? 'Add Address & Checkout'
                      : 'Proceed to Checkout'}
                  </span>
                  <ArrowRight size={18} />
                </div>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
