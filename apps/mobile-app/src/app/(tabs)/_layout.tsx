import React from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  Text,
  Platform,
} from "react-native";
import { Tabs, usePathname, useSegments, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { FloatingCartBar } from "@/components";
import { IS_FRUIT_MANDI } from "@/constants/branding";
import { useWishlist } from "@/context/WishlistContext";

function CustomFloatingIslandTabBar() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const { totalWishlistCount } = useWishlist();

  const getActiveTab = () => {
    if (
      IS_FRUIT_MANDI &&
      (pathname.includes("wishlist") ||
        (segments as string[]).includes("wishlist"))
    ) {
      return "wishlist";
    }
    if (
      !IS_FRUIT_MANDI &&
      (pathname.includes("basket") || (segments as string[]).includes("basket"))
    ) {
      return "basket";
    }
    if (
      pathname.includes("orders") ||
      (segments as string[]).includes("orders") ||
      pathname.includes("orders-screen")
    )
      return "orders";
    if (
      pathname.includes("category") ||
      (segments as string[]).includes("category")
    )
      return "category";
    if (
      pathname.includes("profile") ||
      (segments as string[]).includes("profile") ||
      pathname.includes("profile-screen")
    )
      return "profile";
    if (
      pathname.includes("whatsapp") ||
      (segments as string[]).includes("whatsapp")
    )
      return "whatsapp";
    return "index";
  };

  const activeTab = getActiveTab();

  const handleTabPress = (tabName: string) => {
    if (tabName === "orders") {
      router.push("/orders-screen");
      return;
    }
    if (tabName === "profile") {
      router.push("/profile-screen");
      return;
    }
    if (tabName === "index") {
      router.push("/(tabs)");
      return;
    }
    if (tabName === "wishlist") {
      router.push("/(tabs)/wishlist" as any);
      return;
    }
    if (tabName === "basket") {
      router.push("/(tabs)/basket" as any);
      return;
    }
    if (tabName === "category") {
      router.push({
        pathname: "/(tabs)/category",
        params: {
          initial: "grid",
          reset: String(Date.now()),
          categoryId: "",
          subCategoryId: "",
          fromGrid: "",
        },
      });
      return;
    }
    router.push(`/(tabs)/${tabName}` as any);
  };

  const handleWhatsAppPress = () => {
    router.push("/(tabs)/whatsapp");
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.floatingContainer,
        IS_FRUIT_MANDI && styles.floatingContainerCompact,
        {
          bottom: insets.bottom > 0 ? insets.bottom + 8 : 14,
        },
      ]}
    >
      {/* 1. Main Navigation Island Capsule (Liquid Glass Transparent) */}
      <View
        style={
          IS_FRUIT_MANDI
            ? styles.islandCapsuleWrapperCompact
            : styles.islandCapsuleWrapper
        }
      >
        <LinearGradient
          colors={[
            "rgba(255, 255, 255, 0.92)",
            "rgba(240, 253, 244, 0.85)",
            "rgba(255, 255, 255, 0.80)",
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[
            styles.islandCapsule,
            IS_FRUIT_MANDI && styles.islandCapsuleCompact,
          ]}
        >
          {/* Top Glass Highlight Line */}
          <View style={styles.glassHighlight} />

          {/* TAB 1: HOME */}
          <TouchableOpacity
            activeOpacity={0.7}
            delayPressIn={0}
            onPress={() => handleTabPress("index")}
            style={styles.tabItem}
          >
            <Ionicons
              name={activeTab === "index" ? "home" : "home-outline"}
              size={21}
              color={activeTab === "index" ? "#065F46" : "#334155"}
            />
            {activeTab === "index" && <View style={styles.activeDot} />}
          </TouchableOpacity>

          {/* TAB 2: CATEGORIES (Hidden from bottom navbar on Fruit Mandi) */}
          {!IS_FRUIT_MANDI && (
            <TouchableOpacity
              activeOpacity={0.7}
              delayPressIn={0}
              onPress={() => handleTabPress("category")}
              style={styles.tabItem}
            >
              <Ionicons
                name={activeTab === "category" ? "grid" : "grid-outline"}
                size={20}
                color={activeTab === "category" ? "#065F46" : "#334155"}
              />
              {activeTab === "category" && <View style={styles.activeDot} />}
            </TouchableOpacity>
          )}

          {/* TAB 3: WISHLIST (Fruit Mandi) / MY BASKET (Other Clients) */}
          {IS_FRUIT_MANDI ? (
            <TouchableOpacity
              activeOpacity={0.7}
              delayPressIn={0}
              onPress={() => handleTabPress("wishlist")}
              style={styles.tabItem}
            >
              <View style={styles.tabIconBadgeWrap}>
                <Ionicons
                  name={activeTab === "wishlist" ? "heart" : "heart-outline"}
                  size={22}
                  color={activeTab === "wishlist" ? "#E11D48" : "#334155"}
                />
                {totalWishlistCount > 0 ? (
                  <View style={styles.wishlistTabBadge}>
                    <Text style={styles.wishlistTabBadgeText}>
                      {totalWishlistCount > 99 ? "99+" : totalWishlistCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              {activeTab === "wishlist" && <View style={styles.activeDot} />}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.7}
              delayPressIn={0}
              onPress={() => handleTabPress("basket")}
              style={styles.tabItem}
            >
              <Ionicons
                name={activeTab === "basket" ? "basket" : "basket-outline"}
                size={23}
                color={activeTab === "basket" ? "#065F46" : "#334155"}
              />
              {activeTab === "basket" && <View style={styles.activeDot} />}
            </TouchableOpacity>
          )}

          {/* TAB 4: PROFILE */}
          <TouchableOpacity
            activeOpacity={0.7}
            delayPressIn={0}
            onPress={() => handleTabPress("profile")}
            style={styles.tabItem}
          >
            <Ionicons
              name={activeTab === "profile" ? "person" : "person-outline"}
              size={21}
              color={activeTab === "profile" ? "#065F46" : "#334155"}
            />
            {activeTab === "profile" && <View style={styles.activeDot} />}
          </TouchableOpacity>

          {/* TAB 5 (Fruit Mandi): WHATSAPP inside same bottom navbar */}
          {IS_FRUIT_MANDI && (
            <TouchableOpacity
              activeOpacity={0.7}
              delayPressIn={0}
              onPress={handleWhatsAppPress}
              style={styles.tabItem}
            >
              <Ionicons name="logo-whatsapp" size={24} color="#25D366" />
              {activeTab === "whatsapp" && <View style={styles.activeDot} />}
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>

      {/* 2. Separate WhatsApp Floating Circle Button (Non-Fruit-Mandi only) */}
      {!IS_FRUIT_MANDI && (
        <TouchableOpacity
          activeOpacity={0.85}
          delayPressIn={0}
          onPress={handleWhatsAppPress}
          style={styles.whatsAppCircleWrapper}
        >
          <LinearGradient
            colors={[
              "rgba(255, 255, 255, 0.94)",
              "rgba(240, 253, 244, 0.88)",
              "rgba(255, 255, 255, 0.82)",
            ]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.whatsAppCircle}
          >
            {/* Glass Highlight */}
            <View style={styles.glassHighlightCircle} />
            <Ionicons name="logo-whatsapp" size={29} color="#25D366" />
          </LinearGradient>
        </TouchableOpacity>
      )}
    </View>
  );
}

export default function TabLayout() {
  const pathname = usePathname();
  const segments = useSegments();

  const isExcludedTab =
    pathname === "/profile" ||
    pathname.includes("profile") ||
    (segments as string[]).includes("profile") ||
    pathname === "/whatsapp" ||
    pathname.includes("whatsapp") ||
    (segments as string[]).includes("whatsapp");

  return (
    <View style={styles.container}>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="category" options={{ title: "Category" }} />
        <Tabs.Screen
          name="basket"
          options={{
            href: IS_FRUIT_MANDI ? null : "/basket",
            title: "My Basket",
          }}
        />
        <Tabs.Screen
          name="wishlist"
          options={{
            href: IS_FRUIT_MANDI ? "/wishlist" : null,
            title: "Wishlist",
          }}
        />
        <Tabs.Screen name="orders" options={{ href: null, title: "Orders" }} />
        <Tabs.Screen
          name="addresses"
          options={{ href: null, title: "Addresses" }}
        />
        <Tabs.Screen name="profile" options={{ title: "Profile" }} />
        <Tabs.Screen name="whatsapp" options={{ title: "WhatsApp" }} />
      </Tabs>

      {/* Floating 3-image stacked Cart Bar (Blinkit / Zepto style) - hidden on profile and whatsapp */}
      {!isExcludedTab && <FloatingCartBar />}

      {/* Custom Floating Island Bottom Navbar with Separate Circular WhatsApp Button */}
      {!isExcludedTab && <CustomFloatingIslandTabBar />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FFFFFF",
  },
  floatingContainer: {
    position: "absolute",
    left: 14,
    right: 14,
    flexDirection: "row",
    alignItems: "center",
    zIndex: 9999,
  },
  floatingContainerCompact: {
    justifyContent: "center",
  },
  islandCapsuleWrapper: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
  },
  islandCapsuleWrapperCompact: {
    width: 312,
    maxWidth: "92%",
    height: 56,
    borderRadius: 28,
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
  },
  islandCapsule: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingHorizontal: 8,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.92)",
    overflow: "hidden",
    position: "relative",
  },
  islandCapsuleCompact: {
    paddingHorizontal: 14,
  },
  glassHighlight: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 1,
  },
  whatsAppCircleWrapper: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginLeft: 10,
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 8,
  },
  whatsAppCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.92)",
    overflow: "hidden",
    position: "relative",
  },
  glassHighlightCircle: {
    position: "absolute",
    top: 0,
    left: 10,
    right: 10,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    borderRadius: 1,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    position: "relative",
  },
  activeDot: {
    position: "absolute",
    bottom: 6,
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: "#065F46",
  },
  tabIconBadgeWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  wishlistTabBadge: {
    position: "absolute",
    top: -4,
    right: -7,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    backgroundColor: "#E11D48",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
    borderWidth: 1.2,
    borderColor: "#FFFFFF",
  },
  wishlistTabBadgeText: {
    color: "#FFFFFF",
    fontSize: 8.5,
    fontWeight: "800",
  },
});
