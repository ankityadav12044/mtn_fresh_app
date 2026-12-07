import React from 'react';
import { useAuth } from '../context/AuthContext';
import { APP_NAME } from '../api/api';
import {
  X,
  Clock,
  MapPin,
  CheckCircle2,
  Truck,
  Package,
  MessageCircle,
  AlertCircle,
} from 'lucide-react';
import './OrderTrackingModal.css';

export const OrderTrackingModal: React.FC = () => {
  const { trackingOrder, closeTrackingModal } = useAuth();

  if (!trackingOrder) return null;

  const cleanOrderNum = String(trackingOrder.idfr || trackingOrder.id).replace(/[^0-9]/g, '');
  const status = (trackingOrder.status || 'pending').toLowerCase();
  const isCancelled = status.includes('cancel');

  // Step indices
  // 0: Order Placed
  // 1: Confirmed & Packing
  // 2: Out for Delivery
  // 3: Delivered
  let currentStep = 0;
  if (status.includes('deliver') || status === 'completed') {
    currentStep = 3;
  } else if (status.includes('dispatch') || status.includes('out')) {
    currentStep = 2;
  } else if (status.includes('confirm') || status.includes('pack')) {
    currentStep = 1;
  } else {
    currentStep = 0;
  }

  const steps = [
    {
      title: 'Order Received',
      desc: 'We received your order and are processing fresh harvest.',
      time: trackingOrder.time || 'Just now',
      icon: Clock,
    },
    {
      title: 'Quality Check & Packed',
      desc: 'Handpicked, hygienically inspected and packed fresh.',
      time: currentStep >= 1 ? 'Freshly Packed' : 'Pending',
      icon: Package,
    },
    {
      title: 'Out for Delivery',
      desc: 'Delivery partner is on the way to your doorstep.',
      time: currentStep >= 2 ? 'On the way' : 'Next step',
      icon: Truck,
    },
    {
      title: 'Delivered',
      desc: 'Order handed over safely at your address.',
      time: currentStep >= 3 ? 'Completed' : 'Expected soon',
      icon: CheckCircle2,
    },
  ];

  return (
    <div className="tracking-modal-backdrop" onClick={closeTrackingModal}>
      <div className="tracking-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="tracking-modal-header">
          <div className="tracking-header-left">
            <span className="live-pulse-indicator">
              <span className="live-dot" /> LIVE TRACKING
            </span>
            <h3>Order #{cleanOrderNum}</h3>
            <span className="tracking-order-date">
              Placed on {trackingOrder.date} {trackingOrder.time ? `• ${trackingOrder.time}` : ''}
            </span>
          </div>
          <button className="tracking-close-btn" onClick={closeTrackingModal} title="Close">
            <X size={20} />
          </button>
        </div>

        <div className="tracking-modal-body">
          {/* Estimated Delivery Hero Banner */}
          <div className={`tracking-hero-banner ${currentStep === 3 ? 'delivered' : isCancelled ? 'cancelled' : 'active'}`}>
            <div className="hero-status-icon">
              {currentStep === 3 ? (
                <CheckCircle2 size={32} />
              ) : isCancelled ? (
                <AlertCircle size={32} />
              ) : (
                <Truck size={32} className="spin-bounce" />
              )}
            </div>
            <div className="hero-status-meta">
              <h4>
                {isCancelled
                  ? 'Order Cancelled'
                  : currentStep === 3
                  ? 'Delivered Successfully!'
                  : currentStep === 2
                  ? 'Rider is Out for Delivery!'
                  : 'Preparing Your Fresh Order'}
              </h4>
              <p>
                {isCancelled
                  ? 'This order was cancelled.'
                  : currentStep === 3
                  ? 'Thank you for choosing MTN Fresh!'
                  : trackingOrder.delivery_type === 'quick'
                  ? '⚡ Arriving in 10 - 15 Mins (Quick Delivery)'
                  : `📅 Scheduled: ${trackingOrder.delivery_date || 'Today'} • ${trackingOrder.delivery_slot || 'Morning'}`}
              </p>
            </div>
          </div>

          {/* Stepper Timeline */}
          {!isCancelled && (
            <div className="tracking-timeline">
              {steps.map((st, index) => {
                const isCompleted = index <= currentStep;
                const isCurrent = index === currentStep;
                const IconComponent = st.icon;

                return (
                  <div
                    key={index}
                    className={`timeline-step-row ${isCompleted ? 'completed' : ''} ${
                      isCurrent ? 'current' : ''
                    }`}
                  >
                    <div className="step-node-col">
                      <div className="step-circle-icon">
                        <IconComponent size={16} />
                      </div>
                      {index < steps.length - 1 && (
                        <div className={`step-connector-line ${index < currentStep ? 'filled' : ''}`} />
                      )}
                    </div>
                    <div className="step-content">
                      <div className="step-title-row">
                        <h5>{st.title}</h5>
                        <span className="step-time-tag">{st.time}</span>
                      </div>
                      <p className="step-desc-text">{st.desc}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Delivery & Payment Details Card */}
          <div className="tracking-info-grid">
            <div className="tracking-info-card">
              <div className="info-card-header">
                <MapPin size={15} />
                <h6>Delivery Address</h6>
              </div>
              <p className="info-card-text">{trackingOrder.address_id || 'Patna, Bihar'}</p>
            </div>

            <div className="tracking-info-card">
              <div className="info-card-header">
                <Package size={15} />
                <h6>Payment & Total</h6>
              </div>
              <p className="info-card-text">
                {trackingOrder.payment_methode || 'Cash on Delivery'} • <strong>₹{Math.round(trackingOrder.total)}</strong>
              </p>
            </div>
          </div>

          {/* Items Summary Accordion/Snippet */}
          {trackingOrder.items && trackingOrder.items.length > 0 && (
            <div className="tracking-items-box">
              <h6>Items Ordered ({trackingOrder.items.length})</h6>
              <div className="tracking-items-list">
                {trackingOrder.items.map((it, idx) => (
                  <div key={idx} className="tracking-item-row">
                    {it.image && <img src={it.image} alt={it.name} />}
                    <div className="item-text-info">
                      <span className="it-name">{it.name}</span>
                      <span className="it-sub">
                        {it.weight} • {it.nop}x
                      </span>
                    </div>
                    <span className="it-price">₹{Math.round((it.selling_price || 0) * (Number(it.nop) || 1))}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WhatsApp Support Button */}
          <div className="tracking-support-action">
            <a
              href={`https://wa.me/919262709660?text=${encodeURIComponent(`Hello ${APP_NAME}! I need help tracking Order #${cleanOrderNum}.`)}`}
              target="_blank"
              rel="noreferrer"
              className="btn-whatsapp-track"
            >
              <MessageCircle size={17} />
              <span>Need help with this order? Chat on WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
