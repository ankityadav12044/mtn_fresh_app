import React, { useState, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  StatusBar,
  Platform,
  Alert,
  KeyboardAvoidingView,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAddress, Address } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { useKeyboardScroll } from '@/hooks/useKeyboardScroll';

export default function AddressesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    addresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    totalAddressesCount,
    refreshAddresses,
    isLoading,
  } = useAddress();
  const { user, isLoggedIn } = useAuth();

  const userPhoneFormatted = user?.phone
    ? (user.phone.startsWith('+91') ? user.phone : `+91 ${user.phone}`)
    : '';

  // Modal State for Add/Edit Address
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const {
    scrollViewRef: addressFormScrollRef,
    keyboardHeight: addressKeyboardHeight,
    onFieldLayout: onAddressFieldLayout,
    onFieldFocus: onAddressFieldFocus,
  } = useKeyboardScroll(IS_FRUIT_MANDI && isModalOpen, 24);

  // Form Fields (Dynamic and empty by default, no hardcoded cities/states/pincodes)
  const [type, setType] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [receiverName, setReceiverName] = useState(user?.name || '');
  const [receiverPhone, setReceiverPhone] = useState(userPhoneFormatted);
  const [flatNo, setFlatNo] = useState('');
  const [street, setStreet] = useState('');
  const [area, setArea] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [pincode, setPincode] = useState('');
  const [isDefault, setIsDefault] = useState(false);
  const [isLiveLocation, setIsLiveLocation] = useState(false);
  const [coords, setCoords] = useState<{ latitude?: number; longitude?: number } | null>(null);

  React.useEffect(() => {
    if (user) {
      setReceiverName(user.name || '');
      const ph = user.phone ? (user.phone.startsWith('+91') ? user.phone : `+91 ${user.phone}`) : '';
      setReceiverPhone(ph);
    } else {
      setReceiverName('');
      setReceiverPhone('');
    }
  }, [user]);

  useFocusEffect(
    useCallback(() => {
      StatusBar.setBarStyle('dark-content', true);
      if (IS_FRUIT_MANDI && Platform.OS === 'android') {
        const statusBarApi = StatusBar as unknown as {
          setBackgroundColor?: (color: string, animated?: boolean) => void;
          setTranslucent?: (translucent: boolean) => void;
        };
        statusBarApi.setBackgroundColor?.('transparent', true);
        statusBarApi.setTranslucent?.(true);
      }
      refreshAddresses();
    }, [refreshAddresses])
  );

  const handleOpenAddModal = () => {
    setEditingAddressId(null);
    setType('Home');
    setReceiverName(user?.name || '');
    setReceiverPhone(userPhoneFormatted);
    setFlatNo('');
    setStreet('');
    setArea('');
    setCity('');
    setState('');
    setPincode('');
    setIsDefault(addresses.length === 0);
    setIsLiveLocation(false);
    setCoords(null);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (addr: Address) => {
    setEditingAddressId(addr.id);
    setType(addr.type);
    setReceiverName(addr.receiverName || user?.name || '');
    setReceiverPhone(addr.receiverPhone || userPhoneFormatted);
    setFlatNo(addr.flatNo || '');
    setStreet(addr.street || '');
    setArea(addr.area || '');
    setCity(addr.city || '');
    setState(addr.state || '');
    setPincode(addr.pincode || '');
    setIsDefault(addr.isDefault);
    setCoords({ latitude: addr.latitude, longitude: addr.longitude });

    // If address was created/detected from live location (has coords, isLiveLocation flag, or geocoded fields):
    const fromLive = Boolean(
      addr.isLiveLocation ||
      (addr.latitude && addr.longitude) ||
      (addr.city && addr.state && addr.pincode && (addr.area || addr.street))
    );
    setIsLiveLocation(fromLive);
    setIsModalOpen(true);
  };


  const handleSaveAddress = () => {
    if (!flatNo.trim() || !street.trim() || !area.trim() || !city.trim() || !state.trim() || !pincode.trim()) {
      Alert.alert('Missing Details', 'Please fill in all address fields.');
      return;
    }

    if (editingAddressId) {
      updateAddress(editingAddressId, {
        type,
        receiverName,
        receiverPhone,
        flatNo: flatNo.trim(),
        street: street.trim(),
        area: area.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        isDefault,
        isLiveLocation,
      });
      Alert.alert('Address Updated', 'Your delivery address has been updated.');
    } else {
      addAddress({
        type,
        receiverName,
        receiverPhone,
        flatNo: flatNo.trim(),
        street: street.trim(),
        area: area.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
        isDefault,
        isLiveLocation,
      });
      Alert.alert('Address Saved', 'New delivery address added successfully.');
    }

    setIsModalOpen(false);
  };

  const handleDeleteAddress = (id: string, isDefaultAddress: boolean) => {
    Alert.alert(
      'Delete Address',
      'Are you sure you want to remove this delivery address?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteAddress(id),
        },
      ]
    );
  };

  const getTypeIcon = (addrType: 'Home' | 'Work' | 'Other') => {
    switch (addrType) {
      case 'Home':
        return 'home';
      case 'Work':
        return 'briefcase';
      default:
        return 'location';
    }
  };

  const getTypeColor = (addrType: 'Home' | 'Work' | 'Other') => {
    switch (addrType) {
      case 'Home':
        return '#065F46';
      case 'Work':
        return '#2563EB';
      default:
        return '#D97706';
    }
  };

  return (
    <View style={[styles.container, { paddingTop: IS_FRUIT_MANDI ? 0 : insets.top }]}>
      <StatusBar
        barStyle="dark-content"
        {...({ translucent: true, backgroundColor: 'transparent' } as object)}
      />

      {/* Header */}
      <View style={[styles.header, IS_FRUIT_MANDI && { paddingTop: insets.top + 14 }]}>
        <View style={styles.headerTitleRow}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => router.back()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>
          <Ionicons name="location" size={24} color="#2563EB" />
          <Text style={styles.headerTitle}>Delivery Addresses</Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleOpenAddModal}
          style={styles.addHeaderBtn}
        >
          <Ionicons name="add" size={18} color="#065F46" />
          <Text style={styles.addHeaderBtnText}>Add New</Text>
        </TouchableOpacity>
      </View>

      {/* Address List */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshAddresses}
            colors={['#065F46']}
            tintColor="#065F46"
          />
        }
      >
        <Text style={styles.sectionSubtitle}>
          SAVED LOCATIONS ({totalAddressesCount})
        </Text>

        {addresses.length === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="location-outline" size={28} color="#065F46" />
            </View>
            <Text style={styles.emptyTitle}>No Addresses Saved</Text>
            <Text style={styles.emptySubtitle}>
              You have no delivery address saved yet. Please add a new address below.
            </Text>
          </View>
        ) : (
          addresses.map((addr) => {
            const typeColor = getTypeColor(addr.type);
            const typeIcon = getTypeIcon(addr.type);

            return (
              <TouchableOpacity
                key={addr.id}
                activeOpacity={0.88}
                onPress={() => {
                  if (!addr.isDefault) {
                    setDefaultAddress(addr.id);
                  }
                }}
                style={[
                  styles.addressCard,
                  addr.isDefault && styles.defaultAddressCard,
                ]}
              >
                {/* Top Row: Type Badge + Default Badge */}
                <View style={styles.cardTopRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={[styles.typeBadge, { backgroundColor: `${typeColor}15` }]}>
                      <Ionicons name={typeIcon} size={14} color={typeColor} />
                      <Text style={[styles.typeBadgeText, { color: typeColor }]}>
                        {addr.type}
                      </Text>
                    </View>
                    {(addr.isLiveLocation || (addr.latitude && addr.longitude)) && (
                      <View style={styles.liveGpsSmallBadge}>
                        <Ionicons name="navigate" size={9} color="#059669" />
                        <Text style={styles.liveGpsSmallBadgeText}>LIVE GPS</Text>
                      </View>
                    )}
                  </View>

                  {addr.isDefault ? (
                    <View style={styles.defaultBadge}>
                      <Ionicons name="checkmark-circle" size={13} color="#065F46" />
                      <Text style={styles.defaultBadgeText}>DEFAULT</Text>
                    </View>
                  ) : (
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setDefaultAddress(addr.id)}
                      style={styles.setAsDefaultBtn}
                    >
                      <Text style={styles.setAsDefaultText}>Set as default</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Receiver Info */}
                <View style={styles.receiverRow}>
                  <Text style={styles.receiverName}>{addr.receiverName}</Text>
                  {addr.receiverPhone ? <Text style={styles.receiverPhone}>• {addr.receiverPhone}</Text> : null}
                </View>

                {/* Address Details */}
                <Text style={styles.addressLine}>
                  {addr.flatNo}{addr.street ? `, ${addr.street}` : ''}
                </Text>
                <Text style={styles.addressArea}>
                  {addr.area}{addr.city ? `, ${addr.city}` : ''}{addr.state ? `, ${addr.state}` : ''}{addr.pincode ? ` - ${addr.pincode}` : ''}
                </Text>

                {/* Divider */}
                <View style={styles.cardDivider} />

                {/* Action Buttons */}
                <View style={styles.actionsRow}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleOpenEditModal(addr)}
                    style={styles.actionBtn}
                  >
                    <Ionicons name="create-outline" size={16} color="#475569" />
                    <Text style={styles.actionBtnText}>Edit</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => handleDeleteAddress(addr.id, addr.isDefault)}
                    style={styles.actionBtn}
                  >
                    <Ionicons name="trash-outline" size={16} color="#EF4444" />
                    <Text style={[styles.actionBtnText, { color: '#EF4444' }]}>Delete</Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })
        )}

        {/* Big Add New Address Card Button: Google Map (Blinkit Style) */}
        <TouchableOpacity
          activeOpacity={0.88}
          onPress={() => router.push({ pathname: '/location-picker', params: { mode: 'new' } })}
          style={styles.bigAddBtn}
        >
          <View style={styles.bigAddIconCircle}>
            <Ionicons name="map" size={20} color="#FFFFFF" />
          </View>
          <View style={styles.bigAddTextCol}>
            <Text style={styles.bigAddTitle}>Set Location on Map</Text>
            <Text style={styles.bigAddSubtitle}>Pinpoint delivery spot on Google Maps</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#065F46" />
        </TouchableOpacity>

        {/* Manual Address Entry Link (Hidden for Fruit Mandi) */}
        {!IS_FRUIT_MANDI && (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleOpenAddModal}
            style={styles.manualAddLink}
          >
            <Ionicons name="create-outline" size={16} color="#065F46" />
            <Text style={styles.manualAddLinkText}>Or Enter Address Manually</Text>
          </TouchableOpacity>
        )}


      </ScrollView>

      {/* ADD / EDIT ADDRESS FULL-SCREEN MODAL */}
      <Modal
        visible={isModalOpen}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={[styles.fullModalContainer, { paddingTop: IS_FRUIT_MANDI ? 0 : insets.top }]}>
          <StatusBar
            barStyle="dark-content"
            {...({ translucent: true, backgroundColor: 'transparent' } as object)}
          />

          {/* Full-Screen Modal Header */}
          <View style={[styles.fullModalHeader, IS_FRUIT_MANDI && { paddingTop: insets.top + 14 }]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setIsModalOpen(false)}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={22} color="#0F172A" />
            </TouchableOpacity>
            <Text style={styles.fullModalTitle}>
              {editingAddressId ? 'Edit Delivery Address' : 'Add New Delivery Address'}
            </Text>
          </View>

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[
              { flex: 1 },
              IS_FRUIT_MANDI && Platform.OS !== 'ios' && { paddingBottom: addressKeyboardHeight },
            ]}
          >
            <ScrollView
              ref={addressFormScrollRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.formScrollContent,
                { paddingBottom: insets.bottom + (IS_FRUIT_MANDI ? 48 : 120) },
              ]}
            >
              {/* Set Location on Map Action inside Modal */}
              <TouchableOpacity
                style={styles.setMapBannerBtn}
                activeOpacity={0.85}
                onPress={() => {
                  setIsModalOpen(false);
                  router.push({
                    pathname: '/location-picker',
                    params: editingAddressId
                      ? { mode: 'edit', editAddressId: editingAddressId }
                      : { mode: 'new' },
                  });
                }}
              >
                <View style={styles.setMapIconCircle}>
                  <Ionicons name="navigate-circle" size={24} color="#065F46" />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Text style={styles.setMapBannerTitle}>Set Location on Map</Text>
                    <View style={styles.googleMapsBadge}>
                      <Text style={styles.googleMapsBadgeText}>Google Maps</Text>
                    </View>
                  </View>
                  <Text style={styles.setMapBannerSub}>
                    Pin accurate location & add new address
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#065F46" />
              </TouchableOpacity>

              {/* Map Location Verified Banner */}
              {(isLiveLocation || Boolean(coords?.latitude)) && (
                <View style={styles.liveNoticeBanner}>
                  <Ionicons name="shield-checkmark" size={18} color="#065F46" />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.liveNoticeTitle}>Verified Location on Map</Text>
                    <Text style={styles.liveNoticeSubtitle}>
                      Address details are pinned on Google Maps. You can adjust details below.
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.changeOnMapBtn}
                    onPress={() => {
                      setIsModalOpen(false);
                      router.push({
                        pathname: '/location-picker',
                        params: editingAddressId
                          ? { mode: 'edit', editAddressId: editingAddressId }
                          : { mode: 'new' },
                      });
                    }}
                  >
                    <Ionicons name="map-outline" size={13} color="#065F46" />
                    <Text style={styles.changeOnMapBtnText}>Change</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Type Selector (Home, Work, Other) */}
              <Text style={styles.inputLabel}>SAVE ADDRESS AS</Text>
              <View style={styles.typeSelectorRow}>
                {(['Home', 'Work', 'Other'] as const).map((t) => {
                  const isSelected = type === t;
                  const tIcon = getTypeIcon(t);
                  return (
                    <TouchableOpacity
                      key={t}
                      activeOpacity={0.8}
                      onPress={() => setType(t)}
                      style={[styles.typeOption, isSelected && styles.typeOptionSelected]}
                    >
                      <Ionicons
                        name={tIcon}
                        size={16}
                        color={isSelected ? '#065F46' : '#64748B'}
                      />
                      <Text
                        style={[styles.typeOptionText, isSelected && styles.typeOptionTextSelected]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Receiver Name */}
              <View onLayout={onAddressFieldLayout('receiverName')}>
                <Text style={styles.inputLabel}>CONTACT PERSON NAME</Text>
                <TextInput
                  value={receiverName}
                  onChangeText={setReceiverName}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('receiverName') : undefined}
                  placeholder="Receiver's Name"
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* Mobile Number */}
              <View onLayout={onAddressFieldLayout('receiverPhone')}>
                <Text style={styles.inputLabel}>PHONE NUMBER</Text>
                <TextInput
                  value={receiverPhone}
                  onChangeText={setReceiverPhone}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('receiverPhone') : undefined}
                  placeholder="10-digit mobile number"
                  keyboardType="phone-pad"
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* House / Flat No */}
              <View onLayout={onAddressFieldLayout('flatNo')}>
                <Text style={styles.inputLabel}>HOUSE / FLAT / BLOCK NO.</Text>
                <TextInput
                  value={flatNo}
                  onChangeText={setFlatNo}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('flatNo') : undefined}
                  placeholder="e.g. Flat 402, Block B"
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* Apartment / Street */}
              <View onLayout={onAddressFieldLayout('street')}>
                <View style={styles.labelWithLockRow}>
                  <Text style={styles.inputLabelInline}>APARTMENT / ROAD / STREET</Text>
                  {isLiveLocation && (
                    <View style={styles.lockBadge}>
                      <Ionicons name="navigate" size={10} color="#059669" />
                      <Text style={styles.lockBadgeText}>GPS Auto-detected</Text>
                    </View>
                  )}
                </View>
                <TextInput
                  value={street}
                  onChangeText={setStreet}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('street') : undefined}
                  placeholder="e.g. Road / Street / Society"
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* Area / Sector */}
              <View onLayout={onAddressFieldLayout('area')}>
                <View style={styles.labelWithLockRow}>
                  <Text style={styles.inputLabelInline}>AREA / LANDMARK</Text>
                  {isLiveLocation && (
                    <View style={styles.lockBadge}>
                      <Ionicons name="navigate" size={10} color="#059669" />
                      <Text style={styles.lockBadgeText}>GPS Auto-detected</Text>
                    </View>
                  )}
                </View>
                <TextInput
                  value={area}
                  onChangeText={setArea}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('area') : undefined}
                  placeholder="e.g. Area, Landmark"
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* City & State Row */}
              <View style={styles.twoColRow} onLayout={onAddressFieldLayout('cityState')}>
                <View style={{ flex: 1 }}>
                  <View style={styles.labelWithLockRow}>
                    <Text style={styles.inputLabelInline}>CITY</Text>
                    {isLiveLocation && <Ionicons name="navigate" size={10} color="#059669" />}
                  </View>
                  <TextInput
                    value={city}
                    onChangeText={setCity}
                    onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('cityState') : undefined}
                    placeholder="Enter city"
                    placeholderTextColor="#94A3B8"
                    style={styles.inputField}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.labelWithLockRow}>
                    <Text style={styles.inputLabelInline}>STATE</Text>
                    {isLiveLocation && <Ionicons name="navigate" size={10} color="#059669" />}
                  </View>
                  <TextInput
                    value={state}
                    onChangeText={setState}
                    onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('cityState') : undefined}
                    placeholder="Enter state"
                    placeholderTextColor="#94A3B8"
                    style={styles.inputField}
                  />
                </View>
              </View>

              {/* Pincode */}
              <View style={{ marginTop: 10, width: '48%' }} onLayout={onAddressFieldLayout('pincode')}>
                <View style={styles.labelWithLockRow}>
                  <Text style={styles.inputLabelInline}>PINCODE</Text>
                  {isLiveLocation && <Ionicons name="navigate" size={10} color="#059669" />}
                </View>
                <TextInput
                  value={pincode}
                  onChangeText={setPincode}
                  onFocus={IS_FRUIT_MANDI ? onAddressFieldFocus('pincode') : undefined}
                  placeholder="6-digit pincode"
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholderTextColor="#94A3B8"
                  style={styles.inputField}
                />
              </View>

              {/* Default Address Checkbox */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setIsDefault(!isDefault)}
                style={styles.checkboxRow}
              >
                <Ionicons
                  name={isDefault ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={isDefault ? '#065F46' : '#94A3B8'}
                />
                <Text style={styles.checkboxLabel}>Set as Default Delivery Address</Text>
              </TouchableOpacity>

              {/* Save Button */}
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSaveAddress}
                style={styles.saveAddressBtn}
              >
                <Text style={styles.saveAddressBtnText}>
                  {editingAddressId ? 'Update Address' : 'Save Address'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  backBtn: {
    padding: 4,
    marginRight: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#111827',
  },
  addHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  addHeaderBtnText: {
    color: '#065F46',
    fontSize: 12,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  sectionSubtitle: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  defaultAddressCard: {
    borderColor: '#059669',
    backgroundColor: '#FCFDFD',
    borderWidth: 1.5,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    gap: 5,
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '800',
  },
  defaultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    gap: 4,
  },
  defaultBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: '#065F46',
  },
  liveGpsSmallBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: '#86EFAC',
  },
  liveGpsSmallBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#059669',
  },
  setAsDefaultBtn: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  setAsDefaultText: {
    fontSize: 11,
    color: '#2563EB',
    fontWeight: '700',
  },
  receiverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  receiverName: {
    fontSize: 14.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  receiverPhone: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  addressLine: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '600',
    lineHeight: 18,
  },
  addressArea: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 2,
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
  },
  setMapBannerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F0FDF4',
    borderWidth: 1.5,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
  },
  setMapIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  setMapBannerTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46',
  },
  googleMapsBadge: {
    backgroundColor: '#065F46',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  googleMapsBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  setMapBannerSub: {
    fontSize: 11.5,
    color: '#047857',
    marginTop: 2,
    fontWeight: '500',
  },
  bigAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    gap: 12,
    marginTop: 4,
  },
  bigAddIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigAddTextCol: {
    flex: 1,
  },
  bigAddTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  bigAddSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  // Full-Screen Modal Styles
  fullModalContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  fullModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    gap: 10,
  },
  fullModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  formScrollContent: {
    padding: 18,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    marginBottom: 6,
    marginTop: 10,
    letterSpacing: 0.3,
  },
  typeSelectorRow: {
    flexDirection: 'row',
    gap: 10,
  },
  typeOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  typeOptionSelected: {
    backgroundColor: '#ECFDF5',
    borderColor: '#065F46',
  },
  typeOptionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#64748B',
  },
  typeOptionTextSelected: {
    color: '#065F46',
    fontWeight: '800',
  },
  inputField: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13.5,
    color: '#0F172A',
    fontWeight: '600',
  },
  inputFieldLocked: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
    color: '#475569',
  },
  labelWithLockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    marginTop: 10,
  },
  inputLabelInline: {
    fontSize: 11,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.3,
  },
  lockBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  lockBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#065F46',
  },
  liveNoticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#ECFDF5',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    marginBottom: 10,
  },
  liveNoticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
  liveNoticeSubtitle: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
  },
  changeOnMapBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#065F46',
  },
  changeOnMapBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 10,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
    marginBottom: 10,
  },
  checkboxLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  saveAddressBtn: {
    backgroundColor: '#065F46',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
    marginBottom: 20,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  saveAddressBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  emptyContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  manualAddLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    marginTop: -4,
    marginBottom: 16,
  },
  manualAddLinkText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#065F46',
  },
});
