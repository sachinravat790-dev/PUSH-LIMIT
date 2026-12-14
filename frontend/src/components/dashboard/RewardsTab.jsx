import { Award, Check, Copy, Sparkles, Tag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

export function RewardsTab() {
  const { showToast } = useStore();
  const [rewards, setRewards] = useState(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');

  useEffect(() => {
    apiRequest('/api/buyer/rewards')
      .then((res) => setRewards(res.data.rewards))
      .catch((err) => showToast(err.message, 'error'))
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      showToast(`Coupon ${code} copied!`);
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      showToast(`Use code: ${code}`);
    }
  };

  if (loading) {
    return <div className="h-56 animate-pulse rounded-2xl bg-slate-100" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0E1525]">Coupons &amp; Loyalty Rewards</h2>
        <p className="text-xs text-slate-500">
          Har order par loyalty points earn karein aur active discount coupons use karein.
        </p>
      </div>

      {/* Loyalty Points Card */}
      <div className="rounded-3xl bg-gradient-to-br from-[#0E1525] via-[#152038] to-[#1D2D4E] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-300">
              <Award className="h-3.5 w-3.5" /> {rewards?.tier || 'Bronze'} Member
            </span>
            <p className="font-display mt-3 text-4xl font-bold">{rewards?.loyaltyPoints ?? 50} PTS</p>
            <p className="mt-1 text-xs text-slate-300">
              {rewards?.nextTier
                ? `${rewards.pointsToNext} more points to reach ${rewards.nextTier} tier`
                : 'Top Platinum tier unlocked!'}
            </p>
          </div>
          <div className="rounded-2xl border border-white/15 bg-white/5 p-4 text-xs text-slate-300">
            <p className="flex items-center gap-1.5 font-bold text-white">
              <Sparkles className="h-4 w-4 text-sky-300" /> How To Earn
            </p>
            <p className="mt-1">50 pts Welcome Bonus + 10 pts per ₹100 spent on orders.</p>
          </div>
        </div>
      </div>

      {/* Coupons Grid */}
      <div>
        <h3 className="mb-3 text-sm font-bold text-[#0E1525]">Available Coupons</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {(rewards?.availableCoupons || []).map((coupon) => (
            <div
              key={coupon.code}
              className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#0E1525] px-3 py-1 font-mono text-xs font-bold text-white">
                    <Tag className="h-3.5 w-3.5 text-sky-300" /> {coupon.code}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    Min ₹{coupon.minSubtotalInr}
                  </span>
                </div>
                <p className="mt-2.5 text-xs font-medium text-slate-700">{coupon.description}</p>
              </div>

              <button
                type="button"
                onClick={() => handleCopy(coupon.code)}
                className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-bold text-[#0E1525] transition hover:border-[#0E1525]"
              >
                {copiedCode === coupon.code ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" /> Copy Code
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
