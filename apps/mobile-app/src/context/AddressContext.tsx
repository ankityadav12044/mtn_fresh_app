import React, { createContext, useContext, useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from './AuthContext';
import {
  fetchUserAddressesApi,
  saveAddressApi,
  updateAddressApi,
  deleteAddressApi,
  fetchBillingDetailsApi,
  BackendAddressRow,
  BillingDetailsData,
} from '@/services/api';
import { getCurrentDevicePosition, reverseGeocodeGoogle } from '@/services/locationService';

export interface Address {
  id: string;
  type: 'Home' | 'Work' | 'Other';
  receiverName: string;
  receiverPhone: string;
  flatNo: string;
  street: string;
  area: string;
  city: string;
  state?: string;
  pincode: string;
  latitude?: number;
  longitude?: number;
  isDefault: boolean;
  isLiveLocation?: boolean;
}

interface AddressContextType {
  addresses: Address[];
  defaultAddress?: Address;
  selectedAddressId: string | null;
  setSelectedAddressId: (id: string | null) => void;
  addAddress: (address: Omit<Address, 'id'>) => Address;
  updateAddress: (id: string, updated: Partial<Address>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  refreshAddresses: () => Promise<void>;
  totalAddressesCount: number;
  isLoading: boolean;
  billingDetails: BillingDetailsData | null;
  liveLocation: Address | null;
  isDetectingLocation: boolean;
  detectLiveLocation: (force?: boolean) => Promise<void>;
  useCurrentLocation: () => Promise<void>;
}

const ADDRESS_STORAGE_KEY = '@mtn_fresh_addresses_v1';

function mapBackendAddress(b: BackendAddressRow, isFirst: boolean): Address {
  const typeMap: 'Home' | 'Work' | 'Other' =
    b.type === 'Work' || b.type === 'Office' ? 'Work' : b.type === 'Other' ? 'Other' : 'Home';

  return {
    id: String(b.id),
    type: typeMap,
    receiverName: b.o_username || 'Valued Customer',
    receiverPhone: b.o_mobile || '',
    flatNo: b.o_floor || '',
    street: b.street || '',
    area: b.area || b.full_address || '',
    city: b.city || '',
    state: b.state || '',
    pincode: b.pin_code || '',
    latitude: b.latitude ? parseFloat(String(b.latitude)) : undefined,
    longitude: b.longitude ? parseFloat(String(b.longitude)) : undefined,
    isDefault: isFirst,
  };
}

const getUserAddressStorageKey = (uid?: string, ph?: string) => {
  const key = (uid || ph || '').replace(/[^a-zA-Z0-9]/g, '');
  return key ? `@mtn_fresh_addresses_u_${key}` : '@mtn_fresh_addresses_guest';
};

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; // Radius of the earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

const AddressContext = createContext<AddressContextType | undefined>(undefined);

export const AddressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoggedIn } = useAuth();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [billingDetails, setBillingDetails] = useState<BillingDetailsData | null>(null);
  const [liveLocation, setLiveLocation] = useState<Address | null>(null);
  const [isDetectingLocation, setIsDetectingLocation] = useState<boolean>(false);
  const isFetchingRef = useRef(false);
  const lastDetectCoordsRef = useRef<{ lat: number; lng: number } | null>(null);
  const isDetectingRef = useRef(false);

  const userId = user?.id;
  const userPhone = user?.phone;
  const userName = user?.name;

  // Detect live GPS location and reverse-geocode to address
  const detectLiveLocation = useCallback(
    async (force = false) => {
      if (isDetectingRef.current) return;
      isDetectingRef.current = true;
      setIsDetectingLocation(true);

      try {
        const pos = await getCurrentDevicePosition();
        if (!pos) {
          return;
        }

        // Check if user has moved noticeably (> 150m) or if force requested
        const last = lastDetectCoordsRef.current;
        if (
          !force &&
          last &&
          getDistanceFromLatLonInKm(last.lat, last.lng, pos.latitude, pos.longitude) < 0.15
        ) {
          return;
        }

        lastDetectCoordsRef.current = { lat: pos.latitude, lng: pos.longitude };

        const geo = await reverseGeocodeGoogle(pos.latitude, pos.longitude);

        const liveAddr: Address = {
          id: 'live_current_location',
          type: 'Other',
          receiverName: userName || 'Valued Customer',
          receiverPhone: userPhone || '',
          flatNo: '',
          street: geo.street || geo.area,
          area: geo.area || geo.city || 'Your Location',
          city: geo.city || 'Patna',
          state: geo.state || 'Bihar',
          pincode: geo.pincode || '',
          latitude: geo.latitude,
          longitude: geo.longitude,
          isDefault: false,
          isLiveLocation: true,
        };

        setLiveLocation(liveAddr);

        AsyncStorage.setItem('@mtn_fresh_live_location_cache', JSON.stringify(liveAddr)).catch(() => {});
      } catch (err) {
        console.warn('detectLiveLocation error:', err);
      } finally {
        setIsDetectingLocation(false);
        isDetectingRef.current = false;
      }
    },
    [userName, userPhone]
  );

  // Helper to switch to current location on tap
  const useCurrentLocation = useCallback(async () => {
    setSelectedAddressId('live_current_location');
    await detectLiveLocation(true);
  }, [detectLiveLocation]);

  // Blinkit-style: Load cached location instantly (0ms), detect on startup & app foreground
  useEffect(() => {
    // 1. Instant 0ms cache load
    AsyncStorage.getItem('@mtn_fresh_live_location_cache').then((cached) => {
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.latitude && parsed.longitude) {
            setLiveLocation(parsed);
          }
        } catch {}
      }
    });

    // 2. Fresh GPS detection on app startup
    detectLiveLocation();

    // 3. When user travels and brings app back to foreground, auto-refresh location
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        detectLiveLocation();
      }
    });

    return () => {
      sub.remove();
    };
  }, [detectLiveLocation]);

  // Helper to persist in user-scoped local AsyncStorage cache
  const persistAddresses = useCallback(
    async (list: Address[], uid = userId, ph = userPhone) => {
      try {
        const storageKey = getUserAddressStorageKey(uid, ph);
        await AsyncStorage.setItem(storageKey, JSON.stringify(list));
      } catch (err) {
        console.warn('Failed to persist addresses:', err);
      }
    },
    [userId, userPhone]
  );

  // Sync / clear addresses whenever user logs in, logs out, or switches account
  useEffect(() => {
    // Clear old global legacy key so stale addresses don't persist
    AsyncStorage.removeItem('@mtn_fresh_addresses_v1').catch(() => {});

    const storageKey = getUserAddressStorageKey(userId, userPhone);
    AsyncStorage.getItem(storageKey).then((stored) => {
      if (stored) {
        try {
          const parsed: Address[] = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAddresses(parsed);
            return;
          }
        } catch {}
      }
      setAddresses([]);
    });
  }, [isLoggedIn, userId, userPhone]);

  // 2. Fetch live store billing address details from `billing_address` table
  const fetchStoreBilling = useCallback(async () => {
    try {
      const details = await fetchBillingDetailsApi();
      if (details) {
        setBillingDetails(details);
      }
    } catch (err) {
      console.warn('fetchStoreBilling error:', err);
    }
  }, []);

  useEffect(() => {
    fetchStoreBilling();
  }, [fetchStoreBilling]);

  const fetchLiveAddresses = useCallback(async () => {
    if (!isLoggedIn || (!userId && !userPhone)) {
      const storageKey = getUserAddressStorageKey(userId, userPhone);
      try {
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored) {
          const parsed: Address[] = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAddresses(parsed);
            setSelectedAddressId((curr) => {
              if (curr && parsed.some((p) => p.id === curr)) return curr;
              const def = parsed.find((p) => p.isDefault);
              return def ? def.id : parsed[0].id;
            });
            return;
          }
        }
      } catch {}
      return;
    }
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    setIsLoading(true);
    try {
      const targetUserId = userId || (userPhone ? userPhone.replace(/[^0-9]/g, '') : '');
      const cleanPhone = userPhone ? userPhone.replace(/[^0-9]/g, '') : '';

      const backendRows = await fetchUserAddressesApi(targetUserId, cleanPhone);
      if (backendRows && backendRows.length > 0) {
        const mapped = backendRows.map((row, idx) => mapBackendAddress(row, idx === 0));
        setAddresses(mapped);
        persistAddresses(mapped, targetUserId, cleanPhone);
        setSelectedAddressId((curr) => {
          if (curr && mapped.some((m) => m.id === curr)) return curr;
          return mapped[0]?.id || null;
        });
      } else {
        // Crucial: New user has NO addresses in database -> clear state and cache for this user!
        setAddresses([]);
        setSelectedAddressId(null);
        persistAddresses([], targetUserId, cleanPhone);
      }
    } catch (err) {
      console.warn('fetchLiveAddresses error:', err);
    } finally {
      setIsLoading(false);
      isFetchingRef.current = false;
    }
  }, [userId, userPhone, isLoggedIn, persistAddresses]);

  useEffect(() => {
    fetchLiveAddresses();
  }, [fetchLiveAddresses]);

  // Add address to local state AND MySQL `location` table
  const addAddress = useCallback(
    (newAddrData: Omit<Address, 'id'>): Address => {
      const tempId = `addr_${Date.now()}`;
      const newAddress: Address = {
        ...newAddrData,
        id: tempId,
        isDefault: newAddrData.isDefault || addresses.length === 0,
      };

      setAddresses((prev) => {
        let updatedList = [...prev];
        if (newAddress.isDefault) {
          updatedList = updatedList.map((a) => ({ ...a, isDefault: false }));
        }
        const fullList = [newAddress, ...updatedList];
        persistAddresses(fullList);
        return fullList;
      });

      setSelectedAddressId(tempId);

      // Live backend call to insert into `location` table
      const targetUserId = userId || (userPhone ? userPhone.replace(/[^0-9]/g, '') : '');
      const cleanPhone = newAddrData.receiverPhone
        ? newAddrData.receiverPhone.replace(/[^0-9]/g, '')
        : userPhone
        ? userPhone.replace(/[^0-9]/g, '')
        : '';

      saveAddressApi({
        userId: targetUserId,
        username: newAddrData.receiverName || userName || 'Customer',
        buildingName: newAddrData.street || '',
        floor: newAddrData.flatNo || '',
        address: newAddrData.area || '',
        city: newAddrData.city || '',
        state: newAddrData.state || '',
        pincode: newAddrData.pincode || '',
        mobile: cleanPhone,
        addressType: newAddrData.type,
        forself: 'self',
      })
        .then((res) => {
          if (res.success && res.id) {
            const liveId = String(res.id);
            newAddress.id = liveId;
            setAddresses((prev) => {
              const updated = prev.map((a) => (a.id === tempId ? { ...a, id: liveId } : a));
              persistAddresses(updated);
              return updated;
            });
            setSelectedAddressId((curr) => (curr === tempId ? liveId : curr));
          }
        })
        .catch((err) => {
          console.warn('saveAddressApi background error:', err);
        });

      return newAddress;
    },
    [addresses.length, userId, userPhone, userName, persistAddresses]
  );

  // Update address in local state AND MySQL `location` table
  const updateAddress = useCallback(
    (id: string, updatedData: Partial<Address>) => {
      let mergedTarget: Address | null = null;

      setAddresses((prev) => {
        const updated = prev.map((item) => {
          if (item.id === id) {
            mergedTarget = { ...item, ...updatedData };
            return mergedTarget;
          }
          if (updatedData.isDefault) {
            return { ...item, isDefault: false };
          }
          return item;
        });
        persistAddresses(updated);
        return updated;
      });

      // If id is a backend ID, sync update to MySQL `location` table
      const targetUserId = userId || (userPhone ? userPhone.replace(/[^0-9]/g, '') : '');
      const addressToSync = mergedTarget || addresses.find((a) => a.id === id);

      if (addressToSync) {
        const finalAddr = { ...addressToSync, ...updatedData };
        const cleanPhone = finalAddr.receiverPhone.replace(/[^0-9]/g, '');

        updateAddressApi({
          addressId: id,
          userId: targetUserId,
          username: finalAddr.receiverName,
          buildingName: finalAddr.street,
          floor: finalAddr.flatNo,
          address: finalAddr.area,
          city: finalAddr.city || '',
          state: finalAddr.state || '',
          pincode: finalAddr.pincode || '',
          mobile: cleanPhone,
          addressType: finalAddr.type,
          forself: 'self',
        }).catch((err) => {
          console.warn('updateAddressApi background error:', err);
        });
      }
    },
    [addresses, userId, userPhone, persistAddresses]
  );

  // Delete address from local state AND MySQL `location` table
  const deleteAddress = useCallback(
    (id: string) => {
      setAddresses((prev) => {
        const filtered = prev.filter((a) => a.id !== id);
        if (filtered.length > 0 && !filtered.some((a) => a.isDefault)) {
          filtered[0].isDefault = true;
        }
        persistAddresses(filtered);
        return filtered;
      });
      setSelectedAddressId((curr) => (curr === id ? null : curr));

      // Call live MySQL `deleteAddress`
      deleteAddressApi(id).catch((err) => {
        console.warn('deleteAddressApi background error:', err);
      });
    },
    [persistAddresses]
  );

  const setDefaultAddress = useCallback((id: string) => {
    setSelectedAddressId(id);
    setAddresses((prev) => {
      const updated = prev.map((a) => ({
        ...a,
        isDefault: a.id === id,
      }));
      persistAddresses(updated);
      return updated;
    });
  }, []);

  const refreshAddresses = useCallback(async () => {
    await fetchLiveAddresses();
    await fetchStoreBilling();
  }, [fetchLiveAddresses, fetchStoreBilling]);

  const defaultAddress = useMemo(() => {
    // 1. If user explicitly clicked an address in this session:
    if (selectedAddressId) {
      if (selectedAddressId === 'live_current_location' && liveLocation) {
        return liveLocation;
      }
      const found = addresses.find((a) => a.id === selectedAddressId);
      if (found) return found;
    }

    // 2. Best Practice (Industry Standard):
    // If user has saved address(es), ALWAYS prioritize the saved default address
    if (addresses.length > 0) {
      return addresses.find((a) => a.isDefault) || addresses[0];
    }

    // 3. If user has NO saved addresses, use live auto-detected GPS location
    if (liveLocation) {
      return liveLocation;
    }

    return undefined;
  }, [addresses, selectedAddressId, liveLocation]);

  const totalAddressesCount = useMemo(() => addresses.length, [addresses]);

  const contextValue = useMemo<AddressContextType>(
    () => ({
      addresses,
      defaultAddress,
      selectedAddressId,
      setSelectedAddressId,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      refreshAddresses,
      totalAddressesCount,
      isLoading,
      billingDetails,
      liveLocation,
      isDetectingLocation,
      detectLiveLocation,
      useCurrentLocation,
    }),
    [
      addresses,
      defaultAddress,
      selectedAddressId,
      setSelectedAddressId,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      refreshAddresses,
      totalAddressesCount,
      isLoading,
      billingDetails,
      liveLocation,
      isDetectingLocation,
      detectLiveLocation,
      useCurrentLocation,
    ]
  );

  return <AddressContext.Provider value={contextValue}>{children}</AddressContext.Provider>;
};

export const useAddress = (): AddressContextType => {
  const context = useContext(AddressContext);
  if (!context) {
    throw new Error('useAddress must be used within an AddressProvider');
  }
  return context;
};

