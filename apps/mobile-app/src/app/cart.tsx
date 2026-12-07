import React, { useState, useRef, useEffect, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Alert,
  Platform,
  Animated,
  Easing,
  BackHandler,
  Dimensions,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Keyboard,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useLocalSearchParams, useFocusEffect } from "expo-router";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { APP_NAME, IS_FRUIT_MANDI } from "@/constants/branding";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCart, CartItem } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useOrders } from "@/context/OrdersContext";
import { useAddress } from "@/context/AddressContext";
import { useAuth } from "@/context/AuthContext";
import { useVariantModal } from "@/context/VariantModalContext";
import {
  fetchCouponsApi,
  fetchWalletDetailsApi,
  isProductHavingVariants,
  fetchDeliveryChargeApi,
  DEFAULT_DELIVERY_CHARGE_SETTINGS,
  DeliveryChargeSettings,
  DELIVERY_CHARGE_CACHE_KEY,
  getDeliverySlotSettingsApi,
  calculateRoadDistanceKm,
  DeliverySlotSettings,
  DEFAULT_DELIVERY_SLOT_SETTINGS,
} from "@/services/api";
import { getCachedCoords } from "@/services/locationService";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");

export type PaymentMethodId = "cod" | "razorpay";

export interface PaymentOption {
  id: PaymentMethodId;
  name: string;
  subtitle: string;
  badge?: string;
  iconType: "ion" | "mci";
  iconName: string;
  iconBg: string;
  iconColor: string;
  disabled: boolean;
}

const PAYMENT_OPTIONS: PaymentOption[] = [
  {
    id: "cod",
    name: "Cash on Delivery (COD)",
    subtitle: "Pay via Cash or QR at delivery doorstep",
    badge: "ACTIVE & RECOMMENDED",
    iconType: "mci",
    iconName: "cash-multiple",
    iconBg: "#DCFCE7",
    iconColor: "#059669",
    disabled: false,
  },
  {
    id: "razorpay",
    name: "Razorpay Secure Checkout",
    subtitle: "Online Payment Gateway",
    badge: "COMING SOON",
    iconType: "mci",
    iconName: "shield-check",
    iconBg: "#EFF6FF",
    iconColor: "#2563EB",
    disabled: true,
  },
];



interface CartItemCounterProps {
  item: CartItem;
  onUpdateQty: (item: CartItem, newQty: number) => void;
}

const CartItemCounter: React.FC<CartItemCounterProps> = React.memo(
  ({ item, onUpdateQty }) => {
    const [localQty, setLocalQty] = useState<number | null>(null);
    const actionTimeRef = useRef<number>(0);
    const syncTimeoutRef = useRef<any>(null);

    useEffect(() => {
      const now = Date.now();
      if (now - actionTimeRef.current > 400) {
        setLocalQty(item.quantity);
      }
    }, [item.quantity]);

    useEffect(() => {
      return () => {
        if (syncTimeoutRef.current) {
          clearTimeout(syncTimeoutRef.current);
        }
      };
    }, []);

    const displayQty = localQty !== null ? localQty : item.quantity;

    const handleIncrement = () => {
      actionTimeRef.current = Date.now();
      const current = localQty !== null ? localQty : item.quantity;
      const nextQty = current + 1;
      setLocalQty(nextQty);

      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = setTimeout(() => {
        onUpdateQty(item, nextQty);
      }, 140);
    };

    const handleDecrement = () => {
      actionTimeRef.current = Date.now();
      const current = localQty !== null ? localQty : item.quantity;
      const nextQty = Math.max(0, current - 1);
      setLocalQty(nextQty);

      if (syncTimeoutRef.current) clearTimeout(syncTimeoutRef.current);
      syncTimeoutRef.current = setTimeout(() => {
        onUpdateQty(item, nextQty);
      }, 140);
    };

    return (
      <View
        style={styles.counterContainer}
        onStartShouldSetResponder={() => true}
      >
        <TouchableOpacity
          onPress={handleDecrement}
          style={styles.counterBtn}
          activeOpacity={0.65}
          delayPressIn={0}
          hitSlop={{ top: 12, bottom: 12, left: 10, right: 4 }}
        >
          <Ionicons name="remove" size={13} color="#FFFFFF" />
        </TouchableOpacity>

        <Text style={styles.counterText}>{displayQty}</Text>

        <TouchableOpacity
          onPress={handleIncrement}
          style={styles.counterBtn}
          activeOpacity={0.65}
          delayPressIn={0}
          hitSlop={{ top: 12, bottom: 12, left: 4, right: 10 }}
        >
          <Ionicons name="add" size={13} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    );
  },
);



const CartWishlistBtn: React.FC<{
  item: CartItem;
}> = React.memo(({ item }) => {
  const { toggleWishlist, isInWishlist } = useWishlist();
  const contextWishlisted = isInWishlist(item.id);
  const [localWishlisted, setLocalWishlisted] = useState<boolean | null>(null);
  const actionTimeRef = useRef<number>(0);
  const scaleHeartAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const now = Date.now();
    if (now - actionTimeRef.current > 400) {
      setLocalWishlisted(contextWishlisted);
    }
  }, [contextWishlisted]);

  const wishlisted =
    localWishlisted !== null ? localWishlisted : contextWishlisted;

  const handleToggle = () => {
    actionTimeRef.current = Date.now();
    const nextVal = !wishlisted;
    setLocalWishlisted(nextVal);

    // Instant micro spring bounce (runs on GPU native driver)
    scaleHeartAnim.setValue(0.82);
    Animated.spring(scaleHeartAnim, {
      toValue: 1,
      friction: 4,
      tension: 180,
      useNativeDriver: true,
    }).start();

    // Sync with global context & backend in background without UI lag
    setTimeout(() => {
      toggleWishlist({
        id: item.id,
        name: item.name,
        price: item.price,
        originalPrice: item.originalPrice,
        image: item.image,
        weight: item.weight,
      });
    }, 16);
  };

  return (
    <TouchableOpacity
      onPress={handleToggle}
      style={styles.cartWishlistBtn}
      activeOpacity={0.7}
      delayPressIn={0}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Animated.View style={{ transform: [{ scale: scaleHeartAnim }] }}>
        <Ionicons
          name={wishlisted ? "heart" : "heart-outline"}
          size={18}
          color={wishlisted ? "#EF4444" : "#94A3B8"}
        />
      </Animated.View>
    </TouchableOpacity>
  );
});

export default function CartScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    items,
    addToCart,
    removeFromCart,
    updateItemQuantity,
    getItemQuantity,
    totalCount,
    totalPrice,
    clearCart,
  } = useCart();

  const handleUpdateItemQuantity = React.useCallback(
    (item: any, targetQty: number) => {
      updateItemQuantity(
        {
          id: item.id,
          name: item.name,
          price: item.price,
          originalPrice: item.originalPrice,
          image: item.image,
          weight: item.weight,
          category: item.category,
        },
        targetQty,
      );
    },
    [updateItemQuantity],
  );

  const handleProductPress = React.useCallback(
    (item: any) => {
      if (!item) return;
      if (item.id && String(item.id).startsWith("custom_gift_box")) {
        router.push("/(tabs)/basket");
        return;
      }

      const rawId = String(item.id || "");
      const cleanId = rawId.includes("_v")
        ? rawId.split("_v")[0]
        : rawId.includes("_")
        ? rawId.split("_")[0]
        : rawId;

      router.push({
        pathname: "/product-details",
        params: {
          id: cleanId,
          rawId: rawId,
          name: item.name || "Product",
          price: String(item.price || 0),
          originalPrice: String(item.originalPrice || item.price || 0),
          discount:
            item.originalPrice && item.originalPrice > item.price
              ? `${Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)}% OFF`
              : "",
          image: item.image || "",
          weight: item.weight || "",
          category: item.category || "Daily Grocery",
        },
      });
    },
    [router],
  );
  const { toggleWishlist, isInWishlist } = useWishlist();
  const { addOrder } = useOrders();
  const {
    defaultAddress,
    addresses,
    setDefaultAddress,
    addAddress,
    billingDetails,
    refreshAddresses,
    liveLocation,
    detectLiveLocation,
  } = useAddress();
  const { user, isLoggedIn, syncLocalWalletBalance } = useAuth();
  const [liveWalletBalance, setLiveWalletBalance] = useState<number>(
    IS_FRUIT_MANDI ? parseFloat(user?.walletBalance || "0") || 0 : 0,
  );
  const [useWalletBalance, setUseWalletBalance] = useState(false);

  const loadCartWalletBalance = React.useCallback(async () => {
    if (!IS_FRUIT_MANDI || !isLoggedIn || !user) {
      setLiveWalletBalance(0);
      setUseWalletBalance(false);
      return;
    }
    try {
      const res = await fetchWalletDetailsApi(user.id, user.phone, user.email);
      if (res.success) {
        setLiveWalletBalance(res.walletBalance);
        syncLocalWalletBalance(res.walletBalance);
        if (res.walletBalance <= 0) {
          setUseWalletBalance(false);
        }
      }
    } catch {}
  }, [isLoggedIn, user?.id, user?.phone, user?.email, syncLocalWalletBalance]);

  // Force dark-content for status bar and auto-detect GPS location on cart open
  useFocusEffect(
    React.useCallback(() => {
      StatusBar.setBarStyle("dark-content", true);
      if (Platform.OS === "android") {
        const statusBarApi = StatusBar as unknown as {
          setBackgroundColor?: (color: string, animated?: boolean) => void;
          setTranslucent?: (translucent: boolean) => void;
        };
        statusBarApi.setBackgroundColor?.("transparent", true);
        statusBarApi.setTranslucent?.(true);
      }
      // Auto-detect GPS location without requiring user to click manually
      detectLiveLocation(false).catch(() => {});
      loadCartWalletBalance().catch(() => {});
    }, [detectLiveLocation, loadCartWalletBalance]),
  );

  const [deliverySettings, setDeliverySettings] =
    useState<DeliveryChargeSettings>(DEFAULT_DELIVERY_CHARGE_SETTINGS);
  const [slotSettings, setSlotSettings] =
    useState<DeliverySlotSettings>(DEFAULT_DELIVERY_SLOT_SETTINGS);
  const [selectedDeliveryType, setSelectedDeliveryType] =
    useState<"quick" | "scheduled">("quick");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load cached delivery charge & delivery slot settings instantly, then fetch live from database
  useEffect(() => {
    let isMounted = true;

    AsyncStorage.getItem(DELIVERY_CHARGE_CACHE_KEY)
      .then((cached) => {
        if (isMounted && cached) {
          try {
            const parsed = JSON.parse(cached);
            if (parsed && typeof parsed.amount === "number") {
              setDeliverySettings(parsed);
            }
          } catch {}
        }
      })
      .catch(() => {});

    fetchDeliveryChargeApi().then((fresh) => {
      if (isMounted && fresh) {
        setDeliverySettings(fresh);
      }
    });

    getDeliverySlotSettingsApi().then((freshSlots) => {
      if (isMounted && freshSlots) {
        setSlotSettings(freshSlots);
        if (freshSlots.dates && freshSlots.dates.length > 0) {
          setSelectedDate((prev) => prev || freshSlots.dates[0].date);
        }
        if (freshSlots.time_slots && freshSlots.time_slots.length > 0) {
          setSelectedTimeSlot((prev) => prev || freshSlots.time_slots[0].slot);
        }
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refreshAddresses().catch(() => {}),
        fetchDeliveryChargeApi()
          .then((fresh) => fresh && setDeliverySettings(fresh))
          .catch(() => {}),
        getDeliverySlotSettingsApi()
          .then((freshSlots) => {
            if (freshSlots) {
              setSlotSettings(freshSlots);
              if (freshSlots.dates && freshSlots.dates.length > 0) {
                setSelectedDate((prev) => prev || freshSlots.dates[0].date);
              }
              if (freshSlots.time_slots && freshSlots.time_slots.length > 0) {
                setSelectedTimeSlot((prev) => prev || freshSlots.time_slots[0].slot);
              }
            }
          })
          .catch(() => {}),
        loadCartWalletBalance(),
      ]);
      await new Promise((r) => setTimeout(r, 600));
    } finally {
      setIsRefreshing(false);
    }
  };

  const userPhoneFormatted = user?.phone
    ? user.phone.startsWith("+91")
      ? user.phone
      : `+91 ${user.phone}`
    : "";

  const params = useLocalSearchParams<{ promo?: string }>();
  const [couponCode, setCouponCode] = useState(params.promo || "");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [isApplyingCoupon, setIsApplyingCoupon] = useState(false);

  useEffect(() => {
    if (params.promo) {
      setCouponCode(params.promo);
    }
  }, [params.promo]);

  // Payment & Address selection state (default: 'cod' as requested)
  const [selectedPaymentMethod, setSelectedPaymentMethod] =
    useState<PaymentMethodId>("cod");
  const [isPaymentSheetOpen, setIsPaymentSheetOpen] = useState(false);
  const [isAddressSheetOpen, setIsAddressSheetOpen] = useState(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);

  // Track keyboard visibility to hide sticky checkout bar (location/payment) when typing
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () =>
      setIsKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener(hideEvent, () =>
      setIsKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Quick Add Address Form state
  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [newAddrType, setNewAddrType] = useState<"Home" | "Work" | "Other">(
    "Home",
  );
  const [newAddrName, setNewAddrName] = useState(user?.name || "");
  const [newAddrPhone, setNewAddrPhone] = useState(userPhoneFormatted);
  const [newAddrFlat, setNewAddrFlat] = useState("");
  const [newAddrStreet, setNewAddrStreet] = useState("");
  const [newAddrCity, setNewAddrCity] = useState("");
  const [newAddrState, setNewAddrState] = useState("");
  const [newAddrPincode, setNewAddrPincode] = useState("");

  // Automatically sync logged-in user profile into address form fields and clean on switch
  useEffect(() => {
    if (isLoggedIn && user) {
      setNewAddrName(user.name || "");
      const ph = user.phone
        ? user.phone.startsWith("+91")
          ? user.phone
          : `+91 ${user.phone}`
        : "";
      setNewAddrPhone(ph);
    } else {
      setNewAddrName("");
      setNewAddrPhone("");
    }
    setNewAddrFlat("");
    setNewAddrStreet("");
    setNewAddrCity("");
    setNewAddrState("");
    setNewAddrPincode("");
  }, [user?.id, isLoggedIn]);

  // Order Success Sheet state
  const [isSuccessSheetOpen, setIsSuccessSheetOpen] = useState(false);
  const [successOrderData, setSuccessOrderData] = useState<{
    orderNumber: string;
    paymentName: string;
    grandTotal: number;
    walletUsed?: number;
    address: string;
    deliverySlotText?: string;
  } | null>(null);
  const successSheetAnim = useRef(
    new Animated.Value(SCREEN_HEIGHT * 0.75),
  ).current;
  const successBackdropAnim = useRef(new Animated.Value(0)).current;
  // Checkmark scale animation
  const checkmarkScale = useRef(new Animated.Value(0)).current;

  // Independent slide animations for bottom sheets (so shadow stays static full-screen)
  const paymentSheetAnim = useRef(
    new Animated.Value(SCREEN_HEIGHT * 0.7),
  ).current;
  const paymentBackdropAnim = useRef(new Animated.Value(0)).current;

  const addressSheetAnim = useRef(
    new Animated.Value(SCREEN_HEIGHT * 0.6),
  ).current;
  const addressBackdropAnim = useRef(new Animated.Value(0)).current;

  const openSuccessSheet = (data: {
    orderNumber: string;
    paymentName: string;
    grandTotal: number;
    walletUsed?: number;
    address: string;
    deliverySlotText?: string;
  }) => {
    setSuccessOrderData(data);
    setIsSuccessSheetOpen(true);
    clearCart();
    setAppliedCoupon(null);
    setUseWalletBalance(false);
    successSheetAnim.setValue(SCREEN_HEIGHT * 0.75);
    successBackdropAnim.setValue(0);
    checkmarkScale.setValue(0);
    Animated.parallel([
      Animated.timing(successBackdropAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }),
      Animated.timing(successSheetAnim, {
        toValue: 0,
        duration: 300,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Animate checkmark after sheet opens
      Animated.spring(checkmarkScale, {
        toValue: 1,
        friction: 4,
        tension: 80,
        useNativeDriver: true,
      }).start();
    });
  };

  const closeSuccessSheet = (callback?: () => void) => {
    Animated.parallel([
      Animated.timing(successBackdropAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(successSheetAnim, {
        toValue: SCREEN_HEIGHT * 0.75,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsSuccessSheetOpen(false);
      if (callback) callback();
    });
  };

  const isSuccessNavigatingRef = useRef(false);

  const handleViewCartAfterOrder = () => {
    if (isSuccessNavigatingRef.current) return;
    isSuccessNavigatingRef.current = true;
    closeSuccessSheet(() => {
      isSuccessNavigatingRef.current = false;
    });
  };

  const handleViewOrdersAfterOrder = () => {
    if (isSuccessNavigatingRef.current) return;
    isSuccessNavigatingRef.current = true;
    closeSuccessSheet(() => {
      router.replace("/orders-screen" as any);
      setTimeout(() => {
        isSuccessNavigatingRef.current = false;
      }, 500);
    });
  };

  const handleTrackOrderAfterOrder = () => {
    if (isSuccessNavigatingRef.current) return;
    isSuccessNavigatingRef.current = true;
    const cleanNum = String(successOrderData?.orderNumber || "").replace(/^dbi-?/i, "");
    closeSuccessSheet(() => {
      router.replace({
        pathname: "/order-tracking",
        params: {
          orderNumber: cleanNum,
        },
      });
      setTimeout(() => {
        isSuccessNavigatingRef.current = false;
      }, 500);
    });
  };

  const handleContinueShoppingAfterOrder = () => {
    if (isSuccessNavigatingRef.current) return;
    isSuccessNavigatingRef.current = true;
    closeSuccessSheet(() => {
      handleClose();
      setTimeout(() => {
        isSuccessNavigatingRef.current = false;
      }, 500);
    });
  };

  const openPaymentSheet = () => {
    setIsPaymentSheetOpen(true);
    paymentSheetAnim.setValue(SCREEN_HEIGHT * 0.7);
    paymentBackdropAnim.setValue(0);
    Animated.parallel([
      Animated.timing(paymentBackdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(paymentSheetAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closePaymentSheet = () => {
    Animated.parallel([
      Animated.timing(paymentBackdropAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(paymentSheetAnim, {
        toValue: SCREEN_HEIGHT * 0.7,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsPaymentSheetOpen(false);
    });
  };

  const openAddressSheet = () => {
    if (isLoggedIn && user) {
      if (
        user.name &&
        (!newAddrName.trim() ||
          newAddrName === "Valued Customer" ||
          newAddrName === "DBI Customer")
      ) {
        setNewAddrName(user.name);
      }
      if (
        user.phone &&
        (!newAddrPhone.trim() || newAddrPhone === "+91 92627 09660")
      ) {
        const ph = user.phone.startsWith("+91")
          ? user.phone
          : `+91 ${user.phone}`;
        setNewAddrPhone(ph);
      }
    }
    setIsAddressSheetOpen(true);
    addressSheetAnim.setValue(SCREEN_HEIGHT * 0.6);
    addressBackdropAnim.setValue(0);
    Animated.parallel([
      Animated.timing(addressBackdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(addressSheetAnim, {
        toValue: 0,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const closeAddressSheet = () => {
    Animated.parallel([
      Animated.timing(addressBackdropAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(addressSheetAnim, {
        toValue: SCREEN_HEIGHT * 0.6,
        duration: 200,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      setIsAddressSheetOpen(false);
    });
  };


  // Smooth entrance & exit animations
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const isClosingRef = useRef(false);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleClose = () => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;

    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: SCREEN_HEIGHT,
        duration: 180,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(() => {
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace("/(tabs)");
      }
    });
  };

  useEffect(() => {
    const onBackPress = () => {
      if (isSuccessSheetOpen) {
        closeSuccessSheet();
        return true;
      }
      if (isPaymentSheetOpen) {
        closePaymentSheet();
        return true;
      }
      if (isAddressSheetOpen) {
        closeAddressSheet();
        return true;
      }
      if (isAddingNewAddress) {
        setIsAddingNewAddress(false);
        return true;
      }
      handleClose();
      return true;
    };
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onBackPress,
    );
    return () => subscription.remove();
  }, [isSuccessSheetOpen, isPaymentSheetOpen, isAddressSheetOpen, isAddingNewAddress]);

  const cartList = Object.values(items);

  const handleApplyCoupon = async () => {
    Keyboard.dismiss();
    const code = couponCode.trim().toUpperCase();
    if (!code) {
      Alert.alert("Enter Code", "Please enter a promo code to apply.");
      return;
    }

    if (totalPrice <= 0) {
      Alert.alert(
        "Cart is Empty",
        "Please add items to your cart before applying a coupon.",
      );
      return;
    }

    setIsApplyingCoupon(true);
    try {
      const liveCoupons = await fetchCouponsApi();
      const matched = liveCoupons.find((c) => c.code.toUpperCase() === code);

      if (!matched) {
        Alert.alert(
          "Invalid Promo Code",
          `Promo code '${code}' is not valid or does not exist.`,
        );
        return;
      }

      // Check expiry date if specified
      const today = new Date().toISOString().split("T")[0];
      if (matched.endDate && matched.endDate < today) {
        Alert.alert(
          "Coupon Expired",
          `Promo code '${code}' expired on ${matched.endDate}.`,
        );
        return;
      }

      // Check minimum purchase
      if (matched.minimumPurchase > 0 && totalPrice < matched.minimumPurchase) {
        Alert.alert(
          "Minimum Order Required",
          `Add items worth ₹${Math.ceil(matched.minimumPurchase - totalPrice)} more to apply code '${matched.code}' (Min order: ₹${matched.minimumPurchase}).`,
        );
        return;
      }

      // Calculate discount
      let disc = 0;
      if (matched.discountType === "percentage") {
        disc = Math.round((totalPrice * matched.amount) / 100);
      } else {
        disc = matched.amount;
      }

      // Cap discount to total price
      if (disc > totalPrice) {
        disc = totalPrice;
      }

      setAppliedCoupon({ code: matched.code, discount: disc });
      setCouponCode("");
      Alert.alert(
        "🎉 Coupon Applied!",
        `Promo code '${matched.code}' applied successfully. You saved ₹${disc}!`,
      );
    } catch (err) {
      console.warn("Coupon apply error:", err);
      Alert.alert(
        "Error",
        "Unable to verify coupon right now. Please try again.",
      );
    } finally {
      setIsApplyingCoupon(false);
    }
  };

  const handleClearCart = () => {
    if (Platform.OS === "web") {
      const confirmed =
        typeof window !== "undefined" &&
        window.confirm(
          "Are you sure you want to remove all items from your cart?",
        );
      if (confirmed) {
        clearCart();
        setAppliedCoupon(null);
      }
      return;
    }

    Alert.alert(
      "Clear Cart",
      "Are you sure you want to remove all items from your cart?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: () => {
            clearCart();
            setAppliedCoupon(null);
          },
        },
      ],
    );
  };

  // Payment Option selection handler
  const currentPayment: PaymentOption =
    (selectedPaymentMethod
      ? PAYMENT_OPTIONS.find((p) => p.id === selectedPaymentMethod)
      : null) || PAYMENT_OPTIONS[0];

  const handleSelectPaymentOption = (opt: PaymentOption) => {
    if (opt.disabled) {
      if (Platform.OS === "web") {
        window.alert(
          `ℹ️ Online payment via ${opt.name} is coming soon!\n\nPlease use Cash on Delivery (COD) to place your order right now.`,
        );
      } else {
        Alert.alert(
          "Coming Soon",
          `Online payment via ${opt.name} is currently under integration. Please use Cash on Delivery (COD) for this order.`,
        );
      }
      return;
    }
    setSelectedPaymentMethod(opt.id);
    setTimeout(() => {
      closePaymentSheet();
    }, 220);
  };

  // Formatted address details
  const activeAddress =
    defaultAddress || (addresses.length > 0 ? addresses[0] : null);
  const activeReceiverName =
    activeAddress?.receiverName &&
    activeAddress.receiverName !== "Valued Customer" &&
    activeAddress.receiverName !== "Recipient" &&
    activeAddress.receiverName !== "DBI Customer"
      ? activeAddress.receiverName
      : user?.name || activeAddress?.receiverName || "Recipient";

  const formattedAddressTitle = activeAddress
    ? `${activeAddress.type || "Delivery Address"} (${activeReceiverName})`
    : "No Delivery Address";
  const formattedAddressText = activeAddress
    ? `${activeAddress.flatNo ? activeAddress.flatNo + ", " : ""}${activeAddress.street ? activeAddress.street + ", " : ""}${activeAddress.area || activeAddress.city}${activeAddress.state ? ", " + activeAddress.state : ""}${activeAddress.pincode ? " - " + activeAddress.pincode : ""}`
    : "Please tap to select or add your delivery address";

  // Customer distance calculation relative to MTN Fresh Store coordinates
  const customerCoords = useMemo(() => {
    if (activeAddress?.latitude && activeAddress?.longitude) {
      return { lat: Number(activeAddress.latitude), lng: Number(activeAddress.longitude) };
    }
    if (liveLocation?.latitude && liveLocation?.longitude) {
      return { lat: Number(liveLocation.latitude), lng: Number(liveLocation.longitude) };
    }
    const cached = getCachedCoords();
    if (cached?.latitude && cached?.longitude) {
      return { lat: Number(cached.latitude), lng: Number(cached.longitude) };
    }
    return null;
  }, [activeAddress, liveLocation]);

  const calculatedDistance = useMemo(() => {
    if (!customerCoords) {
      // Default fallback distance within Patna operational zone (3.2 km)
      return 3.2;
    }
    return calculateRoadDistanceKm(
      slotSettings.store_lat,
      slotSettings.store_lng,
      customerCoords.lat,
      customerCoords.lng,
      slotSettings.road_factor || 1.25
    );
  }, [customerCoords, slotSettings]);

  const quickDeliveryMaxKm = slotSettings.quick_delivery_max_km || 5.0;
  const scheduledDeliveryMaxKm = slotSettings.scheduled_delivery_max_km || 15.0;

  const isQuickEligible =
    calculatedDistance <= quickDeliveryMaxKm &&
    Boolean(slotSettings.quick_delivery_enabled);
  const isScheduledEligible =
    calculatedDistance <= scheduledDeliveryMaxKm &&
    Boolean(slotSettings.scheduled_delivery_enabled);
  const isOutOfDeliveryRange = calculatedDistance > scheduledDeliveryMaxKm;

  // Case 2 Enforcement: If distance is between 5km and 15km, quick delivery is disabled, auto-switch to scheduled!
  useEffect(() => {
    if (!isQuickEligible && isScheduledEligible) {
      setSelectedDeliveryType("scheduled");
    }
  }, [isQuickEligible, isScheduledEligible]);

  const handleProceedToPay = () => {
    // 1. Mandatory Address Check (Requirement: bina address dale order placed nahi hoga)
    if (!activeAddress) {
      if (Platform.OS === "web") {
        window.alert(
          "📍 Delivery Address Required\n\nPlease add or select your delivery address to place your order.",
        );
      } else {
        Alert.alert(
          "📍 Delivery Address Required",
          "Please enter or select a delivery address before placing your order.",
          [
            { text: "Add Address", onPress: openAddressSheet },
            { text: "Cancel", style: "cancel" },
          ],
        );
      }
      openAddressSheet();
      return;
    }

    // 2. Out of Delivery Range Check (> 15 km limit)
    if (isOutOfDeliveryRange) {
      if (Platform.OS === "web") {
        window.alert(
          `🚫 Delivery Not Available\n\nYour address is ${calculatedDistance} km away. We currently deliver up to ${scheduledDeliveryMaxKm} km from our store. Please select a closer address.`,
        );
      } else {
        Alert.alert(
          "🚫 Delivery Not Available",
          `Your address is ${calculatedDistance} km away. We currently deliver up to ${scheduledDeliveryMaxKm} km from our store. Please select an address within ${scheduledDeliveryMaxKm} km.`,
          [
            { text: "Change Address", onPress: openAddressSheet },
            { text: "Cancel", style: "cancel" },
          ],
        );
      }
      return;
    }

    if (currentPayment?.disabled && !(IS_FRUIT_MANDI && walletApplied > 0 && grandTotal === 0)) {
      if (Platform.OS === "web") {
        window.alert(
          "Selected payment method is currently unavailable. Please select Cash on Delivery to proceed.",
        );
      } else {
        Alert.alert(
          "Payment Method Unavailable",
          "Selected payment method is currently unavailable. Please select Cash on Delivery to proceed.",
        );
      }
      openPaymentSheet();
      return;
    }

    setIsPlacingOrder(true);

    (async () => {
      try {
        const orderItems = Object.values(items).map((it) => ({
          id: it.id,
          name: it.name,
          price: it.price,
          originalPrice: it.originalPrice,
          quantity: it.quantity,
          image: it.image,
          weight: it.weight,
          category: it.category,
        }));

        const selectedDateDisplay =
          slotSettings.dates?.find((d) => d.date === selectedDate)?.display ||
          selectedDate ||
          "Tomorrow";

        const deliverySlotText =
          selectedDeliveryType === "quick"
            ? `⚡ Quick Delivery (${slotSettings.quick_delivery_time_text || "10 - 15 Mins"})`
            : `📅 Scheduled: ${selectedDateDisplay} • ${selectedTimeSlot || "Morning Slot"}`;

        const effectivePaymentMethodName =
          IS_FRUIT_MANDI && walletApplied > 0
            ? grandTotal === 0
              ? `${APP_NAME} Wallet`
              : `Wallet (₹${Number.isInteger(walletApplied) ? walletApplied : walletApplied.toFixed(2)}) + ${currentPayment.id === "cod" ? "COD" : currentPayment.name}`
            : currentPayment.name;

        const createdOrder = await addOrder({
          items: orderItems,
          totalAmount: grandTotal,
          itemCount: totalCount,
          deliveryAddress: formattedAddressText,
          paymentMethod: effectivePaymentMethodName,
          deliveryCharge: deliveryCharge,
          walletUsed: IS_FRUIT_MANDI ? walletApplied : undefined,
          couponId: appliedCoupon ? appliedCoupon.code : undefined,
          couponAmount: discount > 0 ? discount : undefined,
          deliveryTime: deliverySlotText,
          deliveryDate:
            selectedDeliveryType === "quick"
              ? new Date().toISOString().split("T")[0]
              : selectedDate,
          deliverySlot:
            selectedDeliveryType === "quick"
              ? slotSettings.quick_delivery_time_text || "10 - 15 Mins"
              : selectedTimeSlot,
          deliveryType: selectedDeliveryType,
          distanceKm: calculatedDistance,
          status: "Pending",
          statusColor: "#D97706",
        });

        setIsPlacingOrder(false);
        clearCart();

        // Show custom success bottom sheet
        openSuccessSheet({
          orderNumber: createdOrder.orderNumber,
          paymentName: effectivePaymentMethodName,
          grandTotal,
          walletUsed: IS_FRUIT_MANDI && walletApplied > 0 ? walletApplied : undefined,
          address: formattedAddressText,
          deliverySlotText,
        });
      } catch (err: any) {
        setIsPlacingOrder(false);
        if (IS_FRUIT_MANDI) {
          loadCartWalletBalance().catch(() => {});
        }
        const msg =
          err?.message ||
          "There was an issue placing your order. Please try again.";
        if (Platform.OS === "web") {
          window.alert(msg);
        } else {
          Alert.alert("Order Placement", msg);
        }
      }
    })();
  };

  // Dynamic Calculations based on Admin configured Delivery Charge settings
  const subtotal = totalPrice;
  const discount = appliedCoupon ? appliedCoupon.discount : 0;
  const minAmountForFree = Number(deliverySettings.min_amount) || 0;
  const standardDeliveryFee = Number(deliverySettings.amount) || 0;

  const isFreeDelivery = minAmountForFree > 0 ? subtotal >= minAmountForFree : standardDeliveryFee === 0;
  const deliveryCharge = subtotal === 0 ? 0 : isFreeDelivery ? 0 : standardDeliveryFee;
  const payableBeforeWallet = Math.max(0, subtotal - discount + deliveryCharge);
  const walletApplied =
    IS_FRUIT_MANDI && useWalletBalance && liveWalletBalance > 0
      ? Math.round(Math.min(liveWalletBalance, payableBeforeWallet) * 100) / 100
      : 0;
  const grandTotal = Math.max(
    0,
    Math.round((payableBeforeWallet - walletApplied) * 100) / 100,
  );
  const progressPercent = minAmountForFree > 0
    ? Math.min(100, (subtotal / minAmountForFree) * 100)
    : 100;

  return (
    <View style={styles.modalRoot}>
      <StatusBar
        barStyle="dark-content"
        {...({ translucent: true, backgroundColor: "transparent" } as object)}
      />

      {/* Dim backdrop */}
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: backdropAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.45],
            }),
          },
        ]}
      />

      {/* Sliding Main Modal Content */}
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ translateY: slideAnim }],
            paddingTop: IS_FRUIT_MANDI ? 0 : insets.top,
            ...(IS_FRUIT_MANDI
              ? { borderTopLeftRadius: 0, borderTopRightRadius: 0 }
              : {}),
          },
        ]}
      >
        {/* Header */}
        <View style={[styles.header, IS_FRUIT_MANDI && { paddingTop: insets.top + 14 }]}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={handleClose}
              style={styles.closeBtn}
            >
              <Ionicons name="chevron-down" size={24} color="#0F172A" />
            </TouchableOpacity>
            <View>
              <Text style={styles.headerTitle}>View Cart</Text>
              <Text style={styles.headerSubtitle}>
                {totalCount} {totalCount === 1 ? "item" : "items"} in your cart
              </Text>
            </View>
          </View>

          {totalCount > 0 && (
            <TouchableOpacity
              onPress={handleClearCart}
              activeOpacity={0.7}
              style={styles.clearBtn}
            >
              <Ionicons name="trash-outline" size={14} color="#EF4444" />
              <Text style={styles.clearBtnText}>Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {totalCount === 0 ? (
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconBox}>
              <Ionicons name="cart-outline" size={64} color="#64748B" />
            </View>
            <Text style={styles.emptyTitle}>Your Cart is Empty</Text>
            <Text style={styles.emptySubtitle}>
              Explore fresh farm veggies, fruits, and groceries to add them
              here!
            </Text>
            <TouchableOpacity
              style={styles.shopNowBtn}
              activeOpacity={0.85}
              onPress={handleClose}
            >
              <Text style={styles.shopNowText}>Continue Shopping</Text>
              <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="on-drag"
              contentContainerStyle={[
                styles.scrollBody,
                { paddingBottom: isKeyboardVisible ? 24 : insets.bottom + 120 },
              ]}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshing}
                  onRefresh={handleRefresh}
                  colors={["#065F46"]}
                  tintColor="#065F46"
                />
              }
            >
              {/* Free Delivery Tracker */}
              {minAmountForFree > 0 && (
                <View style={styles.shippingCard}>
                  <View style={styles.shippingTextRow}>
                    <MaterialCommunityIcons
                      name="truck-fast-outline"
                      size={20}
                      color="#065F46"
                    />
                    <Text style={styles.shippingText}>
                      {isFreeDelivery
                        ? "🎉 You unlocked FREE Delivery!"
                        : `Add ₹${Math.max(0, minAmountForFree - subtotal)} more for FREE Delivery`}
                    </Text>
                  </View>
                  <View style={styles.progressBarBg}>
                    <View
                      style={[
                        styles.progressBarFill,
                        { width: `${progressPercent}%` },
                      ]}
                    />
                  </View>
                </View>
              )}

              {/* Items List */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Cart Items</Text>
                {cartList.map((item) => {
                  const isCustomBox = Boolean(
                    item.bundleItems && item.bundleItems.length > 0,
                  );

                  if (isCustomBox) {
                    return (
                      <View key={item.id} style={styles.customBoxCartCard}>
                        {/* Top Header Tag */}
                        <View style={styles.boxTagRow}>
                          <View style={styles.boxHeaderBadge}>
                            <Ionicons name="gift" size={12} color="#065F46" />
                            <Text style={styles.boxHeaderBadgeText}>
                              YOUR CUSTOM GIFT BOX
                            </Text>
                          </View>
                          {(IS_FRUIT_MANDI ? Boolean(item.weight) : item.weight) && (
                            <Text style={styles.boxWeightText}>
                              {item.weight}
                            </Text>
                          )}
                        </View>

                        {/* Middle Info & Counter Row */}
                        <View style={styles.boxMainInfoRow}>
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => router.push("/(tabs)/basket")}
                            style={styles.boxClickableArea}
                          >
                            <Image
                              source={{ uri: item.image }}
                              style={styles.boxThumbImg}
                              resizeMode="cover"
                            />
                            <View style={styles.boxInfoCol}>
                              <Text style={styles.boxNameTitle}>{item.name}</Text>
                              <Text style={styles.boxPriceText}>
                                ₹{item.price}
                              </Text>
                            </View>
                          </TouchableOpacity>

                          {/* Stepper */}
                          <CartItemCounter
                            item={item}
                            onUpdateQty={handleUpdateItemQuantity}
                          />
                        </View>

                        {/* Packed Fruits List inside Box */}
                        <View style={styles.packedFruitsNestedBox}>
                          <Text style={styles.nestedBoxHeading}>
                            📦 Packed Items in this Box:
                          </Text>
                          <View style={styles.nestedPillsGrid}>
                            {item.bundleItems?.map((fruitName, fIdx) => (
                              <View key={fIdx} style={styles.nestedFruitPill}>
                                <Ionicons
                                  name="checkmark-circle"
                                  size={12}
                                  color="#059669"
                                />
                                <Text style={styles.nestedFruitPillText}>
                                  {fruitName}
                                </Text>
                              </View>
                            ))}
                          </View>
                        </View>
                      </View>
                    );
                  }

                  return (
                    <View key={item.id} style={styles.cartCard}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => handleProductPress(item)}
                        style={styles.cartCardClickable}
                      >
                        <Image
                          source={{ uri: item.image }}
                          style={styles.itemImage}
                          resizeMode="cover"
                        />
                        <View style={styles.itemInfo}>
                          <Text style={styles.itemName} numberOfLines={1}>
                            {item.name}
                          </Text>
                          {(IS_FRUIT_MANDI ? Boolean(item.weight) : item.weight) && (
                            <Text style={styles.itemWeight}>{item.weight}</Text>
                          )}
                          <View style={styles.priceRow}>
                            <Text style={styles.itemPrice}>₹{item.price}</Text>
                            {(IS_FRUIT_MANDI ? Boolean(item.originalPrice) : item.originalPrice) &&
                              (item.originalPrice ?? 0) > item.price && (
                                <Text style={styles.itemStrikePrice}>
                                  ₹{item.originalPrice}
                                </Text>
                              )}
                          </View>
                        </View>
                      </TouchableOpacity>

                      {/* Actions: Wishlist and Counter Button */}
                      <View style={styles.cartActionGroup}>
                        <CartWishlistBtn item={item} />

                        <CartItemCounter
                          item={item}
                          onUpdateQty={handleUpdateItemQuantity}
                        />
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Promo & Coupons */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Coupons & Offers</Text>
                {appliedCoupon ? (
                  <View style={styles.appliedCouponBox}>
                    <View style={styles.appliedCouponLeft}>
                      <Ionicons
                        name="checkmark-circle"
                        size={20}
                        color="#065F46"
                      />
                      <Text style={styles.appliedCouponText}>
                        '{appliedCoupon.code}' applied (-₹
                        {appliedCoupon.discount})
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => setAppliedCoupon(null)}
                      activeOpacity={0.7}
                    >
                      <Text style={styles.removeCouponText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View style={styles.couponInputRow}>
                    <Ionicons
                      name="pricetag-outline"
                      size={18}
                      color="#64748B"
                      style={{ marginLeft: 12 }}
                    />
                    <TextInput
                      placeholder="Enter Promo Code (e.g. MTN50)"
                      placeholderTextColor="#94A3B8"
                      value={couponCode}
                      onChangeText={setCouponCode}
                      autoCapitalize="characters"
                      multiline={false}
                      numberOfLines={1}
                      style={styles.couponInput}
                      returnKeyType="done"
                      onSubmitEditing={() => {
                        Keyboard.dismiss();
                        handleApplyCoupon();
                      }}
                    />
                    <TouchableOpacity
                      style={[
                        styles.applyBtn,
                        isApplyingCoupon && { opacity: 0.7 },
                      ]}
                      onPress={handleApplyCoupon}
                      disabled={isApplyingCoupon}
                      activeOpacity={0.8}
                    >
                      {isApplyingCoupon ? (
                        <ActivityIndicator size="small" color="#065F46" />
                      ) : (
                        <Text style={styles.applyBtnText}>APPLY</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>



              {/* Delivery Slot & Schedule Card (Distance-based Zone 1 / Zone 2 / Zone 3) */}
              <View style={styles.deliverySlotCard}>
                <View style={styles.deliverySlotHeaderRow}>
                  <View style={styles.deliverySlotHeaderLeft}>
                    <View style={styles.deliverySlotIconWrap}>
                      <Ionicons name="time" size={18} color="#065F46" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.deliverySlotCardTitle}>Delivery Slot & Timing</Text>
                      <Text style={styles.deliverySlotDistanceSub}>
                        Store Distance: <Text style={{ fontWeight: "700", color: "#0F172A" }}>{calculatedDistance} km</Text>
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.distancePillBadge,
                      calculatedDistance <= quickDeliveryMaxKm
                        ? styles.distancePillGreen
                        : calculatedDistance <= scheduledDeliveryMaxKm
                          ? styles.distancePillAmber
                          : styles.distancePillRed,
                    ]}
                  >
                    <Ionicons
                      name={
                        calculatedDistance <= quickDeliveryMaxKm
                          ? "flash"
                          : calculatedDistance <= scheduledDeliveryMaxKm
                            ? "calendar"
                            : "close-circle"
                      }
                      size={11}
                      color={
                        calculatedDistance <= quickDeliveryMaxKm
                          ? "#059669"
                          : calculatedDistance <= scheduledDeliveryMaxKm
                            ? "#D97706"
                            : "#EF4444"
                      }
                    />
                    <Text
                      style={[
                        styles.distancePillText,
                        {
                          color:
                            calculatedDistance <= quickDeliveryMaxKm
                              ? "#059669"
                              : calculatedDistance <= scheduledDeliveryMaxKm
                                ? "#D97706"
                                : "#EF4444",
                        },
                      ]}
                    >
                      {calculatedDistance <= quickDeliveryMaxKm
                        ? "Within 5 km"
                        : calculatedDistance <= scheduledDeliveryMaxKm
                          ? "5 - 15 km Zone"
                          : "Out of Range"}
                    </Text>
                  </View>
                </View>

                {/* Out of Range Notice (> 15 km) */}
                {isOutOfDeliveryRange ? (
                  <View style={styles.outOfRangeBanner}>
                    <Ionicons name="alert-circle" size={22} color="#DC2626" />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.outOfRangeTitle}>Delivery Not Available Here</Text>
                      <Text style={styles.outOfRangeSub}>
                        Your delivery address is {calculatedDistance} km away. We currently deliver up to {scheduledDeliveryMaxKm} km from our store. Please select a closer address.
                      </Text>
                    </View>
                  </View>
                ) : (
                  <View style={styles.deliveryOptionsContainer}>
                    {/* Option 1: Quick Delivery (10 - 15 Mins) - Case 1: Active within 5km, Case 2: Disabled 5-15km */}
                    <TouchableOpacity
                      style={[
                        styles.deliveryOptionBox,
                        selectedDeliveryType === "quick" && isQuickEligible && styles.deliveryOptionBoxActive,
                        !isQuickEligible && styles.deliveryOptionBoxDisabled,
                      ]}
                      activeOpacity={isQuickEligible ? 0.75 : 1}
                      onPress={() => {
                        if (isQuickEligible) setSelectedDeliveryType("quick");
                      }}
                    >
                      <View style={styles.deliveryOptionRadioRow}>
                        <View style={styles.deliveryRadioOuter}>
                          {selectedDeliveryType === "quick" && isQuickEligible && (
                            <View style={styles.deliveryRadioInner} />
                          )}
                        </View>
                        <View style={styles.deliveryOptionContent}>
                          <View style={styles.deliveryOptionTitleRow}>
                            <View style={styles.quickIconBadge}>
                              <Ionicons name="flash" size={13} color="#FFFFFF" />
                            </View>
                            <Text style={[styles.deliveryOptionTitle, !isQuickEligible && styles.disabledText]}>
                              ⚡ Quick Delivery
                            </Text>
                            {isQuickEligible ? (
                              <View style={styles.timeTagBadge}>
                                <Text style={styles.timeTagText}>
                                  {slotSettings.quick_delivery_time_text || "10 - 15 Mins"}
                                </Text>
                              </View>
                            ) : (
                              <View style={styles.disabledWarningBadge}>
                                <Text style={styles.disabledWarningText}>Not Available (&gt;{quickDeliveryMaxKm}km)</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.deliveryOptionDesc}>
                            {isQuickEligible
                              ? `Instant delivery to your doorstep in ${slotSettings.quick_delivery_time_text || "10 - 15 Mins"}`
                              : `Quick delivery is only supported within ${quickDeliveryMaxKm} km. Your address is ${calculatedDistance} km away.`}
                          </Text>
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* Option 2: Scheduled Delivery Slot - Always active within 15km */}
                    <TouchableOpacity
                      style={[
                        styles.deliveryOptionBox,
                        selectedDeliveryType === "scheduled" && styles.deliveryOptionBoxActive,
                      ]}
                      activeOpacity={0.75}
                      onPress={() => setSelectedDeliveryType("scheduled")}
                    >
                      <View style={styles.deliveryOptionRadioRow}>
                        <View style={styles.deliveryRadioOuter}>
                          {selectedDeliveryType === "scheduled" && (
                            <View style={styles.deliveryRadioInner} />
                          )}
                        </View>
                        <View style={styles.deliveryOptionContent}>
                          <View style={styles.deliveryOptionTitleRow}>
                            <View style={styles.scheduleIconBadge}>
                              <Ionicons name="calendar-outline" size={13} color="#065F46" />
                            </View>
                            <Text style={styles.deliveryOptionTitle}>
                              📅 Select Delivery Schedule
                            </Text>
                            {!isQuickEligible && (
                              <View style={styles.recommendedBadge}>
                                <Text style={styles.recommendedBadgeText}>AVAILABLE FOR YOUR ZONE</Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.deliveryOptionDesc}>
                            Choose your preferred date and time slot for convenient doorstep delivery
                          </Text>
                        </View>
                      </View>

                      {/* Dropdown / Chips for Date and Time Slot */}
                      {selectedDeliveryType === "scheduled" && (
                        <View style={styles.slotPickerContainer}>
                          {/* Date Selector */}
                          <Text style={styles.slotPickerSectionLabel}>SELECT DELIVERY DATE</Text>
                          <View style={styles.dateChipsRow}>
                            {(slotSettings.dates || []).map((d) => {
                              const isSelected = selectedDate === d.date;
                              return (
                                <TouchableOpacity
                                  key={d.date}
                                  style={[styles.dateChip, isSelected && styles.dateChipActive]}
                                  activeOpacity={0.75}
                                  onPress={() => setSelectedDate(d.date)}
                                >
                                  <Ionicons
                                    name="calendar"
                                    size={12}
                                    color={isSelected ? "#FFFFFF" : "#065F46"}
                                  />
                                  <Text
                                    style={[
                                      styles.dateChipText,
                                      isSelected && styles.dateChipTextActive,
                                    ]}
                                  >
                                    {d.display}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>

                          {/* Time Slot Selector */}
                          <Text style={[styles.slotPickerSectionLabel, { marginTop: 12 }]}>
                            SELECT DELIVERY TIME SLOT
                          </Text>
                          <View style={styles.timeSlotGrid}>
                            {(slotSettings.time_slots || []).map((ts) => {
                              const isSelected = selectedTimeSlot === ts.slot;
                              return (
                                <TouchableOpacity
                                  key={ts.id}
                                  style={[
                                    styles.timeSlotChip,
                                    isSelected && styles.timeSlotChipActive,
                                  ]}
                                  activeOpacity={0.75}
                                  onPress={() => setSelectedTimeSlot(ts.slot)}
                                >
                                  <Ionicons
                                    name="time-outline"
                                    size={13}
                                    color={isSelected ? "#065F46" : "#64748B"}
                                  />
                                  <Text
                                    style={[
                                      styles.timeSlotText,
                                      isSelected && styles.timeSlotTextActive,
                                    ]}
                                  >
                                    {ts.slot}
                                  </Text>
                                </TouchableOpacity>
                              );
                            })}
                          </View>
                        </View>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              {/* Fruit Mandi Wallet Balance Usage Toggle */}
              {IS_FRUIT_MANDI && isLoggedIn && liveWalletBalance > 0 && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  style={[
                    styles.fmWalletCard,
                    useWalletBalance && styles.fmWalletCardActive,
                  ]}
                  onPress={() => setUseWalletBalance((prev) => !prev)}
                >
                  <View
                    style={[
                      styles.fmWalletIconBox,
                      useWalletBalance && styles.fmWalletIconBoxActive,
                    ]}
                  >
                    <Ionicons
                      name="wallet-outline"
                      size={20}
                      color={useWalletBalance ? "#059669" : "#D97706"}
                    />
                  </View>
                  <View style={styles.fmWalletInfoCol}>
                    <View style={styles.fmWalletTitleRow}>
                      <Text style={styles.fmWalletTitle}>
                        Use {APP_NAME} Wallet
                      </Text>
                      <View style={styles.fmWalletBalPill}>
                        <Text style={styles.fmWalletBalPillText}>
                          ₹{liveWalletBalance.toFixed(2)}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.fmWalletSub}>
                      {useWalletBalance && walletApplied > 0
                        ? `₹${Number.isInteger(walletApplied) ? walletApplied : walletApplied.toFixed(2)} will be used from wallet`
                        : "Tap to pay or save using your wallet balance"}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.fmWalletCheckbox,
                      useWalletBalance && styles.fmWalletCheckboxActive,
                    ]}
                  >
                    {useWalletBalance && (
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    )}
                  </View>
                </TouchableOpacity>
              )}

              {/* Bill Details */}
              <View style={styles.billCard}>
                <Text style={styles.billTitle}>Bill Details</Text>

                <View style={styles.billRow}>
                  <Text style={styles.billLabel}>Item Total</Text>
                  <Text style={styles.billValue}>₹{subtotal}</Text>
                </View>

                {appliedCoupon && (
                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { color: "#065F46" }]}>
                      Coupon Discount ({appliedCoupon.code})
                    </Text>
                    <Text style={[styles.billValue, { color: "#065F46" }]}>
                      -₹{discount}
                    </Text>
                  </View>
                )}

                <View style={styles.billRow}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text style={styles.billLabel}>Delivery Fee</Text>
                    {isFreeDelivery && (
                      <Text style={styles.freeBadge}>FREE</Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.billValue,
                      isFreeDelivery && styles.freeValueText,
                    ]}
                  >
                    {isFreeDelivery ? "₹0" : `₹${deliveryCharge}`}
                  </Text>
                </View>

                {IS_FRUIT_MANDI && walletApplied > 0 && (
                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { color: "#059669" }]}>
                      Wallet Used
                    </Text>
                    <Text style={[styles.billValue, { color: "#059669" }]}>
                      -₹
                      {Number.isInteger(walletApplied)
                        ? walletApplied
                        : walletApplied.toFixed(2)}
                    </Text>
                  </View>
                )}

                <View style={styles.billDivider} />

                <View style={styles.totalRow}>
                  <Text style={styles.grandTotalLabel}>To Pay</Text>
                  <Text style={styles.grandTotalValue}>₹{grandTotal}</Text>
                </View>
              </View>

              {/* Trust Badge */}
              <View style={styles.safetyStrip}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={16}
                  color="#059669"
                />
                <Text style={styles.safetyText}>
                  100% Quality Assured • Hygienic & Safe Delivery
                </Text>
              </View>
            </ScrollView>

            {/* Sticky Bottom Checkout Bar (Hidden while keyboard is open to avoid pushing up over inputs) */}
            {!isKeyboardVisible && (
              <View
                style={[
                  styles.stickyFooter,
                  { paddingBottom: Math.max(insets.bottom, 12) + 6 },
                ]}
              >
                {/* Delivery Address / Location Bar */}
                <View style={styles.footerAddressRow}>
                  <TouchableOpacity
                    style={styles.footerAddressMain}
                    activeOpacity={0.75}
                    onPress={openAddressSheet}
                  >
                    <View style={styles.footerAddressHomeIconWrap}>
                      <Ionicons name="home" size={20} color="#D97706" />
                    </View>
                    <View style={styles.footerAddressTextCol}>
                      <Text style={styles.footerAddressTitle} numberOfLines={1}>
                        Delivering to{" "}
                        {activeAddress?.type
                          ? activeAddress.type.charAt(0).toUpperCase() +
                            activeAddress.type.slice(1)
                          : "Home"}
                        {" • "}
                        <Text style={{ color: "#065F46", fontWeight: "700" }}>
                          {selectedDeliveryType === "quick" && isQuickEligible
                            ? (slotSettings.quick_delivery_time_text || "⚡ 10-15 Mins")
                            : `📅 ${selectedTimeSlot || "Scheduled"}`}
                        </Text>
                      </Text>
                      <Text style={styles.footerAddressSub} numberOfLines={1}>
                        {activeAddress
                          ? formattedAddressText
                          : "Tap here to select or add delivery address"}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.footerAddressChangeBtn}
                    activeOpacity={0.7}
                    onPress={openAddressSheet}
                  >
                    <Text style={styles.footerAddressChangeText}>Change</Text>
                  </TouchableOpacity>
                </View>

                {/* Payment Selector & Place Order Row */}
                <View style={styles.footerPaymentOrderRow}>
                  {/* Left: Payment Method Info */}
                  <TouchableOpacity
                    style={styles.footerPayUsingSection}
                    activeOpacity={0.75}
                    onPress={openPaymentSheet}
                  >
                    <View style={styles.payBadgeIconBox}>
                      {IS_FRUIT_MANDI && walletApplied > 0 && grandTotal === 0 ? (
                        <Ionicons name="wallet-outline" size={18} color="#065F46" />
                      ) : selectedPaymentMethod === "cod" ? (
                        <MaterialCommunityIcons
                          name="cash-multiple"
                          size={18}
                          color="#065F46"
                        />
                      ) : (
                        <Ionicons name="card" size={17} color="#2563EB" />
                      )}
                    </View>
                    <View style={styles.payUsingTextCol}>
                      <View style={styles.payUsingHeaderRow}>
                        <Text style={styles.payUsingLabel}>PAY USING</Text>
                        <Ionicons
                          name="caret-up-sharp"
                          size={8}
                          color="#0F172A"
                        />
                      </View>
                      <Text
                        style={styles.paySelectedMethodName}
                        numberOfLines={1}
                      >
                        {IS_FRUIT_MANDI && walletApplied > 0
                          ? grandTotal === 0
                            ? `${APP_NAME} Wallet`
                            : "Wallet + COD"
                          : selectedPaymentMethod === "cod"
                          ? "Cash on Delivery"
                          : selectedPaymentMethod === "razorpay"
                            ? "Online Payment"
                            : currentPayment?.name || "Cash on Delivery"}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Right: Place Order Green Button */}
                  <TouchableOpacity
                    style={[
                      styles.placeOrderGreenBtn,
                      (isPlacingOrder || isOutOfDeliveryRange) && { opacity: 0.85 },
                      isOutOfDeliveryRange && { backgroundColor: "#64748B" },
                    ]}
                    activeOpacity={0.88}
                    onPress={handleProceedToPay}
                    disabled={isPlacingOrder || isOutOfDeliveryRange}
                  >
                    {isPlacingOrder ? (
                      <View style={styles.placeOrderLoadingContent}>
                        <ActivityIndicator size="small" color="#FFFFFF" />
                        <Text style={styles.placeOrderLoadingText}>
                          Placing...
                        </Text>
                      </View>
                    ) : isOutOfDeliveryRange ? (
                      <View style={{ alignItems: "center", justifyContent: "center" }}>
                        <Text style={[styles.placeOrderCtaText, { fontSize: 12.5 }]}>
                          Out of Range ({`>${scheduledDeliveryMaxKm}km`})
                        </Text>
                      </View>
                    ) : (
                      <>
                        <View style={styles.placeOrderAmountBlock}>
                          <Text style={styles.placeOrderAmountText}>
                            ₹{grandTotal}
                          </Text>
                          <Text style={styles.placeOrderTotalLabel}>TOTAL</Text>
                        </View>
                        <View style={styles.placeOrderCtaBlock}>
                          <Text style={styles.placeOrderCtaText}>
                            Place Order
                          </Text>
                          <Ionicons
                            name="caret-forward-sharp"
                            size={12}
                            color="#FFFFFF"
                            style={{ marginLeft: 5 }}
                          />
                        </View>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </>
        )}
      </Animated.View>

      {/* Payment Options Bottom Sheet */}
      {isPaymentSheetOpen && (
        <View style={styles.sheetOverlayRoot}>
          {/* Static Full Layout Shadow: Fades in, does NOT slide up! */}
          <Animated.View
            style={[styles.sheetFullBackdrop, { opacity: paymentBackdropAnim }]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closePaymentSheet}
            />
          </Animated.View>

          {/* Bottom Sheet Card: Only this slides up! */}
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                transform: [{ translateY: paymentSheetAnim }],
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={styles.sheetDragPill} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Payment Method</Text>
                <Text style={styles.sheetSubtitle}>
                  Total Bill Amount: ₹{grandTotal}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={closePaymentSheet}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            {/* Notice Banner */}
            <View style={styles.sheetNoticeBox}>
              <Ionicons
                name="information-circle-outline"
                size={18}
                color="#0284C7"
              />
              <Text style={styles.sheetNoticeText}>
                Online payment gateway (Razorpay) will be active soon! For
                now, Cash on Delivery is enabled.
              </Text>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              style={{ maxHeight: SCREEN_HEIGHT * 0.52 }}
            >
              {/* Section 1: Cash on Delivery */}
              <Text style={styles.sheetSectionTitle}>
                PAY ON DELIVERY (ACTIVE)
              </Text>
              {PAYMENT_OPTIONS.filter((p) => p.id === "cod").map((opt) => {
                const isSelected = selectedPaymentMethod === opt.id;
                return (
                  <TouchableOpacity
                    key={opt.id}
                    style={[
                      styles.paymentOptionCard,
                      isSelected && styles.paymentOptionCardSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => handleSelectPaymentOption(opt)}
                  >
                    <View
                      style={[
                        styles.paymentOptionIconBox,
                        { backgroundColor: opt.iconBg },
                      ]}
                    >
                      <MaterialCommunityIcons
                        name={opt.iconName as any}
                        size={22}
                        color={opt.iconColor}
                      />
                    </View>
                    <View style={{ flex: 1, paddingRight: 6 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                          flexWrap: "wrap",
                        }}
                      >
                        <Text style={styles.paymentOptionName}>{opt.name}</Text>
                        <View style={styles.optionActiveBadge}>
                          <Text style={styles.optionActiveBadgeText}>
                            {opt.badge}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.paymentOptionSub}>
                        {opt.subtitle}
                      </Text>
                    </View>
                    {isSelected ? (
                      <View style={styles.radioCircleActive}>
                        <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                      </View>
                    ) : (
                      <View style={styles.radioCircleInactive} />
                    )}
                  </TouchableOpacity>
                );
              })}

              {/* Section 2: Razorpay Gateway (Coming Soon) */}
              <Text style={[styles.sheetSectionTitle, { marginTop: 14 }]}>
                ONLINE GATEWAY (COMING SOON)
              </Text>
              {PAYMENT_OPTIONS.filter((p) => p.id === "razorpay").map((opt) => (
                <TouchableOpacity
                  key={opt.id}
                  style={[
                    styles.paymentOptionCard,
                    styles.paymentOptionCardDisabled,
                  ]}
                  activeOpacity={0.7}
                  onPress={() => handleSelectPaymentOption(opt)}
                >
                  <View
                    style={[
                      styles.paymentOptionIconBox,
                      { backgroundColor: opt.iconBg },
                    ]}
                  >
                    <MaterialCommunityIcons
                      name="shield-check"
                      size={22}
                      color={opt.iconColor}
                    />
                  </View>
                  <View style={{ flex: 1, paddingRight: 6 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                        flexWrap: "wrap",
                      }}
                    >
                      <Text
                        style={[styles.paymentOptionName, { color: "#334155" }]}
                      >
                        {opt.name}
                      </Text>
                      <View style={styles.optionSoonBadge}>
                        <Text style={styles.optionSoonBadgeText}>
                          {opt.badge}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.paymentOptionSub}>{opt.subtitle}</Text>
                  </View>
                  <View style={styles.radioCircleDisabled} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Confirm CTA */}
            <TouchableOpacity
              style={[
                styles.sheetConfirmBtn,
                !selectedPaymentMethod && { backgroundColor: "#94A3B8" },
              ]}
              activeOpacity={0.88}
              onPress={() => {
                if (!selectedPaymentMethod) {
                  if (Platform.OS === "web") {
                    window.alert(
                      "Please tap on a payment option to select it before confirming.",
                    );
                  } else {
                    Alert.alert(
                      "Payment Method Required",
                      "Please tap on a payment option to select it before confirming.",
                    );
                  }
                  return;
                }
                closePaymentSheet();
              }}
            >
              <Text style={styles.sheetConfirmBtnText}>
                {selectedPaymentMethod
                  ? "Confirm Payment Method"
                  : "Please Select Payment Method"}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}

      {/* Address Switcher Bottom Sheet */}
      {isAddressSheetOpen && (
        <View style={styles.sheetOverlayRoot}>
          {/* Static Full Layout Shadow: Fades in, does NOT slide up! */}
          <Animated.View
            style={[styles.sheetFullBackdrop, { opacity: addressBackdropAnim }]}
          >
            <TouchableOpacity
              style={StyleSheet.absoluteFill}
              activeOpacity={1}
              onPress={closeAddressSheet}
            />
          </Animated.View>

          {/* Bottom Sheet Card: Only this slides up! */}
          <Animated.View
            style={[
              styles.sheetContainer,
              {
                transform: [{ translateY: addressSheetAnim }],
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}
          >
            <View style={styles.sheetDragPill} />

            {/* Header */}
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Select Delivery Address</Text>
                <Text style={styles.sheetSubtitle}>
                  Choose delivery destination
                </Text>
              </View>
              <TouchableOpacity
                style={styles.sheetCloseBtn}
                onPress={closeAddressSheet}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={20} color="#475569" />
              </TouchableOpacity>
            </View>

            {isAddingNewAddress || !addresses || addresses.length === 0 ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                style={{ maxHeight: SCREEN_HEIGHT * 0.48 }}
                keyboardShouldPersistTaps="handled"
              >
                <View style={styles.quickAddCard}>
                  <Text style={styles.quickAddHeading}>
                    {addresses && addresses.length > 0
                      ? "Add Delivery Address"
                      : "📍 Enter Delivery Address"}
                  </Text>
                  <Text style={styles.quickAddSub}>
                    Address is required before you can place your order
                  </Text>

                  {/* Set Location on Map in Quick Add */}
                  <TouchableOpacity
                    style={styles.setMapQuickBtn}
                    activeOpacity={0.85}
                    onPress={() => {
                      closeAddressSheet();
                      router.push({
                        pathname: "/location-picker",
                        params: { mode: "new" },
                      });
                    }}
                  >
                    <View style={styles.setMapQuickIconCircle}>
                      <Ionicons
                        name="navigate-circle"
                        size={22}
                        color="#065F46"
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 6,
                        }}
                      >
                        <Text style={styles.setMapQuickTitle}>
                          Set Location on Map
                        </Text>
                        <View style={styles.mapActionPill}>
                          <Text style={styles.mapActionPillText}>Google Maps</Text>
                        </View>
                      </View>
                      <Text style={styles.setMapQuickSub}>
                        Pin accurate location & auto-fill address
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="#065F46" />
                  </TouchableOpacity>

                  {/* Type Selector */}
                  <View style={styles.quickTypeRow}>
                    {(["Home", "Work", "Other"] as const).map((t) => (
                      <TouchableOpacity
                        key={t}
                        style={[
                          styles.quickTypePill,
                          newAddrType === t && styles.quickTypePillActive,
                        ]}
                        onPress={() => setNewAddrType(t)}
                      >
                        <Text
                          style={[
                            styles.quickTypePillText,
                            newAddrType === t && styles.quickTypePillTextActive,
                          ]}
                        >
                          {t}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TextInput
                    style={styles.quickInput}
                    placeholder="Receiver Name (e.g. Pooja Sharma)"
                    placeholderTextColor="#94A3B8"
                    value={newAddrName}
                    onChangeText={setNewAddrName}
                  />
                  <TextInput
                    style={styles.quickInput}
                    placeholder="Receiver Mobile (e.g. 92627 09660)"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                    value={newAddrPhone}
                    onChangeText={setNewAddrPhone}
                  />
                  <TextInput
                    style={styles.quickInput}
                    placeholder="Flat / House / Building No.*"
                    placeholderTextColor="#94A3B8"
                    value={newAddrFlat}
                    onChangeText={setNewAddrFlat}
                  />
                  <TextInput
                    style={styles.quickInput}
                    placeholder="Street / Society / Area / Landmark*"
                    placeholderTextColor="#94A3B8"
                    value={newAddrStreet}
                    onChangeText={setNewAddrStreet}
                  />
                  {/* City ke bagal me State */}
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TextInput
                      style={[styles.quickInput, { flex: 1 }]}
                      placeholder="City*"
                      placeholderTextColor="#94A3B8"
                      value={newAddrCity}
                      onChangeText={setNewAddrCity}
                    />
                    <TextInput
                      style={[styles.quickInput, { flex: 1 }]}
                      placeholder="State*"
                      placeholderTextColor="#94A3B8"
                      value={newAddrState}
                      onChangeText={setNewAddrState}
                    />
                  </View>

                  {/* Uske baad Pincode (Compact Width) */}
                  <TextInput
                    style={[styles.quickInput, { width: 140 }]}
                    placeholder="6-digit Pincode*"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    maxLength={6}
                    value={newAddrPincode}
                    onChangeText={setNewAddrPincode}
                  />

                  <TouchableOpacity
                    style={styles.saveAddrBtn}
                    activeOpacity={0.88}
                    onPress={() => {
                      if (
                        !newAddrFlat.trim() ||
                        !newAddrStreet.trim() ||
                        !newAddrCity.trim() ||
                        !newAddrState.trim() ||
                        !newAddrPincode.trim()
                      ) {
                        Alert.alert(
                          "Required Information",
                          "Please fill in all address fields.",
                        );
                        return;
                      }
                      addAddress({
                        type: newAddrType,
                        receiverName:
                          newAddrName.trim() || user?.name || "Customer",
                        receiverPhone:
                          newAddrPhone.trim() || userPhoneFormatted || "",
                        flatNo: newAddrFlat.trim(),
                        street: newAddrStreet.trim(),
                        area: newAddrStreet.trim(),
                        city: newAddrCity.trim(),
                        state: newAddrState.trim(),
                        pincode: newAddrPincode.trim(),
                        isDefault: true,
                      });
                      setIsAddingNewAddress(false);
                      closeAddressSheet();
                    }}
                  >
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#FFFFFF"
                    />
                    <Text style={styles.saveAddrBtnText}>
                      Save & Deliver Here
                    </Text>
                  </TouchableOpacity>

                  {addresses && addresses.length > 0 && (
                    <TouchableOpacity
                      style={styles.cancelAddBtn}
                      onPress={() => setIsAddingNewAddress(false)}
                    >
                      <Text style={styles.cancelAddBtnText}>
                        Cancel and pick existing
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </ScrollView>
            ) : (
              <>
                {/* Set Location on Map Action Card */}
                <TouchableOpacity
                  style={styles.setMapActionCard}
                  activeOpacity={0.85}
                  onPress={() => {
                    closeAddressSheet();
                    router.push({
                      pathname: "/location-picker",
                      params: { mode: "new" },
                    });
                  }}
                >
                  <View style={styles.setMapIconBox}>
                    <Ionicons
                      name="navigate-circle"
                      size={24}
                      color="#065F46"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 6,
                      }}
                    >
                      <Text style={styles.setMapActionTitle}>
                        Set Location on Map
                      </Text>
                      <View style={styles.mapActionPill}>
                        <Text style={styles.mapActionPillText}>Google Maps</Text>
                      </View>
                    </View>
                    <Text style={styles.setMapActionSubtitle}>
                      Pin accurate location & add new address
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color="#065F46" />
                </TouchableOpacity>

                <View style={styles.sheetDividerRow}>
                  <View style={styles.sheetDividerLine} />
                  <Text style={styles.sheetDividerText}>
                    OR SELECT SAVED ADDRESS
                  </Text>
                  <View style={styles.sheetDividerLine} />
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  style={{ maxHeight: SCREEN_HEIGHT * 0.38 }}
                >
                  {addresses.map((addr) => {
                    const isSel =
                      (defaultAddress && defaultAddress.id === addr.id) ||
                      addr.isDefault;
                    const addrReceiverName =
                      addr.receiverName &&
                      addr.receiverName !== "Valued Customer" &&
                      addr.receiverName !== "DBI Customer"
                        ? addr.receiverName
                        : user?.name || addr.receiverName || "Customer";
                    const addrReceiverPhone =
                      addr.receiverPhone &&
                      addr.receiverPhone !== "+91 92627 09660"
                        ? addr.receiverPhone
                        : userPhoneFormatted || addr.receiverPhone || "";

                    return (
                      <TouchableOpacity
                        key={addr.id}
                        style={[
                          styles.addressItemCard,
                          isSel && styles.addressItemCardSelected,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                          setDefaultAddress(addr.id);
                          closeAddressSheet();
                        }}
                      >
                        <View
                          style={[
                            styles.addressIconBox,
                            isSel && { backgroundColor: "#DCFCE7" },
                          ]}
                        >
                          <Ionicons
                            name={
                              addr.isLiveLocation
                                ? "navigate"
                                : addr.type === "Home"
                                  ? "home-outline"
                                  : addr.type === "Work"
                                    ? "briefcase-outline"
                                    : "location-outline"
                            }
                            size={18}
                            color={isSel ? "#059669" : "#64748B"}
                          />
                        </View>
                        <View style={{ flex: 1, paddingRight: 6 }}>
                          <View
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 6,
                              marginBottom: 2,
                            }}
                          >
                            <Text style={styles.addressTypeBadge}>
                              {addr.type}
                            </Text>
                            {addr.isLiveLocation && (
                              <View style={styles.liveGpsSmallBadge}>
                                <Ionicons
                                  name="location"
                                  size={9}
                                  color="#059669"
                                />
                                <Text style={styles.liveGpsSmallBadgeText}>
                                  MAP PIN
                                </Text>
                              </View>
                            )}
                            {isSel && (
                              <View style={styles.defaultPill}>
                                <Text style={styles.defaultPillText}>
                                  SELECTED
                                </Text>
                              </View>
                            )}
                          </View>
                          <Text style={styles.addressNameText}>
                            {addrReceiverName} • {addrReceiverPhone}
                          </Text>
                          <Text style={styles.addressFullText}>
                            {addr.flatNo},{" "}
                            {addr.street ? addr.street + ", " : ""}
                            {addr.area || addr.city}
                            {addr.pincode ? " - " + addr.pincode : ""}
                          </Text>
                        </View>
                        <View
                          style={
                            isSel
                              ? styles.radioCircleActive
                              : styles.radioCircleDisabled
                          }
                        >
                          {isSel && (
                            <Ionicons
                              name="checkmark"
                              size={14}
                              color="#FFFFFF"
                            />
                          )}
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.sheetActionRow}>
                  <TouchableOpacity
                    style={styles.sheetSecondaryActionBtn}
                    activeOpacity={0.85}
                    onPress={() => setIsAddingNewAddress(true)}
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={17}
                      color="#059669"
                    />
                    <Text style={styles.sheetSecondaryActionBtnText}>
                      + Add New
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.sheetPrimaryActionBtn}
                    activeOpacity={0.85}
                    onPress={() => {
                      closeAddressSheet();
                      router.push({
                        pathname: "/location-picker",
                        params: { mode: "new" },
                      });
                    }}
                  >
                    <Ionicons name="map-outline" size={17} color="#059669" />
                    <Text style={styles.sheetPrimaryActionBtnText}>
                      Set on Map
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </Animated.View>
        </View>
      )}

      {/* ─── ORDER SUCCESS BOTTOM SHEET ─────────────────────────────── */}
      {isSuccessSheetOpen && (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {/* Blurred backdrop */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: "#000",
                opacity: successBackdropAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.55],
                }),
              },
            ]}
          />

          {/* Sheet card */}
          <Animated.View
            style={[
              styles.successSheetCard,
              {
                transform: [{ translateY: successSheetAnim }],
                paddingBottom: Math.max(insets.bottom, 20) + 8,
              },
            ]}
          >
            {/* Drag pill */}
            <View style={styles.successDragPill} />

            {/* Animated checkmark circle */}
            <Animated.View
              style={[
                styles.successCheckCircle,
                { transform: [{ scale: checkmarkScale }] },
              ]}
            >
              <Ionicons name="checkmark" size={44} color="#FFFFFF" />
            </Animated.View>

            {/* Heading */}
            <Text style={styles.successHeading}>Order Placed! 🎉</Text>
            <Text style={styles.successSubheading}>
              Thank you for shopping with {APP_NAME}
            </Text>

            {/* Divider */}
            <View style={styles.successDivider} />

            {/* Order detail rows */}
            <View style={styles.successDetailsBox}>
              <View style={styles.successRow}>
                <View style={styles.successRowLeft}>
                  <Ionicons name="receipt-outline" size={16} color="#065F46" />
                  <Text style={styles.successRowLabel}>Order ID</Text>
                </View>
                <Text style={styles.successRowValue}>
                  #{String(successOrderData?.orderNumber || '').replace(/^dbi-?/i, '')}
                </Text>
              </View>

              <View style={styles.successRow}>
                <View style={styles.successRowLeft}>
                  <Ionicons name="wallet-outline" size={16} color="#065F46" />
                  <Text style={styles.successRowLabel}>Payment</Text>
                </View>
                <Text style={styles.successRowValue}>
                  {successOrderData?.paymentName}
                </Text>
              </View>

              {IS_FRUIT_MANDI &&
                successOrderData?.walletUsed !== undefined &&
                successOrderData.walletUsed > 0 && (
                  <View style={styles.successRow}>
                    <View style={styles.successRowLeft}>
                      <Ionicons name="wallet" size={16} color="#059669" />
                      <Text style={styles.successRowLabel}>Wallet Paid</Text>
                    </View>
                    <Text
                      style={[
                        styles.successRowValue,
                        { color: "#059669", fontWeight: "800" },
                      ]}
                    >
                      ₹
                      {Number.isInteger(successOrderData.walletUsed)
                        ? successOrderData.walletUsed
                        : successOrderData.walletUsed.toFixed(2)}
                    </Text>
                  </View>
                )}

              <View style={styles.successRow}>
                <View style={styles.successRowLeft}>
                  <Ionicons name="cash-outline" size={16} color="#065F46" />
                  <Text style={styles.successRowLabel}>
                    {IS_FRUIT_MANDI &&
                    successOrderData?.walletUsed &&
                    successOrderData.grandTotal === 0
                      ? "Remaining Payable"
                      : "Total Paid"}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.successRowValue,
                    { color: "#065F46", fontWeight: "900" },
                  ]}
                >
                  ₹{successOrderData?.grandTotal}
                </Text>
              </View>

              <View style={styles.successRow}>
                <View style={styles.successRowLeft}>
                  <Ionicons name="time-outline" size={16} color="#065F46" />
                  <Text style={styles.successRowLabel}>Delivery Slot</Text>
                </View>
                <Text
                  style={[
                    styles.successRowValue,
                    { maxWidth: "58%", textAlign: "right", color: "#065F46", fontWeight: "700" },
                  ]}
                  numberOfLines={2}
                >
                  {successOrderData?.deliverySlotText || "Standard Delivery"}
                </Text>
              </View>

              <View style={[styles.successRow, { borderBottomWidth: 0 }]}>
                <View style={styles.successRowLeft}>
                  <Ionicons name="location-outline" size={16} color="#065F46" />
                  <Text style={styles.successRowLabel}>Deliver To</Text>
                </View>
                <Text
                  style={[
                    styles.successRowValue,
                    { maxWidth: "58%", textAlign: "right" },
                  ]}
                  numberOfLines={2}
                >
                  {successOrderData?.address}
                </Text>
              </View>
            </View>

            {/* ETA badge */}
            <View style={styles.successEtaBadge}>
              <MaterialCommunityIcons
                name="truck-fast-outline"
                size={16}
                color="#065F46"
              />
              <Text style={styles.successEtaText}>
                {successOrderData?.deliverySlotText ? `${successOrderData.deliverySlotText} 🚀` : "Order Confirmed • Delivering soon 🚀"}
              </Text>
            </View>

            {/* Action Buttons */}
            <View style={styles.successBtnRow}>
              <TouchableOpacity
                style={styles.successBtnOutline}
                activeOpacity={0.8}
                delayPressIn={0}
                onPress={handleViewOrdersAfterOrder}
              >
                <Ionicons name="receipt-outline" size={16} color="#065F46" />
                <Text style={styles.successBtnOutlineText}>
                  My Orders
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.successBtnFilled}
                activeOpacity={0.85}
                delayPressIn={0}
                onPress={handleTrackOrderAfterOrder}
              >
                <Ionicons name="navigate-circle" size={17} color="#FFFFFF" />
                <Text style={styles.successBtnFilledText}>Track Order 🚀</Text>
              </TouchableOpacity>
            </View>

            {/* Secondary Action: Continue Shopping */}
            <TouchableOpacity
              style={styles.successContinueShopLink}
              activeOpacity={0.7}
              onPress={handleContinueShoppingAfterOrder}
            >
              <Text style={styles.successContinueShopText}>Continue Shopping →</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    backgroundColor: "transparent",
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "#000000",
  },
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
  },
  headerSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 1,
    fontWeight: "600",
  },
  clearBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: "#FEF2F2",
  },
  clearBtnText: {
    color: "#EF4444",
    fontSize: 12,
    fontWeight: "700",
  },
  scrollBody: {
    padding: 16,
  },
  shippingCard: {
    backgroundColor: "#F0FDF4",
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    marginBottom: 16,
  },
  shippingTextRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 8,
  },
  shippingText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#065F46",
    flex: 1,
  },
  progressBarBg: {
    height: 6,
    backgroundColor: "#DCFCE7",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#16A34A",
    borderRadius: 3,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  customBoxCartCard: {
    backgroundColor: "#FFFFFF",
    padding: 14,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: "#A7F3D0",
    shadowColor: "#065F46",
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  boxTagRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  boxHeaderBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  boxHeaderBadgeText: {
    color: "#065F46",
    fontSize: 10.5,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  boxWeightText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "700",
  },
  boxMainInfoRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  boxThumbImg: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
  },
  boxInfoCol: {
    flex: 1,
    marginLeft: 12,
  },
  boxNameTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  boxPriceText: {
    fontSize: 15,
    fontWeight: "900",
    color: "#065F46",
    marginTop: 3,
  },
  packedFruitsNestedBox: {
    marginTop: 12,
    backgroundColor: "#F8FAFC",
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  nestedBoxHeading: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#334155",
    marginBottom: 8,
  },
  nestedPillsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  nestedFruitPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  nestedFruitPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#1E293B",
  },
  cartCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    padding: 12,
    borderRadius: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  cartCardClickable: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  boxClickableArea: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  itemImage: {
    width: 58,
    height: 58,
    borderRadius: 12,
    backgroundColor: "#F1F5F9",
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  itemWeight: {
    fontSize: 11.5,
    color: "#64748B",
    fontWeight: "600",
    marginTop: 2,
  },
  priceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
  },
  itemPrice: {
    fontSize: 15,
    fontWeight: "900",
    color: "#0F172A",
  },
  itemStrikePrice: {
    fontSize: 12,
    color: "#94A3B8",
    textDecorationLine: "line-through",
  },
  cartActionGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cartWishlistBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },
  counterContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#065F46",
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 4,
    gap: 6,
  },
  counterBtn: {
    padding: 2,
  },
  counterText: {
    color: "#FFFFFF",
    fontSize: 12.5,
    fontWeight: "800",
    minWidth: 16,
    textAlign: "center",
  },
  couponInputRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  couponInput: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    fontSize: 13.5,
    color: "#0F172A",
    fontWeight: "700",
  },
  applyBtn: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#ECFDF5",
    borderTopRightRadius: 11,
    borderBottomRightRadius: 11,
  },
  applyBtnText: {
    color: "#065F46",
    fontWeight: "900",
    fontSize: 13,
  },
  appliedCouponBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#065F46",
  },
  appliedCouponLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flex: 1,
  },
  appliedCouponText: {
    color: "#065F46",
    fontWeight: "800",
    fontSize: 13,
  },
  removeCouponText: {
    color: "#EF4444",
    fontWeight: "800",
    fontSize: 12,
  },

  billCard: {
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginTop: 4,
  },
  billTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 12,
  },
  billRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 9,
  },
  billLabel: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  fmWalletCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFBEB",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#FDE68A",
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 12,
    gap: 12,
  },
  fmWalletCardActive: {
    backgroundColor: "#ECFDF5",
    borderColor: "#10B981",
  },
  fmWalletIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#FEF3C7",
    alignItems: "center",
    justifyContent: "center",
  },
  fmWalletIconBoxActive: {
    backgroundColor: "#D1FAE5",
  },
  fmWalletInfoCol: {
    flex: 1,
  },
  fmWalletTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexWrap: "wrap",
  },
  fmWalletTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  fmWalletBalPill: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  fmWalletBalPillText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#065F46",
  },
  fmWalletSub: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 2,
    fontWeight: "500",
  },
  fmWalletCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  fmWalletCheckboxActive: {
    backgroundColor: "#059669",
    borderColor: "#059669",
  },
  billValue: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  freeBadge: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
    fontSize: 9.5,
    fontWeight: "800",
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  freeValueText: {
    color: "#16A34A",
  },
  billDivider: {
    height: 1,
    backgroundColor: "#E2E8F0",
    marginVertical: 10,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  grandTotalLabel: {
    fontSize: 15,
    fontWeight: "900",
    color: "#0F172A",
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F172A",
  },
  storeInvoiceNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F0FDF4",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: "#DCFCE7",
  },
  storeInvoiceText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#065F46",
    flex: 1,
  },
  safetyStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 14,
  },
  safetyText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "600",
    textAlign: "center",
  },
  stickyFooter: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#F1F5F9",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 10,
  },
  footerAddressRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  footerAddressMain: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    paddingRight: 10,
    gap: 10,
  },
  footerAddressHomeIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: "#FEF9C3",
    borderWidth: 1,
    borderColor: "#FEF08A",
    alignItems: "center",
    justifyContent: "center",
  },
  footerAddressTextCol: {
    flex: 1,
    justifyContent: "center",
  },
  footerAddressTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
  },
  footerAddressSub: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "400",
    marginTop: 1.5,
  },
  footerAddressChangeBtn: {
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  footerAddressChangeText: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#065F46",
  },
  footerPaymentOrderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 12,
  },
  footerPayUsingSection: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 8,
  },
  payBadgeIconBox: {
    width: 34,
    height: 30,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    alignItems: "center",
    justifyContent: "center",
  },
  payUsingTextCol: {
    flex: 1,
    justifyContent: "center",
  },
  payUsingHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  payUsingLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#475569",
    letterSpacing: 0.5,
  },
  paySelectedMethodName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginTop: 1,
  },
  placeOrderGreenBtn: {
    backgroundColor: "#065F46",
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
    minWidth: 195,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#065F46",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 5,
    elevation: 3,
  },
  placeOrderAmountBlock: {
    justifyContent: "center",
    marginRight: 14,
  },
  placeOrderAmountText: {
    fontSize: 17,
    fontWeight: "900",
    color: "#FFFFFF",
    lineHeight: 20,
  },
  placeOrderTotalLabel: {
    fontSize: 9,
    fontWeight: "800",
    color: "rgba(255, 255, 255, 0.85)",
    letterSpacing: 0.6,
  },
  placeOrderCtaBlock: {
    flexDirection: "row",
    alignItems: "center",
  },
  placeOrderCtaText: {
    fontSize: 15.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  placeOrderLoadingContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
    gap: 8,
  },
  placeOrderLoadingText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  /* In-Scroll Meta Section */
  checkoutMetaSection: {
    marginHorizontal: 16,
    marginBottom: 14,
    gap: 8,
  },
  checkoutMetaCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 3,
    elevation: 1,
  },
  checkoutMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  addressMetaIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#CCFBF1",
    alignItems: "center",
    justifyContent: "center",
  },
  checkoutMetaHeading: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0F172A",
  },
  checkoutMetaSub: {
    fontSize: 11.5,
    color: "#64748B",
    lineHeight: 16,
  },
  etaPill: {
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: "#A7F3D0",
  },
  etaPillText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#059669",
  },
  activeMethodPill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: "#86EFAC",
  },
  activeMethodPillText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#059669",
  },
  metaChangeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingVertical: 4,
    paddingHorizontal: 8,
    backgroundColor: "#F0FDF4",
    borderRadius: 8,
    borderWidth: 0.5,
    borderColor: "#BBF7D0",
  },
  metaChangeBtnText: {
    fontSize: 11,
    fontWeight: "800",
    color: "#059669",
  },
  /* Bottom Sheet Overlay & Shadow Styles */
  sheetOverlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 9999,
    elevation: 999,
    justifyContent: "flex-end",
    backgroundColor: "transparent",
    ...Platform.select({
      web: {
        position: "fixed" as any,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      },
    }),
  },
  sheetFullBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    ...Platform.select({
      web: {
        position: "fixed" as any,
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
      },
    }),
  },
  sheetContainer: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 20,
  },
  sheetDragPill: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#CBD5E1",
    alignSelf: "center",
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: "#0F172A",
  },
  sheetSubtitle: {
    fontSize: 12,
    color: "#64748B",
    marginTop: 2,
  },
  sheetCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetNoticeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#F0F9FF",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#BAE6FD",
  },
  sheetNoticeText: {
    flex: 1,
    fontSize: 11.5,
    color: "#0369A1",
    lineHeight: 16,
  },
  sheetSectionTitle: {
    fontSize: 11,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  paymentOptionCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  paymentOptionCardSelected: {
    borderColor: "#059669",
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
  },
  paymentOptionCardDisabled: {
    opacity: 0.65,
    backgroundColor: "#F8FAFC",
    borderColor: "#E2E8F0",
  },
  paymentOptionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  paymentOptionName: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  paymentOptionSub: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
  },
  optionActiveBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  optionActiveBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#059669",
  },
  optionSoonBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  optionSoonBadgeText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#B45309",
  },
  radioCircleActive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
  },
  radioCircleInactive: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: "#94A3B8",
    backgroundColor: "#FFFFFF",
  },
  radioCircleDisabled: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#CBD5E1",
    backgroundColor: "#F1F5F9",
  },
  sheetConfirmBtn: {
    backgroundColor: "#065F46",
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 12,
    shadowColor: "#065F46",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 3,
  },
  sheetConfirmBtnText: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "800",
  },
  /* Address Selector Modal */
  addressItemCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  addressItemCardSelected: {
    borderColor: "#059669",
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
  },
  addressIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
  },
  addressTypeBadge: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0F172A",
  },
  defaultPill: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  defaultPillText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#059669",
  },
  addressNameText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#475569",
    marginTop: 2,
  },
  addressFullText: {
    fontSize: 11,
    color: "#64748B",
    marginTop: 2,
    lineHeight: 15,
  },
  setMapActionCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    borderWidth: 1.5,
    borderColor: "#A7F3D0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
    gap: 12,
  },
  setMapIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  setMapActionTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: "#065F46",
  },
  setMapActionSubtitle: {
    fontSize: 11.5,
    color: "#047857",
    marginTop: 2,
    fontWeight: "500",
  },
  mapActionPill: {
    backgroundColor: "#065F46",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  mapActionPillText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
  setMapQuickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#F0FDF4",
    borderWidth: 1.2,
    borderColor: "#A7F3D0",
    borderRadius: 12,
    padding: 10,
    marginBottom: 12,
  },
  setMapQuickIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  setMapQuickTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#065F46",
  },
  setMapQuickSub: {
    fontSize: 11,
    color: "#047857",
    marginTop: 1,
    fontWeight: "500",
  },
  liveGpsSmallBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
    borderWidth: 0.5,
    borderColor: "#86EFAC",
  },
  liveGpsSmallBadgeText: {
    fontSize: 8.5,
    fontWeight: "800",
    color: "#059669",
  },
  sheetDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginVertical: 10,
  },
  sheetDividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  sheetDividerText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#94A3B8",
    letterSpacing: 0.5,
  },
  sheetActionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  sheetSecondaryActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 12,
    paddingVertical: 11,
  },
  sheetSecondaryActionBtnText: {
    color: "#334155",
    fontSize: 12.5,
    fontWeight: "700",
  },
  sheetPrimaryActionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#F0FDF4",
    borderWidth: 1,
    borderColor: "#86EFAC",
    borderRadius: 12,
    paddingVertical: 11,
  },
  sheetPrimaryActionBtnText: {
    color: "#059669",
    fontSize: 12.5,
    fontWeight: "800",
  },
  quickAddCard: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 10,
  },
  quickAddHeading: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 2,
  },
  quickAddSub: {
    fontSize: 12,
    color: "#64748B",
    marginBottom: 12,
  },
  quickTypeRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  quickTypePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
  },
  quickTypePillActive: {
    backgroundColor: "#065F46",
    borderColor: "#065F46",
  },
  quickTypePillText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  quickTypePillTextActive: {
    color: "#FFFFFF",
  },
  quickInput: {
    height: 42,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 10,
    paddingHorizontal: 10,
    fontSize: 13,
    color: "#0F172A",
    marginBottom: 8,
  },
  saveAddrBtn: {
    backgroundColor: "#065F46",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    marginTop: 6,
    gap: 6,
  },
  saveAddrBtnText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  cancelAddBtn: {
    alignItems: "center",
    paddingVertical: 8,
    marginTop: 4,
  },
  cancelAddBtnText: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "600",
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  emptyIconBox: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#F1F5F9",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: "#0F172A",
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13.5,
    color: "#64748B",
    fontWeight: "500",
    textAlign: "center",
    lineHeight: 19,
    marginBottom: 22,
  },
  shopNowBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#065F46",
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  shopNowText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },

  // ─── ORDER SUCCESS BOTTOM SHEET STYLES ───────────────────────────
  successSheetCard: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 20,
    alignItems: "center",
  },
  successDragPill: {
    width: 40,
    height: 4,
    backgroundColor: "#E2E8F0",
    borderRadius: 2,
    marginBottom: 22,
  },
  successCheckCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "#059669",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#059669",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
  successHeading: {
    fontSize: 22,
    fontWeight: "900",
    color: "#0F172A",
    letterSpacing: -0.4,
    marginBottom: 4,
  },
  successSubheading: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "500",
    marginBottom: 18,
  },
  successDivider: {
    width: "100%",
    height: 1,
    backgroundColor: "#F1F5F9",
    marginBottom: 14,
  },
  successDetailsBox: {
    width: "100%",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  successRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  successRowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  successRowLabel: {
    fontSize: 13,
    color: "#64748B",
    fontWeight: "600",
  },
  successRowValue: {
    fontSize: 13,
    color: "#0F172A",
    fontWeight: "700",
    maxWidth: "55%",
    textAlign: "right",
  },
  successEtaBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#DCFCE7",
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 20,
    width: "100%",
  },
  successEtaText: {
    fontSize: 13,
    color: "#065F46",
    fontWeight: "700",
  },
  successBtnRow: {
    flexDirection: "row",
    gap: 10,
    width: "100%",
  },
  successBtnOutline: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#065F46",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  successBtnOutlineText: {
    color: "#065F46",
    fontSize: 13.5,
    fontWeight: "800",
  },
  successBtnFilled: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#065F46",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
    shadowColor: "#065F46",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  successBtnFilledText: {
    color: "#FFFFFF",
    fontSize: 13.5,
    fontWeight: "800",
  },
  successContinueShopLink: {
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 6,
  },
  successContinueShopText: {
    color: "#065F46",
    fontSize: 13,
    fontWeight: "700",
  },

  /* Delivery Slot & Schedule Card Styles */
  deliverySlotCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    shadowColor: "#0F172A",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  deliverySlotHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
    gap: 8,
  },
  deliverySlotHeaderLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  deliverySlotIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  deliverySlotCardTitle: {
    fontSize: 14.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  deliverySlotDistanceSub: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 2,
  },
  distancePillBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  distancePillGreen: {
    backgroundColor: "#DCFCE7",
  },
  distancePillAmber: {
    backgroundColor: "#FEF3C7",
  },
  distancePillRed: {
    backgroundColor: "#FEE2E2",
  },
  distancePillText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  outOfRangeBanner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    backgroundColor: "#FEF2F2",
    borderWidth: 1,
    borderColor: "#FCA5A5",
    borderRadius: 12,
    padding: 12,
  },
  outOfRangeTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#991B1B",
  },
  outOfRangeSub: {
    fontSize: 12,
    color: "#7F1D1D",
    marginTop: 3,
    lineHeight: 16,
  },
  deliveryOptionsContainer: {
    gap: 10,
  },
  deliveryOptionBox: {
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    padding: 12,
    backgroundColor: "#FAFAFA",
  },
  deliveryOptionBoxActive: {
    borderColor: "#065F46",
    backgroundColor: "#F0FDF4",
  },
  deliveryOptionBoxDisabled: {
    borderColor: "#E2E8F0",
    backgroundColor: "#F1F5F9",
    opacity: 0.65,
  },
  deliveryOptionRadioRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  deliveryRadioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: "#94A3B8",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  deliveryRadioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: "#065F46",
  },
  deliveryOptionContent: {
    flex: 1,
  },
  deliveryOptionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  quickIconBadge: {
    backgroundColor: "#F59E0B",
    borderRadius: 6,
    padding: 2,
  },
  scheduleIconBadge: {
    backgroundColor: "#D1FAE5",
    borderRadius: 6,
    padding: 2,
  },
  deliveryOptionTitle: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#0F172A",
  },
  disabledText: {
    color: "#64748B",
  },
  timeTagBadge: {
    backgroundColor: "#065F46",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  timeTagText: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#FFFFFF",
  },
  disabledWarningBadge: {
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  disabledWarningText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#DC2626",
  },
  recommendedBadge: {
    backgroundColor: "#FEF3C7",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  recommendedBadgeText: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#D97706",
  },
  deliveryOptionDesc: {
    fontSize: 11.5,
    color: "#64748B",
    marginTop: 3,
    lineHeight: 16,
  },
  slotPickerContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#E2E8F0",
  },
  slotPickerSectionLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#475569",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  dateChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  dateChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#CBD5E1",
    backgroundColor: "#FFFFFF",
  },
  dateChipActive: {
    borderColor: "#065F46",
    backgroundColor: "#065F46",
  },
  dateChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#334155",
  },
  dateChipTextActive: {
    color: "#FFFFFF",
  },
  timeSlotGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  timeSlotChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#FFFFFF",
  },
  timeSlotChipActive: {
    borderColor: "#065F46",
    backgroundColor: "#ECFDF5",
  },
  timeSlotText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#334155",
  },
  timeSlotTextActive: {
    color: "#065F46",
    fontWeight: "800",
  },
});
