import { CheckCircle2, CreditCard, MapPin, Phone, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

const PAYMENT_OPTIONS = [
  { id: 'UPI', label: 'UPI (GPay / PhonePe / Paytm)' },
  { id: 'CARD', label: 'Credit / Debit Card' },
  { id: 'NET_BANKING', label: 'Net Banking' },
  { id: 'COD', label: 'Cash on Delivery (COD)' },
];

export function CheckoutModal({ isOpen, onClose, onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const { cart, clearGuestCart, syncAccountStore, fetchProducts, showToast } = useStore();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [useNewAddress, setUseNewAddress] = useState(false);

  const [addrForm, setAddrForm] = useState({
    name: '',
    phone: '',
    houseStreet: '',
    city: '',
    state: '',
    pincode: '',
    type: 'home',
  });

  const [guestMobile, setGuestMobile] = useState('');
  const [guestOtp, setGuestOtp] = useState('');
  const [guestOtpSent, setGuestOtpSent] = useState(false);
  const [guestDevOtp, setGuestDevOtp] = useState('');
  const [guestCooldown, setGuestCooldown] = useState(0);
  const [guestOtpToken, setGuestOtpToken] = useState('');

  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    setConfirmedOrder(null);
    if (isAuthenticated) {
      apiRequest('/api/buyer/addresses')
        .then((res) => {
          const list = res?.data?.addresses || [];
          setSavedAddresses(list);
          if (list.length > 0) {
            const def = list.find((a) => a.isDefault) || list[0];
            setSelectedAddressId(def._id);
            setUseNewAddress(false);
          } else {
            setUseNewAddress(true);
          }
        })
        .catch(() => setUseNewAddress(true));
    } else {
      setUseNewAddress(true);
    }
  }, [isOpen, isAuthenticated]);

  useEffect(() => {
    if (guestCooldown <= 0) return undefined;
    const t = setInterval(() => setGuestCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [guestCooldown]);

  if (!isOpen) return null;

  const handleSendGuestOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/otp/send', {
        method: 'POST',
        body: { mobile: guestMobile.trim(), purpose: 'guest_checkout' },
      });
      setGuestOtpSent(true);
      setGuestCooldown(res?.data?.resendCooldownSeconds || 30);
      setGuestDevOtp(res?.data?.devOtp || '');
      showToast('Guest verification OTP sent');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyGuestOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/otp/verify', {
        method: 'POST',
        body: {
          mobile: guestMobile.trim(),
          purpose: 'guest_checkout',
          otp: guestOtp.trim(),
        },
      });
      setGuestOtpToken(res.data.guestOtpToken);
      setAddrForm((prev) => ({ ...prev, phone: guestMobile.trim() }));
      showToast('Mobile verified for checkout!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        paymentMethod,
        couponCode: cart.appliedCouponCode || null,
      };

      if (isAuthenticated && !useNewAddress && selectedAddressId) {
        payload.addressId = selectedAddressId;
      } else {
        payload.shippingAddress = addrForm;
      }

      if (!isAuthenticated) {
        payload.items = cart.items.map((i) => ({
          productId: i.productId,
          size: i.size,
          color: i.color,
          quantity: i.quantity,
        }));
      }

      const headers = {};
      if (!isAuthenticated && guestOtpToken) {
        headers['x-guest-otp-token'] = guestOtpToken;
      }

      const res = await apiRequest('/api/orders/checkout', {
        method: 'POST',
        headers,
        body: payload,
      });

      setConfirmedOrder(res.data);
      if (isAuthenticated) {
        await syncAccountStore();
      } else {
        clearGuestCart();
      }
      await fetchProducts();
      showToast('Order placed successfully!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCompleteTestPayment = async () => {
    if (!confirmedOrder?.order?._id) return;
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest(
        `/api/buyer/orders/${confirmedOrder.order._id}/dev-complete-payment`,
        { method: 'POST' }
      );
      setConfirmedOrder((prev) => ({ ...prev, order: res.data.order }));
      showToast('Online payment verified & captured!');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const isVerifiedForOrder = isAuthenticated ? Boolean(user?.isMobileVerified) : Boolean(guestOtpToken);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950"
        >
          <X className="h-4 w-4" />
        </button>

        {confirmedOrder ? (
          <div className="py-6 text-center">
            <CheckCircle2
              className={`mx-auto h-14 w-14 ${
                confirmedOrder.order.paymentMethod !== 'COD' &&
                confirmedOrder.order.paymentStatus === 'PENDING'
                  ? 'text-sky-600'
                  : 'text-emerald-600'
              }`}
            />
            <h2 className="font-display mt-4 text-2xl font-bold text-zinc-950">
              {confirmedOrder.order.paymentMethod !== 'COD' &&
              confirmedOrder.order.paymentStatus === 'PENDING'
                ? 'Complete Online Payment'
                : 'Order Confirmed!'}
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Order ID:{' '}
              <span className="font-mono font-bold text-[#0E1525]">
                {confirmedOrder.order.orderNumber}
              </span>
            </p>
            <div className="mx-auto mt-5 max-w-sm space-y-2 rounded-2xl border border-zinc-200 bg-zinc-50 p-4 text-left text-xs text-zinc-700">
              <div className="flex justify-between">
                <span>Total Amount</span>
                <strong className="text-zinc-950">₹{confirmedOrder.order.totalInr}</strong>
              </div>
              <div className="flex justify-between">
                <span>Payment Method</span>
                <span className="font-semibold">
                  {confirmedOrder.order.paymentMethod} ({confirmedOrder.order.paymentStatus})
                </span>
              </div>
              {confirmedOrder.paymentGateway?.gatewayOrderId && (
                <div className="flex justify-between">
                  <span>Gateway Ref</span>
                  <span className="font-mono text-[11px] text-slate-600">
                    {confirmedOrder.paymentGateway.gatewayOrderId}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Order Status</span>
                <span className="font-bold text-emerald-700">
                  {confirmedOrder.order.orderStatus}
                </span>
              </div>
              <div className="border-t border-zinc-200 pt-2 text-[11px] text-zinc-500">
                Alerts: SMS ({confirmedOrder.notifications.sms}) · WhatsApp (
                {confirmedOrder.notifications.whatsapp}) · Email ({confirmedOrder.notifications.email})
              </div>
            </div>

            {error && (
              <div className="mx-auto mt-4 max-w-sm rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {isAuthenticated &&
                confirmedOrder.order.paymentMethod !== 'COD' &&
                confirmedOrder.order.paymentStatus === 'PENDING' && (
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleCompleteTestPayment}
                    className="rounded-2xl bg-[#0E1525] px-6 py-3 text-xs font-bold text-white shadow-md hover:bg-slate-800 disabled:opacity-50"
                  >
                    {loading ? 'Verifying...' : `Pay ₹${confirmedOrder.order.totalInr} (Test Gateway)`}
                  </button>
                )}
              <button
                type="button"
                onClick={onClose}
                className="rounded-2xl border border-slate-300 bg-white px-6 py-3 text-xs font-bold text-[#0E1525] hover:bg-slate-100"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : (
          <>
            <h2 className="font-display text-xl font-bold text-zinc-950">Secure Checkout</h2>
            <p className="mt-1 text-xs text-zinc-500">
              Order total: <strong className="text-zinc-950">₹{cart.totalInr}</strong> · Mobile OTP
              verification mandatory
            </p>

            {error && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* Step 1: Mobile Verification Gate */}
            <div className="mt-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" /> 1. Mobile Verification
                </span>
                {!isAuthenticated && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth();
                    }}
                    className="text-xs font-bold text-[#0E1525] hover:underline"
                  >
                    Login instead?
                  </button>
                )}
              </div>

              {isAuthenticated ? (
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Verified buyer: <strong>{user.name}</strong> (+91 {user.mobile})
                </p>
              ) : guestOtpToken ? (
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  Guest Mobile Verified: <strong>+91 {guestMobile}</strong>
                </p>
              ) : (
                <form
                  onSubmit={guestOtpSent ? handleVerifyGuestOtp : handleSendGuestOtp}
                  className="mt-3 space-y-2.5"
                >
                  <div className="flex gap-2">
                    <div className="flex flex-1 items-center rounded-xl border border-zinc-300 bg-white px-3">
                      <Phone className="mr-2 h-3.5 w-3.5 text-zinc-400" />
                      <input
                        type="tel"
                        required
                        pattern="[6-9][0-9]{9}"
                        maxLength={10}
                        disabled={guestOtpSent}
                        value={guestMobile}
                        onChange={(e) => setGuestMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="10-digit mobile for Guest OTP"
                        className="w-full bg-transparent py-2 text-xs text-zinc-900 outline-none"
                      />
                    </div>
                    {!guestOtpSent && (
                      <button
                        type="submit"
                        disabled={loading}
                        className="rounded-xl bg-[#0E1525] px-4 py-2 text-xs font-bold text-white"
                      >
                        Send OTP
                      </button>
                    )}
                  </div>

                  {guestOtpSent && (
                    <div className="space-y-2">
                      {guestDevOtp && (
                        <p className="text-[11px] font-semibold text-amber-700">
                          Dev OTP: <strong className="font-mono">{guestDevOtp}</strong>
                        </p>
                      )}
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={guestOtp}
                          onChange={(e) => setGuestOtp(e.target.value.replace(/\D/g, ''))}
                          placeholder="6-digit OTP"
                          className="flex-1 rounded-xl border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 outline-none"
                        />
                        <button
                          type="submit"
                          disabled={loading}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          disabled={guestCooldown > 0}
                          onClick={handleSendGuestOtp}
                          className="text-[11px] font-bold text-[#0E1525] disabled:text-zinc-400"
                        >
                          {guestCooldown > 0 ? `${guestCooldown}s` : 'Resend'}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              )}
            </div>

            {/* Step 2 & 3: Address + Payment */}
            <form onSubmit={handlePlaceOrder} className="mt-4 space-y-4">
              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                    <MapPin className="h-4 w-4 text-[#0E1525]" /> 2. Delivery Address
                  </span>
                  {isAuthenticated && savedAddresses.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setUseNewAddress((v) => !v)}
                      className="text-xs font-bold text-[#0E1525] hover:underline"
                    >
                      {useNewAddress ? 'Use saved address' : '+ Enter new address'}
                    </button>
                  )}
                </div>

                {isAuthenticated && savedAddresses.length > 0 && !useNewAddress ? (
                  <div className="space-y-2">
                    {savedAddresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-xs ${
                          selectedAddressId === addr._id
                            ? 'border-[#0E1525] bg-white shadow-2xs'
                            : 'border-zinc-200 bg-white/60'
                        }`}
                      >
                        <input
                          type="radio"
                          name="savedAddr"
                          checked={selectedAddressId === addr._id}
                          onChange={() => setSelectedAddressId(addr._id)}
                          className="mt-0.5 accent-[#0E1525]"
                        />
                        <div>
                          <span className="font-bold text-zinc-950">
                            {addr.name} ({addr.type})
                          </span>
                          <p className="text-zinc-600">
                            {addr.houseStreet}, {addr.city}, {addr.state} — {addr.pincode}
                          </p>
                          <p className="text-zinc-400">Phone: {addr.phone}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      placeholder="Recipient Name"
                      value={addrForm.name}
                      onChange={(e) => setAddrForm({ ...addrForm, name: e.target.value })}
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <input
                      type="tel"
                      required
                      pattern="[6-9][0-9]{9}"
                      maxLength={10}
                      placeholder="Phone (10-digit)"
                      value={addrForm.phone}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, phone: e.target.value.replace(/\D/g, '') })
                      }
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="House / Flat / Street"
                      value={addrForm.houseStreet}
                      onChange={(e) => setAddrForm({ ...addrForm, houseStreet: e.target.value })}
                      className="sm:col-span-2 rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="City"
                      value={addrForm.city}
                      onChange={(e) => setAddrForm({ ...addrForm, city: e.target.value })}
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <input
                      type="text"
                      required
                      placeholder="State"
                      value={addrForm.state}
                      onChange={(e) => setAddrForm({ ...addrForm, state: e.target.value })}
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <input
                      type="text"
                      required
                      pattern="[1-9][0-9]{5}"
                      maxLength={6}
                      placeholder="6-digit Pincode"
                      value={addrForm.pincode}
                      onChange={(e) =>
                        setAddrForm({ ...addrForm, pincode: e.target.value.replace(/\D/g, '') })
                      }
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    />
                    <select
                      value={addrForm.type}
                      onChange={(e) => setAddrForm({ ...addrForm, type: e.target.value })}
                      className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
                    >
                      <option value="home">Home</option>
                      <option value="office">Office</option>
                    </select>
                  </div>
                )}
              </div>

              <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-4">
                <span className="mb-3 flex items-center gap-1.5 text-xs font-bold text-zinc-900">
                  <CreditCard className="h-4 w-4 text-[#0E1525]" /> 3. Payment Method
                </span>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PAYMENT_OPTIONS.map((opt) => (
                    <label
                      key={opt.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold ${
                        paymentMethod === opt.id
                          ? 'border-[#0E1525] bg-white text-zinc-950 shadow-2xs'
                          : 'border-zinc-200 bg-white/60 text-zinc-600'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payMethod"
                        checked={paymentMethod === opt.id}
                        onChange={() => setPaymentMethod(opt.id)}
                        className="accent-[#0E1525]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
                {paymentMethod === 'COD' && cart.totalInr > 5000 && (
                  <p className="mt-2 text-[11px] font-medium text-amber-700">
                    Note: COD is capped at ₹5,000. Please choose UPI/Card/Net Banking.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || !isVerifiedForOrder}
                className="w-full rounded-2xl bg-[#0E1525] py-3.5 text-sm font-bold text-white shadow-lg shadow-slate-900/20 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading
                  ? 'Placing Order...'
                  : !isVerifiedForOrder
                    ? 'Verify Mobile OTP First to Place Order'
                    : `Confirm Order — ₹${cart.totalInr}`}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
