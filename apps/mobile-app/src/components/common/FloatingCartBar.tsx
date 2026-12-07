import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Animated,
  Dimensions,
  Alert,
  Keyboard,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname, useSegments } from 'expo-router';
import { useCart } from '@/context/CartContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface FloatingCartBarProps {
  bottomOffset?: number;
  onPressCart?: () => void;
}

export const FloatingCartBar: React.FC<FloatingCartBarProps> = ({
  bottomOffset,
  onPressCart,
}) => {
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const { totalCount, totalPrice, recentImages } = useCart();
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(0)).current;
  const isNavigatingRef = useRef(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);

  // Calculate clean floating distance above bottom navigation bar
  const resolvedBottom = bottomOffset !== undefined
    ? bottomOffset
    : (insets.bottom > 0 ? insets.bottom + 74 : 80);

  // Auto-hide Floating Cart Bar when keyboard is active (Blinkit / Zepto pattern)
  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const keyboardShowSub = Keyboard.addListener(showEvent, () => {
      setIsKeyboardVisible(true);
    });
    const keyboardHideSub = Keyboard.addListener(hideEvent, () => {
      setIsKeyboardVisible(false);
    });

    return () => {
      keyboardShowSub.remove();
      keyboardHideSub.remove();
    };
  }, []);

  // Exclude cart modal, profile, and whatsapp screens
  const isProfile =
    pathname === '/profile' ||
    pathname.includes('profile') ||
    (segments as string[]).includes('profile');

  const isWhatsapp =
    pathname === '/whatsapp' ||
    pathname.includes('whatsapp') ||
    (segments as string[]).includes('whatsapp');

  const isCart =
    pathname === '/cart' ||
    pathname.includes('cart') ||
    (segments as string[]).includes('cart');

  const isExcluded = isProfile || isWhatsapp || isCart;

  const shouldShow = totalCount > 0 && !isKeyboardVisible && !isExcluded;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: shouldShow ? 1 : 0,
      useNativeDriver: true,
      tension: 60,
      friction: 9,
    }).start();
  }, [shouldShow]);

  // Don't show floating bar on excluded screens or if cart empty
  if (totalCount === 0 || isExcluded) {
    return null;
  }

  const handleCartPress = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;

    if (onPressCart) {
      onPressCart();
    } else {
      router.push('/cart');
    }

    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [90, 0],
  });

  const opacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.outerWrapper,
        {
          bottom: resolvedBottom,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.92}
        delayPressIn={0}
        onPress={handleCartPress}
        style={styles.pillTouchable}
      >
        <LinearGradient
          colors={['rgba(4, 47, 31, 0.94)', 'rgba(6, 78, 59, 0.90)', 'rgba(16, 122, 87, 0.86)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.pillContainer}
        >
          {/* LEFT: 3 Miniature Stacked Product Images */}
          <View style={styles.thumbnailStack}>
            {recentImages.length > 0 ? (
              recentImages.map((imgUri, index) => (
                <View
                  key={index}
                  style={[
                    styles.thumbnailCircle,
                    {
                      zIndex: 10 - index,
                      marginLeft: index === 0 ? 0 : -11,
                    },
                  ]}
                >
                  <Image source={{ uri: imgUri }} style={styles.thumbnailImg} resizeMode="cover" />
                </View>
              ))
            ) : (
              <View style={styles.fallbackCircle}>
                <Ionicons name="basket" size={13} color="#FFFFFF" />
              </View>
            )}

            {/* Total items mini badge */}
            <View style={styles.miniBadge}>
              <Text style={styles.miniBadgeText}>{totalCount}</Text>
            </View>
          </View>

          {/* MIDDLE: Price on Top & Items below (small lowercase text) */}
          <View style={styles.infoSection}>
            <Text style={styles.priceHighlight}>₹{totalPrice}</Text>
            <Text style={styles.countText} numberOfLines={1}>
              {totalCount} {totalCount === 1 ? 'item' : 'items'}
            </Text>
          </View>

          {/* RIGHT: Cute Mini "View Cart →" Button */}
          <View style={styles.viewCartBtn}>
            <Text style={styles.viewCartText}>View Cart</Text>
            <Ionicons name="arrow-forward" size={10} color="#065F46" />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    position: 'absolute',
    alignSelf: 'center',
    width: Math.min(SCREEN_WIDTH - 80, 246),
    zIndex: 9999,
    shadowColor: '#022c22',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.35,
    shadowRadius: 11,
    elevation: 9,
  },
  pillTouchable: {
    borderRadius: 27,
    overflow: 'hidden',
  },
  pillContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingVertical: 9.5,
    borderRadius: 27,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.30)',
  },
  thumbnailStack: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
    marginRight: 4,
  },
  thumbnailCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.8,
    borderColor: '#FFFFFF',
    backgroundColor: '#F8FAFC',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.18,
    shadowRadius: 2,
    elevation: 2,
  },
  thumbnailImg: {
    width: '100%',
    height: '100%',
  },
  fallbackCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  miniBadge: {
    position: 'absolute',
    bottom: -2,
    right: -3,
    backgroundColor: '#F59E0B',
    minWidth: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.2,
    borderColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 1.5,
    zIndex: 20,
  },
  miniBadgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '900',
  },
  infoSection: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  priceHighlight: {
    color: '#FFFFFF',
    fontWeight: '900',
    fontSize: 14,
    lineHeight: 16.5,
  },
  countText: {
    color: '#A7F3D0',
    fontWeight: '600',
    fontSize: 10,
    lineHeight: 12.5,
    textTransform: 'none',
    letterSpacing: 0.1,
  },
  viewCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(236, 253, 245, 0.96)',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1.5,
    elevation: 1,
  },
  viewCartText: {
    color: '#065F46',
    fontSize: 11,
    fontWeight: '900',
  },
});


