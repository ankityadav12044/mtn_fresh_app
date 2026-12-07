import React, { useState, useEffect } from 'react';
import { Zap, Tag, Check, Copy, ShieldCheck } from 'lucide-react';
import type { Coupon } from '../types';
import { fetchCoupons, fetchDeliverySlotSettings } from '../api/api';
import './OfferStrip.css';

export const OfferStrip: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [coupon, setCoupon] = useState<Coupon | null>(null);
  const [deliveryTimeText, setDeliveryTimeText] = useState('10-15 Min');

  useEffect(() => {
    let isMounted = true;

    // Fetch dynamic quick delivery time text from store settings
    fetchDeliverySlotSettings()
      .then((settings) => {
        if (isMounted && settings?.quick_delivery_time_text) {
          setDeliveryTimeText(settings.quick_delivery_time_text.trim());
        }
      })
      .catch(() => {});

    // Fetch dynamic coupons from dashboard API
    fetchCoupons()
      .then((list) => {
        if (!isMounted || !Array.isArray(list) || list.length === 0) return;

        const today = new Date().toISOString().split('T')[0];

        // 1. Prioritize active coupons matching today's date
        const validCoupons = list.filter((c) => {
          if (!c.code) return false;
          if (c.end_date && c.end_date < today) return false;
          if (c.start_date && c.start_date > today) return false;
          return true;
        });

        if (validCoupons.length > 0) {
          // Sort by ID descending to pick the newest active coupon
          validCoupons.sort((a, b) => Number(b.id) - Number(a.id));
          setCoupon(validCoupons[0]);
        } else {
          // If no coupon has matching dates, fallback to newest coupon in list
          const sortedAll = [...list].sort((a, b) => Number(b.id) - Number(a.id));
          setCoupon(sortedAll[0]);
        }
      })
      .catch((err) => {
        console.warn('Failed to load dynamic coupons for OfferStrip:', err);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const couponCode = coupon?.code || 'MTN50';
  const discountAmount = coupon ? coupon.amount : 50;
  const isPercentage = coupon?.discount_type === 'percentage';
  const minPurchase = coupon ? coupon.minimum_purchase : 299;

  const handleCopy = () => {
    navigator.clipboard?.writeText(couponCode);
    try {
      localStorage.setItem('dbi_copied_coupon', couponCode);
    } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  // Format delivery badge text
  const badgeLabel = deliveryTimeText.toLowerCase().includes('express')
    ? deliveryTimeText
    : deliveryTimeText.toLowerCase().includes('min')
    ? `${deliveryTimeText} Express`
    : `${deliveryTimeText} Min Express`;

  return (
    <div className="website-offer-strip">
      <div className="offer-strip-left">
        <div className="offer-pill-badge">
          <Zap size={14} className="zap-icon" />
          <span>{badgeLabel}</span>
        </div>
        <div className="offer-text-wrap">
          <span className="offer-main-title">
            Flat <strong>{isPercentage ? `${discountAmount}% OFF` : `₹${discountAmount} OFF`}</strong> on your fresh grocery basket
          </span>
          <span className="offer-sub-title">
            {minPurchase > 0
              ? `Use promo code on orders above ₹${minPurchase}`
              : 'Use promo code on all orders'}
          </span>
        </div>
      </div>

      <div className="offer-strip-right">
        <div className="offer-guarantee-pill">
          <ShieldCheck size={14} />
          <span>100% Quality Guarantee</span>
        </div>

        <button
          type="button"
          className={`offer-coupon-btn ${copied ? 'copied' : ''}`}
          onClick={handleCopy}
          title="Click to copy coupon code"
        >
          <Tag size={13} />
          <span className="code-text">{couponCode}</span>
          {copied ? <Check size={13} className="check-icon" /> : <Copy size={12} />}
        </button>
      </div>
    </div>
  );
};
