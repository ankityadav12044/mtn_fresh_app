import { useSyncExternalStore } from 'react';

// Colour of the header content drawn over the active home banner, set per banner in the admin panel.
// A tiny store, so a slide change re-renders only the header and not the whole home screen.
export type BannerTextTheme = 'light' | 'dark';

let currentTheme: BannerTextTheme = 'light';
const listeners = new Set<() => void>();

export const getBannerTheme = () => currentTheme;

export const setBannerTheme = (theme: BannerTextTheme) => {
  if (theme === currentTheme) return;
  currentTheme = theme;
  listeners.forEach((listener) => listener());
};

export const subscribeBannerTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useBannerTheme = () => useSyncExternalStore(subscribeBannerTheme, getBannerTheme);
