import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  ShoppingBag,
  MapPin,
  X,
  ShoppingBasket,
  Crosshair,
  Loader2,
  User as UserIcon,
  ChevronDown,
  Package,
  LogOut,
  Wallet,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { fetchDeliverySlotSettings, fetchUserAddresses, calculateRoadDistanceKm, APP_NAME } from '../api/api';
import type { DeliverySlotSettings } from '../types';
import './Navbar.css';

interface NavbarProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  currentView?: 'home' | 'basket';
  onNavigate?: (view: 'home' | 'basket') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  setSearchQuery,
  currentView = 'home',
  onNavigate,
}) => {
  const { totalItems, totalAmount, setIsCartOpen } = useCart();
  const { user, isAuthenticated, openLoginModal, openProfileModal, openOrdersModal, logout, refreshUser } = useAuth();
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);

  const getWalletBalance = (): number => {
    if (!user) return 0;
    let bal = parseFloat(String(user.wallet_balance || 0));
    try {
      const overrides = JSON.parse(localStorage.getItem('fresh_user_wallet_overrides') || '{}');
      if (user.user_id && overrides[String(user.user_id)] !== undefined) {
        bal += parseFloat(overrides[String(user.user_id)] || 0);
      }
    } catch {}
    return isNaN(bal) ? 0 : bal;
  };
  const [slotSettings, setSlotSettings] = useState<DeliverySlotSettings | null>(null);
  const [quickDeliveryTime, setQuickDeliveryTime] = useState<string>('10 - 15 Mins');
  const [userDistance, setUserDistance] = useState<number | null>(() => {
    try {
      const saved = localStorage.getItem('user_live_coords');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.distance) return parsed.distance;
      }
    } catch {}
    return null;
  });
  const [selectedLocation, setSelectedLocation] = useState<string>(() => {
    try {
      return localStorage.getItem('user_delivery_address') || 'Detect Delivery Location';
    } catch {
      return 'Detect Delivery Location';
    }
  });
  const [customAddressInput, setCustomAddressInput] = useState('');
  const [isLocationModalOpen, setIsLocationModalOpen] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const googleInputRef = useRef<HTMLInputElement>(null);
  const autocompleteInstanceRef = useRef<any>(null);

  // 1. Fetch dynamic delivery slot timing from database
  useEffect(() => {
    fetchDeliverySlotSettings().then((settings) => {
      if (settings) {
        setSlotSettings(settings);
        if (settings.quick_delivery_time_text) {
          setQuickDeliveryTime(settings.quick_delivery_time_text);
        }
      }
    });
  }, []);

  // 2. Automatically sync user's saved address upon login / logout
  useEffect(() => {
    if (isAuthenticated && user && (user.user_id || user.mobile)) {
      const saved = localStorage.getItem('user_delivery_address');
      if (saved && saved !== 'Detect Delivery Location') {
        setSelectedLocation(saved);
      } else {
        // Auto-fetch saved address from MySQL
        fetchUserAddresses(user.user_id || user.mobile, user.mobile).then((addresses) => {
          if (addresses && addresses.length > 0) {
            const primary = addresses[0];
            const displayAddr = primary.area
              ? `${primary.area}, ${primary.city || 'Patna'}`
              : primary.fullAddress || primary.street || 'Patna';
            setSelectedLocation(displayAddr);
            try {
              localStorage.setItem('user_delivery_address', displayAddr);
            } catch {}
          }
        });
      }
    } else {
      setSelectedLocation('Detect Delivery Location');
      setLocationMessage('');
      setUserDistance(null);
    }
  }, [isAuthenticated, user]);

  // 3. Listen to address change events across CartDrawer and ProfileModal
  useEffect(() => {
    const handleAddressUpdate = (e: any) => {
      if (e?.detail?.address) {
        setSelectedLocation(e.detail.address);
      } else {
        const saved = localStorage.getItem('user_delivery_address');
        if (saved) {
          setSelectedLocation(saved);
        } else if (!isAuthenticated) {
          setSelectedLocation('Detect Delivery Location');
        }
      }

      if (e?.detail?.distance !== undefined) {
        setUserDistance(e.detail.distance);
      } else {
        try {
          const coords = localStorage.getItem('user_live_coords');
          if (coords) {
            const parsed = JSON.parse(coords);
            if (parsed.distance) setUserDistance(parsed.distance);
          } else {
            setUserDistance(null);
          }
        } catch {
          setUserDistance(null);
        }
      }
    };
    window.addEventListener('dbi_address_updated', handleAddressUpdate);
    window.addEventListener('storage', handleAddressUpdate);
    return () => {
      window.removeEventListener('dbi_address_updated', handleAddressUpdate);
      window.removeEventListener('storage', handleAddressUpdate);
    };
  }, [isAuthenticated]);

  // Auto-detect GPS location
  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      setLocationMessage('⚠️ Geolocation not supported by your browser');
      return;
    }
    setIsLocating(true);
    setLocationMessage('📍 Fetching live GPS location...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const uLat = pos.coords.latitude;
        const uLng = pos.coords.longitude;
        try {
          const settings = await fetchDeliverySlotSettings();
          const dist = calculateRoadDistanceKm(
            settings.store_lat || 25.594095,
            settings.store_lng || 85.137566,
            uLat,
            uLng,
            settings.road_factor || 1.25
          );
          setUserDistance(dist);
          const addressLabel = `Live GPS (${dist} km from store)`;
          setSelectedLocation(addressLabel);
          localStorage.setItem('user_delivery_address', addressLabel);
          localStorage.setItem('user_live_coords', JSON.stringify({ lat: uLat, lng: uLng, distance: dist }));
          window.dispatchEvent(
            new CustomEvent('dbi_address_updated', { detail: { address: addressLabel, distance: dist } })
          );
          setLocationMessage(`✅ Detected GPS: ${dist} km from store`);
          setTimeout(() => {
            setIsLocationModalOpen(false);
            setLocationMessage('');
          }, 800);
        } catch {
          setSelectedLocation(`GPS (${uLat.toFixed(3)}, ${uLng.toFixed(3)})`);
          setIsLocationModalOpen(false);
        } finally {
          setIsLocating(false);
        }
      },
      () => {
        setIsLocating(false);
        setLocationMessage('⚠️ Location permission denied. Please enter address manually.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Handle place selection from Google Places Autocomplete
  const handlePlaceSelected = async (uLat: number, uLng: number, rawAddress: string) => {
    setIsLocating(true);
    setLocationMessage('📍 Calculating exact distance from store...');
    try {
      const settings = slotSettings || (await fetchDeliverySlotSettings());
      const dist = calculateRoadDistanceKm(
        settings.store_lat || 25.594095,
        settings.store_lng || 85.137566,
        uLat,
        uLng,
        settings.road_factor || 1.25
      );

      setUserDistance(dist);
      const cleanLabel = rawAddress.replace(/, Bihar \d*, India|, India/gi, '').trim();
      setSelectedLocation(cleanLabel);
      localStorage.setItem('user_delivery_address', cleanLabel);
      localStorage.setItem('user_live_coords', JSON.stringify({ lat: uLat, lng: uLng, distance: dist }));

      window.dispatchEvent(
        new CustomEvent('dbi_address_updated', { detail: { address: cleanLabel, distance: dist } })
      );

      setLocationMessage(`✅ ${cleanLabel} (${dist} km from store)`);
      setTimeout(() => {
        setIsLocationModalOpen(false);
        setLocationMessage('');
        setCustomAddressInput('');
      }, 900);
    } catch (err) {
      console.error('Error in handlePlaceSelected:', err);
    } finally {
      setIsLocating(false);
    }
  };

  // Initialize Google Places Autocomplete on modal input
  useEffect(() => {
    if (isLocationModalOpen) {
      const timer = setTimeout(() => {
        if (googleInputRef.current && (window as any).google?.maps?.places) {
          try {
            const autocomplete = new (window as any).google.maps.places.Autocomplete(
              googleInputRef.current,
              {
                componentRestrictions: { country: 'in' },
                fields: ['geometry', 'formatted_address', 'name', 'address_components'],
              }
            );

            // Bias search results towards Patna region
            const patnaBounds = new (window as any).google.maps.LatLngBounds(
              new (window as any).google.maps.LatLng(25.5000, 85.0500),
              new (window as any).google.maps.LatLng(25.7000, 85.2500)
            );
            autocomplete.setBounds(patnaBounds);

            autocomplete.addListener('place_changed', () => {
              const place = autocomplete.getPlace();
              if (place.geometry?.location) {
                const uLat = place.geometry.location.lat();
                const uLng = place.geometry.location.lng();
                const name =
                  place.formatted_address || place.name || googleInputRef.current?.value || 'Selected Location';
                handlePlaceSelected(uLat, uLng, name);
              }
            });
            autocompleteInstanceRef.current = autocomplete;
          } catch (e) {
            console.warn('Google autocomplete init warning:', e);
          }
        }
      }, 150);

      return () => clearTimeout(timer);
    }
  }, [isLocationModalOpen, slotSettings]);

  // Fallback / manual Save custom address (with Google Geocoder support)
  const handleSaveCustomAddress = () => {
    const clean = customAddressInput.trim();
    if (!clean) return;

    if ((window as any).google?.maps?.Geocoder) {
      setIsLocating(true);
      setLocationMessage('📍 Finding coordinates for ' + clean + '...');
      const geocoder = new (window as any).google.maps.Geocoder();
      geocoder.geocode(
        { address: clean + ', Patna, Bihar, India', componentRestrictions: { country: 'IN' } },
        (results: any, status: any) => {
          setIsLocating(false);
          if (status === 'OK' && results?.[0]?.geometry?.location) {
            const loc = results[0].geometry.location;
            handlePlaceSelected(loc.lat(), loc.lng(), results[0].formatted_address || clean);
          } else {
            // Direct fallback
            setSelectedLocation(clean);
            try {
              localStorage.setItem('user_delivery_address', clean);
              window.dispatchEvent(new CustomEvent('dbi_address_updated', { detail: { address: clean } }));
            } catch {}
            setIsLocationModalOpen(false);
            setCustomAddressInput('');
          }
        }
      );
    } else {
      setSelectedLocation(clean);
      try {
        localStorage.setItem('user_delivery_address', clean);
        window.dispatchEvent(new CustomEvent('dbi_address_updated', { detail: { address: clean } }));
      } catch {}
      setIsLocationModalOpen(false);
      setCustomAddressInput('');
    }
  };

  // Delivery status calculation based on real distance
  const quickLimit = Number(slotSettings?.quick_delivery_max_km) || 5.0;
  const scheduledLimit = Number(slotSettings?.scheduled_delivery_max_km) || 15.0;

  let deliveryHeadline = `Delivery in ${quickDeliveryTime}`;
  let headlineClass = 'location-title';
  let iconColorClass = 'location-icon-box';

  if (userDistance !== null) {
    if (userDistance > scheduledLimit) {
      deliveryHeadline = 'Delivery Not Available';
      headlineClass = 'location-title out-of-range';
      iconColorClass = 'location-icon-box out-of-range';
    } else if (userDistance > quickLimit) {
      deliveryHeadline = 'Scheduled Delivery';
      headlineClass = 'location-title scheduled-zone';
      iconColorClass = 'location-icon-box scheduled-zone';
    } else {
      deliveryHeadline = `Delivery in ${quickDeliveryTime}`;
      headlineClass = 'location-title';
      iconColorClass = 'location-icon-box';
    }
  }

  return (
    <>
      <header className="navbar-wrapper">
        {/* Main Navbar */}
        <div className="main-nav">
          <div className="container nav-content">
            {/* Logo */}
            <div
              className="nav-logo"
              onClick={() => {
                if (onNavigate) onNavigate('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <img src="/images/logo.png" alt={APP_NAME} className="nav-logo-image" />
            </div>

            {/* Delivery Location Selector with Dynamic Status */}
            <div className="location-selector" onClick={() => setIsLocationModalOpen(true)}>
              <div className={iconColorClass}>
                <MapPin size={18} className="pin-icon" />
              </div>
              <div className="location-text-box">
                <span className={headlineClass}>{deliveryHeadline}</span>
                <span className="location-address" title={selectedLocation}>{selectedLocation.split('(')[0]}</span>
              </div>
            </div>

            {/* Search Bar */}
            <div className="search-bar-container">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder="Search fresh vegetables, fruits, dairy, organic honey..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                  <X size={16} />
                </button>
              )}
            </div>

            {/* Actions: My Basket + WhatsApp + Cart Button */}
            <div className="nav-actions">
              <button
                type="button"
                className={`btn-nav-basket ${currentView === 'basket' ? 'active' : ''}`}
                onClick={() => {
                  if (onNavigate) onNavigate('basket');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <ShoppingBasket size={17} />
                <span>My Basket</span>
              </button>

              {/* User Login / Profile Button */}
              {!isAuthenticated ? (
                <button
                  type="button"
                  className="btn-nav-login"
                  onClick={openLoginModal}
                >
                  <UserIcon size={16} />
                  <span>Login</span>
                </button>
              ) : (
                <div className="nav-user-dropdown-wrap">
                  <button
                    type="button"
                    className="btn-nav-user"
                    onClick={() => {
                      if (!isUserMenuOpen) {
                        refreshUser();
                      }
                      setIsUserMenuOpen(!isUserMenuOpen);
                    }}
                  >
                    <div className="nav-user-avatar">
                      {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
                    </div>
                    <span className="nav-user-name">
                      {user?.full_name?.split(' ')[0] || 'My Account'}
                    </span>
                    <ChevronDown size={14} className={`dropdown-chevron ${isUserMenuOpen ? 'open' : ''}`} />
                  </button>

                  {isUserMenuOpen && (
                    <div className="nav-user-menu animate-fade-in" onClick={() => setIsUserMenuOpen(false)}>
                      <div className="nav-user-menu-header">
                        <strong>{user?.full_name || 'Customer'}</strong>
                        <span>+91 {user?.mobile}</span>
                      </div>
                      <div
                        className="nav-user-wallet-card"
                        onClick={(e) => {
                          e.stopPropagation();
                          openProfileModal();
                          setIsUserMenuOpen(false);
                        }}
                        title="View Wallet in Profile"
                      >
                        <div className="nav-wallet-left">
                          <div className="nav-wallet-icon-wrap">
                            <Wallet size={15} />
                          </div>
                          <div className="nav-wallet-meta">
                            <span className="nav-wallet-title">My Wallet</span>
                            <span className="nav-wallet-sub">Available Balance</span>
                          </div>
                        </div>
                        <span className="nav-wallet-amount">
                          ₹{getWalletBalance().toFixed(2)}
                        </span>
                      </div>
                      <div className="menu-divider" />
                      <button
                        type="button"
                        className="user-menu-item"
                        onClick={openProfileModal}
                      >
                        <UserIcon size={15} />
                        <span>My Profile & Edit</span>
                      </button>
                      <button
                        type="button"
                        className="user-menu-item"
                        onClick={openOrdersModal}
                      >
                        <Package size={15} />
                        <span>My Orders</span>
                      </button>
                      <div className="menu-divider" />
                      <button
                        type="button"
                        className="user-menu-item logout"
                        onClick={logout}
                      >
                        <LogOut size={15} />
                        <span>Logout</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Cart Button */}
              <button className="nav-cart-btn" onClick={() => setIsCartOpen(true)}>
                <div className="cart-icon-wrapper">
                  <ShoppingBag size={20} />
                  {totalItems > 0 && <span className="cart-badge-count">{totalItems}</span>}
                </div>
                <div className="cart-btn-details">
                  <span className="cart-btn-qty">{totalItems} {totalItems === 1 ? 'item' : 'items'}</span>
                  <span className="cart-btn-price">₹{totalAmount.toFixed(0)}</span>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Search Bar (Only visible on small screens) */}
        <div className="mobile-search-wrapper">
          <div className="container">
            <div className="mobile-search-bar">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                placeholder="Search 'Mango', 'Potato', 'Milk'..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="clear-search-btn" onClick={() => setSearchQuery('')}>
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Location Modal */}
      {isLocationModalOpen && (
        <div className="modal-backdrop" onClick={() => setIsLocationModalOpen(false)}>
          <div className="location-modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Select Delivery Area</h3>
              <button className="close-btn" onClick={() => setIsLocationModalOpen(false)}>
                <X size={20} />
              </button>
            </div>

            <div className="location-modal-body" style={{ padding: '16px' }}>
              {/* GPS Auto-Detect Option */}
              <button
                type="button"
                className="btn-detect-gps"
                style={{ width: '100%', padding: '12px', fontSize: '13.5px', justifyContent: 'center', marginBottom: '14px', cursor: 'pointer' }}
                onClick={handleDetectGPS}
                disabled={isLocating}
              >
                {isLocating ? (
                  <>
                    <Loader2 size={16} className="spin-icon" /> Detecting Live GPS...
                  </>
                ) : (
                  <>
                    <Crosshair size={16} /> Use My Current Location (GPS)
                  </>
                )}
              </button>

              {locationMessage && (
                <div style={{ fontSize: '12px', padding: '8px 12px', background: '#ECFDF5', color: '#065F46', borderRadius: '6px', marginBottom: '12px' }}>
                  {locationMessage}
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '14px 0 10px 0' }}>
                <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
                <span style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 700 }}>OR ENTER ADDRESS</span>
                <div style={{ flex: 1, height: '1px', background: '#E2E8F0' }} />
              </div>

              {/* Google Search Address Input */}
              <div style={{ display: 'flex', gap: '8px', marginTop: '10px' }}>
                <div style={{ position: 'relative', flex: 1 }}>
                  <Search
                    size={16}
                    style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#94A3B8',
                      pointerEvents: 'none',
                    }}
                  />
                  <input
                    ref={googleInputRef}
                    type="text"
                    placeholder="Search colony, street, or landmark with Google..."
                    value={customAddressInput}
                    onChange={(e) => setCustomAddressInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveCustomAddress();
                    }}
                    style={{
                      width: '100%',
                      padding: '11px 12px 11px 36px',
                      border: '1.5px solid #CBD5E1',
                      borderRadius: '8px',
                      fontSize: '13px',
                      outline: 'none',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleSaveCustomAddress}
                  style={{
                    padding: '11px 18px',
                    background: '#065F46',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  Save
                </button>
              </div>
              <span style={{ fontSize: '11px', color: '#64748B', marginTop: '5px', display: 'block' }}>
                ⚡ Powered by Google Places — type to see live address suggestions
              </span>

              {selectedLocation && (
                <p style={{ marginTop: '14px', fontSize: '12px', color: '#64748B' }}>
                  📍 Current: <strong style={{ color: '#0F172A' }}>{selectedLocation}</strong>
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
