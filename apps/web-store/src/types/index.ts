export interface Category {
  id: string;
  name: string;
  image: string;
  status: string;
}

export interface SubCategory {
  id: string;
  name: string;
  categoryId: string;
  categoryName?: string;
  image?: string;
}

export interface ProductVariant {
  vid: string;
  unit: string;
  quantity: string;
  mrp: number;
  price: number;
  stock?: number;
}

export interface Product {
  id: string;
  name: string;
  image: string;
  images: string[];
  categoryId: string;
  subCategoryId?: string;
  categoryName?: string;
  subCategoryName?: string;
  brandName?: string;
  mrp: number;
  price: number;
  discountPercentage: number;
  unit: string;
  quantity: string;
  inStock: boolean;
  description?: string;
  highlights?: string;
  variants: ProductVariant[];
  selectedVariant?: ProductVariant;
  deliveryTime?: string;
  productType?: string;
  bundleItems?: string | any[];
}

export interface Banner {
  id: string;
  title: string;
  image: string;
  type?: string;
  categoryName?: string;
  targetCategory?: string;
  tagline?: string;
}

export interface SectionHeaderInfo {
  title: string;
  subtitle: string;
}

export interface StorefrontDisplaySettings {
  id?: string | number;
  display_mode: 'single_title' | 'category_wise';
  single_title: string;
  single_subtitle?: string;
}

export interface BestSellingCard {
  slotIndex: number;
  titleIndex: number;
  flag: string;
  title: string;
  totalCount: number;
  products: Product[];
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedVariant?: ProductVariant;
}

export interface UserAddress {
  id: string;
  user_id?: string;
  label?: string;
  type?: string; // 'Home' | 'Office' | 'Other'
  building_name?: string;
  floor?: string;
  street?: string;
  area?: string;
  city?: string;
  state?: string;
  pin_code?: string;
  o_mobile?: string;
  o_username?: string;
  fullAddress: string;
  isDefault?: boolean;
}

export interface OrderItem {
  id?: string;
  p_id?: string;
  vid?: string;
  name: string;
  image?: string;
  image_path?: string;
  weight?: string;
  quantity?: number | string;
  nop?: number | string;
  price?: number;
  selling_price?: number;
  originalPrice?: number;
  mrp?: number;
  product_type?: string;
  bundle_items?: string;
}

export interface Order {
  id: string;
  idfr: string;
  user_id: string;
  total: number;
  date: string;
  time: string;
  status: string;
  payment_methode: string;
  address_id: string;
  del_charge: number;
  delivery_type?: string;
  delivery_date?: string;
  delivery_slot?: string;
  order_type?: string;
  items?: OrderItem[];
}

export interface ValidatedReorderItem {
  id: string;
  p_id?: string;
  vid?: string;
  name: string;
  currentPrice: number;
  originalPrice?: number;
  currentMrp: number;
  priceChanged: boolean;
  available: boolean;
  stock?: number;
  quantity: number;
  nop: number;
  unit?: string;
  image?: string;
  product_type?: string;
  bundle_items?: string;
  reason?: string;
}

export interface ReorderValidationResult {
  success: boolean;
  message?: string;
  allAvailable: boolean;
  anyPriceChanged: boolean;
  priceChangedNames?: string[];
  unavailableCount?: number;
  items: ValidatedReorderItem[];
}

export interface PlaceOrderParams {
  userId: string;
  orderNumber?: string;
  deliveryAddress: string;
  totalAmount: number;
  paymentMethod: string;
  deliveryCharge: number;
  items: OrderItem[];
  deliveryType: string;
  deliveryDate: string;
  deliverySlot: string;
  distanceKm?: number;
  couponId?: string;
  couponAmount?: number;
}

export interface PlaceOrderResult {
  success: boolean;
  message: string;
  orderNumber?: string;
  orderId?: string;
}


export interface BasketItem {
  name: string;
  quantity: string;
  price?: number;
  selling_price?: number;
  mrp?: number;
  image?: string;
  p_id?: string | number;
}

export interface Basket {
  id: string | number;
  name: string;
  occasion: string;
  selling_price: number;
  mrp: number;
  weight: string;
  image: string;
  description?: string;
  items: BasketItem[];
  status: number | boolean;
  allow_customization?: number | boolean;
}

export interface DeliveryTimeSlot {
  id: string;
  slot: string;
  status?: string;
}

export interface DeliveryDateOption {
  date: string;
  label: string;
  display: string;
}

export interface DeliverySlotSettings {
  id?: string;
  store_name: string;
  store_address: string;
  store_lat: number;
  store_lng: number;
  quick_delivery_enabled: number;
  quick_delivery_max_km: number;
  quick_delivery_time_text: string;
  scheduled_delivery_enabled: number;
  scheduled_delivery_max_km: number;
  road_factor: number;
  store_open_time: string;
  store_close_time: string;
  time_slots: DeliveryTimeSlot[];
  dates: DeliveryDateOption[];
}

export interface User {
  user_id: string | number;
  full_name: string;
  email: string;
  mobile: string;
  wallet_balance?: string | number;
  refrel_code?: string;
  status?: string;
  date?: string;
  address?: string;
}

export interface Coupon {
  id: string;
  type: string;
  title: string;
  description: string;
  code: string;
  limit: string;
  discount_type: 'amount' | 'percentage';
  amount: number;
  minimum_purchase: number;
  start_date: string;
  end_date: string;
  status?: string;
}

export interface FlashSaleDealItem {
  id: string;
  name: string;
  price: number;
  mrp: number;
  discountPercentage?: number;
  image: string;
  unit?: string;
}

export interface FlashSaleSettings {
  is_enabled?: boolean | number;
  image_position?: 'left' | 'right' | string;
  badge_text?: string;
  badge_bg_color?: string;
  badge_text_color?: string;
  bg_color_start?: string;
  bg_color_end?: string;
  card_bg_type?: string;
  title_color?: string;
  mrp_bg_color?: string;
  mrp_text_color?: string;
  price_bg_color?: string;
  price_text_color?: string;
  timer_enabled?: boolean | number;
  timer_end_time?: string;
  timer_hours?: number;
  deal_items?: FlashSaleDealItem[];
}



