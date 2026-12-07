import type {
  Category,
  SubCategory,
  Product,
  ProductVariant,
  Banner,
  Basket,
  DeliverySlotSettings,
  User,
  UserAddress,
  Order,
  OrderItem,
  PlaceOrderParams,
  PlaceOrderResult,
  SectionHeaderInfo,
  BestSellingCard,
  Coupon,
  ReorderValidationResult,
  FlashSaleSettings,
  CartItem,
  StorefrontDisplaySettings,
} from "../types";

// Dynamic host and base URL determination (works for localhost, XAMPP subfolders, and production subdomains)
export const getBaseHost = () => {
  if (typeof window !== "undefined" && window.location.hostname) {
    return window.location.hostname;
  }
  return "localhost";
};

const getDynamicApiBaseUrl = () => {
  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    if (pathname.includes("/MTN_Fresh/") || pathname.includes("/DBI-project/MTN_Fresh/")) {
      const sub = pathname.includes("/MTN_Fresh/") ? "/MTN_Fresh/" : "/DBI-project/MTN_Fresh/";
      return `${origin}${sub}dashboard/api/app/new_api.php`;
    }
    return `${origin}/dashboard/api/app/new_api.php`;
  }
  return `https://fresh.mtechnova.in/dashboard/api/app/new_api.php`;
};

const getDynamicDashboardBaseUrl = () => {
  if (typeof window !== "undefined") {
    const origin = window.location.origin;
    const pathname = window.location.pathname;
    if (pathname.includes("/MTN_Fresh/") || pathname.includes("/DBI-project/MTN_Fresh/")) {
      const sub = pathname.includes("/MTN_Fresh/") ? "/MTN_Fresh/" : "/DBI-project/MTN_Fresh/";
      return `${origin}${sub}dashboard/`;
    }
    return `${origin}/dashboard/`;
  }
  return `https://fresh.mtechnova.in/dashboard/`;
};

export const API_BASE_URL =
  (import.meta as any).env?.VITE_API_BASE_URL || getDynamicApiBaseUrl();
export const DASHBOARD_BASE_URL =
  (import.meta as any).env?.VITE_DASHBOARD_BASE_URL ||
  getDynamicDashboardBaseUrl();
export const getDynamicAppName = (): string => {
  if (typeof window !== "undefined") {
    if ((window as any).__APP_NAME__) return (window as any).__APP_NAME__;
    const host = (window.location.hostname || "").toLowerCase();
    if (host.includes("vegmarket")) return "VEG Market";
    if (host.includes("dev.")) return "Dev Staging";
    if (host.includes("fresh.mtechnova.in") || host.includes("mtnfresh")) return "MTN Fresh";
    const parts = host.split(".");
    if (parts.length > 2 && parts[0] !== "www" && parts[0] !== "fresh") {
      return parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    }
  }
  return (import.meta as any).env?.VITE_APP_NAME || "MTN Fresh";
};

export const APP_NAME = getDynamicAppName();

export function getFullImageUrl(imagePath?: string): string {
  if (!imagePath)
    return "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80";

  let clean = imagePath.trim();

  // Normalize away obsolete XAMPP subfolder prefix when running on production or dev subdomain
  if (
    !DASHBOARD_BASE_URL.includes("/DBI-project/MTN_Fresh/") &&
    !DASHBOARD_BASE_URL.includes("/DBI-project/MTN-Fresh/")
  ) {
    clean = clean.replace("/DBI-project/MTN_Fresh/dashboard/", "/dashboard/");
    clean = clean.replace("/DBI-project/MTN-Fresh/dashboard/", "/dashboard/");
  }

  if (clean.startsWith("http://") || clean.startsWith("https://")) {
    return clean;
  }

  let path = clean.replace(/^\/+/, "");
  if (path.startsWith("dashboard/")) {
    path = path.replace(/^dashboard\//, "");
  }

  return `${DASHBOARD_BASE_URL}${path}`;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadCategory");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    return data
      .filter(
        (c: any) =>
          c.status === "true" ||
          c.status === true ||
          c.status === "1" ||
          c.status === 1,
      )
      .map((c: any) => ({
        id: String(c.id),
        name: c.name || "Category",
        image: getFullImageUrl(c.image_path),
        status: String(c.status),
      }));
  } catch (err) {
    console.error("Failed to load categories:", err);
    return [];
  }
}

export async function fetchBanners(): Promise<Banner[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadBanner");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    // Strictly active banners only
    const activeData = data.filter(
      (b: any) =>
        b.status === "true" ||
        b.status === true ||
        b.status === "1" ||
        b.status === 1,
    );

    // Dedicated website banners only: strictly 'website_bannner' or 'website_banner'
    const websiteOnly = activeData.filter(
      (b: any) => b.type === "website_bannner" || b.type === "website_banner",
    );

    return websiteOnly.map((b: any) => ({
      id: String(b.b_id),
      title: b.title || "Fresh Deals & Discounts",
      image: getFullImageUrl(b.img_path),
      type: b.type,
      categoryName: b.category_name,
      targetCategory: b.under_category || b.target_category,
      tagline: b.tagline,
    }));
  } catch (err) {
    console.error("Failed to load banners:", err);
    return [];
  }
}

export async function fetchCoupons(): Promise<Coupon[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadCoupon");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    return data.map((c: any) => ({
      id: String(c.id),
      type: c.type || "default",
      title: c.title || "",
      description: c.description || "",
      code: (c.code || "").trim().toUpperCase(),
      limit: String(c.limit || "1"),
      discount_type: c.discount_type === "percentage" ? "percentage" : "amount",
      amount: parseFloat(c.amount) || 0,
      minimum_purchase: parseFloat(c.minimum_purchase) || 0,
      start_date: c.start_date || "",
      end_date: c.end_date || "",
    }));
  } catch (err) {
    console.error("Failed to load coupons:", err);
    return [];
  }
}

export interface PromoBannersMap {
  mid: Banner[]; // 3 Vegetable Banners
  lower: Banner[]; // 3 Fruit Banners
  upper: Banner[]; // Promo / Explore Banners
  last: Banner[]; // Combo Banners
}

export async function fetchPromoBanners(): Promise<PromoBannersMap> {
  try {
    const formData = new FormData();
    formData.append("type", "loadBanner");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error")
      return { mid: [], lower: [], upper: [], last: [] };

    const data = JSON.parse(text);
    if (!Array.isArray(data))
      return { mid: [], lower: [], upper: [], last: [] };

    const active = data.filter(
      (b: any) =>
        b.status === "true" ||
        b.status === true ||
        b.status === "1" ||
        b.status === 1,
    );

    const mapBanner = (b: any): Banner => ({
      id: String(b.b_id),
      title: b.title || "",
      image: getFullImageUrl(b.img_path),
      type: b.type,
      categoryName: b.category_name,
      targetCategory: b.target_category,
      tagline: b.tagline,
    });

    return {
      mid: active.filter((b: any) => b.type === "mid").map(mapBanner),
      lower: active.filter((b: any) => b.type === "lower").map(mapBanner),
      upper: active.filter((b: any) => b.type === "upper").map(mapBanner),
      last: active.filter((b: any) => b.type === "last").map(mapBanner),
    };
  } catch (err) {
    console.error("Failed to load promo banners:", err);
    return { mid: [], lower: [], upper: [], last: [] };
  }
}

export async function fetchSubCategories(): Promise<SubCategory[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadSubCategory");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    return data
      .filter(
        (s: any) =>
          s.status === "true" ||
          s.status === true ||
          s.status === "1" ||
          s.status === 1,
      )
      .map((s: any) => ({
        id: String(s.id),
        name: s.name || "",
        categoryId: String(s.under_category),
        categoryName: s.category_name || "",
        image: getFullImageUrl(s.image_path),
      }));
  } catch (err) {
    console.error("Failed to load subcategories:", err);
    return [];
  }
}

export async function fetchProducts(categoryId?: string): Promise<Product[]> {
  try {
    const formData = new FormData();
    if (categoryId && categoryId !== "all") {
      formData.append("type", "getCategoryProduct");
      formData.append("cat_id", categoryId);
    } else {
      formData.append("type", "loadProducts");
    }

    const [res, settings] = await Promise.all([
      fetch(API_BASE_URL, {
        method: "POST",
        body: formData,
      }),
      fetchDeliverySlotSettings(),
    ]);

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    const defaultDelivery =
      settings?.quick_delivery_time_text || "10 - 15 Mins";

    return data
      .filter(
        (p: any) =>
          p.status === "true" ||
          p.status === true ||
          p.status === "1" ||
          p.status === 1,
      )
      .map((p: any) => formatProduct(p, defaultDelivery));
  } catch (err) {
    console.error("Failed to load products:", err);
    return [];
  }
}

export function formatProduct(
  p: any,
  defaultDeliveryTime?: string | number,
): Product {
  const mrpNum = parseFloat(p.mrp) || parseFloat(p.selling_price) || 0;
  const sellNum = parseFloat(p.selling_price) || mrpNum;
  const discount =
    mrpNum > sellNum && mrpNum > 0
      ? Math.round(((mrpNum - sellNum) / mrpNum) * 100)
      : 0;
  const deliveryStr =
    typeof defaultDeliveryTime === "string" ? defaultDeliveryTime : undefined;
  const deliveryTime =
    p.delivery_time ||
    p.delivery_slot ||
    deliveryStr ||
    getCachedDeliveryTime();

  return {
    id: String(p.p_id),
    name: p.name || "Fresh Product",
    image: getFullImageUrl(p.image_path),
    images: [getFullImageUrl(p.image_path)],
    categoryId: String(p.under_category),
    subCategoryId: String(p.under_subcategory || p.uder_subcategory || ""),
    brandName: p.brand_name || "MTN Farm Fresh",
    mrp: mrpNum,
    price: sellNum,
    discountPercentage: discount,
    unit: p.unit || "unit",
    quantity: p.quantity || "1",
    inStock: parseInt(p.stock || "10") > 0,
    description:
      p.information ||
      "Farm-fresh daily quality guarantee directly sourced for optimal nutrition and flavor.",
    highlights:
      p.highlight || "100% Organic • Handpicked Daily • Crisp Freshness",
    variants: [],
    deliveryTime,
  };
}

/**
 * Fetch dynamic section headers (titles & subtitles) managed by Admin in Dashboard
 */
export async function fetchSectionHeaders(): Promise<
  Record<string, SectionHeaderInfo>
> {
  try {
    const formData = new FormData();
    formData.append("type", "get_section_headers");

    const res = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (text.trim().startsWith("{")) {
      const json = JSON.parse(text);
      if (json.status === "success" && json.data) {
        const result: Record<string, SectionHeaderInfo> = {};
        for (const key of Object.keys(json.data)) {
          result[key] = {
            title: json.data[key].title || "",
            subtitle: json.data[key].subtitle || "",
          };
        }
        return result;
      }
    }
  } catch (err) {
    console.warn("Could not fetch section headers:", err);
  }
  return {};
}

/**
 * Fetch Flash Sale dynamic configuration (colors, background, badges)
 */
export async function fetchFlashSaleSettings(): Promise<FlashSaleSettings | null> {
  try {
    const formData = new FormData();
    formData.append("type", "get_flash_sale_settings");

    const res = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const json = await res.json();
      if (json && (json.status === "success" || json.data)) {
        const data = json.data || json;
        if (data && !data.deal_items && data.deal_items_json) {
          try {
            data.deal_items =
              typeof data.deal_items_json === "string"
                ? JSON.parse(data.deal_items_json)
                : data.deal_items_json;
          } catch {}
        }
        return data;
      }
    }
  } catch (err) {
    // Fallback to default styling
  }
  return null;
}

/**
 * Fetch Storefront display configuration (single_title vs category_wise)
 */
export async function fetchStorefrontDisplaySettings(): Promise<StorefrontDisplaySettings | null> {
  try {
    const formData = new FormData();
    formData.append("type", "get_storefront_display_settings");

    const res = await fetch(`${DASHBOARD_BASE_URL}api/index.php`, {
      method: "POST",
      body: formData,
    });

    if (res.ok) {
      const json = await res.json();
      if (json && (json.status === "success" || json.data)) {
        return json.data || json;
      }
    }
  } catch (err) {
    console.warn("Could not fetch storefront display settings:", err);
  }
  return null;
}

/**
 * Fetch products assigned to a specific title/section in Dashboard (title1 to title6)
 */
export async function fetchSelectedProducts(
  productType: string,
): Promise<Product[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadSelectedProduct");
    formData.append("productType", productType);
    formData.append("cat_id", "true");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    return data
      .filter(
        (p: any) =>
          p.status === "true" ||
          p.status === true ||
          p.status === "1" ||
          p.status === 1,
      )
      .map(formatProduct);
  } catch (err) {
    console.error(`Failed to load ${productType} products:`, err);
    return [];
  }
}

/**
 * Fetch dynamic Discover New Finds products managed by Admin in Dashboard (dtitle1 to dtitle6)
 */
export async function fetchDiscoverNewFinds(): Promise<Product[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadBestSellingProduct2");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    return data
      .filter(
        (p: any) =>
          p.status === "true" ||
          p.status === true ||
          p.status === "1" ||
          p.status === 1,
      )
      .map(formatProduct);
  } catch (err) {
    console.error("Failed to load Discover New Finds products:", err);
    return [];
  }
}

/**
 * Fetch dynamic Best Selling cards with products managed by Admin in Dashboard (btitle1 to btitle6)
 */
export async function fetchBestSellingCards(): Promise<BestSellingCard[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadBestSellingCards");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const text = await res.text();
    if (!text || text.trim() === "error") return [];

    const data = JSON.parse(text);
    if (data.status === "success" && Array.isArray(data.cards)) {
      return data.cards.map((c: any) => ({
        slotIndex: c.slotIndex,
        titleIndex: c.titleIndex,
        flag: c.flag,
        title: c.title || "",
        totalCount: Array.isArray(c.products) ? c.products.length : 0,
        products: Array.isArray(c.products)
          ? c.products
              .filter(
                (p: any) =>
                  p.status === "true" ||
                  p.status === true ||
                  p.status === "1" ||
                  p.status === 1,
              )
              .map(formatProduct)
          : [],
      }));
    }
    return [];
  } catch (err) {
    console.error("Failed to load best selling cards:", err);
    return [];
  }
}

export async function fetchBaskets(): Promise<Basket[]> {
  try {
    const formData = new FormData();
    formData.append("type", "fetch_baskets");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (!data || !data.success || !Array.isArray(data.data)) return [];

    return data.data.map((b: any) => ({
      id: String(b.id),
      name: b.name || "Curated Basket",
      occasion: b.occasion || "General",
      selling_price: parseFloat(b.selling_price) || 0,
      mrp: parseFloat(b.mrp) || parseFloat(b.selling_price) || 0,
      weight: b.weight || "",
      image: getFullImageUrl(b.image),
      description: b.description || "",
      items: Array.isArray(b.items)
        ? b.items.map((it: any) => ({
            name: typeof it === "string" ? it : it.name || "",
            quantity:
              typeof it === "string" ? "1 pack" : it.quantity || "1 pack",
            image:
              typeof it === "object" && it?.image
                ? getFullImageUrl(it.image)
                : "",
            p_id: typeof it === "object" ? it?.p_id : undefined,
            price:
              typeof it === "object"
                ? parseFloat(it?.price) || parseFloat(it?.selling_price) || 0
                : 0,
            selling_price:
              typeof it === "object"
                ? parseFloat(it?.selling_price) || parseFloat(it?.price) || 0
                : 0,
            mrp: typeof it === "object" ? parseFloat(it?.mrp) || 0 : 0,
          }))
        : [],
      status: b.status == 1 || b.status === true,
      allow_customization:
        b.allow_customization == 1 || b.allow_customization === true,
    }));
  } catch (err) {
    console.error("Failed to load baskets:", err);
    return [];
  }
}

export const DEFAULT_DELIVERY_SLOT_SETTINGS: DeliverySlotSettings = {
  store_name: "MTN Fresh Main Store",
  store_address: "Patna, Bihar",
  store_lat: 25.594095,
  store_lng: 85.137566,
  quick_delivery_enabled: 1,
  quick_delivery_max_km: 5.0,
  quick_delivery_time_text: "10 - 15 Mins",
  scheduled_delivery_enabled: 1,
  scheduled_delivery_max_km: 15.0,
  road_factor: 1.25,
  store_open_time: "07:00 AM",
  store_close_time: "10:00 PM",
  time_slots: [
    { id: "1", slot: "8:00 AM - 11:00 AM" },
    { id: "2", slot: "11:00 AM - 1:00 PM" },
    { id: "3", slot: "1:00 PM - 3:00 PM" },
    { id: "4", slot: "3:00 PM - 5:00 PM" },
    { id: "5", slot: "5:00 PM - 7:00 PM" },
    { id: "6", slot: "7:00 PM - 9:00 PM" },
  ],
  dates: [
    { date: "2026-10-24", label: "Tomorrow", display: "Tomorrow" },
    { date: "2026-10-25", label: "Day After", display: "Day After" },
  ],
};

export function calculateRoadDistanceKm(
  storeLat: number,
  storeLng: number,
  userLat: number,
  userLng: number,
  roadFactor: number = 1.25,
): number {
  if (!storeLat || !storeLng || !userLat || !userLng) return 0;
  const R = 6371; // km
  const dLat = ((userLat - storeLat) * Math.PI) / 180;
  const dLon = ((userLng - storeLng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((storeLat * Math.PI) / 180) *
      Math.cos((userLat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const direct = R * c;
  return Number((direct * (roadFactor || 1.25)).toFixed(2));
}

let cachedSlotSettings: DeliverySlotSettings | null = null;
let slotSettingsPromise: Promise<DeliverySlotSettings> | null = null;

export function getCachedDeliveryTime(): string {
  return (
    cachedSlotSettings?.quick_delivery_time_text ||
    DEFAULT_DELIVERY_SLOT_SETTINGS.quick_delivery_time_text
  );
}

export async function fetchDeliverySlotSettings(
  forceRefresh = false,
): Promise<DeliverySlotSettings> {
  if (cachedSlotSettings && !forceRefresh) return cachedSlotSettings;
  if (slotSettingsPromise && !forceRefresh) return slotSettingsPromise;

  slotSettingsPromise = (async () => {
    try {
      const formData = new FormData();
      formData.append("type", "getDeliverySlotSettings");

      const res = await fetch(API_BASE_URL, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) return DEFAULT_DELIVERY_SLOT_SETTINGS;
      const json = await res.json();
      if (json && json.success && json.data) {
        cachedSlotSettings = json.data;
        return json.data;
      }
    } catch (err) {
      console.warn("fetchDeliverySlotSettings error:", err);
    }
    return DEFAULT_DELIVERY_SLOT_SETTINGS;
  })();

  return slotSettingsPromise;
}

export async function loginUser(
  identifier: string,
  password: string,
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const formData = new FormData();
    formData.append("type", "login");
    formData.append("identifier", identifier.trim());
    formData.append("email", identifier.trim());
    formData.append("mobileNumber", identifier.trim());
    formData.append("password", password);

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    let json;
    try {
      json = JSON.parse(text);
    } catch {
      return { success: false, message: text || "Invalid server response" };
    }

    if (json && json.message === "success" && json.data) {
      return { success: true, message: "Login successful", user: json.data };
    }
    return { success: false, message: json.message || "Login failed" };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

export async function signupUser(
  fullName: string,
  email: string,
  mobileNumber: string,
  password: string,
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const formData = new FormData();
    formData.append("type", "wsignup");
    formData.append("fullName", fullName.trim());
    formData.append("email", email.trim());
    formData.append("mobileNumber", mobileNumber.trim());
    formData.append("password", password);

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    if (text.trim() === "success") {
      // Auto login right after signup
      return await loginUser(mobileNumber, password);
    }
    return { success: false, message: text || "Failed to create account" };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

export async function updateUserProfile(
  userId: string | number,
  fullName: string,
  email: string,
  mobileNumber: string,
  password?: string,
): Promise<{ success: boolean; message: string; user?: User }> {
  try {
    const formData = new FormData();
    formData.append("type", "updateProfile");
    formData.append("userid", String(userId));
    formData.append("fullName", fullName.trim());
    formData.append("email", email.trim());
    formData.append("mobileNumber", mobileNumber.trim());
    if (password && password.trim()) {
      formData.append("password", password.trim());
    }

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    if (text.trim() === "success" || text.includes("success")) {
      const refreshed = await loadUserProfile(String(userId));
      return {
        success: true,
        message: "Profile updated successfully",
        user: refreshed || undefined,
      };
    }
    return { success: false, message: text || "Could not update profile" };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

export async function loadUserProfile(
  userId: string | number,
): Promise<User | null> {
  try {
    const formData = new FormData();
    formData.append("type", "loadUserDetail");
    formData.append("userid", String(userId));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (Array.isArray(data) && data.length > 0) {
      return data[0];
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Fetch saved addresses for user
 */
export async function fetchUserAddresses(
  userId: string | number,
  mobile?: string,
): Promise<UserAddress[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadAddress");
    formData.append("userId", String(userId));
    if (mobile) formData.append("mobile", mobile);

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data.map((it: any) => {
        const full =
          it.full_address ||
          [it.o_floor, it.street, it.area, it.city, it.pin_code]
            .filter(Boolean)
            .join(", ");
        return {
          id: String(it.id),
          user_id: String(it.user_id),
          label: it.type || "Home",
          type: it.type || "Home",
          building_name: it.street || "",
          floor: it.o_floor || "",
          street: it.street || "",
          area: it.area || "",
          city: it.city || "Patna",
          state: it.state || "Bihar",
          pin_code: it.pin_code || "",
          o_mobile: it.o_mobile || "",
          o_username: it.o_username || "",
          fullAddress: full || "Patna, Bihar",
          isDefault: false,
        };
      });
    }
  } catch (err) {
    console.warn("fetchUserAddresses error:", err);
  }
  return [];
}

/**
 * Save new address for user
 */
export async function saveUserAddress(params: {
  userId: string | number;
  username: string;
  mobile: string;
  houseNo?: string;
  buildingName?: string;
  area: string;
  landmark?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  addressType?: string; // 'Home' | 'Office' | 'Other'
}): Promise<{ success: boolean; message: string; address?: UserAddress }> {
  try {
    const fullStreet = [params.houseNo, params.buildingName]
      .filter(Boolean)
      .join(", ");
    const fullArea = [params.landmark, params.area].filter(Boolean).join(", ");
    const fullCombined = [
      fullStreet,
      fullArea,
      params.city || "Patna",
      params.pinCode,
    ]
      .filter(Boolean)
      .join(", ");

    const formData = new FormData();
    formData.append("type", "saveNewAddress");
    formData.append("userId", String(params.userId));
    formData.append("username", params.username.trim());
    formData.append("o_mobile", params.mobile.trim());
    formData.append("building_name", fullStreet || "Home");
    formData.append("floor", params.houseNo || "");
    formData.append("address", fullCombined);
    formData.append("city", params.city || "Patna");
    formData.append("state", params.state || "Bihar");
    formData.append("pin_code", params.pinCode || "800001");
    formData.append("addressType", params.addressType || "Home");
    formData.append("forself", "self");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    let json: any = {};
    try {
      json = JSON.parse(text);
    } catch {}

    if (json.status === "success" || text.includes("success")) {
      const newAddress: UserAddress = {
        id: String(json.last_id || Date.now()),
        user_id: String(params.userId),
        label: params.addressType || "Home",
        type: params.addressType || "Home",
        building_name: fullStreet,
        floor: params.houseNo,
        street: fullStreet,
        area: fullArea,
        city: params.city || "Patna",
        state: params.state || "Bihar",
        pin_code: params.pinCode || "800001",
        o_mobile: params.mobile,
        o_username: params.username,
        fullAddress: fullCombined,
        isDefault: true,
      };
      return {
        success: true,
        message: "Address saved successfully",
        address: newAddress,
      };
    }
    return {
      success: false,
      message: json.message || text || "Failed to save address",
    };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

/**
 * Update existing address for user
 */
export async function updateUserAddress(params: {
  addressId: string | number;
  userId: string | number;
  username: string;
  mobile: string;
  houseNo?: string;
  buildingName?: string;
  area: string;
  landmark?: string;
  city?: string;
  state?: string;
  pinCode?: string;
  addressType?: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const fullStreet = [params.houseNo, params.buildingName]
      .filter(Boolean)
      .join(", ");
    const fullArea = [params.landmark, params.area].filter(Boolean).join(", ");
    const fullCombined = [
      fullStreet,
      fullArea,
      params.city || "Patna",
      params.pinCode,
    ]
      .filter(Boolean)
      .join(", ");

    const formData = new FormData();
    formData.append("type", "updateAddress");
    formData.append("addressId", String(params.addressId));
    formData.append("userId", String(params.userId));
    formData.append("username", params.username.trim());
    formData.append("o_mobile", params.mobile.trim());
    formData.append("building_name", fullStreet || "Home");
    formData.append("floor", params.houseNo || "");
    formData.append("address", fullCombined);
    formData.append("city", params.city || "Patna");
    formData.append("state", params.state || "Bihar");
    formData.append("pin_code", params.pinCode || "800001");
    formData.append("addressType", params.addressType || "Home");
    formData.append("forself", "self");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    let json: any = {};
    try {
      json = JSON.parse(text);
    } catch {}

    if (json.status === "success" || text.includes("success")) {
      return { success: true, message: "Address updated successfully" };
    }
    return {
      success: false,
      message: json.message || text || "Failed to update address",
    };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

/**
 * Delete address for user
 */
export async function deleteUserAddress(
  addressId: string | number,
): Promise<{ success: boolean; message: string }> {
  try {
    const formData = new FormData();
    formData.append("type", "deleteAddress");
    formData.append("address_id", String(addressId));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    let json: any = {};
    try {
      json = JSON.parse(text);
    } catch {}

    if (json.status === "success" || text.includes("success")) {
      return { success: true, message: "Address deleted successfully" };
    }
    return {
      success: false,
      message: json.message || text || "Failed to delete address",
    };
  } catch (err: any) {
    return { success: false, message: err.message || "Network error" };
  }
}

/**
 * Place real order into database via placeOrder API
 */
export async function placeOrderApi(
  params: PlaceOrderParams,
): Promise<PlaceOrderResult> {
  // Generate a clean 6-digit random number (ONLY numeric, NO 'DBI-')
  const generatedIdfr = params.orderNumber
    ? String(params.orderNumber).replace(/[^0-9]/g, "")
    : `${Math.floor(100000 + Math.random() * 900000)}`;

  try {
    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];
    const timeStr = now.toTimeString().split(" ")[0];

    const hasBasket = (params.items || []).some(
      (it) =>
        String(it.id).toLowerCase().includes("basket") ||
        (it as any).productType === "basket" ||
        String(it.name).toLowerCase().includes("basket") ||
        String(it.name).toLowerCase().includes("hamper"),
    );

    const formData = new FormData();
    formData.append("type", "placeOrder");
    formData.append("userId", String(params.userId));
    formData.append("idfr", generatedIdfr);
    formData.append("address_id", params.deliveryAddress);
    formData.append("total", String(params.totalAmount));
    formData.append("date", dateStr);
    formData.append("time", timeStr);
    formData.append("orderType", hasBasket ? "My Basket" : "All Products");
    formData.append(
      "paymentMethode",
      params.paymentMethod || "Cash on Delivery (COD)",
    );
    formData.append(
      "paymentMethod",
      params.paymentMethod || "Cash on Delivery (COD)",
    );
    formData.append("order_source", "Website");
    formData.append("platform", "Website");
    formData.append("isGiftProduct", "false");
    formData.append("delCharge", String(params.deliveryCharge || 0));
    formData.append("handlingCharge", "0");
    formData.append("items", JSON.stringify(params.items));

    if (params.deliveryType)
      formData.append("deliveryType", params.deliveryType);
    if (params.deliveryDate)
      formData.append("deliveryDate", params.deliveryDate);
    if (params.deliverySlot)
      formData.append("deliverySlot", params.deliverySlot);
    if (params.distanceKm !== undefined)
      formData.append("distanceKm", String(params.distanceKm));
    if (params.couponId) formData.append("coupon_id", params.couponId);
    if (params.couponAmount)
      formData.append("coupon_amount", String(params.couponAmount));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = (await res.text()).trim();
    let data: any = null;
    try {
      data = JSON.parse(text);
    } catch {}

    const cleanReturnedNum = String(data?.orderNumber || generatedIdfr).replace(
      /[^0-9]/g,
      "",
    );

    if (
      text === "success" ||
      (data && data.status === "success") ||
      text.includes("success")
    ) {
      return {
        success: true,
        message: "Order placed successfully",
        orderNumber: cleanReturnedNum,
        orderId: data?.orderId ? String(data.orderId) : cleanReturnedNum,
      };
    }

    if (data?.status === "out_of_stock") {
      return {
        success: false,
        message: `Sorry, "${data.product || "an item"}" is currently out of stock.`,
        orderNumber: cleanReturnedNum,
      };
    }

    return {
      success: false,
      message: data?.message || text || "Failed to place order",
      orderNumber: cleanReturnedNum,
    };
  } catch (err: any) {
    return {
      success: false,
      message: err.message || "Network error while placing order",
      orderNumber: generatedIdfr,
    };
  }
}

/**
 * Fetch all past orders for a user
 */
export async function fetchUserOrders(
  userId: string | number,
  mobile?: string,
): Promise<Order[]> {
  try {
    const formData = new FormData();
    formData.append("type", "loadOrder");
    formData.append("userId", String(userId));
    if (mobile) formData.append("mobile", mobile);

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data.map((ord: any) => {
        const rawItems = Array.isArray(ord.cartItems)
          ? ord.cartItems
          : Array.isArray(ord.items)
            ? ord.items
            : [];

        const hasBasket =
          String(ord.order_type).toLowerCase().includes("basket") ||
          rawItems.some(
            (it: any) =>
              String(it.product_type).toLowerCase() === "basket" ||
              String(it.p_id || it.id)
                .toLowerCase()
                .includes("basket") ||
              String(it.name).toLowerCase().includes("basket") ||
              String(it.name).toLowerCase().includes("hamper"),
          );

        return {
          id: String(ord.id),
          idfr: String(ord.idfr || ord.id).replace(/[^0-9]/g, ""),
          user_id: String(ord.user_id),
          total: parseFloat(ord.total) || 0,
          date: ord.date || "",
          time: ord.time || "",
          status: ord.status || "pending",
          payment_methode: ord.payment_methode || "Cash on Delivery (COD)",
          address_id: ord.address_id || "Patna",
          del_charge: parseFloat(ord.del_charge) || 0,
          delivery_type: ord.delivery_type,
          delivery_date: ord.delivery_date,
          delivery_slot: ord.delivery_slot,
          order_type: hasBasket ? "My Basket" : "All Products",
          items: rawItems.map((it: any) => {
            const isBasketItem =
              String(it.product_type).toLowerCase() === "basket" ||
              String(it.p_id || it.id)
                .toLowerCase()
                .includes("basket") ||
              String(it.name).toLowerCase().includes("basket");

            return {
              id: String(it.p_id || it.id),
              p_id: String(it.p_id || it.id),
              vid: it.vid ? String(it.vid) : undefined,
              name: it.name || (isBasketItem ? "Fruit Basket" : "Produce Item"),
              image: getFullImageUrl(it.image_path),
              image_path: it.image_path,
              weight: it.quantity || (isBasketItem ? "1 basket" : "1 unit"),
              quantity: it.quantity || (isBasketItem ? "1 basket" : "1 unit"),
              nop: parseInt(it.nop, 10) || 1,
              selling_price: parseFloat(it.selling_price) || 0,
              mrp: parseFloat(it.mrp) || parseFloat(it.selling_price) || 0,
              product_type: isBasketItem ? "basket" : "regular",
              bundle_items: it.bundle_items || undefined,
            };
          }),
        };
      });
    }
  } catch (err) {
    console.warn("fetchUserOrders error:", err);
  }
  return [];
}

/**
 * Validate real-time stock and latest current prices before reordering
 */
export async function validateReorderItemsApi(
  items: OrderItem[],
): Promise<ReorderValidationResult> {
  try {
    const formData = new FormData();
    formData.append("type", "validateReorderItems");
    formData.append("items", JSON.stringify(items));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    const data = JSON.parse(text);
    if (data && typeof data === "object") {
      return {
        success: Boolean(data.success),
        message: data.message,
        allAvailable: Boolean(data.allAvailable),
        anyPriceChanged: Boolean(data.anyPriceChanged),
        priceChangedNames: Array.isArray(data.priceChangedNames)
          ? data.priceChangedNames
          : [],
        unavailableCount: parseInt(data.unavailableCount, 10) || 0,
        items: Array.isArray(data.items) ? data.items : [],
      };
    }
  } catch (err) {
    console.warn("validateReorderItemsApi error:", err);
  }
  return {
    success: false,
    message: "Unable to verify real-time stock & prices right now",
    allAvailable: false,
    anyPriceChanged: false,
    items: [],
  };
}

/**
 * Fetch product variants for a given product ID
 */
export async function fetchProductVariants(
  productId: string,
): Promise<ProductVariant[]> {
  try {
    const formData = new FormData();
    formData.append("type", "getProductVarient");
    formData.append("p_id", productId);

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    const text = await res.text();
    if (!text || text.trim() === "error") return [];
    const data = JSON.parse(text);
    if (Array.isArray(data)) {
      return data.map((v: any) => ({
        vid: String(v.vid),
        unit: v.v_unit || "unit",
        quantity: v.v_quantity || "1",
        mrp: parseFloat(v.v_mrp) || parseFloat(v.v_seliing_price) || 0,
        price: parseFloat(v.v_seliing_price) || parseFloat(v.v_mrp) || 0,
        stock: parseInt(v.v_stock || "10"),
      }));
    }
  } catch (err) {
    console.warn("fetchProductVariants error:", err);
  }
  return [];
}

export async function fetchSupportSettings(): Promise<{
  phone_number?: string;
  phone_raw?: string;
  email_address?: string;
  phone_timing?: string;
  store_address?: string;
  social_facebook?: string;
  social_instagram?: string;
  social_twitter?: string;
  social_youtube?: string;
  social_whatsapp?: string;
} | null> {
  try {
    const formData = new FormData();
    formData.append("type", "get_support_faqs");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json && (json.status === "success" || json.success) && json.data) {
      return json.data;
    }
  } catch (err) {
    console.warn("fetchSupportSettings error:", err);
  }
  return null;
}

export interface WhatsAppTopic {
  id: string;
  icon?: string;
  title: string;
  subtitle: string;
  message: string;
}

export interface WhatsAppSettings {
  phoneNumber: string;
  displayPhone: string;
  heroTitle: string;
  heroSubtitle: string;
  defaultMessage: string;
  timingTitle: string;
  timingSubtitle: string;
  responseTitle: string;
  responseSubtitle: string;
  topics: WhatsAppTopic[];
}

export const DEFAULT_WHATSAPP_SETTINGS: WhatsAppSettings = {
  phoneNumber: "919262709660",
  displayPhone: "+91 92627 09660",
  heroTitle: "Chat Directly on WhatsApp",
  heroSubtitle:
    "Direct line: +91 92627 09660 • Get superfast replies from our dedicated MTN Fresh care team within 2–5 minutes.",
  defaultMessage:
    "Hello MTN Fresh! I would like to chat with customer support.",
  timingTitle: "10:00 AM – 7:00 PM",
  timingSubtitle: "Available 7 Days a week",
  responseTitle: "< 5 Min Response",
  responseSubtitle: "Instant human support",
  topics: [
    {
      id: "1",
      icon: "cube-outline",
      title: "Order Status & Tracking",
      subtitle: "Track your live delivery or report missing items",
      message:
        "Hello MTN Fresh Support! I need help with my recent order status.",
    },
    {
      id: "2",
      icon: "gift-outline",
      title: "Custom Fruit Basket Order",
      subtitle: "Corporate gifting & personalized fruit arrangements",
      message:
        "Hello MTN Fresh! I would like to customize a premium gift basket.",
    },
    {
      id: "3",
      icon: "cash-refund",
      title: "Refunds & Returns",
      subtitle: "Instant resolution for damaged or unsatisfied items",
      message:
        "Hello MTN Fresh! I would like to request assistance regarding a return/refund.",
    },
    {
      id: "4",
      icon: "chatbubbles-outline",
      title: "General Inquiries & Feedback",
      subtitle: "Ask about product availability, suggestions or offers",
      message:
        "Hello MTN Fresh! I have an inquiry regarding your products and delivery.",
    },
  ],
};

export async function fetchWhatsAppSettingsApi(): Promise<WhatsAppSettings> {
  try {
    const formData = new FormData();
    formData.append("type", "get_whatsapp_settings");

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) return DEFAULT_WHATSAPP_SETTINGS;
    const json = await res.json();
    if (json && (json.status === "success" || json.success) && json.data) {
      const d = json.data;
      let parsedTopics: WhatsAppTopic[] = DEFAULT_WHATSAPP_SETTINGS.topics;
      try {
        if (d.topics_json) {
          const loaded =
            typeof d.topics_json === "string"
              ? JSON.parse(d.topics_json)
              : d.topics_json;
          if (Array.isArray(loaded) && loaded.length > 0) {
            parsedTopics = loaded;
          }
        }
      } catch (_) {}

      return {
        phoneNumber: (
          d.phone_number || DEFAULT_WHATSAPP_SETTINGS.phoneNumber
        ).replace(/\D/g, ""),
        displayPhone: d.display_phone || DEFAULT_WHATSAPP_SETTINGS.displayPhone,
        heroTitle: d.hero_title || DEFAULT_WHATSAPP_SETTINGS.heroTitle,
        heroSubtitle: d.hero_subtitle || DEFAULT_WHATSAPP_SETTINGS.heroSubtitle,
        defaultMessage:
          d.default_message || DEFAULT_WHATSAPP_SETTINGS.defaultMessage,
        timingTitle: d.timing_title || DEFAULT_WHATSAPP_SETTINGS.timingTitle,
        timingSubtitle:
          d.timing_subtitle || DEFAULT_WHATSAPP_SETTINGS.timingSubtitle,
        responseTitle:
          d.response_title || DEFAULT_WHATSAPP_SETTINGS.responseTitle,
        responseSubtitle:
          d.response_subtitle || DEFAULT_WHATSAPP_SETTINGS.responseSubtitle,
        topics: parsedTopics,
      };
    }
  } catch (err) {
    console.warn("fetchWhatsAppSettingsApi error:", err);
  }
  return DEFAULT_WHATSAPP_SETTINGS;
}

/**
 * Sync logged-in user's cart to MySQL database
 */
export async function syncUserCartApi(
  userId: string | number,
  items: CartItem[]
): Promise<boolean> {
  if (!userId) return false;
  try {
    const formData = new FormData();
    formData.append("type", "syncUserCart");
    formData.append("userId", String(userId));
    formData.append("cartItems", JSON.stringify(items));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    if (res.ok) {
      const json = await res.json();
      return json && json.status === "success";
    }
  } catch (err) {
    console.warn("Could not sync cart to backend:", err);
  }
  return false;
}

/**
 * Fetch logged-in user's saved active cart from MySQL database
 */
export async function fetchUserCartApi(
  userId: string | number
): Promise<CartItem[]> {
  if (!userId) return [];
  try {
    const formData = new FormData();
    formData.append("type", "loadCartItem");
    formData.append("userId", String(userId));

    const res = await fetch(API_BASE_URL, {
      method: "POST",
      body: formData,
    });
    if (res.ok) {
      const json = await res.json();
      const rows = Array.isArray(json) ? json : json?.data || [];
      if (Array.isArray(rows) && rows.length > 0) {
        return rows.map((r: any): CartItem => {
          const itemPrice = parseFloat(r.selling_price) || 0;
          const itemMrp = parseFloat(r.mrp) || Math.round(itemPrice * 1.35);
          const itemImage =
            r.image_path ||
            "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=260&auto=format&fit=crop&q=80";
          const product: Product = {
            id: String(r.p_id),
            name: r.name || "Product",
            price: itemPrice,
            mrp: itemMrp,
            discountPercentage:
              itemMrp > itemPrice
                ? Math.round(((itemMrp - itemPrice) / itemMrp) * 100)
                : 0,
            image: itemImage,
            images: [itemImage],
            unit: r.unit || "1 unit",
            quantity: r.quantity || "1",
            categoryId: "1",
            inStock: true,
            variants: [],
            productType: r.product_type || "regular",
            bundleItems: r.bundle_items
              ? (() => {
                  try {
                    return JSON.parse(r.bundle_items);
                  } catch {
                    return undefined;
                  }
                })()
              : undefined,
          };
          return {
            product,
            quantity: parseInt(r.nop) || 1,
            selectedVariant:
              r.isvarient === "true" && r.vid
                ? ({
                    vid: r.vid,
                    unit: r.unit,
                    selling_price: String(itemPrice),
                    mrp: String(itemMrp),
                    v_stock: "999",
                  } as any)
                : undefined,
          };
        });
      }
    }
  } catch (err) {
    console.warn("Could not fetch cart from backend:", err);
  }
  return [];
}

