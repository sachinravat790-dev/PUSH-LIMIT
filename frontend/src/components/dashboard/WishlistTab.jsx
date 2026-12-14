import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

export function WishlistTab({ onOpenCart }) {
  const { syncAccountStore, showToast } = useStore();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selections, setSelections] = useState({});
  const [busyId, setBusyId] = useState(null);

  const loadWishlist = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/wishlist');
      const list = res.data.wishlist || [];
      setItems(list);
      const defaults = {};
      for (const entry of list) {
        const firstVar = entry.product?.variants?.[0];
        if (firstVar) {
          defaults[entry.product._id] = {
            size: firstVar.size,
            color: firstVar.color,
          };
        }
      }
      setSelections((prev) => ({ ...defaults, ...prev }));
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWishlist();
  }, []);

  const handleMoveToCart = async (productId) => {
    const choice = selections[productId];
    if (!choice) return;
    setBusyId(productId);
    try {
      await apiRequest(`/api/buyer/wishlist/${productId}/move-to-cart`, {
        method: 'POST',
        body: { size: choice.size, color: choice.color, quantity: 1 },
      });
      await syncAccountStore();
      await loadWishlist();
      showToast('Moved from Wishlist to Bag!');
      onOpenCart();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (productId) => {
    try {
      await apiRequest(`/api/buyer/wishlist/${productId}`, { method: 'DELETE' });
      await syncAccountStore();
      await loadWishlist();
      showToast('Removed from Wishlist');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2].map((n) => (
          <div key={n} className="h-64 animate-pulse rounded-2xl bg-zinc-100" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-zinc-950">My Wishlist</h2>
        <p className="text-xs text-zinc-500">
          Saved products — size/color chunkar ek click mein Bag mein move karein.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
          <Heart className="mx-auto h-10 w-10 text-zinc-400" />
          <p className="mt-2 text-sm font-bold text-zinc-800">Your wishlist is empty</p>
          <p className="mt-1 text-xs text-zinc-500">
            Tap the heart icon on any Push Limit product to save it here.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map(({ product }) => {
            const current = selections[product._id] || {
              size: product.variants?.[0]?.size || '',
              color: product.variants?.[0]?.color || '',
            };
            const sizes = Array.from(new Set(product.variants.map((v) => v.size)));
            const colors = product.variants
              .filter((v) => v.size === current.size)
              .map((v) => v.color);

            return (
              <div
                key={product._id}
                className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white"
              >
                <div className="relative aspect-[4/3] bg-[#F2F2EF]">
                  <img
                    src={product.images?.[0]}
                    alt={product.title}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(product._id)}
                    title="Remove from Wishlist"
                    className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-zinc-600 shadow-xs hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-sm font-bold text-zinc-950">{product.title}</h3>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="font-display text-base font-bold text-zinc-950">
                      ₹{product.priceInr}
                    </span>
                    <span className="text-xs text-zinc-400 line-through">₹{product.mrpInr}</span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <select
                      value={current.size}
                      onChange={(e) => {
                        const nextSize = e.target.value;
                        const nextColors = product.variants
                          .filter((v) => v.size === nextSize)
                          .map((v) => v.color);
                        setSelections((prev) => ({
                          ...prev,
                          [product._id]: {
                            size: nextSize,
                            color: nextColors.includes(current.color)
                              ? current.color
                              : nextColors[0] || '',
                          },
                        }));
                      }}
                      className="rounded-xl border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-900"
                    >
                      {sizes.map((s) => (
                        <option key={s} value={s}>
                          Size: {s}
                        </option>
                      ))}
                    </select>

                    <select
                      value={current.color}
                      onChange={(e) =>
                        setSelections((prev) => ({
                          ...prev,
                          [product._id]: { ...current, color: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-zinc-300 bg-zinc-50 px-2.5 py-1.5 text-xs font-semibold text-zinc-900"
                    >
                      {colors.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === product._id}
                    onClick={() => handleMoveToCart(product._id)}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#0E1525] py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    <ShoppingBag className="h-3.5 w-3.5" />
                    {busyId === product._id ? 'Moving...' : 'Move to Bag'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
