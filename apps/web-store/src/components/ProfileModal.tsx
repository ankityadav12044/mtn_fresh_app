import React, { useState, useEffect } from 'react';
import {
  X,
  User as UserIcon,
  Phone,
  Mail,
  MapPin,
  Lock,
  Package,
  Share2,
  Check,
  LogOut,
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Edit2,
  Truck,
  Clock,
  Home,
  Building,
  ArrowRight,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  fetchUserAddresses,
  saveUserAddress,
  updateUserAddress,
  deleteUserAddress,
  fetchUserOrders,
} from '../api/api';
import type { UserAddress, Order } from '../types';
import './ProfileModal.css';

export const ProfileModal: React.FC = () => {
  const {
    user,
    isProfileModalOpen,
    setIsProfileModalOpen,
    openTrackingModal,
    updateProfile,
    logout,
    refreshUser,
  } = useAuth();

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

  useEffect(() => {
    if (isProfileModalOpen) {
      refreshUser();
    }
  }, [isProfileModalOpen]);

  // Top Tabs: 'profile' | 'addresses' | 'orders'
  const [activeTab, setActiveTab] = useState<'profile' | 'addresses' | 'orders'>('profile');

  // --- Profile Info States ---
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [copiedRef, setCopiedRef] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  // --- Address Management States ---
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [isLoadingAddresses, setIsLoadingAddresses] = useState(false);
  const [addressFormMode, setAddressFormMode] = useState<'none' | 'add' | 'edit'>('none');
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrHouseNo, setAddrHouseNo] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrArea, setAddrArea] = useState('');
  const [addrLandmark, setAddrLandmark] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrPinCode, setAddrPinCode] = useState('');
  const [addrType, setAddrType] = useState<'Home' | 'Office' | 'Other'>('Home');
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressFeedback, setAddressFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  // --- Orders & Tracking States ---
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);

  // Populate data when modal opens
  useEffect(() => {
    if (user && isProfileModalOpen) {
      setFullName(user.full_name || '');
      setEmail(user.email || '');
      setMobile(user.mobile || '');
      setPassword('');
      setProfileError('');
      setProfileSuccess('');

      // Load user addresses & orders
      loadUserAddressesList();
      loadUserOrdersList();
    }
  }, [user, isProfileModalOpen]);

  const loadUserAddressesList = async () => {
    if (!user) return;
    setIsLoadingAddresses(true);
    try {
      const list = await fetchUserAddresses(user.user_id || user.mobile, user.mobile);
      setAddresses(list);
    } catch (err) {
      console.warn('Failed to load addresses:', err);
    } finally {
      setIsLoadingAddresses(false);
    }
  };

  const loadUserOrdersList = async () => {
    if (!user) return;
    setIsLoadingOrders(true);
    try {
      const list = await fetchUserOrders(user.user_id || user.mobile, user.mobile);
      setOrders(list);
    } catch (err) {
      console.warn('Failed to load orders:', err);
    } finally {
      setIsLoadingOrders(false);
    }
  };

  if (!isProfileModalOpen || !user) return null;

  const handleClose = () => {
    setIsProfileModalOpen(false);
    setProfileError('');
    setProfileSuccess('');
    setAddressFormMode('none');
    setAddressFeedback(null);
  };

  // --- Handle Save Profile ---
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');

    if (!fullName.trim()) {
      setProfileError('Full name cannot be empty.');
      return;
    }
    if (!mobile.trim() || mobile.trim().length < 10) {
      setProfileError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setProfileError('Please enter a valid email address.');
      return;
    }

    setProfileLoading(true);
    const res = await updateProfile(
      fullName.trim(),
      email.trim(),
      mobile.trim(),
      password.trim() || undefined
    );
    setProfileLoading(false);

    if (res.success) {
      setProfileSuccess('🎉 Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 2500);
    } else {
      setProfileError(res.message);
    }
  };

  // --- Handle Address Add/Edit Form Open ---
  const handleOpenAddAddress = () => {
    setEditingAddressId(null);
    setAddrHouseNo('');
    setAddrStreet('');
    setAddrArea('');
    setAddrLandmark('');
    setAddrCity('');
    setAddrPinCode('');
    setAddrType('Home');
    setAddressFeedback(null);
    setAddressFormMode('add');
  };

  const handleOpenEditAddress = (addr: UserAddress) => {
    setEditingAddressId(addr.id);
    setAddrHouseNo(addr.floor || '');
    setAddrStreet(addr.street || addr.building_name || '');
    setAddrArea(addr.area || '');
    setAddrLandmark('');
    setAddrCity(addr.city || '');
    setAddrPinCode(addr.pin_code || '');
    setAddrType((addr.type as any) || 'Home');
    setAddressFeedback(null);
    setAddressFormMode('edit');
  };

  // --- Handle Save / Update Address ---
  const handleSaveOrUpdateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrStreet.trim() && !addrArea.trim()) {
      setAddressFeedback({ type: 'error', msg: 'Please enter a street or area name.' });
      return;
    }

    setIsSavingAddress(true);
    setAddressFeedback(null);

    try {
      if (addressFormMode === 'edit' && editingAddressId) {
        const res = await updateUserAddress({
          addressId: editingAddressId,
          userId: user.user_id || user.mobile,
          username: user.full_name || 'Customer',
          mobile: user.mobile,
          houseNo: addrHouseNo,
          buildingName: addrStreet,
          area: addrArea,
          landmark: addrLandmark,
          city: addrCity.trim() || 'Patna',
          state: 'Bihar',
          pinCode: addrPinCode.trim() || '800001',
          addressType: addrType,
        });

        if (res.success) {
          setAddressFeedback({ type: 'success', msg: 'Address updated successfully!' });
          setAddressFormMode('none');
          await loadUserAddressesList();
          window.dispatchEvent(new CustomEvent('dbi_address_updated'));
        } else {
          setAddressFeedback({ type: 'error', msg: res.message });
        }
      } else {
        const res = await saveUserAddress({
          userId: user.user_id || user.mobile,
          username: user.full_name || 'Customer',
          mobile: user.mobile,
          houseNo: addrHouseNo,
          buildingName: addrStreet,
          area: addrArea,
          landmark: addrLandmark,
          city: addrCity.trim() || 'Patna',
          state: 'Bihar',
          pinCode: addrPinCode.trim() || '800001',
          addressType: addrType,
        });

        if (res.success) {
          setAddressFeedback({ type: 'success', msg: 'Address added successfully!' });
          setAddressFormMode('none');
          await loadUserAddressesList();
          window.dispatchEvent(new CustomEvent('dbi_address_updated'));
        } else {
          setAddressFeedback({ type: 'error', msg: res.message });
        }
      }
    } catch (err: any) {
      setAddressFeedback({ type: 'error', msg: err.message || 'Error saving address' });
    } finally {
      setIsSavingAddress(false);
    }
  };

  // --- Handle Delete Address ---
  const handleDeleteAddress = async (addressId: string) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      const res = await deleteUserAddress(addressId);
      if (res.success) {
        setAddresses((prev) => prev.filter((a) => a.id !== addressId));
        setAddressFeedback({ type: 'success', msg: 'Address deleted successfully.' });
        window.dispatchEvent(new CustomEvent('dbi_address_updated'));
        setTimeout(() => setAddressFeedback(null), 2500);
      } else {
        setAddressFeedback({ type: 'error', msg: res.message });
      }
    } catch (err: any) {
      setAddressFeedback({ type: 'error', msg: err.message || 'Error deleting address' });
    }
  };

  const handleCopyReferral = () => {
    if (user.refrel_code) {
      navigator.clipboard.writeText(user.refrel_code);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2000);
    }
  };

  const getInitials = (name: string) => {
    if (!name) return 'U';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="profile-modal-backdrop" onClick={handleClose}>
      <div className="profile-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        {/* Close Button */}
        <button className="profile-close-btn" onClick={handleClose} title="Close">
          <X size={20} />
        </button>

        {/* User Hero Header */}
        <div className="profile-hero">
          <div className="profile-avatar-circle">
            <span>{getInitials(user.full_name)}</span>
          </div>
          <div className="profile-hero-info">
            <h3>{user.full_name || 'MTN Fresh Customer'}</h3>
            <p className="profile-phone-text">
              <Phone size={12} /> +91 {user.mobile}
            </p>
            {user.date && (
              <span className="profile-member-badge">
                Member since {user.date.split(' ')[0]}
              </span>
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="profile-nav-tabs">
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <UserIcon size={15} />
            <span>Profile</span>
          </button>
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === 'addresses' ? 'active' : ''}`}
            onClick={() => setActiveTab('addresses')}
          >
            <MapPin size={15} />
            <span>Addresses ({addresses.length})</span>
          </button>
          <button
            type="button"
            className={`profile-tab-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <Truck size={15} />
            <span>Tracking & Orders</span>
          </button>
        </div>

        {/* ========================================================
            TAB 1: PROFILE INFO
            ======================================================== */}
        {activeTab === 'profile' && (
          <div className="profile-tab-content animate-fade-in">
            {/* Quick Stats Grid: Wallet & Referral */}
            <div className="profile-stats-grid">
              {/* Wallet Box */}
              <div className="profile-stat-box wallet-box">
                <div className="stat-icon-wrap wallet">
                  <Wallet size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <span className="stat-label">Wallet Balance</span>
                  <strong className="stat-value wallet-val">
                    ₹{getWalletBalance().toFixed(2)}
                  </strong>
                </div>
                <span className="profile-wallet-chip">Active</span>
              </div>

              {/* Referral Banner */}
              <div
                className="profile-stat-box ref-box"
                onClick={handleCopyReferral}
                title="Click to copy code"
              >
                <div className="stat-icon-wrap">
                  <Share2 size={16} />
                </div>
                <div style={{ flex: 1 }}>
                  <span className="stat-label">Referral Code</span>
                  <strong className="stat-value code">
                    {user.refrel_code || 'MTNFRESH'}
                  </strong>
                </div>
                <div className="copy-badge">
                  {copiedRef ? <Check size={12} /> : <span>Copy</span>}
                </div>
              </div>
            </div>

            {/* Alerts */}
            {profileError && (
              <div className="profile-alert error animate-shake">
                <AlertCircle size={16} />
                <span>{profileError}</span>
              </div>
            )}
            {profileSuccess && (
              <div className="profile-alert success animate-fade-in">
                <CheckCircle2 size={16} />
                <span>{profileSuccess}</span>
              </div>
            )}

            {/* Edit Profile Form */}
            <form onSubmit={handleSaveProfile} className="profile-form">
              <div className="form-group">
                <label>Full Name</label>
                <div className="input-wrap">
                  <UserIcon size={16} className="input-icon" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your Full Name"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Mobile Number</label>
                <div className="input-wrap disabled-wrap">
                  <Phone size={16} className="input-icon" />
                  <input
                    type="tel"
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    placeholder="10-digit mobile number"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <div className="input-wrap">
                  <Mail size={16} className="input-icon" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your.email@example.com"
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>New Password (Optional)</label>
                <div className="input-wrap">
                  <Lock size={16} className="input-icon" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Leave blank to keep unchanged"
                  />
                </div>
              </div>

              <div className="profile-actions-row">
                <button
                  type="button"
                  className="btn-profile-logout"
                  onClick={() => {
                    logout();
                    handleClose();
                  }}
                >
                  <LogOut size={16} />
                  <span>Logout</span>
                </button>

                <button type="submit" className="btn-profile-save" disabled={profileLoading}>
                  {profileLoading ? (
                    <>
                      <Loader2 size={16} className="spin-icon" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save size={16} />
                      <span>Save Profile</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ========================================================
            TAB 2: SAVED ADDRESSES (ADD, EDIT, DELETE)
            ======================================================== */}
        {activeTab === 'addresses' && (
          <div className="profile-tab-content animate-fade-in">
            {/* Feedback message */}
            {addressFeedback && (
              <div className={`profile-alert ${addressFeedback.type} animate-fade-in`}>
                {addressFeedback.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                <span>{addressFeedback.msg}</span>
              </div>
            )}

            {/* Header with "+ Add Address" button */}
            <div className="address-section-header">
              <div>
                <h4>Delivery Addresses</h4>
                <p>Manage your home, office, and delivery locations</p>
              </div>
              {addressFormMode === 'none' && (
                <button
                  type="button"
                  className="btn-add-address-trigger"
                  onClick={handleOpenAddAddress}
                >
                  <Plus size={15} />
                  <span>Add New</span>
                </button>
              )}
            </div>

            {/* Add / Edit Address Form */}
            {addressFormMode !== 'none' ? (
              <form onSubmit={handleSaveOrUpdateAddress} className="address-edit-card animate-fade-in">
                <h5>{addressFormMode === 'edit' ? 'Edit Address' : 'Add New Address'}</h5>

                <div className="address-type-selector-row">
                  {(['Home', 'Office', 'Other'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`type-select-btn ${addrType === t ? 'active' : ''}`}
                      onClick={() => setAddrType(t)}
                    >
                      {t === 'Home' ? <Home size={13} /> : t === 'Office' ? <Building size={13} /> : <MapPin size={13} />}
                      <span>{t}</span>
                    </button>
                  ))}
                </div>

                <div className="form-row-dual">
                  <input
                    type="text"
                    placeholder="House / Flat No / Floor"
                    className="addr-form-input"
                    value={addrHouseNo}
                    onChange={(e) => setAddrHouseNo(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Street / Building Name *"
                    className="addr-form-input"
                    value={addrStreet}
                    onChange={(e) => setAddrStreet(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row-dual">
                  <input
                    type="text"
                    placeholder="Area / Locality *"
                    className="addr-form-input"
                    value={addrArea}
                    onChange={(e) => setAddrArea(e.target.value)}
                    required
                  />
                  <input
                    type="text"
                    placeholder="Landmark (Optional)"
                    className="addr-form-input"
                    value={addrLandmark}
                    onChange={(e) => setAddrLandmark(e.target.value)}
                  />
                </div>

                <div className="form-row-dual">
                  <input
                    type="text"
                    placeholder="City"
                    className="addr-form-input"
                    value={addrCity}
                    onChange={(e) => setAddrCity(e.target.value)}
                  />
                  <input
                    type="text"
                    placeholder="Pincode"
                    className="addr-form-input"
                    value={addrPinCode}
                    onChange={(e) => setAddrPinCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                    maxLength={6}
                  />
                </div>

                <div className="address-form-actions">
                  <button
                    type="button"
                    className="btn-addr-cancel"
                    onClick={() => setAddressFormMode('none')}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-addr-submit" disabled={isSavingAddress}>
                    {isSavingAddress ? (
                      <>
                        <Loader2 size={14} className="spin-icon" /> Saving...
                      </>
                    ) : (
                      <>
                        <Save size={14} />
                        {addressFormMode === 'edit' ? 'Update Address' : 'Save Address'}
                      </>
                    )}
                  </button>
                </div>
              </form>
            ) : isLoadingAddresses ? (
              <div className="tab-loading-state">
                <Loader2 size={24} className="spin-icon" />
                <p>Loading your saved addresses...</p>
              </div>
            ) : addresses.length === 0 ? (
              <div className="tab-empty-state">
                <MapPin size={40} className="empty-icon" />
                <h5>No saved addresses</h5>
                <p>Add your home or office address for fast, 1-click delivery.</p>
                <button
                  type="button"
                  className="btn-add-first-addr"
                  onClick={handleOpenAddAddress}
                >
                  <Plus size={16} /> Add Your First Address
                </button>
              </div>
            ) : (
              <div className="saved-addresses-grid">
                {addresses.map((addr) => (
                  <div key={addr.id} className="address-item-card">
                    <div className="addr-card-top-row">
                      <div className="addr-badge-wrap">
                        {addr.type === 'Office' ? <Building size={14} /> : <Home size={14} />}
                        <span className="addr-tag">{addr.type || 'Home'}</span>
                      </div>
                      <div className="addr-card-actions">
                        <button
                          type="button"
                          className="btn-addr-action edit"
                          onClick={() => handleOpenEditAddress(addr)}
                          title="Edit Address"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn-addr-action delete"
                          onClick={() => handleDeleteAddress(addr.id)}
                          title="Delete Address"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <p className="addr-full-text">{addr.fullAddress}</p>
                    {addr.o_mobile && (
                      <span className="addr-contact-text">Contact: +91 {addr.o_mobile}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ========================================================
            TAB 3: ORDERS & LIVE TRACKING
            ======================================================== */}
        {activeTab === 'orders' && (
          <div className="profile-tab-content animate-fade-in">
            {isLoadingOrders ? (
              <div className="tab-loading-state">
                <Loader2 size={24} className="spin-icon" />
                <p>Fetching your orders & live status...</p>
              </div>
            ) : orders.length === 0 ? (
              <div className="tab-empty-state">
                <Package size={40} className="empty-icon" />
                <h5>No orders placed yet</h5>
                <p>When you place an order, you can track it live right here.</p>
              </div>
            ) : (
              <div className="profile-orders-list">
                {orders.map((ord) => {
                  const cleanNum = String(ord.idfr || ord.id).replace(/[^0-9]/g, '');
                  const st = (ord.status || 'pending').toLowerCase();
                  const isDelivered = st.includes('deliver') || st === 'completed';

                  return (
                    <div key={ord.id} className="profile-order-card">
                      <div className="prof-order-top">
                        <div>
                          <span className="prof-order-id">Order #{cleanNum}</span>
                          <span className="prof-order-time">{ord.date} {ord.time ? `• ${ord.time}` : ''}</span>
                        </div>
                        <span className={`prof-status-chip ${isDelivered ? 'delivered' : 'active'}`}>
                          {isDelivered ? 'Delivered' : 'Live Active'}
                        </span>
                      </div>

                      <div className="prof-order-body">
                        <div className="prof-order-slot">
                          <Clock size={13} />
                          <span>
                            {ord.delivery_type === 'quick'
                              ? '⚡ Quick Delivery (10-15m)'
                              : `${ord.delivery_date || 'Scheduled'} (${ord.delivery_slot || 'Morning'})`}
                          </span>
                        </div>
                        <div className="prof-order-price">
                          Total: <strong>₹{Math.round(ord.total)}</strong>
                        </div>
                      </div>

                      {/* Prominent Track Order Button */}
                      <div className="prof-order-footer">
                        <button
                          type="button"
                          className="btn-track-live-now"
                          onClick={() => {
                            handleClose();
                            openTrackingModal(ord);
                          }}
                        >
                          <Truck size={15} />
                          <span>Track Live Order</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
