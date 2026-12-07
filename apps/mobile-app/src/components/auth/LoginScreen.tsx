import React, { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  Animated,
  Easing,
  Dimensions,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  ScrollView,
  ActivityIndicator,
  Alert,
  Keyboard,
  BackHandler,
  Modal,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { APP_NAME, IS_FRUIT_MANDI } from "@/constants/branding";
import { useAuth } from "@/context/AuthContext";
import {
  loginUserApi,
  signupUserApi,
  resetPasswordApi,
  checkUserExistsApi,
  sendOtpApi,
  verifyOtpApi,
} from "@/services/api";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

// Solo delivery partner cutout with plain green uniform (no logos/brand name)
const SOLO_DELIVERY_BOY = require("../../../assets/images/delivery_boy_cutout.png");

interface DoodleItemConfig {
  name: React.ComponentProps<typeof MaterialCommunityIcons>["name"];
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  size: number;
  rotate: string;
  opacity: number;
}

// Subtle, aesthetic Quick-Commerce & Fresh Grocery doodle constellation
const DOODLE_ITEMS: DoodleItemConfig[] = [
  // Left side cluster (Fruits, Veggies & Fast Delivery)
  {
    name: "food-apple-outline",
    top: "10%",
    left: "8%",
    size: 24,
    rotate: "-18deg",
    opacity: 0.16,
  },
  {
    name: "leaf",
    top: "24%",
    left: "5%",
    size: 18,
    rotate: "32deg",
    opacity: 0.14,
  },
  {
    name: "timer-outline",
    top: "16%",
    left: "24%",
    size: 20,
    rotate: "-10deg",
    opacity: 0.15,
  },
  {
    name: "star-four-points-outline",
    top: "34%",
    left: "16%",
    size: 16,
    rotate: "15deg",
    opacity: 0.16,
  },
  {
    name: "moped-outline",
    top: "50%",
    left: "7%",
    size: 26,
    rotate: "-12deg",
    opacity: 0.14,
  },
  {
    name: "bread-slice-outline",
    top: "68%",
    left: "12%",
    size: 20,
    rotate: "22deg",
    opacity: 0.15,
  },

  // Center top subtle sparkles
  {
    name: "star-four-points",
    top: "6%",
    left: "48%",
    size: 15,
    rotate: "0deg",
    opacity: 0.18,
  },
  {
    name: "lightning-bolt-outline",
    top: "10%",
    right: "36%",
    size: 18,
    rotate: "15deg",
    opacity: 0.15,
  },

  // Right side cluster (Bags, Carrots, Baskets & Daily Essentials)
  {
    name: "shopping-outline",
    top: "10%",
    right: "9%",
    size: 24,
    rotate: "16deg",
    opacity: 0.16,
  },
  {
    name: "carrot",
    top: "24%",
    right: "6%",
    size: 22,
    rotate: "-28deg",
    opacity: 0.15,
  },
  {
    name: "basket-outline",
    top: "16%",
    right: "24%",
    size: 20,
    rotate: "12deg",
    opacity: 0.14,
  },
  {
    name: "star-four-points-outline",
    top: "36%",
    right: "16%",
    size: 16,
    rotate: "-20deg",
    opacity: 0.16,
  },
  {
    name: "bottle-tonic-outline",
    top: "52%",
    right: "8%",
    size: 22,
    rotate: "14deg",
    opacity: 0.14,
  },
  {
    name: "cart-outline",
    top: "68%",
    right: "12%",
    size: 22,
    rotate: "-15deg",
    opacity: 0.15,
  },
];

type AuthMode = "welcome" | "login" | "signup" | "otp" | "forgot";

interface LoginScreenProps {
  onSuccess?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { login } = useAuth();

  const [mode, setMode] = useState<AuthMode>("welcome");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [enteredReferralCode, setEnteredReferralCode] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password flow states: Step 1 (Email) -> Step 2 (OTP) -> Step 3 (Set Password)
  const [forgotStep, setForgotStep] = useState<"email" | "otp" | "reset">(
    "email",
  );
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmNewPassword, setShowConfirmNewPassword] = useState(false);

  const [otpCode, setOtpCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Track registered email discovered during sendOtp (for display in OTP step)
  const [otpSentToEmail, setOtpSentToEmail] = useState("");

  // Custom Alert Modal State
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [successAlertConfig, setSuccessAlertConfig] = useState<{
    title: string;
    message: string;
    onConfirm?: () => void;
  }>({
    title: "Password Reset Successful!",
    message: `Welcome back to ${APP_NAME}.`,
  });

  const scrollViewRef = useRef<ScrollView>(null);

  const scrollToTop = () => {
    Keyboard.dismiss();
    try {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    } catch {}
    setTimeout(() => {
      try {
        scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      } catch {}
    }, 80);
  };

  const showError = (msg: string) => {
    setErrorMessage(msg);
    scrollToTop();
  };

  // Auto-scroll to top so user clearly sees any error message
  useEffect(() => {
    if (errorMessage) {
      scrollToTop();
    }
  }, [errorMessage]);

  // ─── KEYBOARD VISIBILITY (FOR SCROLLVIEW PADDING) ───────────────
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // ─── HARDWARE / NAVIGATION BAR BACK BUTTON HANDLER ─────────────
  useEffect(() => {
    const handleBackPress = () => {
      Keyboard.dismiss();

      if (mode === "forgot") {
        if (forgotStep === "reset") {
          setForgotStep("otp");
          setErrorMessage(null);
          return true;
        }
        if (forgotStep === "otp") {
          setForgotStep("email");
          setErrorMessage(null);
          return true;
        }
        setMode("welcome");
        setErrorMessage(null);
        return true;
      }

      if (mode === "login" || mode === "signup" || mode === "otp") {
        setMode("welcome");
        setErrorMessage(null);
        return true;
      }

      // In 'welcome' mode, let the system handle default back
      return false;
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress
    );

    return () => backHandler.remove();
  }, [mode, forgotStep]);

  // ─── ANIMATION REFS (LIGHTWEIGHT NATIVE DRIVER ANIMATIONS) ─────
  // 1. Floating hero bob animation
  const floatAnim = useRef(new Animated.Value(0)).current;
  // 2. Card slide-up & fade entrance
  const cardTranslateY = useRef(new Animated.Value(60)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  // 3. Staggered text & buttons
  const contentFadeAnim = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(20)).current;
  // 4. Form drawer slide
  const formSlideAnim = useRef(new Animated.Value(100)).current;
  const formOpacityAnim = useRef(new Animated.Value(0)).current;
  // 5. Pulsing badge glow
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // 1. Gentle continuous floating micro-animation for delivery hero (3.5s cycle)
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -8,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1800,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // 2. Pulsing offer badge
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // 3. Smooth card entrance
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.spring(cardTranslateY, {
        toValue: 0,
        friction: 8,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start(() => {
      // Staggered text & buttons entrance
      Animated.parallel([
        Animated.timing(contentFadeAnim, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.spring(contentTranslateY, {
          toValue: 0,
          friction: 7,
          tension: 60,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, []);

  // Animate form transitions
  useEffect(() => {
    if (mode !== "welcome") {
      formSlideAnim.setValue(40);
      formOpacityAnim.setValue(0);
      Animated.parallel([
        Animated.timing(formOpacityAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(formSlideAnim, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      contentFadeAnim.setValue(0);
      contentTranslateY.setValue(20);
      Animated.parallel([
        Animated.timing(contentFadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.spring(contentTranslateY, {
          toValue: 0,
          friction: 8,
          tension: 60,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [mode]);

  // Handle Login or Signup Form Submission
  const handleAuthSubmit = () => {
    setErrorMessage(null);

    if (mode === "login") {
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        showError("Please enter your registered Email ID.");
        return;
      }
      if (cleanEmail.includes("@")) {
        if (!cleanEmail.includes(".")) {
          showError("Please enter a valid email address.");
          return;
        }
      }
      if (!password) {
        showError("Please enter your password.");
        return;
      }

      setIsSubmitting(true);
      (async () => {
        try {
          const res = await loginUserApi(cleanEmail, password);
          if (res.success && res.user) {
            await login({
              id: res.user.user_id,
              name: res.user.full_name || "Fresh Customer",
              phone: res.user.mobile
                ? (res.user.mobile.startsWith("+91")
                    ? res.user.mobile
                    : `+91 ${res.user.mobile}`)
                : "+91 9262709660",
              email: res.user.email || cleanEmail,
              walletBalance: res.user.wallet_balance ? String(res.user.wallet_balance) : undefined,
              referralCode: res.user.refrel_code || undefined,
            });
            setIsSubmitting(false);
            if (onSuccess) {
              onSuccess();
            }
            try {
              router.replace("/(tabs)");
            } catch {}
          } else {
            setIsSubmitting(false);
            showError(res.message || "Invalid Email ID or password.");
          }
        } catch (err: any) {
          setIsSubmitting(false);
          showError(
            err?.message || "Authentication failed. Please check your network connection.",
          );
        }
      })();
      return;
    }

    if (mode === "signup") {
      if (!fullName.trim()) {
        showError("Please enter your full name.");
        return;
      }
      const cleanPhone = phoneNumber.replace(/[^0-9]/g, "");
      if (cleanPhone.length < 10) {
        showError("Please enter a valid 10-digit mobile number.");
        return;
      }
      const cleanEmail = email.trim();
      if (!cleanEmail) {
        showError("Email address is required.");
        return;
      }
      if (!cleanEmail.includes("@") || !cleanEmail.includes(".")) {
        showError("Please enter a valid email address.");
        return;
      }
      if (!password || password.length < 6) {
        showError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        showError("Passwords do not match. Please verify.");
        return;
      }

      setIsSubmitting(true);
      (async () => {
        try {
          const res = await signupUserApi(
            fullName,
            cleanPhone,
            cleanEmail,
            password,
            IS_FRUIT_MANDI ? enteredReferralCode : undefined
          );
          if (res.success) {
            // Auto login newly registered customer
            const loginRes = await loginUserApi(cleanEmail, password);
            if (loginRes.success && loginRes.user) {
              await login({
                id: loginRes.user.user_id,
                name: loginRes.user.full_name || fullName.trim(),
                phone: loginRes.user.mobile
                  ? (loginRes.user.mobile.startsWith("+91")
                      ? loginRes.user.mobile
                      : `+91 ${loginRes.user.mobile}`)
                  : `+91 ${cleanPhone}`,
                email: loginRes.user.email || cleanEmail,
                walletBalance: loginRes.user.wallet_balance ? String(loginRes.user.wallet_balance) : undefined,
                referralCode: loginRes.user.refrel_code || undefined,
              });
            } else {
              await login({
                name: fullName.trim(),
                phone: `+91 ${cleanPhone}`,
                email: cleanEmail,
              });
            }
            setIsSubmitting(false);
            if (onSuccess) {
              onSuccess();
            }
            try {
              router.replace("/(tabs)");
            } catch {}
          } else {
            setIsSubmitting(false);
            showError(res.message || "Registration failed. Please try again.");
          }
        } catch (err: any) {
          setIsSubmitting(false);
          showError(
            err?.message || "Authentication failed. Please check your network connection.",
          );
        }
      })();
    }
  };

  // 1. Forgot Password Step 1: Send OTP to registered email/phone
  const handleForgotSendEmailOtp = () => {
    setErrorMessage(null);
    const cleanId = forgotEmail.trim();
    if (!cleanId) {
      setErrorMessage(
        "Please enter your registered email address or mobile number.",
      );
      return;
    }

    if (cleanId.includes("@")) {
      if (!cleanId.includes(".")) {
        setErrorMessage(
          "Please enter a valid email address (e.g. yourname@gmail.com).",
        );
        return;
      }
    } else {
      const cleanPhone = cleanId.replace(/[^0-9]/g, "");
      if (cleanPhone.length < 10) {
        setErrorMessage(
          "Please enter a valid 10-digit mobile number or email address.",
        );
        return;
      }
    }

    setIsSubmitting(true);
    (async () => {
      try {
        // Call real sendOtp API — generates OTP, stores it in DB, emails to registered address
        const res = await sendOtpApi(cleanId);
        if (!res.success) {
          setIsSubmitting(false);
          setErrorMessage(
            res.message ||
              "This mobile number / email is not registered with us. Please sign up.",
          );
          return;
        }

        // OTP sent! Move to Step 2
        setIsSubmitting(false);
        setForgotOtp("");
        setOtpSentToEmail(res.email || cleanId);
        setForgotStep("otp");
      } catch (err: any) {
        setIsSubmitting(false);
        setErrorMessage("Network error. Please try again.");
      }
    })();
  };

  // 2. Forgot Password Step 2: Verify OTP against server
  const handleForgotVerifyEmailOtp = () => {
    setErrorMessage(null);
    const cleanOtp = forgotOtp.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      setErrorMessage("Please enter the 4-digit OTP received on your email.");
      return;
    }

    setIsSubmitting(true);
    (async () => {
      try {
        const res = await verifyOtpApi(forgotEmail.trim(), cleanOtp);
        setIsSubmitting(false);
        if (res.success) {
          setForgotStep("reset");
        } else {
          setErrorMessage(res.message || "Invalid or expired OTP. Please try again.");
        }
      } catch (err: any) {
        setIsSubmitting(false);
        setErrorMessage("Network error. Please try again.");
      }
    })();
  };

  // 3. Forgot Password Step 3: Set New Password & Confirm Password -> Redirect to Home
  const handleForgotFinalReset = () => {
    setErrorMessage(null);
    if (!newPassword || newPassword.length < 6) {
      setErrorMessage("New password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setErrorMessage(
        "Passwords do not match. Please verify your new password.",
      );
      return;
    }

    setIsSubmitting(true);
    (async () => {
      try {
        const res = await resetPasswordApi(forgotEmail, newPassword);
        if (res.success) {
          setPassword(newPassword);
          const u = res.user;
          const finalName =
            u?.full_name ||
            fullName.trim() ||
            (forgotEmail.includes("@")
              ? forgotEmail.split("@")[0]
              : "Fresh Customer");
          const finalPhone = u?.mobile
            ? u.mobile.startsWith("+91")
              ? u.mobile
              : `+91 ${u.mobile}`
            : phoneNumber || "+91 92627 09660";
          const finalEmail =
            u?.email || (forgotEmail.includes("@") ? forgotEmail : undefined);

          setIsSubmitting(false);

          setSuccessAlertConfig({
            title: "Password Reset Successful!",
            message: `Welcome back to ${APP_NAME}.`,
            onConfirm: async () => {
              setShowSuccessAlert(false);
              await login({
                id: u?.user_id,
                name: finalName,
                phone: finalPhone,
                email: finalEmail,
              });
              if (onSuccess) {
                onSuccess();
              }
              try {
                router.replace("/(tabs)");
              } catch {}
            },
          });
          setShowSuccessAlert(true);
        } else {
          setIsSubmitting(false);
          setErrorMessage(
            res.message || "Failed to reset password. Please check your details.",
          );
        }
      } catch (err: any) {
        setIsSubmitting(false);
        setErrorMessage(
          err?.message || "Network error while updating password.",
        );
      }
    })();
  };

  // Verify OTP and complete login
  const handleVerifyOtp = async () => {
    setErrorMessage(null);
    if (!otpCode || otpCode.trim().length < 4) {
      setErrorMessage("Please enter the 4-digit verification code.");
      return;
    }

    setIsSubmitting(true);
    setTimeout(async () => {
      const name = fullName.trim() || "Fresh Customer";
      const phone = phoneNumber.startsWith("+91")
        ? phoneNumber
        : `+91 ${phoneNumber}`;
      await login({
        name,
        phone,
        email: email.trim() || undefined,
      });
      setIsSubmitting(false);
      if (onSuccess) onSuccess();
    }, 500);
  };

  // Quick 1-Click Demo Login
  const handleQuickDemoLogin = async (roleName: string, phone: string) => {
    setIsSubmitting(true);
    await login({
      name: roleName,
      phone: phone,
      email: `${roleName.toLowerCase().replace(/\s+/g, "")}@fresh.mtechnova.in`,
    });
    setIsSubmitting(false);
    if (onSuccess) onSuccess();
  };

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        translucent
        backgroundColor="transparent"
      />

      {/* ─── STATIC FULL BACKGROUND (NO ANIMATION) ────────────────── */}
      <View style={styles.staticHeroBackground}>
        <LinearGradient
          colors={["#042114", "#062E1B", "#0A3F26", "#0C4A2D"]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* ─── ELEGANT GROCERY & QUICK COMMERCE DOODLE PATTERN ─────── */}
        <View style={styles.doodleContainer} pointerEvents="none">
          {DOODLE_ITEMS.map((item, index) => (
            <View
              key={`doodle_${index}`}
              style={[
                styles.doodleItem,
                {
                  top: item.top as any,
                  bottom: item.bottom as any,
                  left: item.left as any,
                  right: item.right as any,
                  opacity: item.opacity,
                  transform: [{ rotate: item.rotate }],
                },
              ]}
            >
              <MaterialCommunityIcons
                name={item.name}
                size={item.size}
                color="#86EFAC"
              />
            </View>
          ))}
        </View>

        {/* Static Ambient Studio Spotlight (Centered behind delivery boy, no animation) */}
        <View style={styles.ambientSpotlight} pointerEvents="none" />

        {/* ─── SOLO DELIVERY BOY (ONLY THIS ANIMATES, ZERO TEXT NEAR IMAGE) ─── */}
        <Animated.View
          style={[
            styles.soloBoyWrapper,
            {
              transform: [{ translateY: floatAnim }],
            },
          ]}
        >
          <Image
            source={SOLO_DELIVERY_BOY}
            style={styles.soloBoyImage}
            resizeMode="contain"
          />
        </Animated.View>

        {/* Soft seamless bottom fade transition into the white bottom card */}
        <LinearGradient
          colors={["transparent", "rgba(4,33,20,0.5)", "#FFFFFF"]}
          locations={[0, 0.65, 1]}
          style={styles.heroBottomFade}
          pointerEvents="none"
        />
      </View>

      {/* ─── BOTTOM SHEET / CARD ────────────────────────────────────── */}
      <Animated.View
        style={[
          styles.bottomCard,
          {
            opacity: cardOpacity,
            transform: [{ translateY: cardTranslateY }],
            paddingBottom: Math.max(insets.bottom, 16) + 10,
          },
        ]}
      >
        {/* Drag Pill */}
        <View style={styles.cardDragPill} />

        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scrollViewRef}
            showsVerticalScrollIndicator={false}
            bounces={false}
            overScrollMode="never"
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled={true}
            scrollEnabled={true}
            contentContainerStyle={[
              styles.scrollContent,
              mode === "signup" && { paddingTop: 4 },
              isKeyboardVisible && {
                paddingBottom: Platform.OS === "android" ? 340 : 280,
              },
            ]}
          >
            {/* WELCOME / MAIN LANDING VIEW */}
            {mode === "welcome" && (
              <Animated.View
                style={{
                  opacity: contentFadeAnim,
                  transform: [{ translateY: contentTranslateY }],
                }}
              >
                {/* Brand Logo */}
                <View style={{ alignItems: "center", marginBottom: 6 }}>
                  <Image
                    source={require("../../../assets/images/logo.png")}
                    style={[
                      { width: 76, height: 76 },
                      IS_FRUIT_MANDI && { borderRadius: 18, overflow: "hidden" },
                    ]}
                    resizeMode="cover"
                  />
                </View>

                {/* Headline */}
                <Text style={styles.headlineRegular}>
                  Get fresh groceries and
                </Text>
                <Text style={styles.headlineItalic}>
                  daily essentials delivered
                </Text>

                {/* Main Action Buttons */}
                <View style={styles.actionButtonGroup}>
                  {/* Primary "Log in" Button */}
                  <TouchableOpacity
                    style={styles.primaryLoginBtn}
                    activeOpacity={0.88}
                    onPress={() => {
                      setMode("login");
                      setErrorMessage(null);
                    }}
                  >
                    <Text style={styles.primaryLoginBtnText}>Log in</Text>
                    <Ionicons
                      name="arrow-forward"
                      size={18}
                      color="#FFFFFF"
                      style={{ marginLeft: 6 }}
                    />
                  </TouchableOpacity>

                  {/* Secondary "Sign up" Button */}
                  <TouchableOpacity
                    style={styles.secondarySignupBtn}
                    activeOpacity={0.85}
                    onPress={() => {
                      setMode("signup");
                      setErrorMessage(null);
                    }}
                  >
                    <Text style={styles.secondarySignupBtnText}>Sign up</Text>
                  </TouchableOpacity>
                </View>

                {/* Trust Footer */}
                <View style={styles.trustFooter}>
                  <View style={styles.trustItem}>
                    <Ionicons
                      name="shield-checkmark-outline"
                      size={14}
                      color="#64748B"
                    />
                    <Text style={styles.trustText}>Safe & Contactless</Text>
                  </View>
                  <Text style={styles.trustDot}>•</Text>
                  <View style={styles.trustItem}>
                    <Ionicons
                      name="refresh-outline"
                      size={14}
                      color="#64748B"
                    />
                    <Text style={styles.trustText}>Easy Returns</Text>
                  </View>
                  <Text style={styles.trustDot}>•</Text>
                  <View style={styles.trustItem}>
                    <Ionicons name="leaf-outline" size={14} color="#64748B" />
                    <Text style={styles.trustText}>Farm Fresh</Text>
                  </View>
                </View>
              </Animated.View>
            )}

            {/* LOGIN / SIGNUP FORM VIEW */}
            {(mode === "login" || mode === "signup") && (
              <Animated.View
                style={[
                  styles.formWrapper,
                  {
                    opacity: formOpacityAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                {/* Back to Welcome Button */}
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    setMode("welcome");
                    setErrorMessage(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={20} color="#0F172A" />
                  <Text style={styles.backBtnText}>Back</Text>
                </TouchableOpacity>

                <Text
                  style={[
                    styles.formTitle,
                    mode === "signup" && styles.formTitleSignup,
                  ]}
                >
                  {mode === "login" ? "Welcome Back!" : "Create Account"}
                </Text>
                <Text
                  style={[
                    styles.formSubtitle,
                    mode === "signup" && styles.formSubtitleSignup,
                  ]}
                >
                  {mode === "login"
                    ? "Enter your mobile number or email ID & password to log in."
                    : "Sign up to get fresh groceries delivered in minutes."}
                </Text>

                {errorMessage && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color="#DC2626" />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                {/* Mobile or Email Input for Login */}
                {mode === "login" && (
                  <View style={styles.inputContainer}>
                    <Text style={styles.inputLabel}>Mobile No. or Email ID</Text>
                    <View style={styles.inputBox}>
                      <Ionicons
                        name="person-outline"
                        size={18}
                        color="#64748B"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={styles.textInputField}
                        placeholder="Email or Number"
                        placeholderTextColor="#94A3B8"
                        keyboardType="default"
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>
                  </View>
                )}

                {/* Full Name for Signup */}
                {mode === "signup" && (
                  <View
                    style={[styles.inputContainer, styles.inputContainerSignup]}
                  >
                    <Text style={[styles.inputLabel, styles.inputLabelSignup]}>
                      Full Name
                    </Text>
                    <View style={[styles.inputBox, styles.inputBoxSignup]}>
                      <Ionicons
                        name="person-outline"
                        size={18}
                        color="#64748B"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={styles.textInputField}
                        placeholder="e.g. Pooja Sharma"
                        placeholderTextColor="#94A3B8"
                        value={fullName}
                        onChangeText={setFullName}
                        autoCapitalize="words"
                      />
                    </View>
                  </View>
                )}

                {/* Phone Number Input for Signup */}
                {mode === "signup" && (
                  <View
                    style={[styles.inputContainer, styles.inputContainerSignup]}
                  >
                    <Text style={[styles.inputLabel, styles.inputLabelSignup]}>
                      Mobile Number
                    </Text>
                    <View style={[styles.inputBox, styles.inputBoxSignup]}>
                      <View style={styles.countryCodeBadge}>
                        <Text style={styles.flagEmoji}>🇮🇳</Text>
                        <Text style={styles.countryCodeText}>+91</Text>
                      </View>
                      <TextInput
                        style={[styles.textInputField, { letterSpacing: 1 }]}
                        placeholder="92627 09660"
                        placeholderTextColor="#94A3B8"
                        keyboardType="phone-pad"
                        maxLength={10}
                        value={phoneNumber}
                        onChangeText={(val) =>
                          setPhoneNumber(val.replace(/[^0-9]/g, ""))
                        }
                      />
                    </View>
                  </View>
                )}

                {/* Email Address for Signup (Mandatory) */}
                {mode === "signup" && (
                  <View
                    style={[styles.inputContainer, styles.inputContainerSignup]}
                  >
                    <Text style={[styles.inputLabel, styles.inputLabelSignup]}>
                      Email Address
                    </Text>
                    <View style={[styles.inputBox, styles.inputBoxSignup]}>
                      <Ionicons
                        name="mail-outline"
                        size={18}
                        color="#64748B"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={styles.textInputField}
                        placeholder="e.g. yourname@gmail.com"
                        placeholderTextColor="#94A3B8"
                        keyboardType="email-address"
                        autoCapitalize="none"
                        autoCorrect={false}
                        value={email}
                        onChangeText={setEmail}
                      />
                    </View>
                  </View>
                )}

                {/* Password Field for Login & Signup */}
                <View
                  style={[
                    styles.inputContainer,
                    mode === "signup" && styles.inputContainerSignup,
                  ]}
                >
                  <Text
                    style={[
                      styles.inputLabel,
                      mode === "signup" && styles.inputLabelSignup,
                    ]}
                  >
                    {mode === "login" ? "Password" : "Set Password"}
                  </Text>
                  <View
                    style={[
                      styles.inputBox,
                      mode === "signup" && styles.inputBoxSignup,
                    ]}
                  >
                    <Ionicons
                      name="lock-closed-outline"
                      size={18}
                      color="#64748B"
                      style={{ marginRight: 8 }}
                    />
                    <TextInput
                      style={styles.textInputField}
                      placeholder={
                        mode === "login"
                          ? "Enter your password"
                          : "Create a password (min 6 chars)"
                      }
                      placeholderTextColor="#94A3B8"
                      secureTextEntry={!showPassword}
                      value={password}
                      onChangeText={setPassword}
                    />
                    <TouchableOpacity
                      style={styles.eyeIconBtn}
                      onPress={() => setShowPassword(!showPassword)}
                    >
                      <Ionicons
                        name={showPassword ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color="#64748B"
                      />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Forgot Password Link in Login Mode */}
                {mode === "login" && (
                  <TouchableOpacity
                    style={styles.forgotPasswordRow}
                    onPress={() => {
                      setForgotEmail(email || phoneNumber || "");
                      setForgotOtp("");
                      setNewPassword("");
                      setConfirmNewPassword("");
                      setForgotStep("email");
                      setErrorMessage(null);
                      setMode("forgot");
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.forgotPasswordText}>
                      Forgot Password?
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Confirm Password Field for Signup Mode */}
                {mode === "signup" && (
                  <View
                    style={[styles.inputContainer, styles.inputContainerSignup]}
                  >
                    <Text style={[styles.inputLabel, styles.inputLabelSignup]}>
                      Confirm Password
                    </Text>
                    <View style={[styles.inputBox, styles.inputBoxSignup]}>
                      <Ionicons
                        name="shield-checkmark-outline"
                        size={18}
                        color="#64748B"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={styles.textInputField}
                        placeholder="Re-enter your password"
                        placeholderTextColor="#94A3B8"
                        secureTextEntry={!showConfirmPassword}
                        value={confirmPassword}
                        onChangeText={setConfirmPassword}
                      />
                      <TouchableOpacity
                        style={styles.eyeIconBtn}
                        onPress={() =>
                          setShowConfirmPassword(!showConfirmPassword)
                        }
                      >
                        <Ionicons
                          name={
                            showConfirmPassword
                              ? "eye-off-outline"
                              : "eye-outline"
                          }
                          size={20}
                          color="#64748B"
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                )}

                {/* Optional Referral Code Field for Fruit Mandi Signup */}
                {IS_FRUIT_MANDI && mode === "signup" && (
                  <View
                    style={[styles.inputContainer, styles.inputContainerSignup]}
                  >
                    <Text style={[styles.inputLabel, styles.inputLabelSignup]}>
                      Referral Code (Optional)
                    </Text>
                    <View style={[styles.inputBox, styles.inputBoxSignup]}>
                      <Ionicons
                        name="gift-outline"
                        size={18}
                        color="#64748B"
                        style={{ marginRight: 8 }}
                      />
                      <TextInput
                        style={styles.textInputField}
                        placeholder="e.g. OFFER-1234"
                        placeholderTextColor="#94A3B8"
                        autoCapitalize="characters"
                        autoCorrect={false}
                        value={enteredReferralCode}
                        onChangeText={setEnteredReferralCode}
                      />
                    </View>
                  </View>
                )}

                {/* Submit Button */}
                <TouchableOpacity
                  style={[
                    styles.primaryLoginBtn,
                    { marginTop: 10 },
                    mode === "signup" && styles.primaryLoginBtnSignup,
                  ]}
                  activeOpacity={0.88}
                  disabled={isSubmitting}
                  onPress={handleAuthSubmit}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryLoginBtnText}>
                        {mode === "login"
                          ? "Log in"
                          : "Create Account & Continue"}
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={18}
                        color="#FFFFFF"
                        style={{ marginLeft: 6 }}
                      />
                    </>
                  )}
                </TouchableOpacity>

                {/* Toggle Login / Signup */}
                <View
                  style={[
                    styles.toggleRow,
                    mode === "signup" && styles.toggleRowSignup,
                  ]}
                >
                  <Text style={styles.toggleQuestion}>
                    {mode === "login"
                      ? "Don't have an account? "
                      : "Already have an account? "}
                  </Text>
                  <TouchableOpacity
                    onPress={() => {
                      setMode(mode === "login" ? "signup" : "login");
                      setErrorMessage(null);
                    }}
                  >
                    <Text style={styles.toggleActionText}>
                      {mode === "login" ? "Sign up" : "Log in"}
                    </Text>
                  </TouchableOpacity>
                </View>
              </Animated.View>
            )}

            {/* FORGOT PASSWORD VIEW (Step 1: Email -> Step 2: OTP Box -> Step 3: Set Password) */}
            {mode === "forgot" && (
              <Animated.View
                style={[
                  styles.formWrapper,
                  {
                    opacity: formOpacityAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                {/* STEP 1: Enter Email or Mobile */}
                {forgotStep === "email" && (
                  <>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => {
                        setMode("login");
                        setErrorMessage(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="arrow-back" size={20} color="#0F172A" />
                      <Text style={styles.backBtnText}>Back to Login</Text>
                    </TouchableOpacity>

                    <Text style={styles.formTitle}>Forgot Password</Text>
                    <Text style={styles.formSubtitle}>
                      Enter your registered email address or mobile number to receive a verification OTP.
                    </Text>

                    {errorMessage && (
                      <View style={styles.errorBox}>
                        <Ionicons
                          name="alert-circle"
                          size={16}
                          color="#DC2626"
                        />
                        <Text style={styles.errorText}>{errorMessage}</Text>
                      </View>
                    )}

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>
                        Email or Mobile Number
                      </Text>
                      <View style={styles.inputBox}>
                        <Ionicons
                          name="person-outline"
                          size={18}
                          color="#64748B"
                          style={{ marginRight: 8 }}
                        />
                        <TextInput
                          style={styles.textInputField}
                          placeholder="Email or Number"
                          placeholderTextColor="#94A3B8"
                          keyboardType="email-address"
                          autoCapitalize="none"
                          value={forgotEmail}
                          onChangeText={setForgotEmail}
                        />
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryLoginBtn, { marginTop: 14 }]}
                      activeOpacity={0.88}
                      disabled={isSubmitting}
                      onPress={handleForgotSendEmailOtp}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Text style={styles.primaryLoginBtnText}>
                            Send OTP
                          </Text>
                          <Ionicons
                            name="arrow-forward"
                            size={18}
                            color="#FFFFFF"
                            style={{ marginLeft: 6 }}
                          />
                        </>
                      )}
                    </TouchableOpacity>
                  </>
                )}

                {/* STEP 2: Enter Email OTP */}
                {forgotStep === "otp" && (
                  <>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => {
                        setForgotStep("email");
                        setErrorMessage(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="arrow-back" size={20} color="#0F172A" />
                      <Text style={styles.backBtnText}>Change Email / Phone</Text>
                    </TouchableOpacity>

                    <View style={styles.otpHeader}>
                      <View style={styles.otpIconBadge}>
                        <Ionicons
                          name="mail-unread"
                          size={24}
                          color="#0C3823"
                        />
                      </View>
                      <Text style={styles.formTitle}>Verify OTP</Text>
                      <Text style={styles.formSubtitle}>
                        A 4-digit OTP has been sent to your registered email{" "}
                        <Text style={{ fontWeight: "700", color: "#0F172A" }}>
                          {otpSentToEmail || forgotEmail}
                        </Text>
                        . Enter it below to continue.
                      </Text>
                    </View>

                    {errorMessage && (
                      <View style={styles.errorBox}>
                        <Ionicons
                          name="alert-circle"
                          size={16}
                          color="#DC2626"
                        />
                        <Text style={styles.errorText}>{errorMessage}</Text>
                      </View>
                    )}

                    <View style={styles.otpInputBox}>
                      <TextInput
                        style={styles.otpInputField}
                        placeholder="• • • •"
                        placeholderTextColor="#CBD5E1"
                        keyboardType="number-pad"
                        maxLength={4}
                        value={forgotOtp}
                        onChangeText={setForgotOtp}
                        autoFocus
                      />
                    </View>

                    <TouchableOpacity
                      style={[styles.primaryLoginBtn, { marginTop: 16 }]}
                      activeOpacity={0.88}
                      disabled={isSubmitting}
                      onPress={handleForgotVerifyEmailOtp}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Text style={styles.primaryLoginBtnText}>
                            Verify OTP & Continue
                          </Text>
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color="#FFFFFF"
                            style={{ marginLeft: 6 }}
                          />
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.resendBtn}
                      onPress={() => {
                        setForgotOtp("");
                        setErrorMessage(null);
                        handleForgotSendEmailOtp();
                      }}
                    >
                      <Text style={styles.resendBtnText}>
                        Didn't receive OTP? Resend
                      </Text>
                    </TouchableOpacity>
                  </>
                )}

                {/* STEP 3: Set New Password & Confirm Password */}
                {forgotStep === "reset" && (
                  <>
                    <TouchableOpacity
                      style={styles.backBtn}
                      onPress={() => {
                        setForgotStep("otp");
                        setErrorMessage(null);
                      }}
                      activeOpacity={0.7}
                    >
                      <Ionicons name="arrow-back" size={20} color="#0F172A" />
                      <Text style={styles.backBtnText}>Back</Text>
                    </TouchableOpacity>

                    <Text style={styles.formTitle}>Set New Password</Text>
                    <Text style={styles.formSubtitle}>
                      Create and confirm your new password for{" "}
                      {forgotEmail || "your account"}.
                    </Text>

                    {errorMessage && (
                      <View style={styles.errorBox}>
                        <Ionicons
                          name="alert-circle"
                          size={16}
                          color="#DC2626"
                        />
                        <Text style={styles.errorText}>{errorMessage}</Text>
                      </View>
                    )}

                    {/* New Password Input */}
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>New Password</Text>
                      <View style={styles.inputBox}>
                        <Ionicons
                          name="lock-closed-outline"
                          size={18}
                          color="#64748B"
                          style={{ marginRight: 8 }}
                        />
                        <TextInput
                          style={styles.textInputField}
                          placeholder="Enter new password (min 6 chars)"
                          placeholderTextColor="#94A3B8"
                          secureTextEntry={!showNewPassword}
                          value={newPassword}
                          onChangeText={setNewPassword}
                        />
                        <TouchableOpacity
                          style={styles.eyeIconBtn}
                          onPress={() => setShowNewPassword(!showNewPassword)}
                        >
                          <Ionicons
                            name={
                              showNewPassword
                                ? "eye-off-outline"
                                : "eye-outline"
                            }
                            size={20}
                            color="#64748B"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Confirm New Password Input */}
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>
                        Confirm New Password
                      </Text>
                      <View style={styles.inputBox}>
                        <Ionicons
                          name="shield-checkmark-outline"
                          size={18}
                          color="#64748B"
                          style={{ marginRight: 8 }}
                        />
                        <TextInput
                          style={styles.textInputField}
                          placeholder="Re-enter your new password"
                          placeholderTextColor="#94A3B8"
                          secureTextEntry={!showConfirmNewPassword}
                          value={confirmNewPassword}
                          onChangeText={setConfirmNewPassword}
                        />
                        <TouchableOpacity
                          style={styles.eyeIconBtn}
                          onPress={() =>
                            setShowConfirmNewPassword(!showConfirmNewPassword)
                          }
                        >
                          <Ionicons
                            name={
                              showConfirmNewPassword
                                ? "eye-off-outline"
                                : "eye-outline"
                            }
                            size={20}
                            color="#64748B"
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {/* Reset Submit Button */}
                    <TouchableOpacity
                      style={[styles.primaryLoginBtn, { marginTop: 14 }]}
                      activeOpacity={0.88}
                      disabled={isSubmitting}
                      onPress={handleForgotFinalReset}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Text style={styles.primaryLoginBtnText}>
                            Set Password & Go to Home
                          </Text>
                          <Ionicons
                            name="checkmark-circle"
                            size={18}
                            color="#FFFFFF"
                            style={{ marginLeft: 6 }}
                          />
                        </>
                      )}
                    </TouchableOpacity>
                  </>
                )}
              </Animated.View>
            )}

            {/* OTP VERIFICATION VIEW */}
            {mode === "otp" && (
              <Animated.View
                style={[
                  styles.formWrapper,
                  {
                    opacity: formOpacityAnim,
                    transform: [{ translateY: formSlideAnim }],
                  },
                ]}
              >
                <TouchableOpacity
                  style={styles.backBtn}
                  onPress={() => {
                    setMode("login");
                    setErrorMessage(null);
                  }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="arrow-back" size={20} color="#0F172A" />
                  <Text style={styles.backBtnText}>Change Number</Text>
                </TouchableOpacity>

                <View style={styles.otpHeader}>
                  <View style={styles.otpIconBadge}>
                    <Ionicons
                      name="chatbubble-ellipses"
                      size={24}
                      color="#059669"
                    />
                  </View>
                  <Text style={styles.formTitle}>Verification Code</Text>
                  <Text style={styles.formSubtitle}>
                    We sent a 4-digit code to{" "}
                    <Text style={{ fontWeight: "700", color: "#0F172A" }}>
                      +91 {phoneNumber || "92627 09660"}
                    </Text>
                  </Text>
                </View>

                {errorMessage && (
                  <View style={styles.errorBox}>
                    <Ionicons name="alert-circle" size={16} color="#DC2626" />
                    <Text style={styles.errorText}>{errorMessage}</Text>
                  </View>
                )}

                {/* OTP Input Field */}
                <View style={styles.otpInputBox}>
                  <TextInput
                    style={styles.otpInputField}
                    placeholder="• • • •"
                    placeholderTextColor="#CBD5E1"
                    keyboardType="number-pad"
                    maxLength={4}
                    value={otpCode}
                    onChangeText={setOtpCode}
                    autoFocus
                  />
                </View>
                {/* Verify Button */}
                <TouchableOpacity
                  style={[styles.primaryLoginBtn, { marginTop: 16 }]}
                  activeOpacity={0.88}
                  disabled={isSubmitting}
                  onPress={handleVerifyOtp}
                >
                  {isSubmitting ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Text style={styles.primaryLoginBtnText}>
                        Verify & Enter App
                      </Text>
                      <Ionicons
                        name="checkmark-circle"
                        size={18}
                        color="#FFFFFF"
                        style={{ marginLeft: 6 }}
                      />
                    </>
                  )}
                </TouchableOpacity>

                {/* Resend Code link */}
                <TouchableOpacity
                  style={styles.resendBtn}
                  onPress={() => {
                    setOtpCode("");
                    setErrorMessage(null);
                  }}
                >
                  <Text style={styles.resendBtnText}>
                    Didn't receive code? Resend OTP
                  </Text>
                </TouchableOpacity>
              </Animated.View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Animated.View>

      {/* ─── PREMIUM CUSTOM ALERT MODAL ────────────────────────────── */}
      <Modal
        visible={showSuccessAlert}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
        onRequestClose={() => {
          if (successAlertConfig.onConfirm) {
            successAlertConfig.onConfirm();
          } else {
            setShowSuccessAlert(false);
          }
        }}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertCard}>
            {/* Green Success Badge with Checkmark */}
            <View style={styles.alertIconBadge}>
              <Ionicons name="checkmark-circle" size={44} color="#10B981" />
            </View>

            {/* Title */}
            <Text style={styles.alertTitle}>
              {successAlertConfig.title}
            </Text>

            {/* Message */}
            <Text style={styles.alertMessage}>
              {successAlertConfig.message}
            </Text>

            {/* Action OK Button */}
            <TouchableOpacity
              style={styles.alertButton}
              activeOpacity={0.88}
              onPress={() => {
                if (successAlertConfig.onConfirm) {
                  successAlertConfig.onConfirm();
                } else {
                  setShowSuccessAlert(false);
                }
              }}
            >
              <Text style={styles.alertButtonText}>OK</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#042114",
  },
  staticHeroBackground: {
    height: SCREEN_HEIGHT * 0.385,
    width: "100%",
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "flex-end",
  },
  doodleContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: "hidden",
  },
  doodleItem: {
    position: "absolute",
  },
  ambientSpotlight: {
    position: "absolute",
    top: "7%",
    alignSelf: "center",
    width: SCREEN_WIDTH * 0.78,
    height: SCREEN_WIDTH * 0.78,
    borderRadius: (SCREEN_WIDTH * 0.78) / 2,
    backgroundColor: "rgba(34, 197, 94, 0.12)",
  },
  soloBoyWrapper: {
    width: "100%",
    height: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingTop: 18,
    paddingBottom: 6,
  },
  soloBoyImage: {
    width: SCREEN_WIDTH * 0.74,
    height: "84%",
    maxHeight: 265,
  },
  heroBottomFade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
  },
  bottomCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    marginTop: -18,
    paddingHorizontal: 26,
    paddingTop: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 12,
  },
  cardDragPill: {
    width: 44,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#E2E8F0",
    alignSelf: "center",
    marginBottom: 8,
  },
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 16,
  },
  offerTag: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    marginBottom: 12,
    gap: 6,
  },
  offerTagText: {
    color: "#065F46",
    fontSize: 12,
    fontWeight: "600",
  },
  codeBold: {
    fontWeight: "800",
    color: "#047857",
  },
  headlineRegular: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F3D24",
    textAlign: "center",
    letterSpacing: -0.3,
    marginTop: 6,
  },
  headlineItalic: {
    fontSize: 20,
    fontWeight: "800",
    color: "#064E3B",
    fontStyle: "italic",
    textAlign: "center",
    letterSpacing: -0.2,
    marginBottom: 24,
  },
  subheadline: {
    fontSize: 13,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: 12,
    marginBottom: 20,
  },
  actionButtonGroup: {
    gap: 12,
    marginBottom: 28,
  },
  primaryLoginBtn: {
    height: 52,
    backgroundColor: "#0C3823",
    borderRadius: 26,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0C3823",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 4,
  },
  primaryLoginBtnSignup: {
    height: 46,
    marginTop: 8,
    borderRadius: 23,
  },
  primaryLoginBtnText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  secondarySignupBtn: {
    height: 50,
    backgroundColor: "#F1F5F2",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  secondarySignupBtnText: {
    color: "#0C3823",
    fontSize: 15,
    fontWeight: "700",
  },
  demoSection: {
    marginTop: 4,
    marginBottom: 10,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "#E2E8F0",
  },
  dividerText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94A3B8",
    paddingHorizontal: 10,
    letterSpacing: 0.8,
  },
  demoQuickBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F0FDF4",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    gap: 10,
  },
  demoZapBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#DCFCE7",
    alignItems: "center",
    justifyContent: "center",
  },
  demoQuickTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#064E3B",
  },
  demoQuickSubtitle: {
    fontSize: 11,
    color: "#059669",
  },
  trustFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    gap: 8,
  },
  trustItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  trustText: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
  },
  trustDot: {
    color: "#CBD5E1",
    fontSize: 12,
  },
  formWrapper: {
    paddingTop: 4,
    paddingHorizontal: 4,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    paddingVertical: 6,
    paddingHorizontal: 2,
    marginBottom: 8,
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0F172A",
  },
  formTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#0F172A",
    marginBottom: 4,
  },
  formTitleSignup: {
    fontSize: 20,
    marginBottom: 2,
  },
  formSubtitle: {
    fontSize: 13,
    color: "#64748B",
    lineHeight: 18,
    marginBottom: 16,
  },
  formSubtitleSignup: {
    fontSize: 12,
    marginBottom: 10,
    lineHeight: 16,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FEF2F2",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: "#FCA5A5",
    gap: 8,
    marginBottom: 14,
    shadowColor: "#EF4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  errorText: {
    color: "#B91C1C",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
    lineHeight: 18,
  },
  inputContainer: {
    marginBottom: 16,
  },
  inputContainerSignup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#334155",
    marginBottom: 7,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  inputLabelSignup: {
    fontSize: 11,
    marginBottom: 5,
  },
  inputBox: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderWidth: 1.5,
    borderColor: "#E2E8F0",
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: "#F8FAFC",
  },
  inputBoxSignup: {
    height: 44,
    borderRadius: 12,
    paddingHorizontal: 12,
  },
  countryCodeBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingRight: 10,
    borderRightWidth: 1,
    borderRightColor: "#CBD5E1",
    marginRight: 10,
  },
  flagEmoji: {
    fontSize: 16,
  },
  countryCodeText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
  },
  textInputField: {
    flex: 1,
    fontSize: 15,
    color: "#0F172A",
    fontWeight: "600",
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
  },
  toggleRowSignup: {
    marginTop: 12,
  },
  toggleQuestion: {
    fontSize: 13,
    color: "#64748B",
  },
  toggleActionText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0C3823",
  },
  autofillPill: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginTop: 12,
    gap: 6,
    borderWidth: 1,
    borderColor: "#A7F3D0",
  },
  autofillPillText: {
    fontSize: 12,
    color: "#0C3823",
    fontWeight: "600",
  },
  otpHeader: {
    alignItems: "center",
    marginBottom: 8,
  },
  otpIconBadge: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  otpInputBox: {
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 12,
  },
  otpInputField: {
    width: 180,
    height: 54,
    borderWidth: 2,
    borderColor: "#0C3823",
    borderRadius: 14,
    textAlign: "center",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: 10,
    color: "#0F172A",
    backgroundColor: "#F0FDF4",
  },
  otpHelpNote: {
    fontSize: 12,
    color: "#0C3823",
    fontWeight: "600",
    textAlign: "center",
  },
  resendBtn: {
    alignItems: "center",
    marginTop: 14,
  },
  resendBtnText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0C3823",
  },
  forgotPasswordRow: {
    alignSelf: "flex-end",
    marginTop: 2,
    marginBottom: 14,
    paddingVertical: 2,
    paddingHorizontal: 4,
  },
  forgotPasswordText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#0C3823",
  },
  eyeIconBtn: {
    padding: 6,
    marginLeft: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  alertOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.65)",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
  },
  alertCard: {
    width: "100%",
    maxWidth: 330,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 16,
  },
  alertIconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    borderWidth: 1.5,
    borderColor: "#A7F3D0",
  },
  alertTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
    marginBottom: 8,
    letterSpacing: -0.2,
  },
  alertMessage: {
    fontSize: 14,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 20,
    paddingHorizontal: 6,
  },
  alertButton: {
    width: "100%",
    height: 48,
    backgroundColor: "#0C3823",
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0C3823",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 3,
  },
  alertButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
});
