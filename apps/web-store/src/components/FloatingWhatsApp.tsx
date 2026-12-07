import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Clock,
  Zap,
  Phone,
  Package,
  Gift,
  RotateCcw,
  MessageSquare,
  ChevronRight,
} from 'lucide-react';
import {
  fetchWhatsAppSettingsApi,
  DEFAULT_WHATSAPP_SETTINGS,
  type WhatsAppSettings,
} from '../api/api';
import { useCart } from '../context/CartContext';
import './FloatingWhatsApp.css';

// Official Crisp WhatsApp SVG
const WhatsAppIcon: React.FC<{ size?: number; className?: string }> = ({ size = 24, className }) => (
  <svg
    viewBox="0 0 24 24"
    width={size}
    height={size}
    stroke="currentColor"
    strokeWidth="0"
    fill="currentColor"
    className={className}
  >
    <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z" />
  </svg>
);

const getTopicIcon = (iconName: string = '', title: string = '') => {
  const lower = (iconName + ' ' + title).toLowerCase();
  if (lower.includes('track') || lower.includes('order') || lower.includes('cube')) {
    return <Package size={18} />;
  }
  if (lower.includes('gift') || lower.includes('basket')) {
    return <Gift size={18} />;
  }
  if (lower.includes('refund') || lower.includes('return') || lower.includes('cash')) {
    return <RotateCcw size={18} />;
  }
  return <MessageSquare size={18} />;
};

export const FloatingWhatsApp: React.FC = () => {
  const { isCartOpen } = useCart();
  const [isOpen, setIsOpen] = useState(false);
  const [isTooltipDismissed, setIsTooltipDismissed] = useState(false);
  const [settings, setSettings] = useState<WhatsAppSettings>(DEFAULT_WHATSAPP_SETTINGS);
  const widgetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchWhatsAppSettingsApi().then((data) => {
      if (data) setSettings(data);
    });

    const handleOpenEvent = () => setIsOpen(true);
    window.addEventListener('open-whatsapp-modal', handleOpenEvent);
    return () => {
      window.removeEventListener('open-whatsapp-modal', handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (isCartOpen && isOpen) {
      setIsOpen(false);
    }
  }, [isCartOpen, isOpen]);

  const openWhatsApp = (customMessage?: string) => {
    const text = customMessage || settings.defaultMessage;
    const targetPhone = settings.phoneNumber || '919262709660';
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  // Hide floating WhatsApp completely when cart drawer is open
  if (isCartOpen) {
    return null;
  }

  return (
    <div className="floating-whatsapp-container" ref={widgetRef}>
      {/* 1. Interactive WhatsApp Detail Card / Drawer Widget */}
      {isOpen && (
        <>
          <div
            className="wa-modal-backdrop"
            onClick={() => setIsOpen(false)}
          />
          <div className="wa-detail-card animate-wa-slide-up">
            {/* Header */}
            <div className="wa-card-header">
              <div className="wa-header-left">
                <div className="wa-avatar-box">
                  <WhatsAppIcon size={22} className="wa-avatar-icon" />
                </div>
                <div>
                  <h4 className="wa-card-title">WhatsApp Support</h4>
                  <span className="wa-card-subtitle">Direct instant assistance & orders</span>
                </div>
              </div>

              <div className="wa-header-right">
                <div className="wa-online-pill">
                  <span className="wa-pulse-dot" />
                  <span>Online Now</span>
                </div>
                <button
                  type="button"
                  className="wa-close-btn"
                  onClick={() => setIsOpen(false)}
                  title="Close support window"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Scrollable Content Body */}
            <div className="wa-card-scroll">
              {/* Dynamic Hero Gradient Card */}
              <div className="wa-hero-box">
                <div className="wa-hero-icon-bubble">
                  <WhatsAppIcon size={34} />
                </div>
                <h3 className="wa-hero-title">{settings.heroTitle}</h3>
                <p className="wa-hero-sub">{settings.heroSubtitle}</p>

                <button
                  type="button"
                  className="wa-hero-cta"
                  onClick={() => openWhatsApp(settings.defaultMessage)}
                >
                  <WhatsAppIcon size={20} />
                  <span>Start WhatsApp Chat</span>
                </button>
              </div>

              {/* Operating Hours & Speed Info Strip */}
              <div className="wa-meta-strip">
                <div className="wa-meta-item">
                  <div className="wa-meta-icon-box">
                    <Clock size={16} />
                  </div>
                  <div>
                    <strong className="wa-meta-heading">{settings.timingTitle}</strong>
                    <span className="wa-meta-desc">{settings.timingSubtitle}</span>
                  </div>
                </div>
                <div className="wa-meta-divider" />
                <div className="wa-meta-item">
                  <div className="wa-meta-icon-box">
                    <Zap size={16} />
                  </div>
                  <div>
                    <strong className="wa-meta-heading">{settings.responseTitle}</strong>
                    <span className="wa-meta-desc">{settings.responseSubtitle}</span>
                  </div>
                </div>
              </div>

              {/* Topic Selector Cards */}
              <div className="wa-topics-wrap">
                <h5 className="wa-topics-title">What can we help you with?</h5>
                <div className="wa-topics-grid">
                  {settings.topics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      className="wa-topic-row"
                      onClick={() => openWhatsApp(topic.message)}
                    >
                      <div className="wa-topic-icon-wrap">
                        {getTopicIcon(topic.icon, topic.title)}
                      </div>
                      <div className="wa-topic-content">
                        <span className="wa-topic-heading">{topic.title}</span>
                        <span className="wa-topic-sub">{topic.subtitle}</span>
                      </div>
                      <ChevronRight size={17} className="wa-topic-chevron" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Direct Call Support Banner */}
              <div className="wa-call-banner">
                <div className="wa-call-info">
                  <span className="wa-call-label">Prefer a direct call?</span>
                  <span className="wa-call-phone">{settings.displayPhone}</span>
                </div>
                <a
                  href={`tel:+${settings.phoneNumber}`}
                  className="wa-call-action-btn"
                >
                  <Phone size={14} />
                  <span>Call Now</span>
                </a>
              </div>
            </div>
          </div>
        </>
      )}

      {/* 2. Tooltip Speech Bubble (when card is closed) */}
      {!isOpen && !isTooltipDismissed && (
        <div
          className="whatsapp-speech-bubble animate-bounce-subtle"
          onClick={() => setIsOpen(true)}
          style={{ cursor: 'pointer' }}
        >
          <div className="bubble-text">
            <strong>Need Help?</strong>
            <span>Chat with our team on WhatsApp</span>
          </div>
          <button
            type="button"
            className="btn-dismiss-bubble"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsTooltipDismissed(true);
            }}
            title="Dismiss"
          >
            <X size={12} />
          </button>
        </div>
      )}

      {/* 3. Floating Action Toggle Button */}
      <button
        type="button"
        className={`floating-whatsapp-btn ${isOpen ? 'active-open' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title={isOpen ? 'Close WhatsApp Support' : 'Open WhatsApp Support'}
        aria-label="WhatsApp Support"
      >
        {isOpen ? (
          <X size={24} />
        ) : (
          <>
            <WhatsAppIcon size={26} className="whatsapp-svg-icon" />
            <span className="floating-btn-text">Need Help?</span>
            <span className="pulse-ping" />
          </>
        )}
      </button>
    </div>
  );
};
