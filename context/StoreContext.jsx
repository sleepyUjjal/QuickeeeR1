'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { VARIANTS, DEFAULT_SHOE_INDEX } from '@/data/products';
import { COUPONS } from '@/data/coupons';
import { DEFAULT_THEME_NAME, applyTheme } from '@/data/themes';
import { calculateBagSummary } from '@/lib/pricing';

const DEFAULT_ADDRESSES = [
  {
    id: 'addr-1',
    name: 'Ujjaldeep',
    phone: '9876543210',
    line1: '42, 12th Main Road, Indiranagar',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560038',
    tag: 'Home',
  },
  {
    id: 'addr-2',
    name: 'Ujjaldeep (Work)',
    phone: '9876543210',
    line1: '9th Floor, Orion Tech Park, HSR Layout',
    city: 'Bengaluru',
    state: 'Karnataka',
    pincode: '560102',
    tag: 'Work',
  },
];

const DEFAULT_CARDS = [
  { id: 'card-1', brand: 'Visa', last4: '4242', holder: 'UJJALDEEP', expiry: '08/28' },
  { id: 'card-2', brand: 'Mastercard', last4: '8821', holder: 'UJJALDEEP', expiry: '11/27' },
  { id: 'card-3', brand: 'RuPay', last4: '6034', holder: 'UJJALDEEP', expiry: '02/29' },
];

const ORDERS_STORAGE_KEY = 'quickeee_orders_v1';

function loadStoredOrders() {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((o) => o?.orderId) : [];
  } catch {
    return [];
  }
}

const StoreContext = createContext(null);

export function StoreProvider({ children }) {
  const [hydrated, setHydrated] = useState(false);
  const [activeShoeIdx, setActiveShoeIdx] = useState(DEFAULT_SHOE_INDEX);
  const [bag, setBag] = useState([]);
  const [lastRemoved, setLastRemoved] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [appliedCouponCode, setAppliedCouponCode] = useState(null);
  const [savedAddresses, setSavedAddresses] = useState(DEFAULT_ADDRESSES);
  const [selectedAddressId, setSelectedAddressId] = useState(DEFAULT_ADDRESSES[0].id);
  const [lastPaymentMethod, setLastPaymentMethod] = useState('upi');
  const [lastUsedCardId, setLastUsedCardId] = useState(null);
  const [savedCards, setSavedCards] = useState(DEFAULT_CARDS);
  const [orders, setOrders] = useState([]);
  const [lastOrder, setLastOrder] = useState(null);
  const [preferredSize, setPreferredSize] = useState('UK 8');

  // Hydrate persisted state from signed HttpOnly cookie via /api/store
  useEffect(() => {
    let active = true;

    async function hydrateFromServer() {
      try {
        const res = await fetch('/api/store', { cache: 'no-store' });
        if (res.ok && active) {
          const data = await res.json();
          const s = data?.state;
          if (s) {
            if (Array.isArray(s.bag)) setBag(s.bag);
            if (Array.isArray(s.wishlist)) setWishlist(s.wishlist);
            if (typeof s.appliedCouponCode === 'string' || s.appliedCouponCode === null) {
              setAppliedCouponCode(s.appliedCouponCode);
            }
            if (Array.isArray(s.addresses)) {
              setSavedAddresses(s.addresses);
            } else if (Array.isArray(s.customAddresses) && s.customAddresses.length > 0) {
              setSavedAddresses([...s.customAddresses, ...DEFAULT_ADDRESSES]);
            }
            if (typeof s.selectedAddressId === 'string') {
              setSelectedAddressId(s.selectedAddressId);
            }
            if (typeof s.lastPaymentMethod === 'string') {
              setLastPaymentMethod(s.lastPaymentMethod);
            }
            if (typeof s.lastUsedCardId === 'string') {
              setLastUsedCardId(s.lastUsedCardId);
            }
            if (Array.isArray(s.cards)) {
              setSavedCards(s.cards);
            }
            if (typeof s.preferredSize === 'string') {
              setPreferredSize(s.preferredSize);
            }
          }
        }
      } catch {
        // Ignore network errors on initial hydration
      } finally {
        if (active) setHydrated(true);
      }
    }

    const storedOrders = loadStoredOrders();
    if (storedOrders.length > 0) {
      setOrders(storedOrders);
      setLastOrder(storedOrders[0]);
    }

    // Ensure initial theme applies without transition flash
    const root = document.documentElement;
    root.classList.add('notr');
    applyTheme(DEFAULT_THEME_NAME);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove('notr'));
    });

    hydrateFromServer();
    return () => {
      active = false;
    };
  }, []);

  // Persist to signed HttpOnly cookie via /api/store
  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch('/api/store', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          bag,
          wishlist,
          appliedCouponCode,
          selectedAddressId,
          addresses: savedAddresses,
          cards: savedCards,
          lastPaymentMethod,
          lastUsedCardId,
          preferredSize,
        }),
      }).catch(() => {});
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    hydrated,
    bag,
    wishlist,
    appliedCouponCode,
    savedAddresses,
    selectedAddressId,
    savedCards,
    lastPaymentMethod,
    lastUsedCardId,
    preferredSize,
  ]);

  // Persist order history locally (mock data only)
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  }, [hydrated, orders]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    return (
      COUPONS.find((c) => c.code.toUpperCase() === appliedCouponCode.toUpperCase()) || null
    );
  }, [appliedCouponCode]);

  const summary = useMemo(
    () => calculateBagSummary(bag, VARIANTS, appliedCoupon),
    [bag, appliedCoupon]
  );

  const addToBag = useCallback((productId, size = 'UK 8', qty = 1) => {
    setPreferredSize(size);
    setLastRemoved(null);
    setBag((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.size === size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: Math.min(10, next[idx].qty + qty) };
        return next;
      }
      return [...prev, { productId, size, qty }];
    });
  }, []);

  const updateQty = useCallback((productId, size, delta) => {
    setBag((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId && item.size === size) {
            const nextQty = item.qty + delta;
            return nextQty > 0 ? { ...item, qty: Math.min(10, nextQty) } : null;
          }
          return item;
        })
        .filter(Boolean)
    );
  }, []);

  const changeVariant = useCallback((oldProductId, oldSize, newProductId, newSize) => {
    setBag((prev) => {
      const targetIdx = prev.findIndex(
        (i) => i.productId === oldProductId && i.size === oldSize
      );
      if (targetIdx < 0) return prev;
      const movingItem = prev[targetIdx];
      const existingIdx = prev.findIndex(
        (i, idx) =>
          idx !== targetIdx && i.productId === newProductId && i.size === newSize
      );
      if (existingIdx >= 0) {
        return prev
          .map((item, idx) =>
            idx === existingIdx
              ? { ...item, qty: Math.min(10, item.qty + movingItem.qty) }
              : item
          )
          .filter((_, idx) => idx !== targetIdx);
      }
      const next = [...prev];
      next[targetIdx] = { ...movingItem, productId: newProductId, size: newSize };
      return next;
    });
  }, []);

  const removeFromBag = useCallback((productId, size) => {
    setBag((prev) => {
      const idx = prev.findIndex((i) => i.productId === productId && i.size === size);
      if (idx < 0) return prev;
      setLastRemoved({ item: prev[idx], index: idx });
      return prev.filter((_, i) => i !== idx);
    });
  }, []);

  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    setBag((prev) => {
      const next = [...prev];
      const insertAt = Math.min(lastRemoved.index, next.length);
      next.splice(insertAt, 0, lastRemoved.item);
      return next;
    });
    setLastRemoved(null);
  }, [lastRemoved]);

  const toggleWishlist = useCallback((productId) => {
    setWishlist((prev) =>
      prev.includes(productId)
        ? prev.filter((id) => id !== productId)
        : [...prev, productId]
    );
  }, []);

  const moveToWishlist = useCallback(
    (productId, size) => {
      const variant = VARIANTS.find((v) => v.id === productId);
      const wishlistId = variant?.productId || productId;
      setWishlist((prev) => (prev.includes(wishlistId) ? prev : [...prev, wishlistId]));
      removeFromBag(productId, size);
    },
    [removeFromBag]
  );

  const applyCoupon = useCallback((code) => {
    setAppliedCouponCode(code ? String(code).trim().toUpperCase() : null);
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
  }, []);

  const addAddress = useCallback((address) => {
    const newAddr = { ...address, id: `addr-${Date.now()}` };
    setSavedAddresses((prev) => [newAddr, ...prev]);
    setSelectedAddressId(newAddr.id);
    return newAddr;
  }, []);

  const updateAddress = useCallback((id, patch) => {
    setSavedAddresses((prev) =>
      prev.map((addr) => (addr.id === id ? { ...addr, ...patch, id } : addr))
    );
  }, []);

  const deleteAddress = useCallback(
    (id) => {
      const remaining = savedAddresses.filter((addr) => addr.id !== id);
      setSavedAddresses(remaining);
      setSelectedAddressId((current) =>
        current === id ? remaining[0]?.id || '' : current
      );
    },
    [savedAddresses]
  );

  const addCard = useCallback((card) => {
    const newCard = { ...card, id: `card-${Date.now()}` };
    setSavedCards((prev) => [...prev, newCard]);
    return newCard;
  }, []);

  const updateCard = useCallback((id, patch) => {
    setSavedCards((prev) =>
      prev.map((card) => (card.id === id ? { ...card, ...patch, id } : card))
    );
  }, []);

  const deleteCard = useCallback((id) => {
    setSavedCards((prev) => prev.filter((card) => card.id !== id));
    setLastUsedCardId((current) => (current === id ? null : current));
  }, []);

  const addOrder = useCallback((order) => {
    setOrders((prev) => [order, ...prev.filter((o) => o.orderId !== order.orderId)].slice(0, 20));
    setLastOrder(order);
  }, []);

  const clearBagAfterOrder = useCallback(() => {
    setBag([]);
    setAppliedCouponCode(null);
    setLastRemoved(null);
  }, []);

  const value = {
    hydrated,
    activeShoeIdx,
    setActiveShoeIdx,
    activeProduct: VARIANTS[activeShoeIdx] || VARIANTS[DEFAULT_SHOE_INDEX],
    bag,
    lastRemoved,
    wishlist,
    appliedCouponCode,
    appliedCoupon,
    summary,
    savedAddresses,
    selectedAddressId,
    setSelectedAddressId,
    addAddress,
    updateAddress,
    deleteAddress,
    lastPaymentMethod,
    setLastPaymentMethod,
    savedCards,
    addCard,
    updateCard,
    deleteCard,
    lastUsedCardId,
    setLastUsedCardId,
    orders,
    addOrder,
    lastOrder,
    setLastOrder,
    preferredSize,
    setPreferredSize,
    addToBag,
    updateQty,
    changeVariant,
    removeFromBag,
    undoRemove,
    toggleWishlist,
    moveToWishlist,
    applyCoupon,
    removeCoupon,
    clearBagAfterOrder,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
