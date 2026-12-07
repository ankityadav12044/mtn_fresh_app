import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  Platform,
  Animated,
  Easing,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAddress, Address } from '@/context/AddressContext';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

interface LocationSelectModalProps {
  visible: boolean;
  onClose: () => void;
}

export const LocationSelectModal: React.FC<LocationSelectModalProps> = ({
  visible,
  onClose,
}) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    addresses,
    defaultAddress,
    setDefaultAddress,
  } = useAddress();

  const [modalRendered, setModalRendered] = useState(visible);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(450)).current;

  // Separate backdrop fade from bottom sheet slide animation
  useEffect(() => {
    if (visible) {
      setModalRendered(true);
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 220,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.spring(slideAnim, {
          toValue: 0,
          damping: 24,
          mass: 0.85,
          stiffness: 220,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 180,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 450,
          duration: 180,
          easing: Easing.in(Easing.ease),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setModalRendered(false);
      });
    }
  }, [visible, fadeAnim, slideAnim]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 180,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 450,
        duration: 180,
        easing: Easing.in(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const handleSelectAddress = (addressId: string) => {
    setDefaultAddress(addressId);
    handleClose();
  };


  const handleOpenMapPicker = () => {
    handleClose();
    router.push({ pathname: '/location-picker', params: { mode: 'new' } });
  };

  const handleManageAddresses = () => {
    handleClose();
    router.push('/addresses-screen');
  };

  const getAddressIcon = (type: Address['type']) => {
    switch (type) {
      case 'Home':
        return 'home';
      case 'Work':
        return 'briefcase';
      default:
        return 'location';
    }
  };

  return (
    <Modal
      visible={modalRendered}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.modalRoot}>
        {/* Stationary dark backdrop that ONLY fades in, NEVER moves or slides up */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.backdropOverlay,
            { opacity: fadeAnim },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={handleClose}
          />
        </Animated.View>

        {/* Bottom Sheet Card: Only this component slides up cleanly from bottom */}
        <Animated.View
          style={[
            styles.sheetContainer,
            {
              paddingBottom: Math.max(insets.bottom, 16),
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Top Drag Handle Indicator */}
          <View style={styles.dragHandleWrapper}>
            <View style={styles.dragHandle} />
          </View>

          {/* Sheet Header */}
          <View style={styles.header}>
            <View style={styles.headerTextGroup}>
              <Text style={styles.headerTitle}>Select Delivery Location</Text>
              <Text style={styles.headerSubtitle}>
                Choose saved address or set on map
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Quick Action: Set Location on Google Map / Add Address */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenMapPicker}
            style={styles.mapActionCard}
          >
            <View style={styles.mapIconCircle}>
              <Ionicons name="navigate-circle" size={24} color="#065F46" />
            </View>
            <View style={styles.mapActionInfo}>
              <View style={styles.mapActionTitleRow}>
                <Text style={styles.mapActionTitle}>Set Location on Map</Text>
                <View style={styles.mapActionPill}>
                  <Text style={styles.mapActionPillText}>Google Maps</Text>
                </View>
              </View>
              <Text style={styles.mapActionSubtitle}>
                Pin accurate location & add new address
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#065F46" />
          </TouchableOpacity>

          {/* Saved Addresses List */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>SAVED ADDRESSES</Text>
            {addresses.length > 0 && (
              <Text style={styles.addressCountBadge}>{addresses.length} saved</Text>
            )}
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            style={styles.scrollList}
            contentContainerStyle={styles.scrollListContent}
          >
            {addresses.length > 0 ? (
              addresses.map((item) => {
                const isSelected = defaultAddress?.id === item.id;
                const iconName = getAddressIcon(item.type);

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.8}
                    onPress={() => handleSelectAddress(item.id)}
                    style={[
                      styles.addressCard,
                      isSelected && styles.addressCardSelected,
                    ]}
                  >
                    {/* Left Icon Badge */}
                    <View
                      style={[
                        styles.addressIconBox,
                        isSelected && styles.addressIconBoxSelected,
                      ]}
                    >
                      <Ionicons
                        name={iconName}
                        size={18}
                        color={isSelected ? '#065F46' : '#64748B'}
                      />
                    </View>

                    {/* Middle Details */}
                    <View style={styles.addressInfo}>
                      <View style={styles.addressHeaderRow}>
                        <Text style={styles.addressTag}>{item.type}</Text>
                        {isSelected && (
                          <View style={styles.selectedPill}>
                            <Ionicons name="checkmark" size={11} color="#065F46" style={{ marginRight: 2 }} />
                            <Text style={styles.selectedPillText}>SELECTED</Text>
                          </View>
                        )}
                      </View>

                      {Boolean(item.receiverName) && (
                        <Text style={styles.receiverText} numberOfLines={1}>
                          {item.receiverName}
                          {item.receiverPhone ? ` • ${item.receiverPhone}` : ''}
                        </Text>
                      )}

                      <Text style={styles.addressDetailsText} numberOfLines={2}>
                        {item.flatNo ? `${item.flatNo}, ` : ''}
                        {item.street ? `${item.street}, ` : ''}
                        {item.area || ''}
                      </Text>

                      <Text style={styles.cityText} numberOfLines={1}>
                        {item.city}
                        {item.pincode ? ` - ${item.pincode}` : ''}
                      </Text>
                    </View>

                    {/* Right Radio Indicator */}
                    <View style={styles.radioWrapper}>
                      <View
                        style={[
                          styles.radioOuter,
                          isSelected && styles.radioOuterSelected,
                        ]}
                      >
                        {isSelected && <View style={styles.radioInner} />}
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            ) : (
              <View style={styles.emptyCard}>
                <View style={styles.emptyIconCircle}>
                  <Ionicons name="location-outline" size={28} color="#94A3B8" />
                </View>
                <Text style={styles.emptyTitle}>No saved address found</Text>
                <Text style={styles.emptySubtitle}>
                  Set your location on Google Maps to get fresh produce delivered right to your door.
                </Text>
              </View>
            )}
          </ScrollView>

          {/* Footer Action: Manage All Addresses */}
          <View style={styles.footerRow}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleManageAddresses}
              style={styles.manageBtn}
            >
              <Ionicons name="settings-outline" size={15} color="#065F46" style={{ marginRight: 6 }} />
              <Text style={styles.manageBtnText}>Manage all addresses</Text>
              <Ionicons name="chevron-forward" size={14} color="#065F46" style={{ marginLeft: 4 }} />
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdropOverlay: {
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  sheetContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: SCREEN_HEIGHT * 0.82,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  dragHandleWrapper: {
    alignItems: 'center',
    paddingTop: 10,
    paddingBottom: 6,
  },
  dragHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#E2E8F0',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '400',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 12,
  },
  mapActionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.2,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    marginHorizontal: 20,
    marginTop: 10,
    marginBottom: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  mapIconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  mapActionInfo: {
    flex: 1,
  },
  mapActionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mapActionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#065F46',
  },
  mapActionPill: {
    backgroundColor: '#065F46',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 6,
  },
  mapActionPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  mapActionSubtitle: {
    fontSize: 12,
    color: '#047857',
    marginTop: 2,
    fontWeight: '500',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 8,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 0.8,
  },
  addressCountBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  scrollList: {
    maxHeight: SCREEN_HEIGHT * 0.46,
  },
  scrollListContent: {
    paddingHorizontal: 20,
    paddingBottom: 6,
  },
  addressCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  addressCardSelected: {
    backgroundColor: '#F0FDF4',
    borderColor: '#065F46',
    borderWidth: 1.5,
  },
  addressIconBox: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  addressIconBoxSelected: {
    backgroundColor: '#DCFCE7',
    borderColor: '#A7F3D0',
  },
  addressInfo: {
    flex: 1,
    marginRight: 10,
  },
  addressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 3,
  },
  addressTag: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  selectedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
    marginLeft: 8,
  },
  selectedPillText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#065F46',
    letterSpacing: 0.4,
  },
  receiverText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 2,
  },
  addressDetailsText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  cityText: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 2,
  },
  radioWrapper: {
    paddingLeft: 4,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#065F46',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#065F46',
  },
  emptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    paddingHorizontal: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginVertical: 6,
  },
  emptyIconCircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 16,
    maxWidth: 240,
  },
  footerRow: {
    paddingHorizontal: 20,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  manageBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#065F46',
  },
});
