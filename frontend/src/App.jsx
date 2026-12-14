import { useState } from 'react';
import { AuthModal } from './components/AuthModal.jsx';
import { BuyerDashboard } from './components/BuyerDashboard.jsx';
import { CartDrawer } from './components/CartDrawer.jsx';
import { CheckoutModal } from './components/CheckoutModal.jsx';
import { Navbar } from './components/Navbar.jsx';
import { PushLimitAssistant } from './components/PushLimitAssistant.jsx';
import { Storefront } from './components/Storefront.jsx';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { StoreProvider, useStore } from './context/StoreContext.jsx';

function PushLimitShell() {
  const { isAuthenticated } = useAuth();
  const { toast } = useStore();

  const [activeView, setActiveView] = useState('store');
  const [dashboardTab, setDashboardTab] = useState('profile');
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const handleNavigate = (view, tab = 'profile') => {
    setActiveView(view);
    setDashboardTab(tab);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-zinc-950">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenCart={() => setCartOpen(true)}
      />

      {activeView === 'dashboard' && isAuthenticated ? (
        <BuyerDashboard
          activeTab={dashboardTab}
          onChangeTab={(tab) => setDashboardTab(tab)}
          onBackToStore={() => handleNavigate('store')}
          onOpenCart={() => setCartOpen(true)}
        />
      ) : (
        <Storefront
          onOpenAuth={() => setAuthOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onNavigate={handleNavigate}
        />
      )}

      <AuthModal isOpen={authOpen} onClose={() => setAuthOpen(false)} />

      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        onProceedCheckout={() => {
          setCartOpen(false);
          setCheckoutOpen(true);
        }}
      />

      <CheckoutModal
        isOpen={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <PushLimitAssistant
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthOpen(true)}
      />

      {toast && (
        <div
          className={`fixed bottom-20 right-5 z-50 rounded-2xl border px-4 py-3 text-xs font-bold shadow-xl ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-600 text-white'
              : 'border-zinc-800 bg-[#0B0C10] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <PushLimitShell />
      </StoreProvider>
    </AuthProvider>
  );
}
