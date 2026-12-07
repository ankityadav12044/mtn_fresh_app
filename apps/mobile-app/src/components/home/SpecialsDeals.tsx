import React, { useState, useEffect } from 'react';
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
import { DBI_SPECIAL_DEALS_PRODUCTS, AppProduct } from '@/constants/products';
import { fetchDBISpecialDealsProducts } from '@/services/api';
import { APP_NAME } from '@/constants/branding';

const SpecialsDealsComponent: React.FC = () => {
  const router = useRouter();
  const [products, setProducts] = useState<AppProduct[]>(DBI_SPECIAL_DEALS_PRODUCTS);

  useEffect(() => {
    let isMounted = true;
    fetchDBISpecialDealsProducts().then((items) => {
      if (isMounted && items && items.length > 0) {
        setProducts(items);
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  const handleSeeAll = () => {
    router.push({
      pathname: '/collection-details',
      params: { id: 'special_deals' },
    });
  };

  return (
    <>
      {/* White section: Header + Product Cards */}
      <View style={styles.container}>
        {/* Section Header */}
        <View style={styles.sectionHeaderRow}>
          <View style={styles.leftHeader}>
            <Text style={styles.sectionTitle}>Special Deals</Text>
            <Text style={styles.sectionSubtitle}>
              Handpicked mega discount deals curated for you
            </Text>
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
          removeClippedSubviews={true}
        >
          {products.map((product) => (
            <ProductCard
              key={`sd_${product.id}`}
              product={product}
              variant="home"
            />
          ))}
        </ScrollView>
      </View>

      {/* Brand Tagline — fully outside the white card section */}
      <View style={styles.taglineSection}>
        <Text style={styles.brandTagline}>
          {`${APP_NAME}\ndeals that\nfeel right. 🛒`}
        </Text>
      </View>
    </>
  );
};

export const SpecialsDeals = React.memo(SpecialsDealsComponent);
export const MTNSpecialDeals = SpecialsDeals;
export const DBISpecialDeals = SpecialsDeals;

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
  taglineSection: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 24,
  },
  brandTagline: {
    fontSize: 42,
    color: '#CBD5E1',
    textAlign: 'left',
    fontWeight: '900',
    letterSpacing: -0.8,
    lineHeight: 50,
  },
});
