"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { UserRole } from "@prisma/client";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  title: string | null;
  avatarUrl: string | null;
  studyStreak: number;
}

export interface CartItem {
  itemType: "COURSE" | "PRODUCT" | "WEBINAR";
  slug: string;
  title: string;
  subtitle: string;
  priceCents: number;
  licenseTier?: "Solo" | "Team";
  imageUrl?: string | null;
}

interface AppContextValue {
  user: AuthUser | null;
  authLoading: boolean;
  refreshUser: () => Promise<void>;
  signOut: () => Promise<void>;
  theme: "light" | "dark";
  toggleTheme: () => void;
  cart: CartItem[];
  addToCart: (item: CartItem) => void;
  removeFromCart: (slug: string, itemType: string) => void;
  clearCart: () => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  toast: string | null;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const CART_STORAGE_KEY = "skill365_cart_v2";
const THEME_STORAGE_KEY = "skill365_theme";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(timer);
  }, [toast]);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { user: AuthUser | null };
        setUser(data.user);
      }
    } catch {
      // Offline fallback: preserve current user state
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    await fetch("/api/auth/signout", { method: "POST" });
    setUser(null);
    showToast("Signed out");
  }, [showToast]);

  useEffect(() => {
    refreshUser();

    try {
      const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === "dark") {
        setTheme("dark");
        document.documentElement.classList.add("dark");
      }
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) {
        setCart(JSON.parse(savedCart) as CartItem[]);
      }
    } catch {
      // ignore storage errors
    }
  }, [refreshUser]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  const persistCart = useCallback((next: CartItem[]) => {
    setCart(next);
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const addToCart = useCallback(
    (item: CartItem) => {
      const existsIdx = cart.findIndex(
        (c) => c.slug === item.slug && c.itemType === item.itemType
      );
      if (existsIdx >= 0) {
        const updated = [...cart];
        updated[existsIdx] = item;
        persistCart(updated);
        showToast("Updated item in your cart");
      } else {
        persistCart([...cart, item]);
        showToast("Added to your cart");
      }
    },
    [cart, persistCart, showToast]
  );

  const removeFromCart = useCallback(
    (slug: string, itemType: string) => {
      persistCart(cart.filter((c) => !(c.slug === slug && c.itemType === itemType)));
    },
    [cart, persistCart]
  );

  const clearCart = useCallback(() => {
    persistCart([]);
  }, [persistCart]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        refreshUser,
        signOut,
        theme,
        toggleTheme,
        cart,
        addToCart,
        removeFromCart,
        clearCart,
        cartOpen,
        setCartOpen,
        toast,
        showToast,
      }}
    >
      {children}
      {toast && !cartOpen && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-6 z-50 inline-flex items-center gap-2.5 px-4 py-3 rounded-md bg-inverse-surface text-inverse-on-surface shadow-lg border border-outline-variant"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            check_circle
          </span>
          <span className="font-label text-label-md">{toast}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProviders");
  }
  return ctx;
}
