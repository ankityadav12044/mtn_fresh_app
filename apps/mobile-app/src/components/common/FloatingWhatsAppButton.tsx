import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Animated,
  Platform,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, usePathname, useSegments } from 'expo-router';
import { useCart } from '@/context/CartContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface FloatingWhatsAppButtonProps {
  onPress?: () => void;
}

export const FloatingWhatsAppButton: React.FC<FloatingWhatsAppButtonProps> = ({ onPress }) => {
  const router = useRouter();
  const pathname = usePathname();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const { totalCount } = useCart();

  const scaleAnim = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Pulse animation for the live online status dot
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.25,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Exclude on whatsapp screen, profile screen, cart screen
  const isWhatsapp =
    pathname === '/whatsapp' ||
    pathname.includes('whatsapp') ||
    (segments as string[]).includes('whatsapp');

  const isProfile =
    pathname === '/profile' ||
    pathname.includes('profile') ||
    (segments as string[]).includes('profile');

  const isCart =
    pathname === '/cart' ||
    pathname.includes('cart') ||
    (segments as string[]).includes('cart');

  const isExcluded = isWhatsapp || isProfile || isCart;

  if (isExcluded) {
    return null;
  }

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.92,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 50,
        useNativeDriver: true,
      }),
    ]).start();

    if (onPress) {
      onPress();
    } else {
      router.push('/(tabs)/whatsapp');
    }
  };

  // Lift slightly higher if FloatingCartBar is present so they never clash
  const baseBottom = insets.bottom > 0 ? insets.bottom + 62 : 72;
  const resolvedBottom = totalCount > 0 ? baseBottom + 58 : baseBottom;

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.floatingContainer,
        {
          bottom: resolvedBottom,
          transform: [{ scale: scaleAnim }],
        },
      ]}
    >
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={handlePress}
        style={styles.touchable}
      >
        {/* Liquid Glass Translucent Gradient Body */}
        <LinearGradient
          colors={[
            'rgba(255, 255, 255, 0.88)',
            'rgba(236, 253, 245, 0.82)',
            'rgba(209, 250, 229, 0.72)',
          ]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.liquidGlassPill}
        >
          {/* Top Glass Highlight Shimmer Border */}
          <View style={styles.glassHighlight} />

          {/* Glowing WhatsApp Icon Circle */}
          <LinearGradient
            colors={['#25D366', '#128C7E']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconCircle}
          >
            <Ionicons name="logo-whatsapp" size={17} color="#FFFFFF" />
          </LinearGradient>

          {/* Typography Label */}
          <Text style={styles.whatsappText}>WhatsApp</Text>

          {/* Live Pulsing Online Indicator */}
          <View style={styles.liveIndicatorWrap}>
            <Animated.View
              style={[
                styles.pulseRing,
                { transform: [{ scale: pulseAnim }] },
              ]}
            />
            <View style={styles.liveDot} />
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    right: 14,
    zIndex: 9998,
    shadowColor: '#059669',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.26,
    shadowRadius: 10,
    elevation: 8,
  },
  touchable: {
    borderRadius: 24,
    overflow: 'hidden',
  },
  liquidGlassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingLeft: 7,
    paddingRight: 11,
    borderRadius: 24,
    borderWidth: 1.4,
    borderColor: 'rgba(255, 255, 255, 0.90)',
    gap: 7,
    backgroundColor: Platform.OS === 'android' ? 'rgba(255, 255, 255, 0.94)' : undefined,
  },
  glassHighlight: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 1,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#25D366',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 3,
  },
  whatsappText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#064E3B',
    letterSpacing: -0.2,
  },
  liveIndicatorWrap: {
    position: 'relative',
    width: 8,
    height: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -1,
  },
  pulseRing: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.28)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
});
