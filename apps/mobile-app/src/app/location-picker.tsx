import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StatusBar,
  Animated,
  Easing,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Dimensions,
  Keyboard,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { InteractiveGoogleMap } from '@/components/location/InteractiveGoogleMap';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  reverseGeocodeGoogle,
  searchPlacesGoogle,
  getPlaceCoordinatesGoogle,
  getCurrentDevicePosition,
  DEFAULT_COORDINATES,
  GeocodedAddress,
  PlacePrediction,
  getCachedCoords,
  getCachedGeocodedAddress,
  setCachedCoords,
} from '@/services/locationService';
import { useAddress } from '@/context/AddressContext';
import { useAuth } from '@/context/AuthContext';
import { IS_FRUIT_MANDI } from '@/constants/branding';
import { useKeyboardScroll } from '@/hooks/useKeyboardScroll';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export default function LocationPickerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mode?: string;
    editAddressId?: string;
    lat?: string;
    lng?: string;
  }>();
  const { addAddress, defaultAddress, addresses } = useAddress();
  const { user } = useAuth();

  // If user tapped "Add new delivery location" or mode='new', we do NOT lock on old address
  const isNewAddressMode = params.mode === 'new' || (!params.editAddressId && params.mode !== 'edit');

  // Find address being edited if in edit mode
  const editingAddress = params.editAddressId
    ? addresses.find((a) => a.id === params.editAddressId) || defaultAddress
    : !isNewAddressMode
    ? defaultAddress
    : null;

  // Navigation step: 'map' (pick location on map) -> 'details' (enter house/flat after clicking location)
  const [step, setStep] = useState<'map' | 'details'>('map');
  const {
    scrollViewRef: detailsScrollRef,
    keyboardHeight: detailsKeyboardHeight,
    onFieldLayout: onDetailsFieldLayout,
    onFieldFocus: onDetailsFieldFocus,
  } = useKeyboardScroll(IS_FRUIT_MANDI && step === 'details', 16);

  // Instant in-memory cache lookup (0ms)
  const memoryCoords = getCachedCoords();
  const memoryAddress = getCachedGeocodedAddress();

  // Determine initial coordinates: For new mode, default coords while GPS is auto-detecting
  const [currentCoords, setCurrentCoords] = useState<{ latitude: number; longitude: number }>(() => {
    if (!isNewAddressMode && editingAddress?.latitude && editingAddress?.longitude) {
      return { latitude: editingAddress.latitude, longitude: editingAddress.longitude };
    }
    if (params.lat && params.lng) {
      const lat = parseFloat(params.lat);
      const lng = parseFloat(params.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        return { latitude: lat, longitude: lng };
      }
    }
    if (memoryCoords && !isNewAddressMode) {
      return memoryCoords;
    }
    return DEFAULT_COORDINATES;
  });

  const [targetCoords, setTargetCoords] = useState<{ lat: number; lng: number } | null>(() => {
    if (!isNewAddressMode && editingAddress?.latitude && editingAddress?.longitude) {
      return { lat: editingAddress.latitude, lng: editingAddress.longitude };
    }
    if (params.lat && params.lng) {
      const lat = parseFloat(params.lat);
      const lng = parseFloat(params.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        return { lat, lng };
      }
    }
    if (memoryCoords && !isNewAddressMode) {
      return { lat: memoryCoords.latitude, lng: memoryCoords.longitude };
    }
    return null;
  });

  const [isMapDragging, setIsMapDragging] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [isGpsLocating, setIsGpsLocating] = useState(isNewAddressMode || (!editingAddress && !memoryCoords));

  // Address detected by Google Reverse Geocode
  const [detectedAddress, setDetectedAddress] = useState<GeocodedAddress>(() => {
    if (!isNewAddressMode && editingAddress) {
      return {
        formattedAddress: `${editingAddress.flatNo ? editingAddress.flatNo + ', ' : ''}${editingAddress.street ? editingAddress.street + ', ' : ''}${editingAddress.area || editingAddress.city}`,
        street: editingAddress.street || '',
        area: editingAddress.area || editingAddress.city || 'Your Location',
        city: editingAddress.city || 'Patna',
        state: editingAddress.state || 'Bihar',
        pincode: editingAddress.pincode || '',
        latitude: editingAddress.latitude || DEFAULT_COORDINATES.latitude,
        longitude: editingAddress.longitude || DEFAULT_COORDINATES.longitude,
      };
    }
    if (memoryAddress && !isNewAddressMode) {
      return memoryAddress;
    }
    return {
      formattedAddress: 'Detecting live delivery location...',
      street: '',
      area: 'Detecting location...',
      city: '',
      state: '',
      pincode: '',
      latitude: DEFAULT_COORDINATES.latitude,
      longitude: DEFAULT_COORDINATES.longitude,
    };
  });

  // Places search state
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [predictions, setPredictions] = useState<PlacePrediction[]>([]);

  // Detailed address form inputs (shown in step 'details')
  const [flatNo, setFlatNo] = useState(isNewAddressMode ? '' : editingAddress?.flatNo || '');
  const [receiverName, setReceiverName] = useState(
    editingAddress?.receiverName || user?.name || ''
  );
  const [receiverPhone, setReceiverPhone] = useState(
    editingAddress?.receiverPhone || user?.phone || ''
  );
  const [addressType, setAddressType] = useState<'Home' | 'Work' | 'Other'>(
    editingAddress?.type || 'Home'
  );
  const [flatError, setFlatError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const flatInputRef = useRef<TextInput>(null);
  const receiverNameInputRef = useRef<TextInput>(null);
  const receiverPhoneInputRef = useRef<TextInput>(null);

  // Pin animation value
  const pinAnim = useRef(new Animated.Value(0)).current;

  // Handle hardware back press on Android
  useEffect(() => {
    const onBackPress = () => {
      if (step === 'details') {
        setStep('map');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [step]);

  // When step changes to 'details', auto-focus House/Flat input
  useEffect(() => {
    if (step === 'details') {
      const timer = setTimeout(() => {
        flatInputRef.current?.focus();
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [step]);

  // On mount: Auto-detect fresh high-accuracy device GPS position
  useEffect(() => {
    let isMounted = true;

    const initCoordinates = async () => {
      // If user is editing a specific address and coords were given, preserve it
      if (!isNewAddressMode && editingAddress?.latitude && editingAddress?.longitude) {
        setIsGpsLocating(false);
        return;
      }

      // If specific lat/lng passed in params
      if (params.lat && params.lng) {
        const lat = parseFloat(params.lat);
        const lng = parseFloat(params.lng);
        if (!isNaN(lat) && !isNaN(lng)) {
          setIsGpsLocating(false);
          return;
        }
      }

      // Fresh delivery location detection via device GPS
      setIsGpsLocating(true);
      try {
        const pos = await getCurrentDevicePosition();
        if (isMounted) {
          if (pos && pos.latitude && pos.longitude) {
            setTargetCoords({ lat: pos.latitude, lng: pos.longitude });
            setCurrentCoords({ latitude: pos.latitude, longitude: pos.longitude });
            const geocoded = await reverseGeocodeGoogle(pos.latitude, pos.longitude);
            if (isMounted) {
              setDetectedAddress(geocoded);
            }
          } else {
            // If GPS is unavailable, try last confirmed coords or fallback
            try {
              const cached = await AsyncStorage.getItem('@dbi_last_confirmed_coords');
              if (cached) {
                const parsed = JSON.parse(cached);
                if (parsed?.latitude && parsed?.longitude && isMounted) {
                  setTargetCoords({ lat: parsed.latitude, lng: parsed.longitude });
                  setCurrentCoords({ latitude: parsed.latitude, longitude: parsed.longitude });
                  const geocoded = await reverseGeocodeGoogle(parsed.latitude, parsed.longitude);
                  if (isMounted) setDetectedAddress(geocoded);
                }
              }
            } catch {}
          }
        }
      } catch (err) {
        console.warn('GPS detection failed:', err);
      } finally {
        if (isMounted) {
          setIsGpsLocating(false);
        }
      }
    };

    initCoordinates();

    return () => {
      isMounted = false;
    };
  }, [isNewAddressMode, editingAddress?.latitude, editingAddress?.longitude, params.lat, params.lng]);

  // Handle Map Idle (when user stops panning the map)
  const handleMapIdle = useCallback(async (lat: number, lng: number) => {
    setIsMapDragging(false);
    setIsGeocoding(true);

    // Drop pin animation
    Animated.spring(pinAnim, {
      toValue: 0,
      friction: 5,
      tension: 100,
      useNativeDriver: true,
    }).start();

    setCurrentCoords({ latitude: lat, longitude: lng });
    const geocoded = await reverseGeocodeGoogle(lat, lng);
    setDetectedAddress(geocoded);
    setIsGeocoding(false);
  }, [pinAnim]);

  // Handle Map Drag Start
  const handleDragStart = useCallback(() => {
    Keyboard.dismiss();
    setIsMapDragging(true);
    // Lift pin animation
    Animated.timing(pinAnim, {
      toValue: -12,
      duration: 150,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
  }, [pinAnim]);

  // Handle Live Search Input
  useEffect(() => {
    if (!searchQuery.trim() || searchQuery.trim().length < 2) {
      setPredictions([]);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      const results = await searchPlacesGoogle(searchQuery);
      setPredictions(results);
      setIsSearching(false);
    }, 350);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Select a predicted place from search
  const handleSelectPrediction = async (item: PlacePrediction) => {
    Keyboard.dismiss();
    setSearchQuery('');
    setPredictions([]);
    setIsSearching(false);

    const coords = await getPlaceCoordinatesGoogle(item.placeId);
    if (coords) {
      setTargetCoords({ lat: coords.latitude, lng: coords.longitude });
    }
  };

  // One-tap GPS button handler
  const handleUseCurrentLocation = async () => {
    Keyboard.dismiss();
    setIsGpsLocating(true);
    const pos = await getCurrentDevicePosition();
    setIsGpsLocating(false);

    if (pos) {
      setTargetCoords({ lat: pos.latitude, lng: pos.longitude });
      setCurrentCoords({ latitude: pos.latitude, longitude: pos.longitude });
      const geocoded = await reverseGeocodeGoogle(pos.latitude, pos.longitude);
      setDetectedAddress(geocoded);
    } else {
      Alert.alert(
        'GPS / Location Needed',
        'Could not detect your exact position. Please ensure Location / GPS is turned ON in your device settings and permission is granted.'
      );
    }
  };

  const handleFlatNoChange = (text: string) => {
    if (flatError && text.trim().length > 0) {
      setFlatError(false);
    }
    setFlatNo(text);
  };

  // Step 1: User clicks on location button -> opens Step 2 (House/Flat inputs)
  const handleLocationConfirmedOnMap = () => {
    Keyboard.dismiss();
    setStep('details');
  };

  // Step 2: Save complete address & proceed
  const handleConfirmAndSave = async () => {
    Keyboard.dismiss();

    if (!flatNo.trim()) {
      setFlatError(true);
      Alert.alert(
        'House / Flat Number Required',
        'Please enter your House, Flat, Building or Floor number so our delivery partner can reach your doorstep easily.'
      );
      flatInputRef.current?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const areaName = detectedAddress.area || detectedAddress.city || 'Patna';
      const streetName = detectedAddress.street || areaName;
      const finalReceiverName = receiverName.trim() || user?.name || 'Customer';
      const finalReceiverPhone = receiverPhone.trim() || user?.phone || '';

      // 1. Save in AddressContext with exact coordinates and complete details
      addAddress({
        type: addressType,
        receiverName: finalReceiverName,
        receiverPhone: finalReceiverPhone,
        flatNo: flatNo.trim(),
        street: streetName,
        area: areaName,
        city: detectedAddress.city || 'Patna',
        state: detectedAddress.state || 'Bihar',
        pincode: detectedAddress.pincode || '',
        latitude: detectedAddress.latitude,
        longitude: detectedAddress.longitude,
        isDefault: true,
      });

      const fullDisplayAddress = `${flatNo.trim()}, ${streetName !== areaName ? streetName + ', ' : ''}${areaName}${detectedAddress.city ? ', ' + detectedAddress.city : ''}${detectedAddress.pincode ? ' - ' + detectedAddress.pincode : ''}`;

      const updatedGeocoded: GeocodedAddress = {
        ...detectedAddress,
        street: streetName,
        formattedAddress: fullDisplayAddress,
      };

      // 2. Cache in memory for 0ms instant display when reopened
      setCachedCoords(
        { latitude: detectedAddress.latitude, longitude: detectedAddress.longitude },
        updatedGeocoded
      );

      // 3. Persist coordinates to AsyncStorage so reopening starts at this exact spot
      AsyncStorage.setItem(
        '@dbi_last_confirmed_coords',
        JSON.stringify({
          latitude: detectedAddress.latitude,
          longitude: detectedAddress.longitude,
          area: areaName,
          formattedAddress: fullDisplayAddress,
        })
      ).catch(() => {});

      router.back();
    } catch (err) {
      console.warn('Error saving location:', err);
      Alert.alert('Error', 'Could not set delivery location. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />

      {/* 1. Interactive Google Map in Background */}
      <View style={StyleSheet.absoluteFill}>
        <InteractiveGoogleMap
          initialLat={currentCoords.latitude}
          initialLng={currentCoords.longitude}
          onMapIdle={handleMapIdle}
          onDragStart={handleDragStart}
          targetCoords={targetCoords}
        />
      </View>

      {/* 2. Top Header & Search Bar Overlay (Active during map step) */}
      {step === 'map' && (
        <View style={[styles.topHeaderWrap, { paddingTop: insets.top + 8 }]}>
          <View style={styles.searchBarCard}>
            <TouchableOpacity
              activeOpacity={0.7}
              style={styles.backBtn}
              onPress={() => router.back()}
            >
              <Ionicons name="arrow-back" size={22} color="#0F172A" />
            </TouchableOpacity>

            <View style={styles.searchInputWrap}>
              <Ionicons name="search" size={18} color="#64748B" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search area, street, landmark..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Autocomplete Predictions Dropdown */}
          {predictions.length > 0 && (
            <View style={styles.predictionsDropdown}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: 220 }}
              >
                {predictions.map((p) => (
                  <TouchableOpacity
                    key={p.placeId}
                    style={styles.predictionItem}
                    activeOpacity={0.7}
                    onPress={() => handleSelectPrediction(p)}
                  >
                    <View style={styles.predIconBox}>
                      <Ionicons name="location-outline" size={18} color="#065F46" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.predMainText} numberOfLines={1}>
                        {p.mainText}
                      </Text>
                      <Text style={styles.predSubText} numberOfLines={1}>
                        {p.secondaryText}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}
        </View>
      )}

      {/* 3. Blinkit Fixed Center Pin with Tooltip */}
      {step === 'map' && (
        <View style={styles.centerPinContainer} pointerEvents="none">
          {/* Tooltip Tag */}
          <Animated.View
            style={[
              styles.pinTooltip,
              {
                transform: [{ translateY: pinAnim }],
                opacity: isMapDragging ? 0.3 : 1,
              },
            ]}
          >
            <Text style={styles.pinTooltipText}>Order will be delivered here</Text>
            <View style={styles.pinTooltipTriangle} />
          </Animated.View>

          {/* Main Location Pin Icon */}
          <Animated.View
            style={[
              styles.pinIconWrapper,
              {
                transform: [{ translateY: pinAnim }],
              },
            ]}
          >
            <View style={styles.pinHead}>
              <View style={styles.pinHeadDot} />
            </View>
            <View style={styles.pinNeedle} />
            <View style={styles.pinShadow} />
          </Animated.View>
        </View>
      )}

      {/* 4. Floating GPS "Locate Me" Button */}
      {step === 'map' && (
        <TouchableOpacity
          activeOpacity={0.85}
          style={[styles.floatingGpsBtn, { bottom: 185 + insets.bottom }]}
          onPress={handleUseCurrentLocation}
        >
          {isGpsLocating ? (
            <ActivityIndicator size="small" color="#065F46" />
          ) : (
            <>
              <Ionicons name="locate" size={20} color="#065F46" />
              <Text style={styles.gpsBtnText}>Locate Me</Text>
            </>
          )}
        </TouchableOpacity>
      )}

      {/* STEP 1: Compact Location Confirmation Bottom Sheet */}
      {step === 'map' && (
        <View style={styles.compactBottomSheetContainer}>
          <View style={[styles.compactBottomSheetCard, { paddingBottom: Math.max(insets.bottom + 16, 28) }]}>
            {/* Top Drag Handle */}
            <View style={styles.dragHandleBar} />

            {/* Detected Address Summary Row */}
            <View style={styles.detectedHeaderRow}>
              <View style={styles.detectedIconBox}>
                <Ionicons name="location" size={22} color="#065F46" />
              </View>

              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.detectedAreaTitle} numberOfLines={1}>
                    {detectedAddress.area || detectedAddress.city || 'Pinpoint Spot on Map'}
                  </Text>
                  {isGeocoding && <ActivityIndicator size="small" color="#065F46" />}
                </View>
                <Text style={styles.detectedFullSub} numberOfLines={2}>
                  {isGeocoding ? 'Fetching address details...' : detectedAddress.formattedAddress}
                </Text>
              </View>
            </View>

            {/* Big Green Confirm Location Button -> Transitions to Step 2 */}
            <TouchableOpacity
              activeOpacity={0.88}
              style={styles.confirmLocationBtn}
              onPress={handleLocationConfirmedOnMap}
            >
              <Text style={styles.confirmLocationBtnText}>Confirm Location</Text>
              <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* STEP 2: House / Flat / Address Details Sheet (Opens when user clicks location) */}
      {step === 'details' && (
        <View style={styles.detailsOverlayContainer}>
          {/* Subtle Dim Backdrop */}
          <TouchableOpacity
            style={styles.dimBackdrop}
            activeOpacity={1}
            onPress={() => setStep('map')}
          />

          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={[
              styles.detailsSheetWrapper,
              IS_FRUIT_MANDI && Platform.OS !== 'ios' && { paddingBottom: detailsKeyboardHeight },
            ]}
          >
            <View style={[styles.detailsSheetCard, { paddingBottom: Math.max(insets.bottom + 16, 28) }]}>
              {/* Header with Title and Close Button */}
              <View style={styles.detailsHeaderRow}>
                <View>
                  <Text style={styles.detailsHeaderTitle}>Enter Complete Address</Text>
                  <Text style={styles.detailsHeaderSubtitle}>Save house & flat details for easy delivery</Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={() => setStep('map')}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* Verified Live Location Card (Non-editable: City, State, Pincode, Area, Landmark) */}
              <View style={styles.lockedLocationCard}>
                <View style={styles.lockedCardTop}>
                  <View style={styles.lockedBadge}>
                    <Ionicons name="lock-closed" size={11} color="#065F46" />
                    <Text style={styles.lockedBadgeText}>Live Location (Non-Editable)</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.changeLocationBtn}
                    onPress={() => setStep('map')}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="map-outline" size={13} color="#065F46" style={{ marginRight: 3 }} />
                    <Text style={styles.changeLocationBtnText}>Change on Map</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.lockedInfoBody}>
                  <View style={styles.lockedPinIconBox}>
                    <Ionicons name="location" size={18} color="#065F46" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.lockedAreaTitle} numberOfLines={1}>
                      {detectedAddress.area || detectedAddress.city || 'Live Location'}
                    </Text>
                    {Boolean(detectedAddress.street) && (
                      <View style={styles.lockedDetailLine}>
                        <Text style={styles.lockedDetailLabel}>Landmark / Road:</Text>
                        <Text style={styles.lockedDetailValue} numberOfLines={1}>
                          {detectedAddress.street}
                        </Text>
                      </View>
                    )}
                    <View style={styles.lockedDetailLine}>
                      <Text style={styles.lockedDetailLabel}>City, State, PIN:</Text>
                      <Text style={styles.lockedDetailValue} numberOfLines={1}>
                        {detectedAddress.city ? detectedAddress.city + ', ' : ''}
                        {detectedAddress.state ? detectedAddress.state : ''}
                        {detectedAddress.pincode ? ' - ' + detectedAddress.pincode : ''}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Scrollable Form Fields */}
              <ScrollView
                ref={detailsScrollRef}
                style={styles.formScrollView}
                contentContainerStyle={styles.formScrollContent}
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
              >
                {/* Field 1: House / Flat / Floor / Building No. */}
                <View style={styles.inputGroup} onLayout={onDetailsFieldLayout('flat')}>
                  <View style={styles.labelRow}>
                    <Text style={styles.inputLabel}>House / Flat / Floor / Building</Text>
                    <Text style={styles.requiredAsterisk}>*</Text>
                  </View>
                  <View
                    style={[
                      styles.textInputWrapper,
                      flatError && styles.textInputWrapperError,
                    ]}
                  >
                    <Ionicons
                      name="home-outline"
                      size={17}
                      color={flatError ? '#EF4444' : '#065F46'}
                      style={styles.fieldIcon}
                    />
                    <TextInput
                      ref={flatInputRef}
                      style={styles.fieldInput}
                      placeholder="e.g. Flat 302, 3rd Floor, Shanti Enclave"
                      placeholderTextColor="#94A3B8"
                      value={flatNo}
                      onChangeText={handleFlatNoChange}
                      onFocus={IS_FRUIT_MANDI ? onDetailsFieldFocus('flat') : undefined}
                      returnKeyType="next"
                      onSubmitEditing={() => receiverNameInputRef.current?.focus()}
                    />
                    {flatNo.length > 0 && (
                      <TouchableOpacity
                        onPress={() => handleFlatNoChange('')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="close-circle" size={17} color="#94A3B8" />
                      </TouchableOpacity>
                    )}
                  </View>
                  {flatError && (
                    <Text style={styles.errorSubtext}>Please enter your flat or house number</Text>
                  )}
                </View>

                {/* Field 3: Save As Tag Selector */}
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Save Address As</Text>
                  <View style={styles.tagRow}>
                    {(['Home', 'Work', 'Other'] as const).map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[styles.tagPill, addressType === t && styles.tagPillActive]}
                        onPress={() => setAddressType(t)}
                        activeOpacity={0.8}
                      >
                        <Ionicons
                          name={t === 'Home' ? 'home' : t === 'Work' ? 'briefcase' : 'location'}
                          size={14}
                          color={addressType === t ? '#FFFFFF' : '#475569'}
                        />
                        <Text style={[styles.tagPillText, addressType === t && styles.tagPillTextActive]}>
                          {t}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                {/* Field 4: Receiver Details (Name & Phone) */}
                <View style={styles.inputGroup} onLayout={onDetailsFieldLayout('receiver')}>
                  <Text style={styles.inputLabel}>Receiver Details</Text>
                  <View style={styles.receiverRow}>
                    <View style={[styles.textInputWrapper, { flex: 1 }]}>
                      <Ionicons name="person-outline" size={16} color="#065F46" style={styles.fieldIcon} />
                      <TextInput
                        ref={receiverNameInputRef}
                        style={styles.fieldInput}
                        placeholder="Receiver Name"
                        placeholderTextColor="#94A3B8"
                        value={receiverName}
                        onChangeText={setReceiverName}
                        onFocus={IS_FRUIT_MANDI ? onDetailsFieldFocus('receiver') : undefined}
                        returnKeyType="next"
                        onSubmitEditing={() => receiverPhoneInputRef.current?.focus()}
                      />
                    </View>
                    <View style={[styles.textInputWrapper, { flex: 1 }]}>
                      <Ionicons name="call-outline" size={16} color="#065F46" style={styles.fieldIcon} />
                      <TextInput
                        ref={receiverPhoneInputRef}
                        style={styles.fieldInput}
                        placeholder="Phone Number"
                        placeholderTextColor="#94A3B8"
                        value={receiverPhone}
                        onChangeText={setReceiverPhone}
                        onFocus={IS_FRUIT_MANDI ? onDetailsFieldFocus('receiver') : undefined}
                        keyboardType="phone-pad"
                        returnKeyType="done"
                        onSubmitEditing={handleConfirmAndSave}
                      />
                    </View>
                  </View>
                </View>
              </ScrollView>

              {/* Confirm & Save Button */}
              <TouchableOpacity
                activeOpacity={0.88}
                style={[styles.confirmBtn, isSaving && { opacity: 0.7 }]}
                disabled={isSaving}
                onPress={handleConfirmAndSave}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={19} color="#FFFFFF" />
                    <Text style={styles.confirmBtnText}>Save Address & Deliver Here</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </KeyboardAvoidingView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topHeaderWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 99,
    paddingHorizontal: 16,
  },
  searchBarCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    marginRight: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
    fontWeight: '500',
    paddingVertical: 4,
  },
  predictionsDropdown: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    marginTop: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  predictionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 10,
  },
  predIconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  predMainText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  predSubText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  centerPinContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 50,
  },
  pinTooltip: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 5,
  },
  pinTooltipText: {
    fontSize: 11,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  pinTooltipTriangle: {
    width: 0,
    height: 0,
    backgroundColor: 'transparent',
    borderStyle: 'solid',
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderBottomWidth: 0,
    borderTopWidth: 5,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#0F172A',
    position: 'absolute',
    bottom: -5,
  },
  pinIconWrapper: {
    alignItems: 'center',
  },
  pinHead: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#065F46',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 6,
  },
  pinHeadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#34D399',
  },
  pinNeedle: {
    width: 3,
    height: 14,
    backgroundColor: '#065F46',
  },
  pinShadow: {
    width: 12,
    height: 4,
    borderRadius: 6,
    backgroundColor: 'rgba(0,0,0,0.25)',
    marginTop: -2,
  },
  floatingGpsBtn: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 5,
    zIndex: 60,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  gpsBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },

  // Step 1: Compact Map Bottom Sheet
  compactBottomSheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 90,
  },
  compactBottomSheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 14,
    elevation: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  dragHandleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 10,
  },
  detectedHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  detectedIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  detectedAreaTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  detectedFullSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    lineHeight: 16,
  },
  confirmLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#065F46',
    borderRadius: 14,
    paddingVertical: 14,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  confirmLocationBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },

  // Step 2: Details Modal / Bottom Sheet
  detailsOverlayContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 100,
    justifyContent: 'flex-end',
  },
  dimBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  detailsSheetWrapper: {
    width: '100%',
  },
  detailsSheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 16,
  },
  detailsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  detailsHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  detailsHeaderSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockedLocationCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 12,
  },
  lockedCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2F6',
  },
  lockedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  lockedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  changeLocationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#ECFDF5',
  },
  changeLocationBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065F46',
  },
  lockedInfoBody: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  lockedPinIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  lockedAreaTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 3,
  },
  lockedDetailLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  lockedDetailLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  lockedDetailValue: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    flexShrink: 1,
  },
  formScrollView: {
    maxHeight: Math.round(Math.min(SCREEN_HEIGHT * 0.36, 280)),
  },
  formScrollContent: {
    paddingBottom: 6,
  },
  inputGroup: {
    marginBottom: 12,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 5,
    gap: 3,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  requiredAsterisk: {
    fontSize: 12,
    fontWeight: '800',
    color: '#EF4444',
  },
  textInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
  },
  textInputWrapperError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  fieldIcon: {
    marginRight: 8,
  },
  fieldInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
    paddingVertical: 2,
  },
  errorSubtext: {
    fontSize: 11,
    color: '#EF4444',
    marginTop: 4,
    fontWeight: '500',
    marginLeft: 2,
  },
  receiverRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tagRow: {
    flexDirection: 'row',
    gap: 10,
  },
  tagPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tagPillActive: {
    backgroundColor: '#065F46',
    borderColor: '#065F46',
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  tagPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  tagPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#065F46',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
