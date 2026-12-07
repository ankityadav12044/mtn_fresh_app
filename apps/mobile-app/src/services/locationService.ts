// Google Maps & Location Service for MTN Fresh
import * as Location from 'expo-location';

export const GOOGLE_MAPS_API_KEY = 'AIzaSyA1Kj7UYcHrOCsN2R4U-MWGijJj_DPLpH8';

// Default fallback coordinates (Patna, Bihar)
export const DEFAULT_COORDINATES = {
  latitude: 25.5941,
  longitude: 85.1376,
};

// In-memory instant cache to prevent 1-second delay/flicker on reopening
let inMemoryCoords: { latitude: number; longitude: number } | null = null;
let inMemoryAddress: GeocodedAddress | null = null;

export function getCachedCoords(): { latitude: number; longitude: number } | null {
  return inMemoryCoords;
}

export function setCachedCoords(
  coords: { latitude: number; longitude: number },
  address?: GeocodedAddress
) {
  inMemoryCoords = coords;
  if (address) {
    inMemoryAddress = address;
  }
}

export function getCachedGeocodedAddress(): GeocodedAddress | null {
  return inMemoryAddress;
}

export interface GeocodedAddress {
  formattedAddress: string;
  street: string;
  area: string;
  city: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
}

export interface PlacePrediction {
  placeId: string;
  description: string;
  mainText: string;
  secondaryText: string;
}

/**
 * Reverse Geocode (lat, lng) into detailed human-readable address components
 */
export async function reverseGeocodeGoogle(
  latitude: number,
  longitude: number
): Promise<GeocodedAddress> {
  try {
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${latitude},${longitude}&key=${GOOGLE_MAPS_API_KEY}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    const data = await response.json();

    if (data.status === 'OK' && data.results && data.results.length > 0) {
      const firstResult = data.results[0];

      let street = '';
      let sublocality3 = '';
      let sublocality2 = '';
      let sublocality1 = '';
      let neighborhood = '';
      let premise = '';
      let city = '';
      let state = '';
      let pincode = '';

      // Scan across all results to capture the most specific local colony/mohalla
      for (const res of data.results) {
        for (const comp of res.address_components || []) {
          const types = comp.types || [];
          if (!premise && (types.includes('premise') || types.includes('point_of_interest'))) {
            premise = comp.long_name;
          }
          if (!street && (types.includes('route') || types.includes('street_address'))) {
            street = comp.long_name;
          }
          if (!sublocality3 && types.includes('sublocality_level_3')) {
            sublocality3 = comp.long_name;
          }
          if (!sublocality2 && types.includes('sublocality_level_2')) {
            sublocality2 = comp.long_name;
          }
          if (!sublocality1 && (types.includes('sublocality_level_1') || types.includes('sublocality'))) {
            sublocality1 = comp.long_name;
          }
          if (!neighborhood && types.includes('neighborhood')) {
            neighborhood = comp.long_name;
          }
          if (!city && types.includes('locality')) {
            city = comp.long_name;
          }
          if (!city && types.includes('administrative_area_level_2')) {
            city = comp.long_name;
          }
          if (!state && types.includes('administrative_area_level_1')) {
            state = comp.long_name;
          }
          if (!pincode && types.includes('postal_code')) {
            pincode = comp.long_name;
          }
        }
      }

      // Pick the most specific localized mohalla/colony
      const specificColony = sublocality3 || sublocality2 || neighborhood || premise;
      let area = '';

      if (specificColony && sublocality1 && specificColony.toLowerCase() !== sublocality1.toLowerCase()) {
        area = `${specificColony}, ${sublocality1}`;
      } else {
        area = specificColony || sublocality1 || street || city || 'Current Location';
      }

      const formattedAddress = firstResult.formatted_address || `${area}, ${city}, ${state} ${pincode}`.trim();

      const geoResult: GeocodedAddress = {
        formattedAddress,
        street: street || premise || specificColony || area,
        area,
        city: city || 'Ranchi',
        state: state || 'Jharkhand',
        pincode: pincode || '',
        latitude,
        longitude,
      };

      return geoResult;
    }
  } catch (err) {
    console.warn('reverseGeocodeGoogle error:', err);
  }

  // Graceful fallback
  return {
    formattedAddress: 'Selected Pin Location',
    street: '',
    area: '',
    city: 'Ranchi',
    state: 'Jharkhand',
    pincode: '',
    latitude,
    longitude,
  };
}

/**
 * Search places autocomplete using Google Places API
 */
export async function searchPlacesGoogle(query: string): Promise<PlacePrediction[]> {
  const trimmed = query.trim();
  if (!trimmed || trimmed.length < 2) return [];

  try {
    const url = `https://maps.googleapis.com/maps/api/place/autocomplete/json?input=${encodeURIComponent(
      trimmed
    )}&components=country:in&key=${GOOGLE_MAPS_API_KEY}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    const data = await response.json();

    if (data.status === 'OK' && Array.isArray(data.predictions)) {
      return data.predictions.map((p: any) => ({
        placeId: p.place_id,
        description: p.description,
        mainText: p.structured_formatting?.main_text || p.description,
        secondaryText: p.structured_formatting?.secondary_text || '',
      }));
    }
  } catch (err) {
    console.warn('searchPlacesGoogle error:', err);
  }
  return [];
}

/**
 * Get coordinates and address from Place ID
 */
export async function getPlaceCoordinatesGoogle(
  placeId: string
): Promise<{ latitude: number; longitude: number; formattedAddress: string } | null> {
  try {
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=geometry,formatted_address&key=${GOOGLE_MAPS_API_KEY}`;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6000);

    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    const data = await response.json();
    if (data.status === 'OK' && data.result?.geometry?.location) {
      return {
        latitude: data.result.geometry.location.lat,
        longitude: data.result.geometry.location.lng,
        formattedAddress: data.result.formatted_address || '',
      };
    }
  } catch (err) {
    console.warn('getPlaceCoordinatesGoogle error:', err);
  }
  return null;
}

/**
 * Get device GPS coordinates with high precision and fallback handling
 */
export async function getCurrentDevicePosition(): Promise<{
  latitude: number;
  longitude: number;
  accuracy?: number;
} | null> {
  try {
    // 1. Request foreground location permission
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    // 2. Enable network location provider on Android if available
    try {
      await Location.enableNetworkProviderAsync();
    } catch {}

    // 3. Fetch last known position as fallback (only accept if accuracy is reasonable <= 150m)
    let lastKnownPos: { latitude: number; longitude: number; accuracy?: number } | null = null;
    try {
      const last = await Location.getLastKnownPositionAsync();
      if (last?.coords && (last.coords.accuracy == null || last.coords.accuracy <= 150)) {
        lastKnownPos = {
          latitude: last.coords.latitude,
          longitude: last.coords.longitude,
          accuracy: last.coords.accuracy || undefined,
        };
      }
    } catch {}

    // 4. Attempt Highest accuracy GPS satellite fix with a 10-second window
    const fetchCurrentPromise = Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Highest,
    }).then((loc) => ({
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy || undefined,
    }));

    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), 10000);
    });

    const livePos = await Promise.race([fetchCurrentPromise, timeoutPromise]);

    if (livePos) {
      return livePos;
    }

    // If live high-precision timed out (e.g. indoors), use high-accuracy last known
    if (lastKnownPos) {
      return lastKnownPos;
    }

    // Last resort: balanced accuracy position
    const fallbackLoc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      latitude: fallbackLoc.coords.latitude,
      longitude: fallbackLoc.coords.longitude,
      accuracy: fallbackLoc.coords.accuracy || undefined,
    };
  } catch (err) {
    console.warn('getCurrentDevicePosition error:', err);
    return null;
  }
}
