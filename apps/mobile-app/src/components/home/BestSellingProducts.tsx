import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  Dimensions,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  fetchBestSellingCards,
} from '@/services/api';
import { AppProduct } from '@/constants/products';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BOX_H_PAD = 12;    // left + right padding of outer container
const COL_GAP = 7;       // gap between columns
const BOX_WIDTH = Math.floor((SCREEN_WIDTH - BOX_H_PAD * 2 - COL_GAP * 2) / 3);

// 6 vibrant colorful backgrounds and matching pills for each grid box
const BOX_COLORS = [
  { bg: '#E8F5E9', accent: '#2E7D32', pillBg: '#C8E6C9', pillText: '#1B5E20' },   // Green
  { bg: '#E3F2FD', accent: '#1565C0', pillBg: '#BBDEFB', pillText: '#0D47A1' },   // Blue
  { bg: '#FFF3E0', accent: '#E65100', pillBg: '#FFE0B2', pillText: '#E65100' },   // Orange
  { bg: '#FCE4EC', accent: '#C62828', pillBg: '#F8BBD0', pillText: '#880E4F' },   // Pink
  { bg: '#F3E5F5', accent: '#6A1B9A', pillBg: '#E1BEE7', pillText: '#4A148C' },   // Purple
  { bg: '#E0F7FA', accent: '#00695C', pillBg: '#B2EBF2', pillText: '#004D40' },   // Teal
];

export interface BestSellingProductsProps {
  currentProductId?: string;
  title?: string;
  subtitle?: string;
  containerStyle?: StyleProp<ViewStyle>;
}

interface BestSellingGridItem {
  id: string;
  slotIndex: number;
  titleIndex: number;
  flag: string; // 'btitle1'..'btitle6'
  cardTitle: string;
  products: AppProduct[];
  totalCount: number;
}

// Single colorful category box
const CategoryBox: React.FC<{
  data: BestSellingGridItem;
  colorIndex: number;
  isLast: boolean;
  onPress: () => void;
}> = ({ data, colorIndex, isLast, onPress }) => {
  const color = BOX_COLORS[colorIndex % BOX_COLORS.length];
  const displayProducts = data.products.slice(0, 4);
  const moreCount = data.totalCount - 4;
  const imgSize = Math.floor((BOX_WIDTH - 17) / 2);

  return (
    <TouchableOpacity
      activeOpacity={0.82}
      onPress={onPress}
      style={[styles.gridBox, { backgroundColor: color.bg }, !isLast && styles.boxMarginRight]}
    >
      {/* 2×2 Product Image Grid */}
      <View style={styles.imageGrid}>
        {[0, 1, 2, 3].map((i) => {
          const product = displayProducts[i];
          return (
            <View key={i} style={[styles.imgWrapper, { width: imgSize, height: imgSize }]}>
              {product ? (
                <Image
                  source={{ uri: product.image }}
                  style={styles.productImg}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.productImg, { backgroundColor: '#E2E8F0' }]} />
              )}
            </View>
          );
        })}
      </View>

      {/* Fixed-height Badge Slot so title line 1 is 100% aligned across all cards */}
      <View style={styles.badgeSlot}>
        {moreCount > 0 && (
          <View style={[styles.moreBadge, { backgroundColor: color.pillBg }]}>
            <Text style={[styles.moreBadgeText, { color: color.pillText }]}>
              +{moreCount} more
            </Text>
          </View>
        )}
      </View>

      {/* Card title dynamically set from Dashboard (title1..title6) */}
      <View style={styles.titleSlot}>
        <Text style={[styles.categoryName, { color: '#0F172A' }]} numberOfLines={2}>
          {data.cardTitle}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const BestSellingProductsComponent: React.FC<BestSellingProductsProps> = ({
  title: propTitle,
  subtitle: propSubtitle,
  containerStyle,
}) => {
  const router = useRouter();
  const headerInfo = useSectionHeader('best_selling');
  const title = propTitle || headerInfo.title || '🔥 Best Seller Collection 🔥';
  const subtitle = propSubtitle !== undefined ? propSubtitle : headerInfo.subtitle;

  const [gridData, setGridData] = useState<BestSellingGridItem[]>([]);

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      try {
        // 1. Fetch dynamic 6 cards from API (only btitle1..6 products assigned by admin)
        const cards = await fetchBestSellingCards();

        if (!isMounted) return;

        // 2. Build grid boxes ONLY for cards that have at least 1 assigned product
        const builtItems: BestSellingGridItem[] = [];

        if (Array.isArray(cards)) {
          cards.forEach((cardData) => {
            // ONLY display if at least 1 product is assigned to this bestseller title
            if (cardData && Array.isArray(cardData.products) && cardData.products.length > 0) {
              const titleVal = (cardData.title && cardData.title.trim().length > 0)
                ? cardData.title.trim()
                : `Title ${cardData.titleIndex}`;

              builtItems.push({
                id: `bs_slot_${cardData.titleIndex}`,
                slotIndex: cardData.slotIndex,
                titleIndex: cardData.titleIndex,
                flag: cardData.flag,
                cardTitle: titleVal,
                products: cardData.products,
                totalCount: cardData.products.length,
              });
            }
          });
        }

        if (!isMounted) return;
        setGridData(builtItems);
      } catch {
        // silently fail
      }
    };

    load();
    return () => { isMounted = false; };
  }, []);

  const handleBoxPress = (item: BestSellingGridItem) => {
    if (item.flag) {
      router.push({
        pathname: '/collection-details',
        params: {
          id: `best_selling_title${item.titleIndex}`,
          title: item.cardTitle,
          flag: item.flag,
        },
      });
    }
  };

  // Hide the entire section cleanly if no products assigned to any best selling box
  if (gridData.length === 0) return null;

  return (
    <View style={[styles.container, containerStyle]}>
      {/* Section Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
        </View>
      </View>

      {/* Grid: 3 columns per row — rendered row by row */}
      <View style={styles.gridOuter}>
        {(() => {
          const rows: BestSellingGridItem[][] = [];
          for (let i = 0; i < gridData.length; i += 3) {
            rows.push(gridData.slice(i, i + 3));
          }
          return rows.map((row, ri) => (
            <View key={ri} style={styles.gridRow}>
              {row.map((item, ci) => (
                <CategoryBox
                  key={item.id}
                  data={item}
                  colorIndex={gridData.indexOf(item)}
                  isLast={ci === row.length - 1}
                  onPress={() => handleBoxPress(item)}
                />
              ))}
            </View>
          ));
        })()}
      </View>
    </View>
  );
};


export const BestSellingProducts = React.memo(BestSellingProductsComponent);

const styles = StyleSheet.create({
  container: {
    paddingTop: 18,
    paddingBottom: 18,
    backgroundColor: '#FFFFFF',
    marginTop: 10,
    marginBottom: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#F1F5F9',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: BOX_H_PAD,
    marginBottom: 14,
  },
  headerLeft: {
    flex: 1,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '400',
  },
  // 3-column grid outer wrapper
  gridOuter: {
    paddingHorizontal: BOX_H_PAD,
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  gridBox: {
    width: BOX_WIDTH,
    borderRadius: 12,
    padding: 7,
    position: 'relative',
  },
  boxMarginRight: {
    marginRight: COL_GAP,
  },
  // 2×2 product images inside a box
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    marginBottom: 2,
  },
  imgWrapper: {
    width: (BOX_WIDTH - 17) / 2,   // 2 per row, minus padding & gap
    height: (BOX_WIDTH - 17) / 2,
    borderRadius: 6,
    overflow: 'hidden',
    backgroundColor: '#fff',
  },
  productImg: {
    width: '100%',
    height: '100%',
    borderRadius: 6,
  },
  // Fixed vertical badge slot height (20px) to keep text positions perfectly uniform
  badgeSlot: {
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 4,
  },
  moreBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: -0.1,
  },
  // Fixed vertical title slot height (28px) so line 1 starts at exact same Y for all cards
  titleSlot: {
    height: 28,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  categoryName: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 14,
  },
  // Skeleton
  skeletonImg: {
    width: (BOX_WIDTH - 17) / 2,
    height: (BOX_WIDTH - 17) / 2,
    borderRadius: 6,
  },
  skeletonNameBar: {
    height: 12,
    borderRadius: 4,
    width: '70%',
    alignSelf: 'center',
  },
});

