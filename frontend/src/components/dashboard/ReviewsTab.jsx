import { CheckCircle2, MessageSquarePlus, Star, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useStore } from '../../context/StoreContext.jsx';

export function ReviewsTab() {
  const { showToast } = useStore();
  const [reviews, setReviews] = useState([]);
  const [eligibleProducts, setEligibleProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [productId, setProductId] = useState('');
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadReviews = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/buyer/reviews');
      setReviews(res.data.reviews || []);
      const eligible = res.data.eligibleProducts || [];
      setEligibleProducts(eligible);
      if (eligible.length > 0) {
        setProductId(eligible[0].productId);
      } else {
        setProductId('');
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await apiRequest('/api/buyer/reviews', {
        method: 'POST',
        body: {
          productId,
          rating,
          title: title.trim() || undefined,
          comment: comment.trim(),
        },
      });
      showToast('Verified review published!');
      setTitle('');
      setComment('');
      setRating(5);
      await loadReviews();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      await apiRequest(`/api/buyer/reviews/${reviewId}`, { method: 'DELETE' });
      showToast('Review deleted');
      await loadReviews();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) {
    return <div className="h-48 animate-pulse rounded-2xl bg-slate-100" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0E1525]">My Reviews</h2>
        <p className="text-xs text-slate-500">
          Verified purchases par apna feedback aur 1–5 star rating share karein.
        </p>
      </div>

      {/* Write Review Form */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-[#0E1525]">
          <MessageSquarePlus className="h-4 w-4 text-[#0E1525]" /> Write a Verified Review
        </h3>

        {eligibleProducts.length === 0 ? (
          <p className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-600">
            Naya review likhne ke liye koi unreviewed purchase abhi pending nahi hai. Order place
            karne ke baad aap us product ko yahan rate kar sakte hain.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {error}
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">
                Purchased Product *
              </label>
              <select
                required
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-[#0E1525]"
              >
                {eligibleProducts.map((p) => (
                  <option key={p.productId} value={p.productId}>
                    {p.title} (Order {p.orderNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Rating *</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setRating(num)}
                    className="rounded-lg p-1 transition hover:scale-110"
                  >
                    <Star
                      className={`h-6 w-6 ${
                        num <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Headline (e.g. Great heavyweight fit!)"
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
            />

            <textarea
              required
              minLength={5}
              maxLength={600}
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your honest experience (fabric, fit, delivery)..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
            />

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0E1525] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Publish Review'}
            </button>
          </form>
        )}
      </div>

      {/* Submitted Reviews */}
      <div className="space-y-3">
        <h3 className="text-sm font-bold text-[#0E1525]">Submitted Reviews ({reviews.length})</h3>
        {reviews.length === 0 ? (
          <p className="text-xs text-slate-500">You have not written any reviews yet.</p>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev._id}
              className="rounded-2xl border border-slate-200 bg-white p-4 text-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#0E1525]">
                      {rev.productId?.title || 'Push Limit Product'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3 w-3" /> Verified Buyer
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3.5 w-3.5 ${
                          n <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(rev._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  title="Delete Review"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              {rev.title && <p className="mt-2 font-bold text-[#0E1525]">{rev.title}</p>}
              <p className="mt-1 leading-relaxed text-slate-600">{rev.comment}</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
