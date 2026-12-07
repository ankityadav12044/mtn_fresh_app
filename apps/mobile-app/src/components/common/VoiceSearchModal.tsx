import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Modal,
  Animated,
  Easing,
  Dimensions,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Dynamically require ExpoSpeechRecognitionModule so that missing native modules in Expo Go never crash the app
let ExpoSpeechRecognitionModule: any = null;
try {
  const speechPkg = require('expo-speech-recognition');
  if (speechPkg && speechPkg.ExpoSpeechRecognitionModule) {
    ExpoSpeechRecognitionModule = speechPkg.ExpoSpeechRecognitionModule;
  }
} catch (_) {
  ExpoSpeechRecognitionModule = null;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

const VOICE_SUGGESTIONS = [
  { text: 'Amul Taaza Milk', icon: 'water' },
  { text: 'Shimla Royal Apple', icon: 'nutrition' },
  { text: 'Aashirvaad Atta', icon: 'leaf' },
  { text: 'Fresh Farm Spinach', icon: 'leaf-outline' },
  { text: 'Pink Dragonfruit', icon: 'sparkles' },
  { text: 'Cold Drinks & Chips', icon: 'fast-food' },
];

interface VoiceSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onVoiceResult: (query: string) => void;
}

export const VoiceSearchModal: React.FC<VoiceSearchModalProps> = ({
  visible,
  onClose,
  onVoiceResult,
}) => {
  const insets = useSafeAreaInsets();
  const [spokenText, setSpokenText] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Animated Ripple Sound Waves
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;
  const wave3 = useRef(new Animated.Value(0)).current;
  const micScale = useRef(new Animated.Value(1)).current;

  // Native Speech Recognition Event Listeners (only attached if native module is linked)
  useEffect(() => {
    if (!visible || !ExpoSpeechRecognitionModule?.addListener) return;

    let subStart: any = null;
    let subEnd: any = null;
    let subResult: any = null;
    let subError: any = null;

    try {
      subStart = ExpoSpeechRecognitionModule.addListener('start', () => {
        setIsListening(true);
        setErrorMessage(null);
      });

      subEnd = ExpoSpeechRecognitionModule.addListener('end', () => {
        setIsListening(false);
      });

      subResult = ExpoSpeechRecognitionModule.addListener('result', (event: any) => {
        const transcript = event.results?.[0]?.transcript || '';
        const cleanTranscript = transcript.trim();
        if (cleanTranscript) {
          setSpokenText(cleanTranscript);
        }

        if (event.isFinal && cleanTranscript) {
          setIsListening(false);
          setTimeout(() => {
            onVoiceResult(cleanTranscript);
            onClose();
          }, 450);
        }
      });

      subError = ExpoSpeechRecognitionModule.addListener('error', (event: any) => {
        console.log('Speech Recognition Error:', event?.error, event?.message);
        if (event?.error === 'not-allowed') {
          setErrorMessage('Microphone permission was denied. Please allow microphone in settings.');
        } else if (event?.error === 'no-speech') {
          setErrorMessage('No speech detected. Please speak louder or tap mic again.');
        } else {
          setErrorMessage('Listening interrupted. Tap mic to retry.');
        }
        setIsListening(false);
      });
    } catch (e) {
      console.warn('Could not register speech listeners:', e);
    }

    return () => {
      try {
        subStart?.remove?.();
        subEnd?.remove?.();
        subResult?.remove?.();
        subError?.remove?.();
      } catch (_) {}
    };
  }, [visible, onVoiceResult, onClose]);

  // Start Real Native Speech Recognition
  const startSpeechRecognition = async () => {
    setErrorMessage(null);
    setSpokenText(null);

    if (!ExpoSpeechRecognitionModule) {
      setIsListening(false);
      setErrorMessage(
        'Voice Search requires a standalone APK build. Expo Go does not include custom native speech modules.'
      );
      return;
    }

    try {
      try {
        await ExpoSpeechRecognitionModule.abort();
      } catch (_) {}

      // Request native microphone permissions
      const perm = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!perm.granted) {
        setErrorMessage('Microphone permission not granted. Please enable it in Settings.');
        setIsListening(false);
        return;
      }

      setIsListening(true);

      ExpoSpeechRecognitionModule.start({
        lang: 'en-IN',
        interimResults: true,
        continuous: false,
      });
    } catch (err: any) {
      console.warn('Error starting native speech recognition:', err);
      setErrorMessage('Speech recognition not available. Tap mic to retry.');
      setIsListening(false);
    }
  };

  useEffect(() => {
    if (visible) {
      startSpeechRecognition();

      // Start continuous sound wave ripple animation
      const createWaveAnimation = (animVal: Animated.Value, delay: number) => {
        return Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(animVal, {
              toValue: 1,
              duration: 1600,
              easing: Easing.out(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(animVal, {
              toValue: 0,
              duration: 0,
              useNativeDriver: true,
            }),
          ])
        );
      };

      const micPulse = Animated.loop(
        Animated.sequence([
          Animated.timing(micScale, {
            toValue: 1.12,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
          Animated.timing(micScale, {
            toValue: 1,
            duration: 750,
            easing: Easing.inOut(Easing.ease),
            useNativeDriver: true,
          }),
        ])
      );

      const anim1 = createWaveAnimation(wave1, 0);
      const anim2 = createWaveAnimation(wave2, 500);
      const anim3 = createWaveAnimation(wave3, 1000);

      anim1.start();
      anim2.start();
      anim3.start();
      micPulse.start();

      return () => {
        anim1.stop();
        anim2.stop();
        anim3.stop();
        micPulse.stop();
        try {
          ExpoSpeechRecognitionModule?.abort?.();
        } catch (_) {}
      };
    } else {
      try {
        ExpoSpeechRecognitionModule?.abort?.();
      } catch (_) {}
    }
  }, [visible]);

  const handleSelectSuggestion = (text: string) => {
    try {
      ExpoSpeechRecognitionModule?.abort?.();
    } catch (_) {}
    setSpokenText(text);
    setIsListening(false);

    // Auto submit recognized query after brief visual confirmation
    setTimeout(() => {
      onVoiceResult(text);
      onClose();
    }, 450);
  };

  const handleMicTap = () => {
    startSpeechRecognition();
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        {/* Backdrop dismiss */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />

        {/* Modal Sheet Content */}
        <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 20 }]}>
          {/* Top Drag Indicator & Close */}
          <View style={styles.topHeader}>
            <View style={styles.titleGroup}>
              <View style={styles.voiceBadge}>
                <Ionicons name="mic" size={13} color="#065F46" />
                <Text style={styles.voiceBadgeText}>VOICE SEARCH</Text>
              </View>
              <Text style={styles.modalTitle}>What are you looking for?</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={styles.closeBtn}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Central Animated Mic & Waves */}
          <View style={styles.micSection}>
            {/* Wave 1 */}
            <Animated.View
              style={[
                styles.rippleWave,
                {
                  transform: [
                    {
                      scale: wave1.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 2.1],
                      }),
                    },
                  ],
                  opacity: wave1.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [0.6, 0.3, 0],
                  }),
                },
              ]}
            />

            {/* Wave 2 */}
            <Animated.View
              style={[
                styles.rippleWave,
                {
                  transform: [
                    {
                      scale: wave2.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.75],
                      }),
                    },
                  ],
                  opacity: wave2.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [0.7, 0.35, 0],
                  }),
                },
              ]}
            />

            {/* Wave 3 */}
            <Animated.View
              style={[
                styles.rippleWave,
                {
                  transform: [
                    {
                      scale: wave3.interpolate({
                        inputRange: [0, 1],
                        outputRange: [1, 1.4],
                      }),
                    },
                  ],
                  opacity: wave3.interpolate({
                    inputRange: [0, 0.7, 1],
                    outputRange: [0.8, 0.4, 0],
                  }),
                },
              ]}
            />

            {/* Main Center Mic Button */}
            <Animated.View style={{ transform: [{ scale: micScale }] }}>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleMicTap}
                style={styles.micCenterBtn}
              >
                <Ionicons name="mic" size={38} color="#FFFFFF" />
              </TouchableOpacity>
            </Animated.View>
          </View>

          {/* Live Status or Recognized Speech Text */}
          <View style={styles.statusBox}>
            {spokenText ? (
              <View style={styles.recognizedRow}>
                <Ionicons name="checkmark-circle" size={18} color="#059669" />
                <Text style={styles.recognizedText}>"{spokenText}"</Text>
              </View>
            ) : errorMessage ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle" size={18} color="#EF4444" />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : (
              <View style={styles.listeningRow}>
                <View style={styles.pulsingDot} />
                <Text style={styles.listeningText}>
                  {isListening ? 'Listening to your voice... Speak now' : 'Tap mic to start speaking'}
                </Text>
              </View>
            )}
            <Text style={styles.subHintText}>
              Say any grocery item in Hindi or English (e.g. Milk, Atta, Seb, Chips)
            </Text>
          </View>

          {/* Quick Voice Suggestions */}
          <View style={styles.suggestionsContainer}>
            <Text style={styles.suggestionsHeader}>Or tap to search instantly:</Text>
            <View style={styles.chipsGrid}>
              {VOICE_SUGGESTIONS.map((sug, idx) => (
                <TouchableOpacity
                  key={idx}
                  activeOpacity={0.8}
                  onPress={() => handleSelectSuggestion(sug.text)}
                  style={styles.suggestionChip}
                >
                  <Ionicons name={sug.icon as any} size={13} color="#065F46" />
                  <Text style={styles.suggestionChipText}>{sug.text}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 18,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  titleGroup: {
    flex: 1,
  },
  voiceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignSelf: 'flex-start',
    marginBottom: 6,
  },
  voiceBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#065F46',
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  micSection: {
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 8,
  },
  rippleWave: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#34D399',
  },
  micCenterBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#065F46',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#065F46',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  statusBox: {
    alignItems: 'center',
    marginBottom: 20,
  },
  listeningRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pulsingDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: '#EF4444',
  },
  listeningText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  recognizedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recognizedText: {
    fontSize: 17,
    fontWeight: '900',
    color: '#065F46',
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  errorText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#EF4444',
    textAlign: 'center',
  },
  subHintText: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
  suggestionsContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  suggestionsHeader: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 10,
  },
  chipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  suggestionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  suggestionChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
});
