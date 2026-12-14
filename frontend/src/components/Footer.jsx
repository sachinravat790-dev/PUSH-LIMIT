import { Mail, MapPin, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';

const FOOTER_PAGES = {
  about: {
    title: 'About Push Limit',
    subtitle: 'Engineered Performance Streetwear & Training Gear',
    sections: [
      {
        heading: 'Who We Are',
        body: 'Push Limit ek modern Indian performance streetwear aur training gear brand hai. Hum 420 GSM heavyweight hoodies, breathable dry-fit tees, athletic cargo joggers, aur carbon gym duffels banate hain — daily workouts aur street style dono ke liye.',
      },
      {
        heading: 'Why Push Limit?',
        body: 'Hum direct-to-buyer model par kaam karte hain jisse middlemen hat te hain aur aapko premium fabric, transparent pricing, real-time pincode check, aur fast Pan-India delivery milti hai.',
      },
    ],
  },
  shipping: {
    title: 'Shipping & COD Policy',
    subtitle: 'Pan-India Delivery & Verified Cash on Delivery',
    sections: [
      {
        heading: 'Delivery Timeline',
        body: 'Metro cities (Bengaluru, Delhi, Mumbai, Hyderabad, Chennai, Kolkata) mein 2–3 business days aur baaki serviceable Indian pincodes par 4–6 business days mein delivery hoti hai. ₹999 se upar ke orders par shipping bilkul FREE hai (warna ₹79).',
      },
      {
        heading: 'Cash on Delivery (COD) Rules',
        body: 'Fake orders rokne ke liye COD sirf OTP-verified mobile number aur COD-serviceable pincodes par hi available hai. Ek COD order ki max limit ₹5,000 hai.',
      },
    ],
  },
  returns: {
    title: '7-Day Return & Exchange Policy',
    subtitle: 'Hassle-Free Pickup Within 7 Days of Delivery',
    sections: [
      {
        heading: '7-Day Eligibility Window',
        body: 'Order deliver hone ke 7 din ke andar aap apne Buyer Dashboard ke "Returns / Exchange" section se request daal sakte hain (Size issue, Damaged product, Wrong item, ya Quality issue par).',
      },
      {
        heading: 'Step-by-Step Return Flow',
        body: '1. Order aur item select karein -> 2. Return (Refund) ya Exchange (Size/Color) chunein -> 3. 1 se 4 clear product photos upload karein -> 4. Approval ke baad courier pickup aur refund/replacement process ho jayega.',
      },
    ],
  },
  privacy: {
    title: 'Privacy & Account Security',
    subtitle: 'How Push Limit Protects Your Data',
    sections: [
      {
        heading: 'Encrypted Credentials & Zero-XSS Sessions',
        body: 'Aapka password bcrypt encryption ke saath store hota hai aur OTPs HMAC-SHA256 hashed rehte hain (5 minute expiry + 3 wrong attempt lock). Session tokens HttpOnly SameSite=Strict cookies mein protected rehte hain.',
      },
      {
        heading: 'Strict Buyer Isolation',
        body: 'Har buyer sirf apne hi orders, saved addresses, cart, wishlist aur return requests dekh aur manage kar sakta hai. Uploaded photos magic-byte validation se verify hoti hain.',
      },
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    subtitle: 'Push Limit Buyer Terms of Service',
    sections: [
      {
        heading: 'Order Verification & Pricing',
        body: 'Sabhi product prices aur coupon discounts (PUSHLIMIT10, FIRST150) server-side verify kiye jaate hain. Order place karne ke liye account login ya verified mobile OTP anivarya hai.',
      },
      {
        heading: 'Cancellations',
        body: 'Orders jab tak "Placed" ya "Packed" stage mein hain, tab tak aap My Orders se instant cancel kar sakte hain. Ship hone ke baad delivery ke baad 7-day return window use ki ja sakti hai.',
      },
    ],
  },
  support: {
    title: 'Help & Customer Support',
    subtitle: 'We Are Here To Help Every Day (9 AM – 9 PM IST)',
    sections: [
      {
        heading: 'Support Channels',
        body: 'Email: support@pushlimit.in | WhatsApp Helpdesk: +91 98765 43210 | Order tracking, invoice download, aur return status aap 24x7 apne Buyer Dashboard mein dekh sakte hain.',
      },
      {
        heading: 'Quick Tip',
        body: 'Kisi bhi order ke baare mein baat karte waqt apna Order Number (jaise PL-20261214-XXXXXX) zaroor share karein taaki turant help mil sake.',
      },
    ],
  },
};

export function Footer({ onNavigate, onOpenAuth }) {
  const [activePageKey, setActivePageKey] = useState(null);
  const activePage = activePageKey ? FOOTER_PAGES[activePageKey] : null;

  return (
    <>
      <footer className="mt-16 rounded-[2rem] border border-slate-700/50 bg-[#0E1525] px-6 py-12 text-slate-300 shadow-2xl sm:px-10">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Column 1: Brand Identity */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/push-limit-logo.jpg"
                alt="Push Limit Official Logo"
                className="h-14 w-14 rounded-2xl border border-slate-700 object-cover"
              />
              <div>
                <p className="font-display text-base font-bold italic tracking-wider text-white">
                  PUSH LIMIT
                </p>
                <p className="text-[11px] text-sky-300">Performance Streetwear</p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              India ka modern D2C athletic streetwear aur training gear platform. Verified OTP
              checkout, fast shipping, aur 7-day easy returns.
            </p>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-white/5 px-3 py-1 text-[11px] font-semibold text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" /> Secured by MongoDB &amp; Bcrypt
            </div>
          </div>

          {/* Column 2: Explore */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Shop &amp; Account
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <a href="#catalog" className="text-slate-400 transition hover:text-white">
                  Featured Gear &amp; Drops
                </a>
              </li>
              <li>
                <a href="#about-push-limit" className="text-slate-400 transition hover:text-white">
                  About Push Limit
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="text-slate-400 transition hover:text-white">
                  How Shopping &amp; Returns Work
                </a>
              </li>
              <li>
                <a href="#faq" className="text-slate-400 transition hover:text-white">
                  Buyer FAQs
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate?.('dashboard', 'orders') || onOpenAuth?.()}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  Track My Order / Dashboard
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Policies (Interactive Footer Pages) */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Policies &amp; Info Pages
            </h4>
            <ul className="mt-4 space-y-2.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => setActivePageKey('about')}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePageKey('shipping')}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  Shipping &amp; COD Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePageKey('returns')}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  7-Day Return &amp; Exchange Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePageKey('privacy')}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  Privacy &amp; Security Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => setActivePageKey('terms')}
                  className="text-left text-slate-400 transition hover:text-white"
                >
                  Terms &amp; Conditions
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Support & Payments */}
          <div className="space-y-4">
            <h4 className="font-display text-xs font-bold uppercase tracking-widest text-white">
              Help &amp; Support
            </h4>
            <div className="space-y-2.5 text-xs text-slate-400">
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-sky-300" /> support@pushlimit.in
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle className="h-3.5 w-3.5 text-emerald-400" /> WhatsApp: +91 98765 43210
              </p>
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-slate-400" /> Bengaluru, India
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActivePageKey('support')}
              className="rounded-xl border border-slate-700 bg-white/5 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-white/10"
            >
              Contact Support
            </button>

            <div className="pt-2">
              <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Supported Payments
              </p>
              <div className="flex flex-wrap gap-1.5 text-[10px] font-bold text-slate-300">
                <span className="rounded-md border border-slate-700 bg-white/5 px-2 py-1">UPI</span>
                <span className="rounded-md border border-slate-700 bg-white/5 px-2 py-1">CARDS</span>
                <span className="rounded-md border border-slate-700 bg-white/5 px-2 py-1">NETBANKING</span>
                <span className="rounded-md border border-slate-700 bg-white/5 px-2 py-1">COD</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-6 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} PUSH LIMIT. All rights reserved.</p>
          <p>Built for Performance · OTP-Verified Checkout · 7-Day Returns</p>
        </div>
      </footer>

      {/* Interactive Footer Page Modal */}
      {activePage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1525]/70 p-4 backdrop-blur-sm">
          <div className="relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 text-[#0E1525] shadow-2xl sm:p-8">
            <button
              type="button"
              onClick={() => setActivePageKey(null)}
              className="absolute right-5 top-5 rounded-full bg-slate-100 p-2 text-slate-600 hover:bg-slate-200 hover:text-[#0E1525]"
            >
              <X className="h-4 w-4" />
            </button>

            <span className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Push Limit Information Page
            </span>
            <h3 className="font-display mt-1 text-2xl font-bold text-[#0E1525]">
              {activePage.title}
            </h3>
            <p className="mt-1 text-xs font-medium text-slate-500">{activePage.subtitle}</p>

            <div className="mt-6 space-y-5">
              {activePage.sections.map((sec) => (
                <div
                  key={sec.heading}
                  className="rounded-2xl border border-slate-200 bg-slate-50 p-4"
                >
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0E1525]">
                    {sec.heading}
                  </h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{sec.body}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setActivePageKey(null)}
                className="rounded-xl bg-[#0E1525] px-5 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
