import * as Device from 'expo-device';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { API_BASE_URL } from './api';

const PUSH_TOKEN_STORAGE_KEY = 'mtnfresh_push_token_v1';

// Detect if running inside the Expo Go testing app (where push notifications were deprecated in SDK 53+)
const isExpoGo =
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  (Constants as any).appOwnership === 'expo';

// Only load and initialize expo-notifications in Standalone APK / Development Builds
let Notifications: typeof import('expo-notifications') | null = null;
if (!isExpoGo) {
  try {
    Notifications = require('expo-notifications');
    Notifications?.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
  } catch (err) {
    console.log('[Notification] Module load notice:', err);
  }
}

/**
 * Register device for push notifications and create Android notification channels
 * (Runs on Standalone APK and Development Builds with google-services.json)
 */
export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (isExpoGo) {
    console.log('[Notification] Running in Expo Go: Push notifications will activate automatically in standalone APK build.');
    return null;
  }

  if (!Notifications) return null;

  let token: string | null = null;

  try {
    if (Platform.OS === 'android') {
      const channelConfig = {
        name: 'Order Updates & Delivery',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#0C3823',
        sound: 'default',
        enableVibrate: true,
        showBadge: true,
      };
      await Notifications.setNotificationChannelAsync('mtnfresh_orders_channel', channelConfig);
      await Notifications.setNotificationChannelAsync('dbifresh_orders_channel', channelConfig);
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('[Notification] Notification permission not granted');
        return null;
      }

      try {
        // Native FCM Device Push Token (for Firebase v1 HTTP API)
        const deviceTokenResult = await Notifications.getDevicePushTokenAsync();
        token = deviceTokenResult?.data || null;
        if (token) {
          await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, token);
        }
      } catch (e) {
        // Fallback: Expo Push Token
        try {
          const expoTokenResult = await Notifications.getExpoPushTokenAsync();
          token = expoTokenResult?.data || null;
          if (token) {
            await AsyncStorage.setItem(PUSH_TOKEN_STORAGE_KEY, token);
          }
        } catch {}
      }
    }
  } catch (error) {
    console.log('[Notification] Registration error:', error);
  }

  return token;
}

/**
 * Send the device push token to backend database to link with user account
 */
export async function syncPushTokenWithBackend(userIdOrPhone: string, pushToken?: string): Promise<boolean> {
  try {
    const token = pushToken || (await AsyncStorage.getItem(PUSH_TOKEN_STORAGE_KEY));
    if (!token || !userIdOrPhone) return false;

    const formData = new FormData();
    formData.append('type', 'updateDeviceToken');
    formData.append('identifier', userIdOrPhone);
    formData.append('deviceToken', token);

    const response = await fetch(API_BASE_URL, {
      method: 'POST',
      body: formData,
    });

    const res = await response.json();
    return res.success === true;
  } catch (err) {
    console.log('[Notification] Sync token error:', err);
    return false;
  }
}
