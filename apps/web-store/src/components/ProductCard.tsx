import React from 'react';
import type { Product } from '../types';
import { useCart } from '../context/CartContext';
import { Plus, Minus, Clock } from 'lucide-react';
import './ProductCard.css';

interface ProductCardProps {
  product: Product;
  onQuickView: (product: Product) => void;
}

export function formatDeliveryBadge(timeText?: string): string {
  if (!timeText) return '10-15m';
  const clean = timeText.trim();
  return clean
    .replace(/\s*-\s*/g, '-')
    .replace(/\s*(mins|min|minutes|minute)\b/gi, 'm');
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onQuickView }) => {
  const { cart, addToCart, updateQuantity } = useCart();

  const cartItem = cart.find((item) => item.product.id === product.id);
  const quantity = cartItem ? cartItem.quantity : 0;
  const deliveryBadge = formatDeliveryBadge(product.deliveryTime);

  return (
    <div className="product-card">
      {/* Top Tag Badges */}
      <div className="card-top-badges">
        {product.discountPercentage > 0 && (
          <span className="badge-discount">{product.discountPercentage}% OFF</span>
        )}
        <span className="badge-delivery" title={`Delivery in ${product.deliveryTime || '10 - 15 Mins'}`}>
          <Clock size={11} /> {deliveryBadge}
        </span>
      </div>

      {/* Image Container with Quick View Hover */}
      <div className="card-image-wrapper" onClick={() => onQuickView(product)}>
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=600&auto=format&fit=crop&q=80';
          }}
        />
      </div>

      {/* Product Details */}
      <div className="card-body">
        <span className="product-weight">
          {product.quantity} {product.unit}
        </span>
        <h3 className="product-name" onClick={() => onQuickView(product)}>
          {product.name}
        </h3>

        {/* Pricing and Add to Cart Row */}
        <div className="card-bottom-row">
          <div className="price-stack">
            <div className="price-main">
              <span className="currency">₹</span>
              <span className="amount">{product.price.toFixed(0)}</span>
            </div>
            {product.mrp > product.price && (
              <span className="price-mrp">₹{product.mrp.toFixed(0)}</span>
            )}
          </div>

          {/* Dynamic Cart Button matching frontend design */}
          <div className="action-button-wrapper" onClick={(e) => e.stopPropagation()}>
            {quantity === 0 ? (
              <button
                className="btn-add-cart"
                onClick={(e) => {
                  e.stopPropagation();
                  addToCart(product);
                }}
              >
                ADD
              </button>
            ) : (
              <div className="quantity-stepper">
                <button
                  className="stepper-btn minus"
                  aria-label="Decrease quantity"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateQuantity(product.id, quantity - 1);
                  }}
                >
                  <Minus size={13} color="#FFFFFF" strokeWidth={3.2} />
                </button>
                <span className="stepper-count">{quantity}</span>
                <button
                  className="stepper-btn plus"
                  aria-label="Increase quantity"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateQuantity(product.id, quantity + 1);
                  }}
                >
                  <Plus size={13} color="#FFFFFF" strokeWidth={3.2} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
