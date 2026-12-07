import React from 'react';
import { StyleSheet, Text, View, ScrollView } from 'react-native';
import { useRecentlyViewed } from '@/context/RecentlyViewedContext';
import { ProductCard } from '@/components/common/ProductCard';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const RecentlyViewedComponent: React.FC = () => {
  const { recentlyViewed } = useRecentlyViewed();
  const headerInfo = useSectionHeader('recently_viewed');

  if (!recentlyViewed || recentlyViewed.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <View>
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Recently Viewed'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>{headerInfo.subtitle}</Text>
          ) : null}
        </View>
      </View>

      {/* Product List Horizontal Carousel */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.productsScrollContent}
        nestedScrollEnabled={true}
        overScrollMode="never"
        removeClippedSubviews={true}
      >
        {recentlyViewed.map((product) => (
          <ProductCard key={`recent_${product.id}`} product={product} variant="home" />
        ))}
      </ScrollView>
    </View>
  );
};

export const RecentlyViewed = React.memo(RecentlyViewedComponent);

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    marginTop: 8,
    marginBottom: 6,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '500',
  },
  productsScrollContent: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 12,
  },
});

