import {
  Award,
  Bell,
  Heart,
  HelpCircle,
  MapPin,
  Package,
  RotateCcw,
  ShieldCheck,
  Star,
  User,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { AddressesTab } from './dashboard/AddressesTab.jsx';
import { HelpTab } from './dashboard/HelpTab.jsx';
import { NotificationsTab } from './dashboard/NotificationsTab.jsx';
import { OrdersTab } from './dashboard/OrdersTab.jsx';
import { ProfileTab } from './dashboard/ProfileTab.jsx';
import { ReturnsTab } from './dashboard/ReturnsTab.jsx';
import { ReviewsTab } from './dashboard/ReviewsTab.jsx';
import { RewardsTab } from './dashboard/RewardsTab.jsx';
import { WishlistTab } from './dashboard/WishlistTab.jsx';

const TABS = [
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'orders', label: 'My Orders & Tracking', icon: Package },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'wishlist', label: 'Wishlist', icon: Heart },
  { id: 'returns', label: 'Returns / Exchange', icon: RotateCcw },
  { id: 'rewards', label: 'Coupons & Rewards', icon: Award },
  { id: 'reviews', label: 'My Reviews', icon: Star },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'help', label: 'Help / Support', icon: HelpCircle },
];

export function BuyerDashboard({ activeTab, onChangeTab, onBackToStore, onOpenCart }) {
  const { user } = useAuth();
  const [prefillReturn, setPrefillReturn] = useState(null);

  const handleRequestReturn = (order, item) => {
    setPrefillReturn({
      orderId: order._id,
      orderItemId: item._id,
    });
    onChangeTab('returns');
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#0E1525] px-6 py-5 text-white shadow-md">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-sky-300">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified Buyer Dashboard
          </span>
          <h1 className="font-display mt-1 text-2xl font-bold">
            Welcome back, {user?.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToStore}
          className="rounded-full bg-white px-4 py-2 text-xs font-bold text-[#0E1525] transition hover:bg-slate-200"
        >
          ← Back to Store
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="h-fit space-y-1.5 rounded-3xl border border-slate-200 bg-white p-3 shadow-2xs">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onChangeTab(tab.id)}
                className={`flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition ${
                  isActive
                    ? 'bg-[#0E1525] text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0E1525]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </aside>

        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs sm:p-7">
          {activeTab === 'profile' && <ProfileTab />}
          {activeTab === 'orders' && <OrdersTab onRequestReturn={handleRequestReturn} />}
          {activeTab === 'addresses' && <AddressesTab />}
          {activeTab === 'wishlist' && <WishlistTab onOpenCart={onOpenCart} />}
          {activeTab === 'returns' && (
            <ReturnsTab
              prefillReturn={prefillReturn}
              onClearPrefill={() => setPrefillReturn(null)}
            />
          )}
          {activeTab === 'rewards' && <RewardsTab />}
          {activeTab === 'reviews' && <ReviewsTab />}
          {activeTab === 'notifications' && <NotificationsTab />}
          {activeTab === 'help' && <HelpTab />}
        </section>
      </div>
    </main>
  );
}
