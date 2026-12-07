import React from 'react';
import { Home, LayoutGrid, ShoppingBag, ShoppingBasket, User as UserIcon } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './MobileBottomNav.css';

interface MobileBottomNavProps {
  onScrollToTop: () => void;
  onScrollToCategories: () => void;
  currentView?: 'home' | 'basket';
  onNavigate?: (view: 'home' | 'basket') => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  onScrollToTop,
  onScrollToCategories,
  currentView = 'home',
  onNavigate,
}) => {
  const { totalItems, setIsCartOpen } = useCart();
  const { isAuthenticated, user, openLoginModal, openProfileModal } = useAuth();

  return (
    <nav className="mobile-bottom-nav">
      <button
        className={`nav-tab-item ${currentView === 'home' ? 'active' : ''}`}
        onClick={() => {
          if (onNavigate) onNavigate('home');
          onScrollToTop();
        }}
      >
        <Home size={20} />
        <span>Home</span>
      </button>

      <button
        className="nav-tab-item"
        onClick={() => {
          if (onNavigate) onNavigate('home');
          onScrollToCategories();
        }}
      >
        <LayoutGrid size={20} />
        <span>Categories</span>
      </button>

      <button
        className={`nav-tab-item basket-tab ${currentView === 'basket' ? 'active' : ''}`}
        onClick={() => {
          if (onNavigate) onNavigate('basket');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      >
        <ShoppingBasket size={20} />
        <span>My Basket</span>
      </button>

      <button
        className="nav-tab-item account-tab"
        onClick={() => {
          if (isAuthenticated) {
            openProfileModal();
          } else {
            openLoginModal();
          }
        }}
      >
        <UserIcon size={20} />
        <span>{isAuthenticated ? (user?.full_name?.split(' ')[0] || 'Profile') : 'Login'}</span>
      </button>

      <button className="nav-tab-item cart-tab" onClick={() => setIsCartOpen(true)}>
        <div className="tab-cart-icon-wrap">
          <ShoppingBag size={20} />
          {totalItems > 0 && <span className="tab-badge">{totalItems}</span>}
        </div>
        <span>Cart</span>
      </button>
    </nav>
  );
};

