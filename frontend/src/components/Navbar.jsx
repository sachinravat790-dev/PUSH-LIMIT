import { Heart, LayoutDashboard, LogOut, ShieldCheck, ShoppingBag, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

export function Navbar({ activeView, onNavigate, onOpenAuth, onOpenCart }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { cart, wishlistIds, showToast } = useStore();

  const totalQty = (cart?.items || []).reduce((sum, i) => sum + i.quantity, 0);

  const handleLogout = async () => {
    await logout();
    showToast('Logged out safely');
    if (activeView === 'dashboard') {
      onNavigate('store');
    }
  };

  return (
    <div className="sticky top-0 z-40">
      {/* Announcement Strip matching Push Limit Midnight Slate & Silver */}
      <div className="bg-[#0E1525] px-4 py-1.5 text-center text-[11px] font-semibold tracking-wider text-slate-300">
        <span className="text-sky-300">FREE EXPRESS SHIPPING ₹999+</span>
        <span className="mx-2 text-slate-600">•</span>
        <span>
          CODE: <strong className="text-white">PUSHLIMIT10</strong> (10% OFF)
        </span>
        <span className="mx-2 hidden text-slate-600 sm:inline">•</span>
        <span className="hidden sm:inline">OTP-VERIFIED COD & 7-DAY EASY RETURNS</span>
      </div>

      {/* Main Header */}
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('store')}
            className="group flex items-center gap-3 text-left"
          >
            <img
              src="/images/push-limit-emblem.jpg"
              alt="Push Limit Logo"
              className="h-10 w-10 rounded-full border border-slate-300 bg-[#0E1525] object-cover shadow-sm transition group-hover:scale-105"
            />
            <div>
              <span className="font-display block text-lg font-bold italic tracking-wide text-[#0E1525]">
                PUSH LIMIT
              </span>
              <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                <ShieldCheck className="h-3 w-3 text-emerald-600" /> Verified Store
              </span>
            </div>
          </button>

          <nav className="flex items-center gap-1.5 sm:gap-2.5">
            {activeView === 'store' && (
              <div className="hidden items-center gap-1 md:flex">
                <a
                  href="#about-push-limit"
                  className="rounded-full px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#0E1525]"
                >
                  About
                </a>
                <a
                  href="#how-it-works"
                  className="rounded-full px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100 hover:text-[#0E1525]"
                >
                  How It Works
                </a>
              </div>
            )}
            <button
              type="button"
              onClick={() => onNavigate('store')}
              className={`rounded-full px-3.5 py-2 text-xs font-bold transition ${
                activeView === 'store'
                  ? 'bg-[#0E1525] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0E1525]'
              }`}
            >
              Shop Drops
            </button>

            {isAuthenticated && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'orders')}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition ${
                    activeView === 'dashboard'
                      ? 'bg-[#1E293B] text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  <span>Dashboard</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'wishlist')}
                  className="relative hidden items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 sm:flex"
                  title="Wishlist"
                >
                  <Heart className="h-3.5 w-3.5 text-slate-700" />
                  <span>Wishlist</span>
                  {wishlistIds.length > 0 && (
                    <span className="rounded-full bg-slate-200 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-900">
                      {wishlistIds.length}
                    </span>
                  )}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="relative flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0E1525] shadow-2xs transition hover:border-slate-500"
            >
              <ShoppingBag className="h-3.5 w-3.5 text-[#0E1525]" />
              <span>Bag</span>
              {totalQty > 0 && (
                <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0E1525] px-1 text-[10px] font-extrabold text-white">
                  {totalQty}
                </span>
              )}
            </button>

            {isAuthenticated ? (
              <div className="flex items-center gap-1.5 pl-1">
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard', 'profile')}
                  className="flex items-center gap-2 rounded-full border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0E1525] hover:border-slate-500"
                >
                  {user?.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.name}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                  ) : (
                    <User className="h-3.5 w-3.5 text-slate-600" />
                  )}
                  <span className="hidden max-w-[90px] truncate sm:inline">
                    {user?.name?.split(' ')[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Logout"
                  className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="rounded-full bg-[#0E1525] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-slate-800"
              >
                Login / Signup
              </button>
            )}
          </nav>
        </div>
      </header>
    </div>
  );
}
