import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from './AuthContext.jsx';

const StoreContext = createContext(null);

const COUPON_PREVIEW = {
  PUSHLIMIT10: { min: 999, calc: (s) => Math.min(Math.round(s * 0.1), 500) },
  FIRST150: { min: 1299, calc: () => 150 },
};

function computeGuestCartSummary(items, couponCode) {
  const subtotalInr = items.reduce((sum, i) => sum + i.unitPriceInr * i.quantity, 0);
  if (items.length === 0) {
    return {
      items: [],
      subtotalInr: 0,
      discountInr: 0,
      shippingInr: 0,
      totalInr: 0,
      appliedCouponCode: null,
      couponNote: null,
    };
  }

  let discountInr = 0;
  let validCoupon = null;
  let couponNote = null;
  if (couponCode) {
    const rule = COUPON_PREVIEW[couponCode.toUpperCase()];
    if (rule && subtotalInr >= rule.min) {
      validCoupon = couponCode.toUpperCase();
      discountInr = rule.calc(subtotalInr);
    } else if (rule) {
      couponNote = `Add Rs. ${rule.min - subtotalInr} more for ${couponCode.toUpperCase()}`;
    }
  }

  const shippingInr = subtotalInr >= 999 ? 0 : 79;
  const totalInr = Math.max(subtotalInr - discountInr + shippingInr, 1);

  return {
    items,
    subtotalInr,
    discountInr,
    shippingInr,
    totalInr,
    appliedCouponCode: validCoupon,
    couponNote,
  };
}

export function StoreProvider({ children }) {
  const { isAuthenticated, authReady } = useAuth();
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [guestItems, setGuestItems] = useState([]);
  const [guestCoupon, setGuestCoupon] = useState(null);
  const [serverCart, setServerCart] = useState(null);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [toast, setToast] = useState(null);
  const guestItemsRef = useRef([]);

  useEffect(() => {
    guestItemsRef.current = guestItems;
  }, [guestItems]);

  const showToast = useCallback((message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    try {
      const res = await apiRequest('/api/products');
      setProducts(res?.data?.products || []);
    } catch {
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  }, []);

  const syncAccountStore = useCallback(async () => {
    if (!isAuthenticated) {
      setServerCart(null);
      setWishlistIds([]);
      return;
    }

    // Merge any guest cart items selected before login
    if (guestItemsRef.current.length > 0) {
      const pending = [...guestItemsRef.current];
      setGuestItems([]);
      setGuestCoupon(null);
      for (const item of pending) {
        try {
          await apiRequest('/api/buyer/cart/items', {
            method: 'POST',
            body: {
              productId: item.productId,
              size: item.size,
              color: item.color,
              quantity: item.quantity,
            },
          });
        } catch {
          // Ignore unavailable/out-of-stock merge item
        }
      }
    }

    try {
      const [cartRes, wishRes] = await Promise.all([
        apiRequest('/api/buyer/cart'),
        apiRequest('/api/buyer/wishlist'),
      ]);
      setServerCart(cartRes?.data?.cart || null);
      setWishlistIds(
        (wishRes?.data?.wishlist || []).map((w) => String(w.product._id))
      );
    } catch {
      // Keep UI resilient
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (authReady) {
      syncAccountStore();
    }
  }, [authReady, isAuthenticated, syncAccountStore]);

  const cart = isAuthenticated
    ? serverCart || computeGuestCartSummary([], null)
    : computeGuestCartSummary(guestItems, guestCoupon);

  const addToCart = async (product, { size, color, quantity = 1 }) => {
    if (isAuthenticated) {
      const res = await apiRequest('/api/buyer/cart/items', {
        method: 'POST',
        body: { productId: product._id, size, color, quantity },
      });
      setServerCart(res.data.cart);
      showToast(`${product.title} added to cart`);
      return;
    }

    setGuestItems((prev) => {
      const key = `${product._id}:${size}:${color}`;
      const existing = prev.find((i) => i.itemId === key);
      if (existing) {
        return prev.map((i) =>
          i.itemId === key
            ? {
                ...i,
                quantity: Math.min(i.quantity + quantity, 10),
                lineTotalInr: i.unitPriceInr * Math.min(i.quantity + quantity, 10),
              }
            : i
        );
      }
      return [
        ...prev,
        {
          itemId: key,
          productId: product._id,
          title: product.title,
          slug: product.slug,
          image: product.images?.[0] || '',
          size,
          color,
          unitPriceInr: product.priceInr,
          mrpInr: product.mrpInr,
          quantity,
          inStock: true,
          lineTotalInr: product.priceInr * quantity,
        },
      ];
    });
    showToast(`${product.title} added to cart`);
  };

  const updateCartQty = async (itemId, quantity) => {
    if (isAuthenticated) {
      const res = await apiRequest(`/api/buyer/cart/items/${itemId}`, {
        method: 'PATCH',
        body: { quantity },
      });
      setServerCart(res.data.cart);
      return;
    }
    setGuestItems((prev) =>
      prev.map((i) =>
        i.itemId === itemId
          ? { ...i, quantity, lineTotalInr: i.unitPriceInr * quantity }
          : i
      )
    );
  };

  const removeCartItem = async (itemId) => {
    if (isAuthenticated) {
      const res = await apiRequest(`/api/buyer/cart/items/${itemId}`, {
        method: 'DELETE',
      });
      setServerCart(res.data.cart);
      return;
    }
    setGuestItems((prev) => prev.filter((i) => i.itemId !== itemId));
  };

  const applyCoupon = async (couponCode) => {
    if (isAuthenticated) {
      const res = await apiRequest('/api/buyer/cart/coupon', {
        method: 'POST',
        body: { couponCode: couponCode || null },
      });
      setServerCart(res.data.cart);
      showToast(couponCode ? `Coupon ${couponCode.toUpperCase()} applied` : 'Coupon removed');
      return;
    }

    if (!couponCode) {
      setGuestCoupon(null);
      showToast('Coupon removed');
      return;
    }
    const upper = couponCode.trim().toUpperCase();
    const rule = COUPON_PREVIEW[upper];
    if (!rule) throw new Error('Invalid coupon code (Try PUSHLIMIT10 or FIRST150)');
    if (cart.subtotalInr < rule.min) {
      throw new Error(`Coupon ${upper} requires minimum Rs. ${rule.min}`);
    }
    setGuestCoupon(upper);
    showToast(`Coupon ${upper} applied`);
  };

  const clearGuestCart = () => {
    setGuestItems([]);
    setGuestCoupon(null);
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please login to save items to your Wishlist', 'info');
      return false;
    }
    const isSaved = wishlistIds.includes(String(productId));
    const res = await apiRequest(`/api/buyer/wishlist/${productId}`, {
      method: isSaved ? 'DELETE' : 'POST',
    });
    setWishlistIds((res?.data?.wishlist || []).map((w) => String(w.product._id)));
    showToast(isSaved ? 'Removed from Wishlist' : 'Saved to Wishlist');
    return true;
  };

  return (
    <StoreContext.Provider
      value={{
        products,
        productsLoading,
        cart,
        wishlistIds,
        toast,
        showToast,
        fetchProducts,
        syncAccountStore,
        addToCart,
        updateCartQty,
        removeCartItem,
        applyCoupon,
        clearGuestCart,
        toggleWishlist,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
