import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  Image,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { fetchProductsByTitle, fetchNewFindsTitles } from '@/services/api';
import { AppProduct } from '@/constants/products';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface DiscoveryCardItem {
  id: string;
  titleKey: 'title1' | 'title2' | 'title3' | 'title4' | 'title5' | 'title6';
  dtitleFlag: string;
  title: string;
  subtitle: string;
  img1: string;
  img2: string;
  moreCount: string;
  themeColor: string;
  bgGradient: readonly [string, string];
  borderColor: string;
  categoryId: string;
}

function parseCardTitle(rawTitle?: string): { title: string; subtitle: string } {
  if (!rawTitle || !rawTitle.trim()) {
    return { title: '', subtitle: '' };
  }
  const clean = rawTitle.trim();

  // 1. Any "... Special ..." title (case-insensitive)
  // e.g. "Pooja Special Fruits" -> title: "Pooja Special", subtitle: "Fruits"
  // e.g. "Pooja Special Vegetables" -> title: "Pooja Special", subtitle: "Vegetables"
  // e.g. "Akshat Special Fruits & vegitables" -> title: "Akshat Special", subtitle: "Fruits & vegitables"
  const specialMatch = clean.match(/^(.+?\bspecial\b)\s*(.*)$/i);
  if (specialMatch) {
    const mainTitle = specialMatch[1].trim();
    const overText = specialMatch[2].replace(/^[-:,\s]+/, '').trim();
    return {
      title: mainTitle,
      subtitle: overText,
    };
  }

  // 2. Comma or pipe separated (e.g. "Chicken, Meat & Fish")
  if (clean.includes(',')) {
    const parts = clean.split(',');
    return {
      title: parts[0].trim(),
      subtitle: parts.slice(1).join(',').trim(),
    };
  }
  if (clean.includes('|')) {
    const parts = clean.split('|');
    return {
      title: parts[0].trim(),
      subtitle: parts.slice(1).join('|').trim(),
    };
  }

  // 3. If contains "&" with 3 or more words
  const words = clean.split(/\s+/);
  if (words.length >= 3 && clean.includes('&')) {
    const parts = clean.split('&');
    return {
      title: parts[0].trim(),
      subtitle: '& ' + parts.slice(1).join('&').trim(),
    };
  }

  // 4. If exactly 2 words (e.g. "Daily Essentials", "Dry Fruits") -> Word 1 is title, Word 2 is subtitle
  if (words.length === 2) {
    return {
      title: words[0].trim(),
      subtitle: words[1].trim(),
    };
  }

  // 5. If 3 or more words without delimiter, split first 2 words as title, rest as subtitle
  if (words.length > 2) {
    return {
      title: words.slice(0, 2).join(' '),
      subtitle: words.slice(2).join(' '),
    };
  }

  // 6. Single word -> no subtitle
  return {
    title: clean,
    subtitle: '',
  };
}

interface DiscoveryCardMeta {
  id: string;
  titleKey: 'title1' | 'title2' | 'title3' | 'title4' | 'title5' | 'title6';
  dtitleFlag: string;
  defaultTitle: string;
  themeColor: string;
  bgGradient: readonly [string, string];
  borderColor: string;
  categoryId: string;
}

const DISCOVERY_CARDS_META: DiscoveryCardMeta[] = [
  {
    id: 'df_pooja_fruits',
    titleKey: 'title1',
    dtitleFlag: 'dtitle1',
    defaultTitle: 'Pooja Special Fruits',
    themeColor: '#B45309',
    bgGradient: ['#FFFBEB', '#FEF3C7'],
    borderColor: '#FDE68A',
    categoryId: 'fruits',
  },
  {
    id: 'df_pooja_veg',
    titleKey: 'title2',
    dtitleFlag: 'dtitle2',
    defaultTitle: 'Pooja Special Vegetables',
    themeColor: '#BE123C',
    bgGradient: ['#FFF1F2', '#FFE4E6'],
    borderColor: '#FECDD3',
    categoryId: 'vegetables',
  },
  {
    id: 'df_daily_essentials',
    titleKey: 'title3',
    dtitleFlag: 'dtitle3',
    defaultTitle: 'Daily Essentials',
    themeColor: '#047857',
    bgGradient: ['#F0FDF4', '#DCFCE7'],
    borderColor: '#BBF7D0',
    categoryId: 'vegetables',
  },
  {
    id: 'df_milk_dairy',
    titleKey: 'title4',
    dtitleFlag: 'dtitle4',
    defaultTitle: 'Special Collection',
    themeColor: '#1D4ED8',
    bgGradient: ['#EFF6FF', '#DBEAFE'],
    borderColor: '#BFDBFE',
    categoryId: 'fruits',
  },
  {
    id: 'df_meat_fish',
    titleKey: 'title5',
    dtitleFlag: 'dtitle5',
    defaultTitle: 'Chicken, Meat & Fish',
    themeColor: '#DC2626',
    bgGradient: ['#FEF2F2', '#FEE2E2'],
    borderColor: '#FECACA',
    categoryId: 'non-veg',
  },
  {
    id: 'df_dry_fruits',
    titleKey: 'title6',
    dtitleFlag: 'dtitle6',
    defaultTitle: 'Dry Fruits',
    themeColor: '#B45309',
    bgGradient: ['#FFFBEB', '#FEF3C7'],
    borderColor: '#FDE68A',
    categoryId: 'dryfruits',
  },
];

const DiscoverNewFindsComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('discover_new_finds');
  const [cards, setCards] = useState<DiscoveryCardItem[]>([]);

  useEffect(() => {
    let isMounted = true;

    Promise.all([
      fetchNewFindsTitles(),
      fetchProductsByTitle('dtitle1'),
      fetchProductsByTitle('dtitle2'),
      fetchProductsByTitle('dtitle3'),
      fetchProductsByTitle('dtitle4'),
      fetchProductsByTitle('dtitle5'),
      fetchProductsByTitle('dtitle6'),
    ]).then(([headerTitles, d1, d2, d3, d4, d5, d6]) => {
      if (!isMounted) return;

      const prodsMap: Record<string, AppProduct[]> = {
        dtitle1: d1,
        dtitle2: d2,
        dtitle3: d3,
        dtitle4: d4,
        dtitle5: d5,
        dtitle6: d6,
      };

      const activeCards: DiscoveryCardItem[] = [];

      DISCOVERY_CARDS_META.forEach((meta) => {
        const prods = prodsMap[meta.dtitleFlag] || [];
        // Only include cards that have REAL live products in the database!
        if (prods.length > 0) {
          const rawTitle = (headerTitles && headerTitles[meta.titleKey]?.trim()) || meta.defaultTitle;
          const parsed = parseCardTitle(rawTitle);

          activeCards.push({
            id: meta.id,
            titleKey: meta.titleKey,
            dtitleFlag: meta.dtitleFlag,
            title: parsed.title,
            subtitle: parsed.subtitle,
            img1: prods[0].image,
            img2: prods[1]?.image || prods[0].image,
            moreCount: `+${prods.length} more`,
            themeColor: meta.themeColor,
            bgGradient: meta.bgGradient,
            borderColor: meta.borderColor,
            categoryId: meta.categoryId,
          });
        }
      });

      setCards(activeCards);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleCardPress = (card: DiscoveryCardItem) => {
    router.push({
      pathname: '/collection-details',
      params: {
        id: card.id,
        title: card.subtitle ? `${card.title} ${card.subtitle}` : card.title,
      },
    });
  };

  if (cards.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <View style={styles.leftHeader}>
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Discover New Finds'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>
              {headerInfo.subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {/* Dual-Image Showcase Horizontal Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        decelerationRate="fast"
        nestedScrollEnabled={true}
        overScrollMode="never"
        removeClippedSubviews={true}
      >
        {cards.map((item) => (
          <TouchableOpacity
            key={item.id}
            activeOpacity={0.88}
            onPress={() => handleCardPress(item)}
            style={styles.cardContainer}
          >
            <LinearGradient
              colors={item.bgGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.cardGradient, { borderColor: item.borderColor }]}
            >
              {/* Header Title & Subtitle */}
              <View style={styles.cardHeader}>
                <Text
                  style={[styles.cardTitle, { color: item.themeColor }]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                {item.subtitle ? (
                  <Text style={styles.cardSubtitle} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                ) : null}
              </View>

              {/* 2-Image Preview Row */}
              <View style={styles.dualImageRow}>
                {/* Image 1 */}
                <View style={styles.imageBox}>
                  <Image
                    source={{ uri: item.img1 }}
                    style={styles.previewImage}
                    resizeMode="cover"
                    fadeDuration={0}
                  />
                </View>

                {/* Image 2 with Count Overlay Badge */}
                <View style={styles.imageBox}>
                  <Image
                    source={{ uri: item.img2 }}
                    style={styles.previewImage}
                    resizeMode="cover"
                    fadeDuration={0}
                  />
                  <View style={styles.moreBadge}>
                    <Text style={styles.moreBadgeText}>{item.moreCount}</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

export const DiscoverNewFinds = React.memo(DiscoverNewFindsComponent);

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  leftHeader: {
    flex: 1,
    paddingRight: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    fontWeight: '500',
  },
  seeAllBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  scrollContent: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 12,
  },
  cardContainer: {
    width: 164,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  cardGradient: {
    padding: 10,
    borderRadius: 18,
    borderWidth: 1.5,
  },
  cardHeader: {
    marginBottom: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '900',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  dualImageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  imageBox: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.06)',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  moreBadge: {
    position: 'absolute',
    bottom: 4,
    left: 4,
    right: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    paddingVertical: 2,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  moreBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#1E293B',
  },
});
