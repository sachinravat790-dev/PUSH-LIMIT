import { HelpCircle, Mail, MessageCircle, Send } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

const CATEGORIES = [
  'Order Issue',
  'Payment / Refund',
  'Return / Exchange',
  'Size & Product',
  'Account & Security',
];

export function HelpTab() {
  const { showToast } = useStore();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('Order Issue');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadTickets = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/support');
      setTickets(res.data.tickets || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/buyer/support', {
        method: 'POST',
        body: {
          category,
          ...(orderNumber.trim() ? { orderNumber: orderNumber.trim() } : {}),
          subject: subject.trim(),
          message: message.trim(),
        },
      });
      showToast('Support ticket submitted!');
      setOrderNumber('');
      setSubject('');
      setMessage('');
      await loadTickets();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0E1525]">Help &amp; Support</h2>
        <p className="text-xs text-slate-500">
          Direct WhatsApp help, support email, ya order-related ticket raise karein.
        </p>
      </div>

      {/* Contact Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <a
          href="https://wa.me/919876543210?text=Hi%20Push%20Limit%20Support%2C%20I%20need%20assistance"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3.5 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 transition hover:border-emerald-400"
        >
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <MessageCircle className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#0E1525]">WhatsApp Support Chat</p>
            <p className="text-[11px] text-slate-600">+91 98765 43210 · Instant Reply</p>
          </div>
        </a>

        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0E1525] text-white">
            <Mail className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#0E1525]">Email Support</p>
            <p className="text-[11px] text-slate-600">support@pushlimit.in · 9 AM – 9 PM IST</p>
          </div>
        </div>
      </div>

      {/* Support Ticket Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-3.5 rounded-2xl border border-slate-200 bg-slate-50 p-5"
      >
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#0E1525]">
          <HelpCircle className="h-4 w-4 text-[#0E1525]" /> Raise a Support Ticket
        </h3>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">Category *</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Order Number (Optional)
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. PL-20261214-XXXXXX"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
            />
          </div>
        </div>

        <input
          type="text"
          required
          minLength={4}
          maxLength={120}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Short subject *"
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
        />

        <textarea
          required
          minLength={10}
          maxLength={1000}
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Describe your question or issue in detail..."
          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
        />

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1525] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {submitting ? 'Sending...' : 'Submit Ticket'}
        </button>
      </form>

      {/* Ticket History */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0E1525]">Your Support Tickets</h3>
        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
        ) : tickets.length === 0 ? (
          <p className="text-xs text-slate-500">No support tickets raised yet.</p>
        ) : (
          tickets.map((t) => (
            <div
              key={t._id}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-[#0E1525]">{t.subject}</span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                    {t.category}
                  </span>
                  <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-bold text-sky-700">
                    {t.status}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(t.createdAt).toLocaleDateString('en-IN')}
                </span>
              </div>
              {t.orderNumber && (
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  Order: {t.orderNumber}
                </p>
              )}
              <p className="mt-1.5 text-slate-600">{t.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
