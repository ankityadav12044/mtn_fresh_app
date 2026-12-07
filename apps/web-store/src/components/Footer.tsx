import React, { useState, useEffect } from 'react';
import type { Category } from '../types';
import { useAuth } from '../context/AuthContext';
import { fetchSupportSettings, fetchDeliverySlotSettings, APP_NAME } from '../api/api';
import {
  PhoneCall,
  Mail,
  Clock,
  ChevronRight,
  MapPin,
} from 'lucide-react';
import './Footer.css';

// Crisp, lightweight inline brand SVG icons
const InstagramIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5"/>
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/>
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>
  </svg>
);

const FacebookIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
  </svg>
);

const XTwitterIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
  </svg>
);

const YoutubeIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
    <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
  </svg>
);

interface FooterProps {
  categories?: Category[];
  onSelectCategory?: (categoryId: string) => void;
  onNavigate?: (view: 'home' | 'basket') => void;
}

export const Footer: React.FC<FooterProps> = ({
  categories = [],
  onSelectCategory,
  onNavigate,
}) => {
  const { openOrdersModal } = useAuth();

  // Dynamic Contact, Address & Socials loaded from Admin Dashboard
  const [supportPhone, setSupportPhone] = useState<string>('+91 92627 09660');
  const [supportEmail, setSupportEmail] = useState<string>('support@fresh.mtechnova.in');
  const [deliveryHours, setDeliveryHours] = useState<string>('6:00 AM – 11:00 PM (Daily)');
  const [storeAddress, setStoreAddress] = useState<string>('');
  const [socials, setSocials] = useState<{
    instagram?: string;
    facebook?: string;
    twitter?: string;
    youtube?: string;
  }>({});

  useEffect(() => {
    // 1. Fetch dynamic support contact, address and social links from Admin settings
    fetchSupportSettings().then((data) => {
      if (data) {
        if (data.phone_number) setSupportPhone(data.phone_number);
        if (data.email_address) setSupportEmail(data.email_address);
        if (data.store_address) setStoreAddress(data.store_address);
        setSocials({
          instagram: data.social_instagram?.trim() || '',
          facebook: data.social_facebook?.trim() || '',
          twitter: data.social_twitter?.trim() || '',
          youtube: data.social_youtube?.trim() || '',
        });
      }
    });

    // 2. Fetch dynamic store delivery hours
    fetchDeliverySlotSettings().then((settings) => {
      if (settings && settings.store_open_time && settings.store_close_time) {
        setDeliveryHours(`${settings.store_open_time} – ${settings.store_close_time} (Daily)`);
      }
    });
  }, []);

  const hasAnySocial = Boolean(
    socials.instagram || socials.facebook || socials.twitter || socials.youtube
  );

  const handleCategoryClick = (catId: string) => {
    if (onSelectCategory) {
      onSelectCategory(catId);
      window.scrollTo({ top: 380, behavior: 'smooth' });
    }
  };

  const handleHomeClick = () => {
    if (onNavigate) {
      onNavigate('home');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="footer-wrapper">
      <div className="container">
        {/* Main Clean Dynamic Grid */}
        <div className="footer-grid">
          {/* Column 1: Brand */}
          <div className="footer-brand-col">
            <div className="footer-logo" onClick={handleHomeClick} style={{ cursor: 'pointer' }} title={APP_NAME}>
              <img src="/images/logo.png" alt={APP_NAME} className="footer-logo-img" />
            </div>
            <p className="footer-brand-desc">
              Your trusted 15-minute grocery and fresh produce platform. Pure freshness harvested daily, packed hygienically, and delivered straight to your doorstep.
            </p>

            {/* Dynamic Store & Office Address from Admin Settings */}
            {storeAddress && (
              <div className="footer-store-address">
                <MapPin size={15} className="address-icon" />
                <div className="address-content">
                  <span className="address-label">Registered Hub / Address:</span>
                  <span className="address-val">{storeAddress}</span>
                </div>
              </div>
            )}
          </div>

          {/* Column 2: Categories (100% Dynamic from Database) */}
          <div className="footer-col">
            <h4>Fresh Categories</h4>
            <ul className="footer-nav-list">
              {categories && categories.length > 0 ? (
                categories.slice(0, 6).map((cat) => (
                  <li key={cat.id}>
                    <button
                      type="button"
                      className="footer-nav-link"
                      onClick={() => handleCategoryClick(cat.id)}
                    >
                      <ChevronRight size={13} className="nav-arrow" />
                      <span>{cat.name}</span>
                    </button>
                  </li>
                ))
              ) : (
                <li><span className="footer-nav-text">Fresh Produce</span></li>
              )}
            </ul>
          </div>

          {/* Column 3: Customer Care (100% Functional Links) */}
          <div className="footer-col">
            <h4>Customer Care</h4>
            <ul className="footer-nav-list">
              <li>
                <button
                  type="button"
                  className="footer-nav-link"
                  onClick={openOrdersModal}
                >
                  <ChevronRight size={13} className="nav-arrow" />
                  <span>My Orders & History</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-nav-link"
                  onClick={openOrdersModal}
                >
                  <ChevronRight size={13} className="nav-arrow" />
                  <span>Track Live Delivery</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  className="footer-nav-link"
                  onClick={() => {
                    const faqEl = document.getElementById('faqs-section');
                    if (faqEl) faqEl.scrollIntoView({ behavior: 'smooth' });
                  }}
                >
                  <ChevronRight size={13} className="nav-arrow" />
                  <span>FAQs & Help Center</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact Support (Dynamic from Admin Settings) */}
          <div className="footer-col">
            <h4>Customer Support</h4>
            <div className="footer-contact-stack">
              <div className="footer-contact-item">
                <PhoneCall size={16} className="contact-icon" />
                <div>
                  <span className="contact-label">Direct Helpline:</span>
                  <a href={`tel:${supportPhone.replace(/\s+/g, '')}`} className="contact-val">
                    {supportPhone}
                  </a>
                </div>
              </div>

              <div className="footer-contact-item">
                <Mail size={16} className="contact-icon" />
                <div>
                  <span className="contact-label">Email Support:</span>
                  <a href={`mailto:${supportEmail}`} className="contact-val">
                    {supportEmail}
                  </a>
                </div>
              </div>

              <div className="footer-contact-item">
                <Clock size={16} className="contact-icon" />
                <div>
                  <span className="contact-label">Delivery Timings:</span>
                  <span className="contact-val">{deliveryHours}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Clean Dynamic Bottom Bar with Optional Dynamic Social Media Icons */}
        <div className="footer-bottom-bar">
          <p className="copyright-text">
            © {new Date().getFullYear()} {APP_NAME}. All rights reserved.
          </p>

          {/* Dynamic Social Media Links (Rendered only if entered in Admin Dashboard) */}
          {hasAnySocial && (
            <div className="footer-social-links">
              <span className="social-follow-label">Connect:</span>
              <div className="social-icons-group">
                {socials.instagram && (
                  <a
                    href={socials.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-btn instagram"
                    title="Follow on Instagram"
                    aria-label="Instagram"
                  >
                    <InstagramIcon size={15} />
                  </a>
                )}
                {socials.facebook && (
                  <a
                    href={socials.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-btn facebook"
                    title="Follow on Facebook"
                    aria-label="Facebook"
                  >
                    <FacebookIcon size={14} />
                  </a>
                )}
                {socials.twitter && (
                  <a
                    href={socials.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-btn twitter"
                    title="Follow on X / Twitter"
                    aria-label="Twitter"
                  >
                    <XTwitterIcon size={13} />
                  </a>
                )}
                {socials.youtube && (
                  <a
                    href={socials.youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="social-btn youtube"
                    title="Subscribe on YouTube"
                    aria-label="YouTube"
                  >
                    <YoutubeIcon size={15} />
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
