import {
  CheckCircle2,
  FileText,
  Package,
  Printer,
  RotateCcw,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

export function OrdersTab({ onRequestReturn }) {
  const { showToast } = useStore();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [trackingModal, setTrackingModal] = useState(null);
  const [invoiceModal, setInvoiceModal] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/orders');
      setOrders(res.data.orders || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleOpenTracking = async (orderId) => {
    try {
      const res = await apiRequest(`/api/buyer/orders/${orderId}/tracking`);
      setTrackingModal(res.data.tracking);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleOpenInvoice = async (orderId) => {
    try {
      const res = await apiRequest(`/api/buyer/orders/${orderId}/invoice`);
      setInvoiceModal(res.data.invoice);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCancelOrder = async (orderId) => {
    try {
      await apiRequest(`/api/buyer/orders/${orderId}/cancel`, { method: 'POST' });
      showToast('Order cancelled and stock restored');
      await loadOrders();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2].map((n) => (
          <div key={n} className="h-40 animate-pulse rounded-2xl bg-zinc-100" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-zinc-950">My Orders & Tracking</h2>
        <p className="text-xs text-zinc-500">
          Live status (Placed → Delivered) track karein, GST invoice download karein.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50 p-10 text-center">
          <Package className="mx-auto h-10 w-10 text-zinc-400" />
          <p className="mt-2 text-sm font-bold text-zinc-800">No orders placed yet</p>
          <p className="mt-1 text-xs text-zinc-500">
            Your Push Limit orders and invoices will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const canCancel = ['Placed', 'Packed'].includes(order.orderStatus);
            const isDelivered = order.orderStatus === 'Delivered';

            return (
              <div
                key={order._id}
                className="rounded-2xl border border-zinc-200 bg-white p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-3.5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-bold text-[#0E1525]">
                        {order.orderNumber}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          order.orderStatus === 'Delivered'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.orderStatus === 'Cancelled'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {order.orderStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-zinc-500">
                      Placed on {new Date(order.createdAt).toLocaleString('en-IN')} ·{' '}
                      {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="font-display text-base font-bold text-zinc-950">
                      ₹{order.totalInr}
                    </span>
                    <p className="text-[11px] text-zinc-500">
                      {order.shippingAddress.city} ({order.shippingAddress.pincode})
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 space-y-2.5">
                  {order.items.map((item) => (
                    <div
                      key={item._id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-zinc-50 p-2.5"
                    >
                      <div className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-14 w-11 rounded-lg bg-[#F2F2EF] object-cover"
                        />
                        <div>
                          <p className="text-xs font-bold text-zinc-950">{item.title}</p>
                          <p className="text-[11px] text-zinc-500">
                            Size: {item.size} · Color: {item.color} · Qty: {item.quantity}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-zinc-900">
                          ₹{item.lineTotalInr}
                        </span>
                        {isDelivered && (
                          <button
                            type="button"
                            onClick={() => onRequestReturn(order, item)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#0E1525] hover:bg-slate-200"
                          >
                            <RotateCcw className="h-3 w-3" /> Return / Exchange
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenTracking(order._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-800 hover:border-[#0E1525]"
                  >
                    <Truck className="h-3.5 w-3.5 text-[#0E1525]" /> Track Order
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInvoice(order._id)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-bold text-zinc-800 hover:border-[#0E1525]"
                  >
                    <FileText className="h-3.5 w-3.5 text-emerald-600" /> Invoice
                  </button>
                  {canCancel && (
                    <button
                      type="button"
                      onClick={() => handleCancelOrder(order._id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel Order
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {trackingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl">
            <button
              type="button"
              onClick={() => setTrackingModal(null)}
              className="absolute right-5 top-5 rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="font-display text-lg font-bold text-zinc-950">
              Order Tracking · <span className="font-mono text-[#0E1525]">{trackingModal.orderNumber}</span>
            </h3>
            <p className="mt-1 text-xs text-zinc-500">
              Current Status: <strong className="text-zinc-900">{trackingModal.orderStatus}</strong>
            </p>

            <div className="mt-5 space-y-3">
              {trackingModal.stages.map((st, idx) => (
                <div key={st.stage} className="flex items-center gap-3">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${
                      st.completed
                        ? 'bg-emerald-600 text-white'
                        : 'border border-zinc-300 bg-zinc-50 text-zinc-400'
                    }`}
                  >
                    {st.completed ? <CheckCircle2 className="h-4 w-4" /> : idx + 1}
                  </div>
                  <p
                    className={`text-xs font-bold ${
                      st.current
                        ? 'text-[#0E1525]'
                        : st.completed
                          ? 'text-zinc-950'
                          : 'text-zinc-400'
                    }`}
                  >
                    {st.stage}
                  </p>
                </div>
              ))}
            </div>

            {trackingModal.deliveredAt && (
              <div className="mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs">
                {trackingModal.returnEligibility.eligible ? (
                  <p className="font-semibold text-emerald-700">
                    7-Day Return Window Active ({trackingModal.returnEligibility.daysRemaining}{' '}
                    day(s) remaining)
                  </p>
                ) : (
                  <p className="text-zinc-500">7-Day Return Window Closed</p>
                )}
              </div>
            )}

            <div className="mt-4 border-t border-zinc-200 pt-3">
              <p className="mb-2 text-xs font-bold text-zinc-800">Activity Timeline</p>
              <div className="max-h-36 space-y-1.5 overflow-y-auto text-[11px] text-zinc-600">
                {trackingModal.trackingHistory.map((ev, i) => (
                  <div key={i} className="flex justify-between gap-2">
                    <span>
                      <strong className="text-zinc-900">{ev.status}:</strong> {ev.note}
                    </span>
                    <span className="shrink-0 text-zinc-400">
                      {new Date(ev.updatedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {invoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-zinc-900 shadow-2xl">
            <button
              type="button"
              onClick={() => setInvoiceModal(null)}
              className="absolute right-4 top-4 rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200 print:hidden"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex items-start justify-between border-b border-zinc-200 pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-zinc-950">
                  {invoiceModal.seller.brand} TAX INVOICE
                </h3>
                <p className="text-xs text-zinc-500">GSTIN: {invoiceModal.seller.gstin}</p>
              </div>
              <div className="text-right text-xs">
                <p className="font-mono font-bold">{invoiceModal.invoiceNumber}</p>
                <p className="text-zinc-500">
                  {new Date(invoiceModal.issuedAt).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-2">
              <div>
                <p className="font-bold uppercase text-zinc-500">Billed To</p>
                <p className="mt-1 font-bold">{invoiceModal.buyer.name}</p>
                <p>+91 {invoiceModal.buyer.mobile}</p>
                {invoiceModal.buyer.email && <p>{invoiceModal.buyer.email}</p>}
              </div>
              <div>
                <p className="font-bold uppercase text-zinc-500">Ship To</p>
                <p className="mt-1">{invoiceModal.shippingAddress.houseStreet}</p>
                <p>
                  {invoiceModal.shippingAddress.city}, {invoiceModal.shippingAddress.state} —{' '}
                  {invoiceModal.shippingAddress.pincode}
                </p>
              </div>
            </div>

            <table className="mt-5 w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-300 text-zinc-500">
                  <th className="py-2">Item</th>
                  <th className="py-2">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoiceModal.items.map((item) => (
                  <tr key={item._id} className="border-b border-zinc-100">
                    <td className="py-2 font-medium">
                      {item.title} ({item.size}/{item.color})
                    </td>
                    <td className="py-2">{item.quantity}</td>
                    <td className="py-2 text-right font-semibold">₹{item.lineTotalInr}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="mt-4 space-y-1 text-right text-xs">
              <p>Subtotal: ₹{invoiceModal.summary.subtotalInr}</p>
              {invoiceModal.summary.discountInr > 0 && (
                <p className="text-emerald-700">
                  Discount: -₹{invoiceModal.summary.discountInr}
                </p>
              )}
              <p>Shipping: ₹{invoiceModal.summary.shippingInr}</p>
              <p className="text-zinc-500">
                (Includes GST 12%: ₹{invoiceModal.summary.gstInr} on ₹
                {invoiceModal.summary.taxableValueInr})
              </p>
              <p className="pt-1 font-display text-base font-bold">
                Grand Total: ₹{invoiceModal.summary.totalInr}
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1525] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
              >
                <Printer className="h-4 w-4" /> Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
