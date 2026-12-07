import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  Dimensions,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Ionicons,
  MaterialCommunityIcons,
  FontAwesome5,
} from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import {
  fetchWhatsAppSettingsApi,
  DEFAULT_WHATSAPP_SETTINGS,
  WhatsAppSettings,
  WhatsAppTopic,
} from "@/services/api";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

interface StoreStatus {
  isOnline: boolean;
  statusText: string;
  badgeColor: string;
  dotColor: string;
  borderColor: string;
  bgColor: string;
}

/**
 * Calculates whether customer support is currently Online or Away
 * based on shop operating hours (e.g. "10:00 AM – 7:00 PM").
 */
function computeStoreOnlineStatus(timingStr?: string): StoreStatus {
  if (!timingStr) {
    return {
      isOnline: true,
      statusText: "Online",
      badgeColor: "#065F46",
      dotColor: "#10B981",
      borderColor: "#A7F3D0",
      bgColor: "#ECFDF5",
    };
  }

  try {
    const match = timingStr.match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)\s*[-–—to]+\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)/i);

    if (match) {
      let startH = parseInt(match[1], 10);
      const startM = match[2] ? parseInt(match[2], 10) : 0;
      const startPeriod = match[3].toUpperCase();

      let endH = parseInt(match[4], 10);
      const endM = match[5] ? parseInt(match[5], 10) : 0;
      const endPeriod = match[6].toUpperCase();

      if (startPeriod === "PM" && startH !== 12) startH += 12;
      if (startPeriod === "AM" && startH === 12) startH = 0;

      if (endPeriod === "PM" && endH !== 12) endH += 12;
      if (endPeriod === "AM" && endH === 12) endH = 0;

      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const startMinutes = startH * 60 + startM;
      const endMinutes = endH * 60 + endM;

      const isOnline = currentMinutes >= startMinutes && currentMinutes < endMinutes;

      if (isOnline) {
        return {
          isOnline: true,
          statusText: "Online",
          badgeColor: "#065F46",
          dotColor: "#10B981",
          borderColor: "#A7F3D0",
          bgColor: "#ECFDF5",
        };
      } else {
        const openTime = `${match[1]}:${match[2] || "00"} ${match[3].toUpperCase()}`;
        return {
          isOnline: false,
          statusText: `Away • Opens ${openTime}`,
          badgeColor: "#C2410C",
          dotColor: "#EA580C",
          borderColor: "#FED7AA",
          bgColor: "#FFF7ED",
        };
      }
    }
  } catch (e) {
    console.warn("Error parsing store timing:", e);
  }

  return {
    isOnline: true,
    statusText: "Online",
    badgeColor: "#065F46",
    dotColor: "#10B981",
    borderColor: "#A7F3D0",
    bgColor: "#ECFDF5",
  };
}

export default function WhatsAppScreen() {
  const insets = useSafeAreaInsets();
  const [settings, setSettings] = useState<WhatsAppSettings>(DEFAULT_WHATSAPP_SETTINGS);
  const [refreshing, setRefreshing] = useState(false);

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchWhatsAppSettingsApi();
      setSettings(data);
    } catch (err) {
      console.warn("Could not load dynamic whatsapp settings:", err);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Recalculate auto-online status dynamically based on current time & shop timing
  const storeStatus = useMemo(() => {
    return computeStoreOnlineStatus(settings.timingTitle);
  }, [settings.timingTitle]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadSettings();
    setRefreshing(false);
  };

  const openWhatsApp = (customMessage?: string) => {
    const text = customMessage || settings.defaultMessage;
    const targetPhone = settings.phoneNumber;
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}`;

    Linking.openURL(url).catch(() => {
      Alert.alert(
        "WhatsApp Not Found",
        "Please ensure WhatsApp is installed on your device or contact us via direct call.",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Call Us",
            onPress: () => Linking.openURL(`tel:+${targetPhone}`),
          },
        ],
      );
    });
  };

  const handleCall = () => {
    const targetPhone = settings.phoneNumber;
    Linking.openURL(`tel:+${targetPhone}`).catch(() => {
      Alert.alert("Unable to Call", "Phone dialer could not be opened.");
    });
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>WhatsApp Support</Text>
          <Text style={styles.headerSubtitle}>
            Direct instant assistance & orders
          </Text>
        </View>
        {/* Smart Auto-Timing Online/Away Badge */}
        <View
          style={[
            styles.liveBadge,
            {
              backgroundColor: storeStatus.bgColor,
              borderColor: storeStatus.borderColor,
            },
          ]}
        >
          <View
            style={[
              styles.pulseDot,
              { backgroundColor: storeStatus.dotColor },
            ]}
          />
          <Text
            style={[
              styles.liveBadgeText,
              { color: storeStatus.badgeColor },
            ]}
          >
            {storeStatus.statusText}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#059669"]}
            tintColor="#059669"
          />
        }
      >
        {/* Dynamic Hero Card */}
        <LinearGradient
          colors={["#075E54", "#128C7E", "#25D366"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroIconCircle}>
            <Ionicons name="logo-whatsapp" size={42} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>{settings.heroTitle}</Text>
          <Text style={styles.heroSubtitle}>{settings.heroSubtitle}</Text>

          <TouchableOpacity
            style={styles.mainChatBtn}
            activeOpacity={0.88}
            onPress={() => openWhatsApp()}
          >
            <Ionicons name="logo-whatsapp" size={22} color="#075E54" />
            <Text style={styles.mainChatBtnText}>Start WhatsApp Chat</Text>
          </TouchableOpacity>
        </LinearGradient>

        {/* Operating Hours & Promise */}
        <View style={styles.infoRow}>
          <View style={styles.infoItem}>
            <Ionicons name="time-outline" size={18} color="#065F46" />
            <View>
              <Text style={styles.infoItemTitle}>{settings.timingTitle}</Text>
              <Text style={styles.infoItemSub}>{settings.timingSubtitle}</Text>
            </View>
          </View>
          <View style={styles.infoDivider} />
          <View style={styles.infoItem}>
            <Ionicons name="flash-outline" size={18} color="#065F46" />
            <View>
              <Text style={styles.infoItemTitle}>{settings.responseTitle}</Text>
              <Text style={styles.infoItemSub}>{settings.responseSubtitle}</Text>
            </View>
          </View>
        </View>

        {/* Dynamic Quick Topic Chips / Features */}
        <Text style={styles.sectionHeader}>What can we help you with?</Text>
        <View style={styles.topicsGrid}>
          {settings.topics.map((topic) => (
            <TouchableOpacity
              key={topic.id}
              style={styles.topicCard}
              activeOpacity={0.75}
              onPress={() => openWhatsApp(topic.message)}
            >
              <View style={styles.topicIconWrap}>
                {topic.isMaterial || topic.icon === 'cash-refund' ? (
                  <MaterialCommunityIcons
                    name={(topic.icon || 'cash-refund') as any}
                    size={22}
                    color="#065F46"
                  />
                ) : (
                  <Ionicons
                    name={topic.icon as any}
                    size={22}
                    color="#065F46"
                  />
                )}
              </View>
              <View style={styles.topicTextContainer}>
                <Text style={styles.topicTitle}>{topic.title}</Text>
                <Text style={styles.topicSubtitle}>{topic.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </TouchableOpacity>
          ))}
        </View>

        {/* Alternative Call Support */}
        <View style={styles.callSupportCard}>
          <View style={styles.callTextWrap}>
            <Text style={styles.callTitle}>Prefer a direct call?</Text>
            <Text style={styles.callSubtitle}>{settings.displayPhone}</Text>
          </View>
          <TouchableOpacity
            style={styles.callBtn}
            activeOpacity={0.8}
            onPress={handleCall}
          >
            <Ionicons name="call" size={16} color="#FFFFFF" />
            <Text style={styles.callBtnText}>Call Now</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0F172A",
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 12.5,
    color: "#64748B",
    fontWeight: "500",
    marginTop: 2,
  },
  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#ECFDF5",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#A7F3D0",
    gap: 6,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  liveBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#065F46",
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 110,
  },
  heroCard: {
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    shadowColor: "#128C7E",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 8,
    marginBottom: 16,
  },
  heroIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  heroTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: "#FFFFFF",
    textAlign: "center",
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13.5,
    color: "#E0F2FE",
    textAlign: "center",
    lineHeight: 19,
    paddingHorizontal: 10,
    marginBottom: 20,
  },
  mainChatBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#FFFFFF",
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 30,
    gap: 10,
    width: "100%",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  mainChatBtnText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#075E54",
    letterSpacing: 0.2,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  infoItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  infoDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#E2E8F0",
    marginHorizontal: 10,
  },
  infoItemTitle: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  infoItemSub: {
    fontSize: 11,
    color: "#64748B",
    fontWeight: "500",
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: "800",
    color: "#1E293B",
    marginBottom: 12,
    letterSpacing: -0.2,
  },
  topicsGrid: {
    gap: 10,
    marginBottom: 16,
  },
  topicCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    gap: 12,
  },
  topicIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#ECFDF5",
    alignItems: "center",
    justifyContent: "center",
  },
  topicTextContainer: {
    flex: 1,
  },
  topicTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0F172A",
    marginBottom: 2,
  },
  topicSubtitle: {
    fontSize: 12,
    color: "#64748B",
    fontWeight: "500",
  },
  callSupportCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },
  callTextWrap: {
    flex: 1,
    marginRight: 10,
  },
  callTitle: {
    fontSize: 13.5,
    fontWeight: "700",
    color: "#0F172A",
  },
  callSubtitle: {
    fontSize: 11.5,
    color: "#64748B",
  },
  callBtn: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#065F46",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  callBtnText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
});
