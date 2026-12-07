import React from 'react';
import type { Product } from '../types';
import { useCart } from '../context/CartContext';
import { X, Clock, ShieldCheck, Plus, Minus, Sparkles } from 'lucide-react';
import './QuickViewModal.css';

interface QuickViewModalProps {
  product: Product | null;
  onClose: () => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({ product, onClose }) => {
  const { cart, addToCart, updateQuantity } = useCart();

  if (!product) return null;

  const cartItem = cart.find((item) => item.product.id === product.id);
  const quantity = cartItem ? cartItem.quantity : 0;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="quickview-modal-card animate-fade-in" onClick={(e) => e.stopPropagation()}>
        <button className="quickview-close-btn" onClick={onClose}>
          <X size={20} />
        </button>

        <div className="quickview-grid">
          {/* Product Media */}
          <div className="quickview-media">
            <div className="quickview-img-box">
              <img src={product.image} alt={product.name} />
              {product.discountPercentage > 0 && (
                <span className="qv-discount-badge">{product.discountPercentage}% OFF</span>
              )}
            </div>
          </div>

          {/* Product Info */}
          <div className="quickview-info">
            <div className="qv-brand-row">
              <span className="qv-brand-name">{product.brandName || 'MTN Farm Fresh'}</span>
              <span className="qv-delivery-tag">
                <Clock size={12} /> {product.deliveryTime || '10 - 15 MINS'}
              </span>
            </div>

            <h2 className="qv-product-title">{product.name}</h2>
            <div className="qv-pack-size">
              Pack Size: <strong>{product.quantity} {product.unit}</strong>
            </div>

            {/* Price Box */}
            <div className="qv-price-box">
              <div className="qv-price-row">
                <span className="qv-selling-price">₹{product.price.toFixed(0)}</span>
                {product.mrp > product.price && (
                  <span className="qv-mrp-price">₹{product.mrp.toFixed(0)}</span>
                )}
                {product.discountPercentage > 0 && (
                  <span className="qv-savings-pill">
                    Save ₹{(product.mrp - product.price).toFixed(0)}
                  </span>
                )}
              </div>
              <span className="tax-inclusive-text">(Inclusive of all taxes)</span>
            </div>

            {/* Highlights */}
            <div className="qv-highlights-card">
              <div className="qv-hl-header">
                <Sparkles size={14} className="sparkle" />
                <span>Product Highlights</span>
              </div>
              <p className="qv-highlights-text">
                {product.highlights || 'Farm harvested every morning • Handpicked freshness • 100% Quality checked'}
              </p>
            </div>

            {/* Description */}
            <div className="qv-description-block">
              <h4>Description</h4>
              <p>{product.description}</p>
            </div>

            {/* Trust Assurance */}
            <div className="qv-trust-row">
              <ShieldCheck size={16} className="shield-icon" />
              <span>No-Questions-Asked Instant Replacement Guarantee</span>
            </div>

            {/* Bottom Actions */}
            <div className="qv-actions-row">
              {quantity === 0 ? (
                <button
                  className="qv-btn-add-cart"
                  onClick={() => addToCart(product)}
                >
                  <Plus size={18} />
                  <span>Add to Cart</span>
                </button>
              ) : (
                <div className="qv-stepper-box">
                  <button onClick={() => updateQuantity(product.id, quantity - 1)}>
                    <Minus size={16} />
                  </button>
                  <span className="qv-stepper-num">{quantity} in cart</span>
                  <button onClick={() => updateQuantity(product.id, quantity + 1)}>
                    <Plus size={16} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
