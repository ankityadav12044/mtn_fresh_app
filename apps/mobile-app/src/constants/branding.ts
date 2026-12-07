import Constants from 'expo-constants';

export const APP_NAME =
  process.env.EXPO_PUBLIC_APP_NAME ||
  Constants.expoConfig?.name ||
  'MTN Fresh';

export const APP_VERSION =
  Constants.expoConfig?.version || '1.0.0';

export const CLIENT_SLUG = (
  process.env.EXPO_PUBLIC_CLIENT_SLUG ||
  Constants.expoConfig?.slug ||
  'mtnfresh'
)
  .toLowerCase()
  .trim();

export const IS_FRUIT_MANDI = CLIENT_SLUG === 'fruitmandi';
