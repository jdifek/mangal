import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

export type CartItem = {
  productId: string;
  slug: string;
  title: string;
  price: number;
  image: string;
  qty: number;
  engraving?: string;
};

type CartContextValue = {
  items: CartItem[];
  add: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  remove: (productId: string) => void;
  setQty: (productId: string, qty: number) => void;
  clear: () => void;
  count: number;
  total: number;
  isCartOpen: boolean;
  setCartOpen: (v: boolean) => void;
  toast: string | null;
  showToast: (msg: string) => void;
};

const CartContext = createContext<CartContextValue | null>(null);

const STORAGE_KEY = 'boro-cart';

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [isCartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable
    }
  }, [items]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  const value = useMemo<CartContextValue>(() => ({
    items,
    add: (item, qty = 1) => {
      setItems((prev) => {
        const existing = prev.find((p) => p.productId === item.productId);
        if (existing) {
          return prev.map((p) =>
            p.productId === item.productId ? { ...p, qty: p.qty + qty } : p,
          );
        }
        return [...prev, { ...item, qty }];
      });
      setToast(`«${item.title}» додано у кошик`);
    },
    remove: (productId) => setItems((prev) => prev.filter((p) => p.productId !== productId)),
    setQty: (productId, qty) => {
      if (qty <= 0) {
        setItems((prev) => prev.filter((p) => p.productId !== productId));
      } else {
        setItems((prev) => prev.map((p) => (p.productId === productId ? { ...p, qty } : p)));
      }
    },
    clear: () => setItems([]),
    count: items.reduce((s, i) => s + i.qty, 0),
    total: items.reduce((s, i) => s + i.qty * i.price, 0),
    isCartOpen,
    setCartOpen,
    toast,
    showToast: setToast,
  }), [items, isCartOpen, toast]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

export const fmtPrice = (n: number) => `${n.toLocaleString('uk-UA')} грн.`;
