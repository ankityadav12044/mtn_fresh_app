import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard } from '@/components/common/ProductCard';
import { SUMMER_SPECIALS_PRODUCTS, AppProduct } from '@/constants/products';
import { fetchSummerSpecials, getCachedSummerSpecials } from '@/services/api';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const SummerSpecialsComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('summer_specials');

  // Instant pre-seed from cache to eliminate mount flicker
  const initialProducts = useMemo(
    () => getCachedSummerSpecials() || [],
    []
  );
  const [products, setProducts] = useState<AppProduct[]>(initialProducts);
  const isNavigatingRef = useRef(false);

  // Background API update with deduplication to avoid unnecessary re-renders
  useEffect(() => {
    let isMounted = true;
    fetchSummerSpecials().then((items) => {
      if (!isMounted) return;
      if (Array.isArray(items)) {
        items.forEach((p) => {
          if (p.image) Image.prefetch(p.image).catch(() => {});
        });
        setProducts(items);
      }
    });

    return () => {
      isMounted = false;
    };
  }, []);

  // Pre-fetch initial product images immediately to prevent image pop-in
  useEffect(() => {
    initialProducts.forEach((p) => {
      if (p.image) Image.prefetch(p.image).catch(() => {});
    });
  }, [initialProducts]);

  // Navigate to full collection details (smooth slide-in transition like Best Discount Deals)
  const handleSeeAll = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push({
      pathname: '/collection-details',
      params: { id: 'summer_specials', title: headerInfo.title || 'Summer Specials' },
    });
    setTimeout(() => {
      isNavigatingRef.current = false;
    }, 600);
  };

  if (products.length === 0) {
    return null;
  }

  return (
    <View style={styles.container}>
      {/* Section Header */}
      <View style={styles.sectionHeaderRow}>
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleSeeAll}
          style={styles.leftHeader}
        >
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Summer Specials'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>
              {headerInfo.subtitle}
            </Text>
          ) : null}
        </TouchableOpacity>

        {/* Right Arrow Button — Opens full collection screen smoothly */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSeeAll}
          style={styles.seeAllBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-forward" size={18} color="#475569" />
        </TouchableOpacity>
      </View>

      {/* Horizontal List of Product Cards (Smooth native user touch/swipe) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.productsScrollContent}
        nestedScrollEnabled={true}
        overScrollMode="never"
        decelerationRate="fast"
        scrollEventThrottle={16}
        removeClippedSubviews={false}
      >
        {products.map((product) => (
          <ProductCard
            key={`summer_${product.id}`}
            product={product}
            variant="home"
          />
        ))}
      </ScrollView>
    </View>
  );
};

export const SummerSpecials = React.memo(SummerSpecialsComponent);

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
  productsScrollContent: {
    paddingLeft: 16,
    paddingRight: 16,
    paddingTop: 4,
    paddingBottom: 12,
    gap: 12,
  },
});
