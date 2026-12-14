import { Camera, RotateCcw, Upload } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

const REASONS = [
  'Size issue',
  'Damaged product',
  'Wrong item delivered',
  'Quality not as expected',
  'Defective',
  'Other',
];

const MS_IN_DAY = 24 * 60 * 60 * 1000;

export function ReturnsTab({ prefillReturn, onClearPrefill }) {
  const { showToast } = useStore();
  const [returnsList, setReturnsList] = useState([]);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const [orderId, setOrderId] = useState('');
  const [orderItemId, setOrderItemId] = useState('');
  const [type, setType] = useState('return');
  const [reason, setReason] = useState('Size issue');
  const [exchangeSize, setExchangeSize] = useState('L');
  const [exchangeColor, setExchangeColor] = useState('');
  const [comment, setComment] = useState('');
  const [photos, setPhotos] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [retRes, ordRes] = await Promise.all([
        apiRequest('/api/buyer/returns'),
        apiRequest('/api/buyer/orders'),
      ]);
      setReturnsList(retRes.data.returns || []);
      setOrders(ordRes.data.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const eligibleOrders = useMemo(() => {
    const now = Date.now();
    return orders.filter(
      (o) =>
        o.orderStatus === 'Delivered' &&
        o.deliveredAt &&
        now <= new Date(o.deliveredAt).getTime() + 7 * MS_IN_DAY
    );
  }, [orders]);

  useEffect(() => {
    if (prefillReturn?.orderId) {
      setOrderId(prefillReturn.orderId);
      setOrderItemId(prefillReturn.orderItemId || '');
    } else if (eligibleOrders.length > 0 && !orderId) {
      setOrderId(eligibleOrders[0]._id);
      setOrderItemId(eligibleOrders[0].items?.[0]?._id || '');
    }
  }, [prefillReturn, eligibleOrders]);

  const selectedOrder = eligibleOrders.find((o) => o._id === orderId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (photos.length < 1 || photos.length > 4) {
      setError('Please select 1 to 4 product photos (JPG/PNG/WEBP)');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('orderId', orderId);
      formData.append('orderItemId', orderItemId);
      formData.append('type', type);
      formData.append('reason', reason);
      if (comment.trim()) formData.append('comment', comment.trim());
      if (type === 'exchange') {
        if (exchangeSize.trim()) formData.append('exchangeSize', exchangeSize.trim());
        if (exchangeColor.trim()) formData.append('exchangeColor', exchangeColor.trim());
      }
      for (const file of photos) {
        formData.append('photos', file);
      }

      await apiRequest('/api/buyer/returns', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });

      showToast('Return/Exchange request submitted!');
      setComment('');
      setPhotos([]);
      onClearPrefill?.();
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-zinc-100" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-zinc-950">
          Returns & Exchange (7-Day Window)
        </h2>
        <p className="text-xs text-zinc-500">
          Delivered orders ke 7 din ke andar photo upload karke return ya size/color exchange request karein.
        </p>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950">
          <RotateCcw className="h-4 w-4 text-[#0E1525]" /> Request Return / Exchange
        </h3>

        {eligibleOrders.length === 0 ? (
          <p className="mt-3 rounded-xl border border-zinc-200 bg-white p-4 text-xs text-zinc-600">
            Abhi koi order <strong>Delivered</strong> status (within 7 days) mein eligible nahi hai.
            Order deliver hone ke baad yahan return/exchange form unlock ho jayega.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-600">
                  Select Delivered Order *
                </label>
                <select
                  required
                  value={orderId}
                  onChange={(e) => {
                    const nextOrd = eligibleOrders.find((o) => o._id === e.target.value);
                    setOrderId(e.target.value);
                    setOrderItemId(nextOrd?.items?.[0]?._id || '');
                  }}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                >
                  {eligibleOrders.map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.orderNumber} (₹{o.totalInr})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-600">Select Item *</label>
                <select
                  required
                  value={orderItemId}
                  onChange={(e) => setOrderItemId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                >
                  {(selectedOrder?.items || []).map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.title} ({item.size}/{item.color})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-600">
                  Request Type *
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                >
                  <option value="return">Return (Refund)</option>
                  <option value="exchange">Exchange (Size / Color)</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-zinc-600">Reason *</label>
                <select
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {type === 'exchange' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Preferred New Size (e.g. XL)"
                  value={exchangeSize}
                  onChange={(e) => setExchangeSize(e.target.value)}
                  className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                />
                <input
                  type="text"
                  placeholder="Preferred Color (optional)"
                  value={exchangeColor}
                  onChange={(e) => setExchangeColor(e.target.value)}
                  className="rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900"
                />
              </div>
            )}

            <textarea
              rows={2}
              maxLength={500}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Additional details (optional)"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 outline-none"
            />

            <div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-zinc-300 bg-white px-3.5 py-2 text-xs font-bold text-zinc-800 hover:border-[#0E1525]">
                <Camera className="h-4 w-4 text-[#0E1525]" />
                <span>
                  {photos.length > 0
                    ? `${photos.length} photo(s) selected`
                    : 'Upload 1-4 Product Photos (JPG/PNG/WEBP) *'}
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setPhotos(Array.from(e.target.files || []).slice(0, 4))}
                  className="hidden"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1525] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {submitting ? 'Submitting...' : 'Submit Request'}
            </button>
          </form>
        )}
      </div>

      <div className="space-y-3">
        <h3 className="text-sm font-bold text-zinc-950">Your Return / Exchange History</h3>
        {returnsList.length === 0 ? (
          <p className="text-xs text-zinc-500">No return or exchange requests submitted yet.</p>
        ) : (
          returnsList.map((ret) => (
            <div
              key={ret._id}
              className="rounded-2xl border border-zinc-200 bg-white p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#0E1525]">
                    {ret.orderId?.orderNumber || 'Order'}
                  </span>
                  <span className="rounded-lg bg-zinc-100 px-2 py-0.5 font-bold uppercase text-zinc-700">
                    {ret.type}
                  </span>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-bold text-emerald-700">
                    {ret.status}
                  </span>
                </div>
                <span className="text-zinc-500">
                  {new Date(ret.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>
              <p className="mt-2 text-zinc-700">
                Reason: <strong>{ret.reason}</strong>
                {ret.comment ? ` — ${ret.comment}` : ''}
              </p>
              {ret.photos?.length > 0 && (
                <div className="mt-2.5 flex gap-2">
                  {ret.photos.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt="Return proof"
                      className="h-14 w-14 rounded-lg border border-zinc-200 object-cover"
                    />
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
