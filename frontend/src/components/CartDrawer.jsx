import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../context/StoreContext.jsx';

export function CartDrawer({ isOpen, onClose, onProceedCheckout }) {
  const { cart, updateCartQty, removeCartItem, applyCoupon, showToast } = useStore();
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState('');
  const [busy, setBusy] = useState(false);

  if (!isOpen) return null;

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError('');
    setBusy(true);
    try {
      await applyCoupon(couponInput.trim());
      setCouponInput('');
    } catch (err) {
      setCouponError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#0E1525]" />
            <h2 className="font-display text-lg font-bold text-zinc-950">Your Bag</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {cart.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
                <ShoppingBag className="h-8 w-8" />
              </div>
              <p className="mt-4 text-sm font-bold text-zinc-900">Your bag is empty</p>
              <p className="mt-1 text-xs text-zinc-500">
                Add Push Limit gear to unlock coupons & express checkout.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {cart.items.map((item) => (
                <div
                  key={item.itemId}
                  className="flex gap-3.5 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-3"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-24 w-20 rounded-xl bg-[#F2F2EF] object-cover"
                  />
                  <div className="flex flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-bold text-zinc-950">{item.title}</h3>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await removeCartItem(item.itemId);
                          } catch (err) {
                            showToast(err.message, 'error');
                          }
                        }}
                        className="text-zinc-400 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="mt-0.5 text-[11px] font-medium text-zinc-500">
                      Size: {item.size} · Color: {item.color}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2 rounded-xl border border-zinc-200 bg-white px-2.5 py-1">
                        <button
                          type="button"
                          disabled={item.quantity <= 1}
                          onClick={() => updateCartQty(item.itemId, item.quantity - 1)}
                          className="text-zinc-600 disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-xs font-bold text-zinc-900">{item.quantity}</span>
                        <button
                          type="button"
                          disabled={item.quantity >= 10}
                          onClick={() => updateCartQty(item.itemId, item.quantity + 1)}
                          className="text-zinc-600 disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="font-display text-sm font-bold text-zinc-950">
                        ₹{item.lineTotalInr}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Coupon Box */}
              <form
                onSubmit={handleApplyCoupon}
                className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4"
              >
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-zinc-800">
                  <Tag className="h-3.5 w-3.5 text-[#0E1525]" /> Apply Coupon (PUSHLIMIT10 /
                  FIRST150)
                </label>
                {cart.appliedCouponCode ? (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <span>
                      Applied: <strong>{cart.appliedCouponCode}</strong> (-₹{cart.discountInr})
                    </span>
                    <button
                      type="button"
                      onClick={() => applyCoupon(null)}
                      className="font-bold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter coupon code"
                      className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs uppercase text-zinc-900 outline-none focus:border-[#0B0C10]"
                    />
                    <button
                      type="submit"
                      disabled={busy || !couponInput.trim()}
                      className="rounded-xl bg-[#0B0C10] px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
                    >
                      Apply
                    </button>
                  </div>
                )}
                {couponError && <p className="mt-1.5 text-xs text-red-600">{couponError}</p>}
                {cart.couponNote && !couponError && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                    {cart.couponNote}
                  </p>
                )}
              </form>
            </div>
          )}
        </div>

        {cart.items.length > 0 && (
          <div className="border-t border-zinc-200 bg-zinc-50 p-5">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-semibold text-zinc-900">₹{cart.subtotalInr}</span>
              </div>
              {cart.discountInr > 0 && (
                <div className="flex justify-between font-semibold text-emerald-700">
                  <span>Coupon Discount</span>
                  <span>-₹{cart.discountInr}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Shipping (Free ₹999+)</span>
                <span className="font-semibold text-zinc-900">
                  {cart.shippingInr === 0 ? 'FREE' : `₹${cart.shippingInr}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-zinc-200 pt-2.5 font-display text-base font-bold text-zinc-950">
                <span>Total</span>
                <span>₹{cart.totalInr}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onProceedCheckout}
              className="mt-4 w-full rounded-2xl bg-[#0E1525] py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800"
            >
              Proceed to Checkout
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
