import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileText,
  Heart,
  Lock,
  MapPin,
  PackageCheck,
  RotateCcw,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { Footer } from './Footer.jsx';

const COLOR_SWATCH_MAP = {
  'jet black': 'bg-slate-950',
  black: 'bg-slate-950',
  'matte black': 'bg-slate-900',
  obsidian: 'bg-slate-800',
  charcoal: 'bg-slate-500',
  'cobalt blue': 'bg-sky-600',
  olive: 'bg-emerald-900',
};

export function Storefront({ onOpenAuth, onOpenCart, onNavigate }) {
  const { isAuthenticated } = useAuth();
  const { products, productsLoading, wishlistIds, toggleWishlist, addToCart, showToast } =
    useStore();

  const [category, setCategory] = useState('All');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [openFaq, setOpenFaq] = useState(0);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['All', ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    if (category === 'All') return products;
    return products.filter((p) => p.category === category);
  }, [products, category]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Hero Section Matched 100% to Push Limit Midnight Slate + Brushed Chrome Logo */}
      <section className="relative overflow-hidden rounded-[2rem] border border-slate-700/60 bg-gradient-to-br from-[#0E1525] via-[#141F36] to-[#1D2D4E] text-white shadow-2xl">
        <div className="grid items-center lg:grid-cols-[1.15fr_0.85fr]">
          <div className="p-7 sm:p-12">
            <div className="flex flex-wrap items-center gap-3">
              <img
                src="/images/push-limit-emblem.jpg"
                alt="Push Limit Emblem"
                className="h-12 w-12 rounded-full border border-slate-400/40 bg-[#0E1525] object-cover shadow-lg"
              />
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/30 bg-white/10 px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-sky-300" /> Drop 01 · Performance Gear
              </span>
            </div>

            <h1 className="font-display mt-6 text-4xl font-bold italic leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
              ELEVATE &amp; PUSH{' '}
              <span className="bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                YOUR LIMIT.
              </span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-300 sm:text-base">
              Heavyweight 420 GSM streetwear aur precision training essentials. Instant pincode
              delivery check, OTP-verified COD, aur 7-day easy exchange.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-white to-slate-200 px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-[#0E1525] shadow-lg transition hover:from-sky-100 hover:to-white"
              >
                Shop Collection <ArrowRight className="h-4 w-4" />
              </a>
              <div className="rounded-full border border-slate-400/30 bg-white/5 px-4 py-2.5 text-xs text-slate-200">
                Code <strong className="text-white">PUSHLIMIT10</strong> · 10% OFF
              </div>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs">
              <div>
                <p className="font-display text-lg font-bold text-white">420 GSM</p>
                <p className="text-slate-400">Heavyweight Fleece</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">COD Safe</p>
                <p className="text-slate-400">OTP Verified Orders</p>
              </div>
              <div>
                <p className="font-display text-lg font-bold text-white">7 Days</p>
                <p className="text-slate-400">Easy Return/Exchange</p>
              </div>
            </div>
          </div>

          <div className="relative h-72 sm:h-96 lg:h-full lg:min-h-[450px]">
            <img
              src="/images/hero-chrome-gear.jpg"
              alt="Push Limit Chrome & Slate Gear Showcase"
              className="h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0E1525]/85 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#141F36] lg:via-[#141F36]/20 lg:to-transparent" />
            <div className="absolute bottom-5 right-5 flex items-center gap-3 rounded-2xl border border-slate-400/30 bg-[#0E1525]/90 p-2.5 pr-4 backdrop-blur-md shadow-xl">
              <img
                src="/images/push-limit-logo.jpg"
                alt="Push Limit Official Logo"
                className="h-14 w-14 rounded-xl object-cover"
              />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-sky-300">
                  Official Gear
                </p>
                <p className="font-display text-sm font-bold italic text-white">PUSH LIMIT</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Features Bar */}
      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0E1525]">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#0E1525]">100% Secure Checkout</p>
            <p className="text-[11px] text-slate-500">Encrypted accounts & OTP protection</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0E1525]">
            <Truck className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#0E1525]">Pan-India Fast Shipping</p>
            <p className="text-[11px] text-slate-500">Live pincode & COD serviceability check</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-[#0E1525]">
            <RotateCcw className="h-5 w-5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#0E1525]">7-Day Return & Exchange</p>
            <p className="text-[11px] text-slate-500">Instant pickup from your dashboard</p>
          </div>
        </div>
      </section>

      {/* Catalog Header & Filters */}
      <section id="catalog" className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
              Latest Arrivals
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#0E1525] sm:text-3xl">
              Featured Gear
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  category === cat
                    ? 'bg-[#0E1525] text-white shadow-xs'
                    : 'border border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:text-[#0E1525]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Product Grid */}
        {productsLoading ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-96 animate-pulse rounded-3xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {filtered.map((product) => {
              const isWishlisted = wishlistIds.includes(String(product._id));
              const discountPct = Math.round(
                ((product.mrpInr - product.priceInr) / product.mrpInr) * 100
              );
              const uniqueColors = Array.from(
                new Set(product.variants.map((v) => v.color))
              );

              return (
                <article
                  key={product._id}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-2xs transition duration-300 hover:-translate-y-1 hover:border-slate-400 hover:shadow-xl"
                >
                  <div
                    onClick={() => setSelectedProduct(product)}
                    className="relative aspect-[4/5] cursor-pointer overflow-hidden bg-[#ECEFF4]"
                  >
                    <img
                      src={product.images?.[0]}
                      alt={product.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    {discountPct > 0 && (
                      <span className="absolute left-3.5 top-3.5 rounded-full bg-[#0E1525] px-2.5 py-1 text-[10px] font-extrabold tracking-wide text-white">
                        SAVE {discountPct}%
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        const ok = await toggleWishlist(product._id);
                        if (!ok) onOpenAuth();
                      }}
                      className="absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:scale-110"
                      title="Save to Wishlist"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          isWishlisted ? 'fill-[#0E1525] text-[#0E1525]' : 'text-slate-700'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        {product.category}
                      </span>
                      <div className="flex items-center gap-1">
                        {uniqueColors.slice(0, 3).map((clr) => (
                          <span
                            key={clr}
                            title={clr}
                            className={`h-2.5 w-2.5 rounded-full border border-slate-300 ${
                              COLOR_SWATCH_MAP[clr.toLowerCase()] || 'bg-slate-400'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <h3
                      onClick={() => setSelectedProduct(product)}
                      className="mt-1.5 cursor-pointer text-sm font-bold leading-snug text-[#0E1525] transition group-hover:text-slate-600"
                    >
                      {product.title}
                    </h3>

                    <div className="mt-2.5 flex items-baseline gap-2">
                      <span className="font-display text-lg font-bold text-[#0E1525]">
                        ₹{product.priceInr}
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        ₹{product.mrpInr}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSelectedProduct(product)}
                      className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0E1525] py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Select Size &amp; Buy
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* About Push Limit: Website Introduction Section */}
      <section
        id="about-push-limit"
        className="mt-16 rounded-[2rem] border border-slate-200 bg-white p-7 shadow-2xs sm:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
              What Is Push Limit?
            </span>
            <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#0E1525] sm:text-3xl">
              India&apos;s Engineered Streetwear &amp; Training Gear Destination
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              <strong>Push Limit</strong> ek direct-to-buyer e-commerce platform hai jo high-performance
              gym wear, 420 GSM heavyweight hoodies, aur daily athletic streetwear banata aur deliver
              karta hai. Yahan har order OTP-verified security, live pincode check, aur full buyer
              dashboard control ke saath aata hai.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-[#0E1525]">
                  <Lock className="h-4 w-4 text-slate-700" /> Zero-Fake Order Guard
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  Har order (chahe account se ya Guest) mobile OTP verify hone ke baad hi confirm hota hai.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <p className="flex items-center gap-2 text-xs font-bold text-[#0E1525]">
                  <FileText className="h-4 w-4 text-slate-700" /> Instant GST Invoice &amp; Tracking
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  My Orders mein 5-stage live tracking aur 1-click printable GST invoice milta hai.
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-3xl bg-[#0E1525] p-6 text-white sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-widest text-sky-300">
              Inside Your Buyer Account
            </p>
            <h3 className="font-display mt-1 text-xl font-bold">
              Sab Kuch Ek Dashboard Mein
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-slate-300">
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>My Profile:</strong> Verified mobile, photo upload, encrypted password update
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Multi-Addresses:</strong> Home / Office addresses &amp; default toggle
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>Wishlist:</strong> Pasand ke products save karein aur 1 click mein Bag mein move karein
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                <span>
                  <strong>7-Day Returns / Exchange:</strong> Photo upload ke saath easy pickup &amp; refund
                </span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => (isAuthenticated ? onNavigate('dashboard', 'profile') : onOpenAuth())}
              className="mt-6 w-full rounded-2xl bg-white py-2.5 text-xs font-extrabold text-[#0E1525] transition hover:bg-slate-200"
            >
              {isAuthenticated ? 'Open Buyer Dashboard →' : 'Create Free Buyer Account →'}
            </button>
          </div>
        </div>
      </section>

      {/* How Push Limit Works: 4-Step Workflow */}
      <section id="how-it-works" className="mt-14">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Simple &amp; Transparent Flow
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#0E1525] sm:text-3xl">
            How Push Limit Works
          </h2>
        </div>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: MapPin,
              title: 'Choose Gear & Check Pincode',
              desc: 'Size, color select karein aur 6-digit pincode daal kar delivery aur COD availability check karein.',
            },
            {
              step: '02',
              icon: Smartphone,
              title: 'Quick OTP or Guest Verify',
              desc: 'Sirf Name & Mobile se 30-sec OTP signup karein ya bina account ke Guest OTP verify karein.',
            },
            {
              step: '03',
              icon: ShoppingBag,
              title: 'Apply Coupon & Pay Safely',
              desc: 'Bag mein PUSHLIMIT10 ya FIRST150 lagayein aur UPI, Card, Net Banking ya COD se pay karein.',
            },
            {
              step: '04',
              icon: PackageCheck,
              title: 'Live Track & 7-Day Returns',
              desc: 'Placed se Delivered tak 5-stage tracking dekhein aur zaroorat par 7 din mein Return/Exchange karein.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-slate-400"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#0E1525] text-white">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="font-display text-lg font-bold text-slate-300">{item.step}</span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-[#0E1525]">{item.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Buyer FAQ Section */}
      <section id="faq" className="mt-14 rounded-[2rem] border border-slate-200 bg-white p-6 shadow-2xs sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
            Quick Answers
          </p>
          <h2 className="font-display mt-1 text-2xl font-bold text-[#0E1525]">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="space-y-2.5">
          {[
            {
              q: 'Kya bina account banaye order (Guest Checkout) kar sakte hain?',
              a: 'Haan! Aap bina account banaye checkout par apna 10-digit mobile number OTP se verify karke order place kar sakte hain. Fake COD orders rokne ke liye mobile OTP verify zaroori hai.',
            },
            {
              q: 'COD aur Free Shipping ke kya rules hain?',
              a: '₹999 ya usse zyada ke orders par shipping bilkul FREE hai (warna ₹79). Cash on Delivery ₹5,000 tak ke orders aur COD-serviceable pincodes par available hai.',
            },
            {
              q: 'Return ya Exchange kaise hota hai?',
              a: 'Order deliver hone ke 7 din ke andar Buyer Dashboard → Returns / Exchange mein jaakar reason chunein aur 1–4 product photos upload karein. Approval ke baad courier pickup aur refund/exchange ho jayega.',
            },
            {
              q: 'Kaunse coupon codes chal rahe hain?',
              a: 'Bag mein PUSHLIMIT10 (10% OFF ₹999+ par) ya FIRST150 (Flat ₹150 OFF ₹1,299+ par) apply kar sakte hain.',
            },
          ].map((faq, idx) => (
            <div
              key={faq.q}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
            >
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-bold text-[#0E1525] sm:text-sm"
              >
                <span>{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-500 transition ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <p className="border-t border-slate-200 bg-white px-4 py-3 text-xs leading-relaxed text-slate-600">
                  {faq.a}
                </p>
              )}
            </div>
          ))}
        </div>
      </section>

      <Footer onNavigate={onNavigate} onOpenAuth={onOpenAuth} />

      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={async (variant) => {
            try {
              await addToCart(selectedProduct, variant);
              setSelectedProduct(null);
              onOpenCart();
            } catch (err) {
              showToast(err.message, 'error');
            }
          }}
        />
      )}
    </main>
  );
}

function ProductDetailModal({ product, onClose, onAddToCart }) {
  const sizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const [size, setSize] = useState(sizes[0] || '');
  const colorsForSize = product.variants
    .filter((v) => v.size === size)
    .map((v) => v.color);
  const [color, setColor] = useState(colorsForSize[0] || '');

  const activeVariant =
    product.variants.find((v) => v.size === size && v.color === color) ||
    product.variants.find((v) => v.size === size) ||
    product.variants[0];

  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState(null);
  const [pincodeError, setPincodeError] = useState('');
  const [checkingPin, setCheckingPin] = useState(false);
  const [reviewStats, setReviewStats] = useState({ averageRating: 0, totalCount: 0, reviews: [] });

  useEffect(() => {
    apiRequest(`/api/products/${product._id}/reviews`)
      .then((res) => setReviewStats(res.data || { averageRating: 0, totalCount: 0, reviews: [] }))
      .catch(() => {});
  }, [product._id]);

  const handleSizeChange = (nextSize) => {
    setSize(nextSize);
    const matchingColors = product.variants
      .filter((v) => v.size === nextSize)
      .map((v) => v.color);
    if (!matchingColors.includes(color)) {
      setColor(matchingColors[0] || '');
    }
  };

  const handleCheckPincode = async (e) => {
    e.preventDefault();
    setPincodeError('');
    setPincodeResult(null);
    setCheckingPin(true);
    try {
      const res = await apiRequest(
        `/api/products/${product._id}/check-pincode?pincode=${encodeURIComponent(pincode.trim())}`
      );
      setPincodeResult(res.data);
    } catch (err) {
      setPincodeError(err.message);
    } finally {
      setCheckingPin(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1525]/60 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-600 transition hover:bg-slate-200 hover:text-[#0E1525]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="grid gap-7 sm:grid-cols-2">
          <div className="overflow-hidden rounded-2xl bg-[#ECEFF4]">
            <img
              src={product.images?.[0]}
              alt={product.title}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
              {product.category}
            </span>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#0E1525]">
              {product.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">{product.description}</p>

            <div className="mt-4 flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold text-[#0E1525]">
                ₹{product.priceInr}
              </span>
              <span className="text-sm text-slate-400 line-through">₹{product.mrpInr}</span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                Inclusive of taxes
              </span>
            </div>

            <div className="mt-5">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                Select Size
              </p>
              <div className="flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => handleSizeChange(s)}
                    className={`rounded-xl border px-4 py-2 text-xs font-bold transition ${
                      size === s
                        ? 'border-[#0E1525] bg-[#0E1525] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                Select Color
              </p>
              <div className="flex flex-wrap gap-2">
                {colorsForSize.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={`rounded-xl border px-3.5 py-1.5 text-xs font-bold transition ${
                      (activeVariant?.color || color) === c
                        ? 'border-[#0E1525] bg-slate-100 text-[#0E1525]'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Availability:{' '}
                <span className="font-bold text-emerald-700">
                  {activeVariant?.stock || 0} units ready to ship
                </span>
              </p>
            </div>

            <form
              onSubmit={handleCheckPincode}
              className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-3.5"
            >
              <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-[#0E1525]">
                <MapPin className="h-3.5 w-3.5 text-slate-700" /> Check Delivery &amp; COD
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  pattern="[1-9][0-9]{5}"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit pincode (e.g. 560038)"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none focus:border-[#0E1525]"
                />
                <button
                  type="submit"
                  disabled={checkingPin}
                  className="rounded-xl bg-[#0E1525] px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  {checkingPin ? '...' : 'Check'}
                </button>
              </div>
              {pincodeError && <p className="mt-2 text-xs text-red-600">{pincodeError}</p>}
              {pincodeResult && (
                <div className="mt-2.5 space-y-1 text-xs">
                  <div
                    className={`flex items-center gap-1.5 font-bold ${
                      pincodeResult.serviceable ? 'text-emerald-700' : 'text-red-600'
                    }`}
                  >
                    {pincodeResult.serviceable ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5" />
                    )}
                    <span>{pincodeResult.message}</span>
                  </div>
                  {pincodeResult.estimatedDays && (
                    <p className="flex items-center gap-1.5 text-slate-600">
                      <Truck className="h-3.5 w-3.5" /> Estimated delivery:{' '}
                      {pincodeResult.estimatedDays}
                    </p>
                  )}
                </div>
              )}
            </form>

            <button
              type="button"
              disabled={!activeVariant || activeVariant.stock < 1}
              onClick={() =>
                onAddToCart({
                  size: activeVariant.size,
                  color: activeVariant.color,
                  quantity: 1,
                })
              }
              className="mt-5 w-full rounded-2xl bg-[#0E1525] py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-slate-800 disabled:opacity-50"
            >
              Add to Bag — ₹{product.priceInr}
            </button>
          </div>
        </div>

        {/* Verified Buyer Reviews Strip */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#0E1525]">
              Verified Buyer Reviews ({reviewStats.totalCount})
            </h3>
            {reviewStats.totalCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {reviewStats.averageRating} / 5
              </span>
            )}
          </div>
          {reviewStats.reviews.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">
              No reviews yet — be the first verified buyer to review this drop!
            </p>
          ) : (
            <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
              {reviewStats.reviews.slice(0, 4).map((rev) => (
                <div
                  key={rev._id}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#0E1525]">{rev.reviewerName}</span>
                    <span className="flex items-center gap-0.5 font-bold text-amber-600">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {rev.rating}
                    </span>
                  </div>
                  {rev.title && <p className="mt-1 font-semibold text-slate-800">{rev.title}</p>}
                  <p className="mt-0.5 text-[11px] text-slate-600">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
