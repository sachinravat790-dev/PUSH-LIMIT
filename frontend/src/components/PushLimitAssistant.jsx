import { Bot, MessageSquare, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

const INITIAL_QUICK_REPLIES = [
  'Track my latest order',
  'Return / Exchange help',
  'Check pincode 560038',
  'Coupons & offers',
  'Talk to support',
];

function FormattedText({ text }) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
          return (
            <strong key={idx} className="font-bold text-[#0E1525]">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

export function PushLimitAssistant({ onNavigate, onOpenAuth }) {
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useStore();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState([]);
  const bottomRef = useRef(null);

  useEffect(() => {
    setMessages([
      {
        id: 'welcome',
        role: 'assistant',
        text: isAuthenticated
          ? `Hi ${user?.name?.split(' ')[0]}! Main **Push Limit AI Assistant** hoon. Order tracking, return/exchange, cancel, ya pincode check — kya help chahiye?`
          : 'Hi! Main **Push Limit AI Assistant** hoon. Order tracking, 7-day returns, pincode/COD check, ya coupons ke baare mein poochiye!',
        quickReplies: INITIAL_QUICK_REPLIES,
        actions: [],
      },
    ]);
  }, [isAuthenticated, user?.name]);

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const sendMessage = async (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    const userMsg = { id: `u_${Date.now()}`, role: 'user', text: clean };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const res = await apiRequest('/api/assistant/chat', {
        method: 'POST',
        body: { message: clean },
      });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          actions: data.actions || [],
          quickReplies: data.quickReplies || [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text: err.message || 'Assistant temporarily unavailable. Please try again.',
          actions: [],
          quickReplies: ['Talk to support'],
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleAction = async (action) => {
    if (action.type === 'OPEN_AUTH') {
      setIsOpen(false);
      onOpenAuth();
      return;
    }

    if (action.type === 'OPEN_DASHBOARD') {
      setIsOpen(false);
      onNavigate('dashboard', action.tab || 'orders');
      return;
    }

    if (action.type === 'CANCEL_ORDER') {
      try {
        await apiRequest(`/api/buyer/orders/${action.orderId}/cancel`, { method: 'POST' });
        showToast(`Order ${action.orderNumber} cancelled`);
        setMessages((prev) => [
          ...prev,
          {
            id: `sys_${Date.now()}`,
            role: 'assistant',
            text: `Done! Order **${action.orderNumber}** cancel ho gaya hai aur stock restore kar diya gaya hai.`,
            actions: [{ type: 'OPEN_DASHBOARD', tab: 'orders', label: 'View My Orders' }],
            quickReplies: ['Refund policy', 'Coupons & offers'],
          },
        ]);
      } catch (err) {
        showToast(err.message, 'error');
      }
      return;
    }

    if (action.type === 'ESCALATE_TICKET') {
      const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.text || 'Need customer support assistance';
      try {
        const res = await apiRequest('/api/assistant/escalate', {
          method: 'POST',
          body: { summary: lastUserMsg },
        });
        showToast('Support ticket raised!');
        setMessages((prev) => [
          ...prev,
          {
            id: `esc_${Date.now()}`,
            role: 'assistant',
            text: `Support Ticket create ho gaya hai (**Status: ${res.data.ticket.status}**). Hamari team aapse jaldi contact karegi.`,
            actions: [{ type: 'OPEN_DASHBOARD', tab: 'help', label: 'View Support Tickets' }],
            quickReplies: ['Track my latest order'],
          },
        ]);
      } catch (err) {
        showToast(err.message, 'error');
      }
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isOpen ? (
        <div className="flex h-[520px] w-[350px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-3xl border border-slate-300 bg-white shadow-2xl sm:w-[385px]">
          {/* Header */}
          <div className="flex items-center justify-between bg-[#0E1525] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-600 bg-white/10">
                <Bot className="h-5 w-5 text-sky-300" />
              </span>
              <div>
                <p className="font-display flex items-center gap-1.5 text-sm font-bold">
                  Push Limit AI <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                </p>
                <p className="text-[10px] text-slate-300">
                  Instant Order, Return &amp; COD Support
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F1F4F9] p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-2xs ${
                    msg.role === 'user'
                      ? 'rounded-br-sm bg-[#0E1525] text-white'
                      : 'rounded-bl-sm border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  {msg.role === 'user' ? msg.text : <FormattedText text={msg.text} />}
                </div>

                {msg.actions?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.actions.map((act, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleAction(act)}
                        className="rounded-xl bg-[#0E1525] px-3 py-1.5 text-[11px] font-bold text-white shadow-xs transition hover:bg-slate-800"
                      >
                        {act.label}
                      </button>
                    ))}
                  </div>
                )}

                {msg.quickReplies?.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.quickReplies.map((qr) => (
                      <button
                        key={qr}
                        type="button"
                        onClick={() => sendMessage(qr)}
                        className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0E1525] transition hover:border-[#0E1525]"
                      >
                        {qr}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {sending && (
              <div className="inline-block rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-500">
                Checking Push Limit records...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              maxLength={500}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about order, return, pincode..."
              className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-[#0E1525] outline-none focus:border-[#0E1525]"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0E1525] text-white transition hover:bg-slate-800 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2.5 rounded-full border border-slate-700 bg-[#0E1525] px-4 py-3 text-xs font-bold text-white shadow-2xl transition hover:scale-105 hover:bg-slate-800"
        >
          <MessageSquare className="h-4 w-4 text-sky-300" />
          <span>Need Help? AI Support</span>
        </button>
      )}
    </div>
  );
}
