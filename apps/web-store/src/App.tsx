import React, { useState, useEffect, useMemo, useRef } from "react";
import { Navbar } from "./components/Navbar";
import { HeroBanner } from "./components/HeroBanner";
import { CategoryPills } from "./components/CategoryPills";
import { ProductCard } from "./components/ProductCard";
import { CartDrawer } from "./components/CartDrawer";
import { ProductDetailPage } from "./components/ProductDetailPage";
import { MyBasketSection } from "./components/MyBasketSection";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { Footer } from "./components/Footer";
import { AuthModal } from "./components/AuthModal";
import { ProfileModal } from "./components/ProfileModal";
import { OrdersModal } from "./components/OrdersModal";
import { OrderTrackingModal } from "./components/OrderTrackingModal";
import { FloatingWhatsApp } from "./components/FloatingWhatsApp";
import { AppToastContainer } from "./components/AppToast";
import { BestSellingSection } from "./components/BestSellingSection";
import { ShelfSection } from "./components/ShelfSection";
import { OfferStrip } from "./components/OfferStrip";
import { MobileFlashSale } from "./components/MobileFlashSale";
import type {
  Category,
  Product,
  Banner,
  SubCategory,
  SectionHeaderInfo,
  BestSellingCard,
  StorefrontDisplaySettings,
} from "./types";
import {
  fetchCategories,
  fetchBanners,
  fetchProducts,
  fetchSubCategories,
  fetchSectionHeaders,
  fetchBestSellingCards,
  fetchDiscoverNewFinds,
  fetchSelectedProducts,
  fetchStorefrontDisplaySettings,
  APP_NAME,
} from "./api/api";
import {
  Filter,
  RefreshCw,
  ShoppingCart,
  Percent,
  ArrowLeft,
  Compass,
} from "lucide-react";
import "./App.css";

interface CustomCollection {
  id: string;
  title: string;
  subtitle?: string;
  products: Product[];
}

export const App: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "deals" | "veg" | "fruits"
  >("all");
  const [selectedProductDetail, setSelectedProductDetail] =
    useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentView, setCurrentView] = useState<"home" | "basket">("home");

  // Dynamic Dashboard Managed Sections
  const [sectionHeaders, setSectionHeaders] = useState<
    Record<string, SectionHeaderInfo>
  >({});
  const [bestSellingCards, setBestSellingCards] = useState<BestSellingCard[]>(
    [],
  );
  const [discoverNewFinds, setDiscoverNewFinds] = useState<Product[]>([]);
  const [summerSpecials, setSummerSpecials] = useState<Product[]>([]);
  const [checkThisOut, setCheckThisOut] = useState<Product[]>([]);
  const [everydayEssentials, setEverydayEssentials] = useState<Product[]>([]);
  const [readyToEat, setReadyToEat] = useState<Product[]>([]);
  const [specialDeals, setSpecialDeals] = useState<Product[]>([]);
  const [trendingPicks, setTrendingPicks] = useState<Product[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [activeCollection, setActiveCollection] =
    useState<CustomCollection | null>(null);
  const [storefrontSettings, setStorefrontSettings] =
    useState<StorefrontDisplaySettings | null>(() => {
      try {
        const cached = localStorage.getItem("mtn_storefront_display_settings");
        return cached ? JSON.parse(cached) : null;
      } catch {
        return null;
      }
    });

  const productSectionRef = useRef<HTMLDivElement>(null);
  const categorySectionRef = useRef<HTMLDivElement>(null);

  // Set page title dynamically & listen for cross-tab storefront display updates
  useEffect(() => {
    document.title = `${APP_NAME} — Farm-Fresh Fruits & Vegetables`;

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "mtn_storefront_display_settings" && e.newValue) {
        try {
          setStorefrontSettings(JSON.parse(e.newValue));
        } catch {}
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  // Sync currentView & selected product with URL hash (#my-basket, #basket, #product-:id)
  useEffect(() => {
    const handleHash = () => {
      const h = window.location.hash.toLowerCase();
      if (h === "#my-basket" || h === "#basket") {
        setCurrentView("basket");
        setSelectedProductDetail(null);
      } else if (h.startsWith("#product-")) {
        const pId = h.replace("#product-", "");
        const pool = products.length > 0 ? products : allProducts;
        const found = pool.find((p) => String(p.id) === String(pId));
        if (found) {
          setSelectedProductDetail(found);
          setCurrentView("home");
        }
      } else {
        setCurrentView("home");
        setSelectedProductDetail(null);
      }
    };

    handleHash();
    window.addEventListener("hashchange", handleHash);
    return () => window.removeEventListener("hashchange", handleHash);
  }, [products, allProducts]);

  const handleNavigate = (view: "home" | "basket") => {
    setSelectedProductDetail(null);
    setCurrentView(view);
    if (view === "basket") {
      window.location.hash = "my-basket";
    } else {
      if (
        window.location.hash === "#my-basket" ||
        window.location.hash === "#basket" ||
        window.location.hash.startsWith("#product-")
      ) {
        window.history.pushState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
    }
  };

  // Recently viewed tracker
  const loadRecentlyViewed = () => {
    try {
      const raw = localStorage.getItem("dbi_recently_viewed");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setRecentlyViewed(parsed);
        }
      }
    } catch {
      // ignore
    }
  };

  const trackRecentlyViewed = (product: Product) => {
    try {
      const raw = localStorage.getItem("dbi_recently_viewed");
      let list: Product[] = raw ? JSON.parse(raw) : [];
      list = [product, ...list.filter((p) => p.id !== product.id)].slice(0, 8);
      localStorage.setItem("dbi_recently_viewed", JSON.stringify(list));
      setRecentlyViewed(list);
    } catch {
      // ignore
    }
  };

  const handleOpenProductDetail = (product: Product) => {
    setSelectedProductDetail(product);
    trackRecentlyViewed(product);
    window.location.hash = `product-${product.id}`;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackFromDetail = () => {
    setSelectedProductDetail(null);
    if (window.location.hash.startsWith("#product-")) {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  };

  const handleQuickView = (product: Product) => {
    handleOpenProductDetail(product);
  };

  // Initial Data Fetch
  useEffect(() => {
    async function loadInitialData() {
      setIsLoading(true);
      loadRecentlyViewed();
      try {
        const [
          cats,
          bans,
          subcats,
          prods,
          headers,
          bestsell,
          newFinds,
          t1,
          t2,
          t3,
          t4,
          t5,
          t6,
          sfSettings,
        ] = await Promise.all([
          fetchCategories(),
          fetchBanners(),
          fetchSubCategories(),
          fetchProducts("all"),
          fetchSectionHeaders(),
          fetchBestSellingCards(),
          fetchDiscoverNewFinds(),
          fetchSelectedProducts("title1"),
          fetchSelectedProducts("title2"),
          fetchSelectedProducts("title3"),
          fetchSelectedProducts("title4"),
          fetchSelectedProducts("title5"),
          fetchSelectedProducts("title6"),
          fetchStorefrontDisplaySettings(),
        ]);

        if (sfSettings) {
          setStorefrontSettings(sfSettings);
          try {
            localStorage.setItem(
              "mtn_storefront_display_settings",
              JSON.stringify(sfSettings),
            );
          } catch {}
        }

        setCategories(cats);
        setBanners(bans);
        setSubCategories(subcats);
        setAllProducts(prods);
        setProducts(prods);
        setSectionHeaders(headers);
        setBestSellingCards(bestsell);
        setDiscoverNewFinds(newFinds);
        setSummerSpecials(t1);
        setCheckThisOut(t2);
        setEverydayEssentials(t3);
        setReadyToEat(t4);
        setSpecialDeals(t5);
        setTrendingPicks(t6);
      } catch (err) {
        console.error("Error loading initial data:", err);
      } finally {
        setIsLoading(false);
      }
    }
    loadInitialData();
  }, []);

  // Category change handler
  const handleSelectCategory = async (catId: string) => {
    setSelectedProductDetail(null);
    if (window.location.hash.startsWith("#product-")) {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    if (currentView !== "home") {
      handleNavigate("home");
    }
    setActiveCollection(null);
    setSelectedCategory(catId);
    setSelectedSubCategory("all");
    setActiveFilter("all");

    if (catId === "all") {
      setProducts(allProducts);
    } else {
      const localMatches = allProducts.filter((p) => p.categoryId === catId);
      if (localMatches.length > 0) {
        setProducts(localMatches);
      }
      setIsLoading(true);
      try {
        const prods = await fetchProducts(catId);
        setProducts(prods);
      } catch (err) {
        console.error("Failed to load category products:", err);
      } finally {
        setIsLoading(false);
      }
    }

    if (catId !== "all") {
      setTimeout(() => {
        productSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 60);
    }
  };

  const handleSelectCollection = (collection: CustomCollection) => {
    setSelectedProductDetail(null);
    if (window.location.hash.startsWith("#product-")) {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    if (currentView !== "home") {
      handleNavigate("home");
    }
    setSelectedCategory("collection");
    setSelectedSubCategory("all");
    setActiveFilter("all");
    setActiveCollection(collection);
    setProducts(collection.products);

    setTimeout(() => {
      productSectionRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 60);
  };

  const handleBackToAllCategories = () => {
    setSelectedProductDetail(null);
    if (window.location.hash.startsWith("#product-")) {
      window.history.pushState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
    setActiveCollection(null);
    setSelectedCategory("all");
    setSelectedSubCategory("all");
    setActiveFilter("all");
    setProducts(allProducts);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    if (q) {
      setSelectedProductDetail(null);
      if (window.location.hash.startsWith("#product-")) {
        window.history.pushState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
      if (currentView !== "home") {
        handleNavigate("home");
      }
    }
  };

  // Subcategories for currently selected category
  const currentSubCategories = useMemo(() => {
    if (selectedCategory === "all" || selectedCategory === "collection")
      return [];
    return subCategories.filter((s) => s.categoryId === selectedCategory);
  }, [subCategories, selectedCategory]);

  // Product counts per subcategory within currently loaded products
  const subCategoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach((p) => {
      if (p.subCategoryId) {
        counts[p.subCategoryId] = (counts[p.subCategoryId] || 0) + 1;
      }
    });
    return counts;
  }, [products]);

  // Vegetables & Fruits Products
  const vegProducts = useMemo(() => {
    return allProducts.filter((p) => p.categoryId === "1");
  }, [allProducts]);

  const fruitProducts = useMemo(() => {
    return allProducts.filter((p) => p.categoryId === "2");
  }, [allProducts]);

  // Other Category Shelves (e.g. Dry Fruits, Organic Produce, etc. excluding 1 & 2 which have dedicated sections)
  const otherCategoryShelves = useMemo(() => {
    return categories
      .filter((cat) => cat.id !== "1" && cat.id !== "2")
      .map((cat) => {
        const catProducts = allProducts.filter((p) => p.categoryId === cat.id);
        return {
          category: cat,
          totalCount: catProducts.length,
          products: catProducts.slice(0, 6),
        };
      })
      .filter((shelf) => shelf.totalCount > 0);
  }, [categories, allProducts]);

  // Filtered products calculation for Category Detail / Collection / Search view
  const displayedProducts = useMemo(() => {
    if (activeCollection) {
      return activeCollection.products;
    }

    let list = [...products];

    // Subcategory filter when inside a category
    if (
      selectedCategory !== "all" &&
      selectedCategory !== "collection" &&
      selectedSubCategory !== "all"
    ) {
      list = list.filter((p) => p.subCategoryId === selectedSubCategory);
    }

    // Search query filter across all products if searching
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const source = allProducts.length > 0 ? allProducts : products;
      list = source.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brandName?.toLowerCase().includes(q) ||
          p.unit.toLowerCase().includes(q),
      );
    }

    // Active Quick Filter Tab
    if (activeFilter === "deals") {
      const source =
        selectedCategory === "all" && allProducts.length > 0
          ? allProducts
          : list;
      list = source.filter((p) => p.discountPercentage > 0);
    }

    return list;
  }, [
    products,
    allProducts,
    selectedCategory,
    selectedSubCategory,
    searchQuery,
    activeFilter,
    activeCollection,
  ]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToCategories = () => {
    categorySectionRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  // Determine if we should show the Home Shelves mode or Dedicated Detail/Search mode
  const showShelvesMode =
    selectedCategory === "all" &&
    !searchQuery.trim() &&
    activeFilter === "all" &&
    !activeCollection;

  return (
    <div className="app-layout">
      {/* Navbar Header */}
      <Navbar
        searchQuery={searchQuery}
        setSearchQuery={handleSearchChange}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
        currentView={currentView}
        onNavigate={handleNavigate}
      />

      <main className="main-content">
        {currentView === "basket" ? (
          <div className="basket-page-view">
            <div
              className="container basket-back-nav"
              style={{ paddingTop: "18px", paddingBottom: "6px" }}
            >
              <button
                type="button"
                className="btn-back-to-home"
                onClick={() => handleNavigate("home")}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "8px",
                  background: "#FFFFFF",
                  border: "1.5px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "9px 16px",
                  fontSize: "13px",
                  fontWeight: 700,
                  color: "#92400E",
                  cursor: "pointer",
                  boxShadow: "0 2px 5px rgba(0,0,0,0.04)",
                  transition: "all 0.2s ease",
                  marginBottom: "10px",
                }}
              >
                ← Back to Fresh Store
              </button>
            </div>
            <MyBasketSection />
          </div>
        ) : selectedProductDetail ? (
          <ProductDetailPage
            product={selectedProductDetail}
            allProducts={allProducts.length > 0 ? allProducts : products}
            categories={categories}
            subCategories={subCategories}
            bestSellingCards={bestSellingCards}
            onBack={handleBackFromDetail}
            onSelectProduct={(p) => handleOpenProductDetail(p)}
            onSelectCategory={(catId) => handleSelectCategory(catId)}
            onNavigateToBasket={() => handleNavigate("basket")}
          />
        ) : (
          <>
            {/* Hero Banner Carousel */}
            {!searchQuery && !activeCollection && banners.length > 0 && (
              <HeroBanner
                banners={banners}
                onSelectCategory={handleSelectCategory}
              />
            )}

            {/* Flash Sale Banner (Immediately below Hero Banner, Responsive Desktop & Mobile) */}
            {!searchQuery && !activeCollection && (
              <MobileFlashSale
                products={allProducts.length > 0 ? allProducts : products}
                onSelectProduct={handleOpenProductDetail}
              />
            )}

            {/* Categories Section (Shop by Category) */}
            <div ref={categorySectionRef}>
              {!searchQuery && !activeCollection && (
                <CategoryPills
                  categories={categories}
                  selectedCategory={selectedCategory}
                  onSelectCategory={handleSelectCategory}
                />
              )}
            </div>

            {/* Main Product Display Area */}
            <div ref={productSectionRef}>
              {showShelvesMode ? (
                storefrontSettings?.display_mode === "single_title" ? (
                  /* Single Title View: All products in one clean grid under single custom heading (No horizontal scroll) */
                  <section className="products-showcase-section single-title-view-section">
                    <div className="container">
                      <div
                        className="products-header-row category-view-header"
                        style={{ marginBottom: "18px" }}
                      >
                        <div className="category-view-left">
                          <div>
                            <h2 className="showcase-title">
                              {storefrontSettings?.single_title ||
                                "All Fresh Products"}
                            </h2>
                            {storefrontSettings?.single_subtitle ? (
                              <p
                                className="shelf-subtitle"
                                style={{ marginTop: "4px" }}
                              >
                                {storefrontSettings.single_subtitle}
                              </p>
                            ) : null}
                            <span className="products-count-badge">
                              {
                                (allProducts.length > 0
                                  ? allProducts
                                  : products
                                ).length
                              }{" "}
                              {(allProducts.length > 0
                                ? allProducts
                                : products
                              ).length === 1
                                ? "Product"
                                : "Products"}{" "}
                              available
                            </span>
                          </div>
                        </div>
                      </div>

                      {isLoading ? (
                        <div className="products-grid">
                          {Array.from({ length: 12 }).map((_, i) => (
                            <div key={i} className="product-skeleton-card">
                              <div className="skeleton sk-img"></div>
                              <div className="skeleton sk-text sk-w50"></div>
                              <div className="skeleton sk-text sk-w80"></div>
                              <div className="skeleton sk-btn"></div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="products-grid">
                          {(allProducts.length > 0
                            ? allProducts
                            : products
                          ).map((product) => (
                            <ProductCard
                              key={product.id}
                              product={product}
                              onQuickView={handleQuickView}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </section>
                ) : (
                  /* Home View: Dynamic Sections controlled via Admin Dashboard */
                  <section className="products-showcase-section shelves-view-section">
                  <div className="container">
                    {isLoading ? (
                      <div className="products-grid">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="product-skeleton-card">
                            <div className="skeleton sk-img"></div>
                            <div className="skeleton sk-text sk-w50"></div>
                            <div className="skeleton sk-text sk-w80"></div>
                            <div className="skeleton sk-btn"></div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="category-shelves-stack">
                        {/* 1. Best Selling Items (Interactive Tabs & Carousel) */}
                        {bestSellingCards.length > 0 && (
                          <BestSellingSection
                            headerInfo={sectionHeaders["best_selling"]}
                            cards={bestSellingCards}
                            onSelectCard={(card) => {
                              handleSelectCollection({
                                id: card.flag,
                                title: card.title,
                                subtitle:
                                  sectionHeaders["best_selling"]?.subtitle,
                                products: card.products,
                              });
                            }}
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 2. Recently Viewed (if available) */}
                        {recentlyViewed.length > 0 && (
                          <ShelfSection
                            id="shelf-recently-viewed"
                            title={
                              sectionHeaders["recently_viewed"]?.title ||
                              "Recently Viewed"
                            }
                            subtitle={
                              sectionHeaders["recently_viewed"]?.subtitle
                            }
                            products={recentlyViewed}
                            onSeeAll={handleBackToAllCategories}
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 2. Fresh Vegetables Interactive Shelf */}
                        {vegProducts.length > 0 && (
                          <ShelfSection
                            id="shelf-fresh-veg"
                            title={
                              sectionHeaders["fresh_vegetables"]?.title ||
                              "Fresh Vegetables"
                            }
                            subtitle={
                              sectionHeaders["fresh_vegetables"]?.subtitle
                            }
                            iconThumb={
                              categories.find((c) => c.id === "1")?.image
                            }
                            products={vegProducts}
                            onSeeAll={() => handleSelectCategory("1")}
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 3. High-Conversion Offer & Savings Strip */}
                        <OfferStrip />

                        {/* 4. Fresh Fruits Interactive Shelf */}
                        {fruitProducts.length > 0 && (
                          <ShelfSection
                            id="shelf-fresh-fruits"
                            title={
                              sectionHeaders["fresh_fruits"]?.title ||
                              "Fresh Fruits"
                            }
                            subtitle={sectionHeaders["fresh_fruits"]?.subtitle}
                            iconThumb={
                              categories.find((c) => c.id === "2")?.image
                            }
                            products={fruitProducts}
                            onSeeAll={() => handleSelectCategory("2")}
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 5. Summer Specials Interactive Shelf */}
                        {summerSpecials.length > 0 && (
                          <ShelfSection
                            id="shelf-summer-specials"
                            title={
                              sectionHeaders["summer_specials"]?.title ||
                              "Summer Specials"
                            }
                            subtitle={
                              sectionHeaders["summer_specials"]?.subtitle
                            }
                            products={summerSpecials}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "summer_specials",
                                title:
                                  sectionHeaders["summer_specials"]?.title ||
                                  "Summer Specials",
                                subtitle:
                                  sectionHeaders["summer_specials"]?.subtitle,
                                products: summerSpecials,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 6. Check This Out Interactive Shelf */}
                        {checkThisOut.length > 0 && (
                          <ShelfSection
                            id="shelf-check-this-out"
                            title={
                              sectionHeaders["check_this_out"]?.title ||
                              "Check This Out"
                            }
                            subtitle={
                              sectionHeaders["check_this_out"]?.subtitle
                            }
                            products={checkThisOut}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "check_this_out",
                                title:
                                  sectionHeaders["check_this_out"]?.title ||
                                  "Check This Out",
                                subtitle:
                                  sectionHeaders["check_this_out"]?.subtitle,
                                products: checkThisOut,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 7. Discover New Finds Interactive Shelf */}
                        {discoverNewFinds.length > 0 && (
                          <ShelfSection
                            id="shelf-discover-new-finds"
                            title={
                              sectionHeaders["discover_new_finds"]?.title ||
                              "Discover New Finds"
                            }
                            subtitle={
                              sectionHeaders["discover_new_finds"]?.subtitle ||
                              "Pooja specials, daily essentials & fresh farm collections"
                            }
                            icon={<Compass size={22} />}
                            badgeText="New Finds"
                            products={discoverNewFinds}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "discover_new_finds",
                                title:
                                  sectionHeaders["discover_new_finds"]?.title ||
                                  "Discover New Finds",
                                subtitle:
                                  sectionHeaders["discover_new_finds"]
                                    ?.subtitle ||
                                  "Pooja specials, daily essentials & fresh farm collections",
                                products: discoverNewFinds,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 11. Everyday Essentials Shelf */}
                        {everydayEssentials.length > 0 && (
                          <ShelfSection
                            id="shelf-everyday-essentials"
                            title={
                              sectionHeaders["everyday_essentials"]?.title ||
                              "Everyday Essentials"
                            }
                            subtitle={
                              sectionHeaders["everyday_essentials"]?.subtitle
                            }
                            products={everydayEssentials}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "everyday_essentials",
                                title:
                                  sectionHeaders["everyday_essentials"]
                                    ?.title || "Everyday Essentials",
                                subtitle:
                                  sectionHeaders["everyday_essentials"]
                                    ?.subtitle,
                                products: everydayEssentials,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 12. Ready to Eat Shelf */}
                        {readyToEat.length > 0 && (
                          <ShelfSection
                            id="shelf-ready-to-eat"
                            title={
                              sectionHeaders["ready_to_eat"]?.title ||
                              "Ready to Eat"
                            }
                            subtitle={sectionHeaders["ready_to_eat"]?.subtitle}
                            products={readyToEat}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "ready_to_eat",
                                title:
                                  sectionHeaders["ready_to_eat"]?.title ||
                                  "Ready to Eat",
                                subtitle:
                                  sectionHeaders["ready_to_eat"]?.subtitle,
                                products: readyToEat,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 13. Winter Special / Special Deals Shelf */}
                        {specialDeals.length > 0 && (
                          <ShelfSection
                            id="shelf-special-deals"
                            title={
                              sectionHeaders["special_deals"]?.title ||
                              "Special Deals"
                            }
                            subtitle={sectionHeaders["special_deals"]?.subtitle}
                            products={specialDeals}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "special_deals",
                                title:
                                  sectionHeaders["special_deals"]?.title ||
                                  "Special Deals",
                                subtitle:
                                  sectionHeaders["special_deals"]?.subtitle,
                                products: specialDeals,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 14. Purely Picked / Trending Picks Shelf */}
                        {trendingPicks.length > 0 && (
                          <ShelfSection
                            id="shelf-trending-picks"
                            title={
                              sectionHeaders["trending_picks"]?.title ||
                              "Purely Picked"
                            }
                            subtitle={
                              sectionHeaders["trending_picks"]?.subtitle
                            }
                            products={trendingPicks}
                            onSeeAll={() =>
                              handleSelectCollection({
                                id: "trending_picks",
                                title:
                                  sectionHeaders["trending_picks"]?.title ||
                                  "Purely Picked",
                                subtitle:
                                  sectionHeaders["trending_picks"]?.subtitle,
                                products: trendingPicks,
                              })
                            }
                            onQuickView={handleQuickView}
                          />
                        )}

                        {/* 15. Remaining Categories Shelves (Dry Fruits, Organic Produce, etc.) */}
                        {otherCategoryShelves.map((shelf) => (
                          <ShelfSection
                            key={shelf.category.id}
                            id={`shelf-cat-${shelf.category.id}`}
                            title={shelf.category.name}
                            iconThumb={shelf.category.image}
                            products={allProducts.filter(
                              (p) => p.categoryId === shelf.category.id,
                            )}
                            onSeeAll={() =>
                              handleSelectCategory(shelf.category.id)
                            }
                            onQuickView={handleQuickView}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </section>
                )
              ) : (
                /* Dedicated Category / Collection / Search View with Dynamic Subcategory Pills */
                <section className="products-showcase-section category-detail-view-section">
                  <div className="container">
                    {/* Header Row */}
                    <div className="products-header-row category-view-header">
                      <div className="category-view-left">
                        <button
                          type="button"
                          className="btn-back-categories"
                          onClick={handleBackToAllCategories}
                        >
                          <ArrowLeft size={15} />
                          <span>All Categories</span>
                        </button>
                        <div>
                          <h2 className="showcase-title">
                            {searchQuery ? (
                              <>Search results for "{searchQuery}"</>
                            ) : activeCollection ? (
                              activeCollection.title
                            ) : activeFilter === "deals" ? (
                              "⚡ Super Savers & Hot Deals"
                            ) : (
                              categories.find((c) => c.id === selectedCategory)
                                ?.name || "Fresh Products"
                            )}
                          </h2>
                          {activeCollection?.subtitle ? (
                            <p
                              className="shelf-subtitle"
                              style={{ marginTop: "4px" }}
                            >
                              {activeCollection.subtitle}
                            </p>
                          ) : null}
                          <span className="products-count-badge">
                            {displayedProducts.length}{" "}
                            {displayedProducts.length === 1
                              ? "Product"
                              : "Products"}{" "}
                            available
                          </span>
                        </div>
                      </div>

                      {/* Quick Filter Tabs */}
                      <div className="quick-filter-pills">
                        <button
                          className={`filter-pill ${activeFilter === "all" ? "active" : ""}`}
                          onClick={() => setActiveFilter("all")}
                        >
                          <Filter size={13} />
                          <span>All</span>
                        </button>
                        <button
                          className={`filter-pill ${activeFilter === "deals" ? "active" : ""}`}
                          onClick={() => setActiveFilter("deals")}
                        >
                          <Percent size={13} />
                          <span>Best Deals</span>
                        </button>
                      </div>
                    </div>

                    {/* Subcategories Filter Bar (Dynamic from Database!) */}
                    {!searchQuery &&
                      !activeCollection &&
                      selectedCategory !== "all" &&
                      currentSubCategories.length > 0 && (
                        <div className="subcategory-filter-wrapper">
                          <div className="subcategory-scroll-row">
                            <button
                              type="button"
                              className={`subcategory-pill ${selectedSubCategory === "all" ? "active" : ""}`}
                              onClick={() => setSelectedSubCategory("all")}
                            >
                              <span>All</span>
                              <span className="subcategory-pill-count">
                                {products.length}
                              </span>
                            </button>
                            {currentSubCategories.map((sub) => {
                              const count = subCategoryCounts[sub.id] || 0;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  className={`subcategory-pill ${selectedSubCategory === sub.id ? "active" : ""}`}
                                  onClick={() => setSelectedSubCategory(sub.id)}
                                >
                                  <span>{sub.name}</span>
                                  {count > 0 && (
                                    <span className="subcategory-pill-count">
                                      {count}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Products Grid or Loading State */}
                    {isLoading ? (
                      <div className="products-grid">
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={i} className="product-skeleton-card">
                            <div className="skeleton sk-img"></div>
                            <div className="skeleton sk-text sk-w50"></div>
                            <div className="skeleton sk-text sk-w80"></div>
                            <div className="skeleton sk-btn"></div>
                          </div>
                        ))}
                      </div>
                    ) : displayedProducts.length === 0 ? (
                      <div className="no-products-found">
                        <div className="no-products-icon">
                          <ShoppingCart size={48} />
                        </div>
                        <h3>No items found</h3>
                        <p>
                          {searchQuery
                            ? `No products matched "${searchQuery}". Try searching for vegetables or fruits.`
                            : selectedSubCategory !== "all"
                              ? "No items found in this subcategory. Try viewing all items in this category."
                              : "No items currently in this section. Check back soon!"}
                        </p>
                        {searchQuery ? (
                          <button
                            className="btn-reset-search"
                            onClick={() => setSearchQuery("")}
                          >
                            <RefreshCw size={14} /> Clear Search
                          </button>
                        ) : selectedSubCategory !== "all" ? (
                          <button
                            className="btn-reset-search"
                            onClick={() => setSelectedSubCategory("all")}
                          >
                            <RefreshCw size={14} /> Show All Subcategories
                          </button>
                        ) : (
                          <button
                            className="btn-reset-search"
                            onClick={handleBackToAllCategories}
                          >
                            <ArrowLeft size={14} /> Back to All Categories
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="products-grid">
                        {displayedProducts.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onQuickView={handleQuickView}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>
          </>
        )}
      </main>

      {/* Slide-in Cart Drawer */}
      <CartDrawer />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        onScrollToTop={scrollToTop}
        onScrollToCategories={scrollToCategories}
        currentView={currentView}
        onNavigate={handleNavigate}
      />

      {/* Footer */}
      <Footer
        categories={categories}
        onSelectCategory={handleSelectCategory}
        onNavigate={handleNavigate}
      />

      {/* Auth, Profile, Orders & Tracking Modals */}
      <AuthModal />
      <ProfileModal />
      <OrdersModal />
      <OrderTrackingModal />

      {/* Floating WhatsApp Action Button */}
      <FloatingWhatsApp />

      {/* Global Order-Style Toast Notifications */}
      <AppToastContainer />
    </div>
  );
};

export default App;
