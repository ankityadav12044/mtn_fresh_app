import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { ProductCard } from '@/components/common/ProductCard';
import { EVERYDAY_ESSENTIALS_PRODUCTS, AppProduct } from '@/constants/products';
import { fetchEverydayEssentialsProducts, getCachedProductsByTitle } from '@/services/api';
import { useSectionHeader } from '@/hooks/useSectionHeader';

const EverydayEssentialsComponent: React.FC = () => {
  const router = useRouter();
  const headerInfo = useSectionHeader('everyday_essentials');
  const initialProducts = useMemo(
    () => getCachedProductsByTitle('title3') || [],
    []
  );
  const [products, setProducts] = useState<AppProduct[]>(initialProducts);
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    let isMounted = true;
    fetchEverydayEssentialsProducts().then((items) => {
      if (isMounted && Array.isArray(items)) {
        setProducts(items);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSeeAll = () => {
    if (isNavigatingRef.current) return;
    isNavigatingRef.current = true;
    router.push({
      pathname: '/collection-details',
      params: { id: 'everyday_essentials', title: headerInfo.title || 'Everyday Essentials' },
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
        <View style={styles.leftHeader}>
          <Text style={styles.sectionTitle}>{headerInfo.title || 'Everyday Essentials'}</Text>
          {headerInfo.subtitle ? (
            <Text style={styles.sectionSubtitle}>
              {headerInfo.subtitle}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSeeAll}
          style={styles.seeAllBtn}
        >
          <Ionicons name="chevron-forward" size={18} color="#475569" />
        </TouchableOpacity>
      </View>

      {/* Horizontal Carousel of Product Cards */}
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
            key={`ee_${product.id}`}
            product={product}
            variant="home"
          />
        ))}
      </ScrollView>
    </View>
  );
};

export const EverydayEssentials = React.memo(EverydayEssentialsComponent);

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
