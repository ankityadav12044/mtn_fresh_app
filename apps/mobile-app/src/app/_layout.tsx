import { Stack } from "expo-router";
import { SafeAreaProvider, initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import { useEffect, useState, useRef, useCallback } from "react";
import { View, Animated, StyleSheet, LogBox, Platform, AppState } from "react-native";
import { NavigationBar } from "expo-navigation-bar";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import * as SplashScreen from "expo-splash-screen";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { OrdersProvider } from "@/context/OrdersContext";
import { AddressProvider } from "@/context/AddressContext";
import { RecentlyViewedProvider } from "@/context/RecentlyViewedContext";
import { VariantModalProvider } from "@/context/VariantModalContext";
import { VariantSelectorModal } from "@/components/common/VariantSelectorModal";
import { AppLoadingScreen, LoginScreen } from "@/components";
import { registerForPushNotificationsAsync, syncPushTokenWithBackend } from "@/services/notificationService";

// Prevent transient network/backend warning popups from disrupting the developer/tester experience
LogBox.ignoreLogs([
  "HTTP error!",
  "fetchCategories error",
  "Could not fetch",
  "fetchCategoryProducts error",
  "InteractionManager has been deprecated",
]);

function AppNavigation({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { isLoggedIn, isLoading, user } = useAuth();

  // Auto-register device for push notifications and sync token to backend
  useEffect(() => {
    if (isLoggedIn && user) {
      registerForPushNotificationsAsync()
        .then((token) => {
          if (token) {
            const userIdentifier = String(user.id || user.phone || user.email || '');
            if (userIdentifier) {
              syncPushTokenWithBackend(userIdentifier, token);
            }
          }
        })
        .catch(() => {});
    }
  }, [isLoggedIn, user]);

  // Wait for fonts to load
  if (!fontsLoaded) return null;

  // Wait for auth state to be read from storage before rendering anything
  // This prevents flashing the home screen before login check is complete
  if (isLoading) return null;

  // Requirement 1: Login is MANDATORY — show login screen if not authenticated
  if (!isLoggedIn) {
    return <LoginScreen />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "transparent" },
      }}
    >
      <Stack.Screen
        name="(tabs)"
        options={{ headerShown: false, animation: "none" }}
      />
      <Stack.Screen
        name="login"
        options={{ headerShown: false, animation: "fade" }}
      />
      <Stack.Screen
        name="loading-screen"
        options={{ headerShown: false, animation: "none" }}
      />
      <Stack.Screen
        name="profile-screen"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="wishlist-screen"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="orders-screen"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="order-tracking"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="addresses-screen"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="location-picker"
        options={{
          headerShown: false,
          presentation: "fullScreenModal",
          animation: "slide_from_bottom",
        }}
      />
      <Stack.Screen
        name="menu-detail-screen"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="product-details"
        options={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      />
      <Stack.Screen
        name="cart"
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "none",
        }}
      />
      <Stack.Screen
        name="search"
        options={{
          headerShown: false,
          presentation: "transparentModal",
          animation: "none",
        }}
      />
      <Stack.Screen
        name="collection-details"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="deals-view-all"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="subcategory-view-all"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="categories-view-all"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="all-products"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="flash-sale-products"
        options={{
          headerShown: false,
          animation: "slide_from_right",
          animationDuration: 260,
          gestureEnabled: true,
        }}
      />
      <Stack.Screen
        name="+not-found"
        options={{ title: "Oops!" }}
      />
    </Stack>
  );
}

// Android Bottom Navigation Bar Controller
// 1. Light Screens (Main App): Solid White Background (#FFFFFF) + Jet Black Soft Keys ('dark')
// 2. Dark Screens (LoginScreen): Dark Background (#042114) + Crisp White Soft Keys ('light')
function AndroidNavigationBarManager() {
  const { isLoggedIn } = useAuth();
  const insets = useSafeAreaInsets();
  const navStyle = isLoggedIn ? 'dark' : 'light';

  useEffect(() => {
    if (Platform.OS === 'android') {
      const applyStyle = () => {
        try {
          NavigationBar.setStyle(navStyle);
          NavigationBar.setHidden(false);
        } catch {}
      };

      applyStyle();

      const sub = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          applyStyle();
        }
      });

      return () => {
        sub.remove();
      };
    }
  }, [navStyle]);

  // When logged in (main app), render a solid white base bar at the bottom
  // covering the Android navigation bar area so scrolling content never bleeds behind the buttons
  const barHeight = insets.bottom > 0 ? insets.bottom : 0;

  return (
    <>
      {Platform.OS === 'android' && (
        <NavigationBar style={navStyle} hidden={false} />
      )}
      {Platform.OS === 'android' && isLoggedIn && barHeight > 0 && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: barHeight,
            backgroundColor: '#FFFFFF',
            zIndex: 9998,
          }}
          pointerEvents="none"
        />
      )}
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    ...MaterialCommunityIcons.font,
  });

  const [isAppReady, setIsAppReady] = useState(false);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  // 1. Instantly dismiss native Expo/Android splash screen
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const isTransitioningRef = useRef(false);

  // Smoothly open the app as soon as delivery scooty completes its 1 round
  const handleLoadingComplete = useCallback(() => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 250,
      useNativeDriver: true,
    }).start(() => {
      setIsAppReady(true);
    });
  }, [fadeAnim]);

  // Safety fallback: Ensure app opens even if animation callback gets interrupted
  useEffect(() => {
    if (fontsLoaded) {
      const fallbackTimer = setTimeout(() => {
        handleLoadingComplete();
      }, 2200);

      return () => clearTimeout(fallbackTimer);
    }
  }, [fontsLoaded, handleLoadingComplete]);

  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <AuthProvider>
        <CartProvider>
          <VariantModalProvider>
            <WishlistProvider>
              <OrdersProvider>
                <AddressProvider>
                  <RecentlyViewedProvider>
                    <View style={{ flex: 1, backgroundColor: '#FFFFFF' }}>
                      <AppNavigation fontsLoaded={fontsLoaded} />

                      {/* Global Variant Selector Modal (accessible from any page/card) */}
                      <VariantSelectorModal />

                      {/* Global Android Navigation Bar Manager (Auto White BG / Black Buttons) */}
                      <AndroidNavigationBarManager />

                      {/* Smooth Startup Loading Screen Overlay */}
                      {!isAppReady && (
                        <Animated.View
                          style={[
                            StyleSheet.absoluteFill,
                            { opacity: fadeAnim, zIndex: 99999 },
                          ]}
                          pointerEvents="none"
                        >
                          <AppLoadingScreen onAnimationComplete={handleLoadingComplete} />
                        </Animated.View>
                      )}
                    </View>
                  </RecentlyViewedProvider>
                </AddressProvider>
              </OrdersProvider>
            </WishlistProvider>
          </VariantModalProvider>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
