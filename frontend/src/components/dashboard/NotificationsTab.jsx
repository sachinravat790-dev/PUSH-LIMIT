import { Bell, CheckCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

export function NotificationsTab() {
  const { showToast } = useStore();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  const handleMarkRead = async (id) => {
    try {
      await apiRequest(`/api/buyer/notifications/${id}/read`, { method: 'PATCH' });
      await loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await apiRequest('/api/buyer/notifications/read-all', { method: 'PATCH' });
      showToast('All notifications marked as read');
      await loadNotifications();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0E1525]">
            Notifications ({unreadCount} unread)
          </h2>
          <p className="text-xs text-slate-500">
            Order confirmations, payment captures, aur SMS/WhatsApp/Email dispatch alerts.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0E1525] hover:border-[#0E1525]"
          >
            <CheckCheck className="h-4 w-4 text-emerald-600" /> Mark All Read
          </button>
        )}
      </div>

      {notifications.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <Bell className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-sm font-bold text-slate-800">No notifications yet</p>
          <p className="mt-1 text-xs text-slate-500">
            Order updates and payment alerts will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <div
              key={n._id}
              onClick={() => !n.isRead && handleMarkRead(n._id)}
              className={`cursor-pointer rounded-2xl border p-4 text-xs transition ${
                n.isRead
                  ? 'border-slate-200 bg-white text-slate-600'
                  : 'border-[#0E1525] bg-slate-50 text-[#0E1525] shadow-2xs'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-sky-600" />}
                  <span className="font-bold text-[#0E1525]">{n.title}</span>
                  <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-700">
                    {n.type}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString('en-IN')}
                </span>
              </div>
              <p className="mt-1.5 leading-relaxed">{n.message}</p>
              <p className="mt-2 text-[10px] font-medium text-slate-400">
                SMS: {n.channels?.sms} · WhatsApp: {n.channels?.whatsapp} · Email:{' '}
                {n.channels?.email}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
