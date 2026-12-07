import React, { useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  Animated,
  Dimensions,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { APP_NAME, IS_FRUIT_MANDI } from '@/constants/branding';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ROAD_WIDTH = Math.min(SCREEN_WIDTH - 64, 280);
const SCOOTER_WIDTH = 100;
const SCOOTER_HEIGHT = 95;

interface AppLoadingScreenProps {
  statusText?: string;
  onAnimationComplete?: () => void;
}

export const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({
  onAnimationComplete,
}) => {
  // Animations (100% Native Hardware GPU Driver)
  const logoScale = useRef(new Animated.Value(0.92)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const scooterProgress = useRef(new Animated.Value(0)).current;
  const hasFinishedRef = useRef(false);
  const onCompleteRef = useRef(onAnimationComplete);
  onCompleteRef.current = onAnimationComplete;

  useEffect(() => {
    // 1. Logo smooth fade & subtle zoom
    Animated.parallel([
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(logoScale, {
        toValue: 1,
        duration: 350,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();

    // 2. Buttery smooth, continuous single-round delivery glide (0% to 100%) - ZERO JERK
    Animated.timing(scooterProgress, {
      toValue: 1,
      duration: 1300,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(() => {
      if (!hasFinishedRef.current) {
        hasFinishedRef.current = true;
        // Seamlessly open app immediately upon reaching destination
        onCompleteRef.current?.();
      }
    });
  }, [logoOpacity, logoScale, scooterProgress]);

  // Scooty horizontal travel distance (100% Native GPU, silky smooth forward glide)
  const scooterTranslateX = scooterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ROAD_WIDTH - SCOOTER_WIDTH + 8],
  });

  // Progress road green fill via GPU translateX (100% Native GPU, perfectly syncs with scooter)
  const roadTranslateX = scooterProgress.interpolate({
    inputRange: [0, 1],
    outputRange: [-ROAD_WIDTH, 0],
  });

  return (
    <View style={styles.container}>
      <View style={styles.centerContainer}>
        {/* Brand Circular Logo (hidden on Fruit Mandi loading screen) */}
        {!IS_FRUIT_MANDI && (
          <Animated.View
            style={[
              styles.logoWrapper,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={require('../../../assets/images/logo.png')}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </Animated.View>
        )}

        {/* Brand Title */}
        <Animated.View
          style={[
            styles.brandTextContainer,
            IS_FRUIT_MANDI && styles.brandTextContainerFruitMandi,
            { opacity: logoOpacity },
          ]}
        >
          <Text style={styles.brandTitle}>{APP_NAME}</Text>
        </Animated.View>

        {/* Delivery Scooty & Road Animation Area */}
        <View style={styles.deliveryContainer}>
          {/* Moving Scooter with Delivery Boy — Pure continuous horizontal glide */}
          <View style={[styles.scooterTrack, { width: ROAD_WIDTH }]}>
            <Animated.View
              style={[
                styles.scooterWrapper,
                {
                  transform: [{ translateX: scooterTranslateX }],
                },
              ]}
            >
              <Image
                source={require('../../../assets/images/delivery_scooter.png')}
                style={styles.scooterImage}
                resizeMode="contain"
              />
            </Animated.View>
          </View>

          {/* Road Track & Progress Fill (100% Native Hardware Driven) */}
          <View style={[styles.roadTrack, { width: ROAD_WIDTH }]}>
            <View style={styles.roadTrackInner}>
              <Animated.View
                style={[
                  styles.roadFill,
                  {
                    width: ROAD_WIDTH,
                    transform: [{ translateX: roadTranslateX }],
                  },
                ]}
              />
            </View>
            {/* Destination Pin */}
            <View style={styles.destinationPin}>
              <Ionicons name="location-sharp" size={14} color="#059669" />
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerContainer: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  logoWrapper: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#064E3B',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
    borderWidth: 1.5,
    borderColor: '#F1F5F9',
  },
  logoImage: {
    width: 130,
    height: 130,
  },
  brandTextContainer: {
    alignItems: 'center',
    marginTop: 18,
  },
  brandTextContainerFruitMandi: {
    marginTop: 0,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '900',
    color: '#064E3B',
    letterSpacing: -0.4,
  },
  deliveryContainer: {
    marginTop: 36,
    alignItems: 'center',
  },
  scooterTrack: {
    height: SCOOTER_HEIGHT,
    justifyContent: 'flex-end',
    position: 'relative',
  },
  scooterWrapper: {
    width: SCOOTER_WIDTH,
    height: SCOOTER_HEIGHT,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  scooterImage: {
    width: SCOOTER_WIDTH,
    height: SCOOTER_HEIGHT,
  },
  roadTrack: {
    height: 4,
    backgroundColor: '#E2E8F0',
    borderRadius: 2,
    position: 'relative',
    marginTop: 2,
    justifyContent: 'center',
  },
  roadTrackInner: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
    overflow: 'hidden',
  },
  roadFill: {
    height: '100%',
    backgroundColor: '#059669',
    borderRadius: 2,
  },
  destinationPin: {
    position: 'absolute',
    right: -6,
    top: -14,
  },
});
