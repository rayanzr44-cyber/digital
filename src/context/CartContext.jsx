'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useCallback,
} from 'react';

const CartContext = createContext(null);
const CART_STORAGE_KEY = 'obsidian-store-cart-v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setItems(parsed);
        }
      }
    } catch {
      // Ignore malformed localStorage state
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items, hydrated]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const addItem = useCallback((product, count = 1) => {
    if (!product?.id) return;
    const maxStock = Number.isFinite(Number(product.quantity))
      ? Number(product.quantity)
      : 99;
    if (maxStock <= 0) return;

    setItems((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === product.id);
      if (existingIndex > -1) {
        const current = prev[existingIndex];
        const nextQty = Math.min(current.quantity + count, maxStock);
        const updated = [...prev];
        updated[existingIndex] = {
          ...current,
          nameEn: product.nameEn || current.nameEn,
          nameFr: product.nameFr || current.nameFr || '',
          nameAr: product.nameAr || current.nameAr || '',
          categoryName: product.category?.nameEn || current.categoryName,
          categoryNameEn: product.category?.nameEn || current.categoryNameEn || current.categoryName,
          categoryNameFr: product.category?.nameFr || current.categoryNameFr || '',
          categoryNameAr: product.category?.nameAr || current.categoryNameAr || '',
          price: Number(product.price),
          maxStock,
          quantity: nextQty,
        };
        return updated;
      }

      return [
        ...prev,
        {
          id: product.id,
          nameEn: product.nameEn,
          nameFr: product.nameFr || '',
          nameAr: product.nameAr || '',
          categoryName: product.category?.nameEn || 'Digital Access',
          categoryNameEn: product.category?.nameEn || 'Digital Access',
          categoryNameFr: product.category?.nameFr || '',
          categoryNameAr: product.category?.nameAr || '',
          price: Number(product.price),
          image: product.image || '',
          visualKey: product.visualKey || 'software',
          maxStock,
          quantity: Math.min(count, maxStock),
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((id, nextQuantity) => {
    setItems((prev) => {
      if (nextQuantity <= 0) {
        return prev.filter((item) => item.id !== id);
      }
      return prev.map((item) => {
        if (item.id !== id) return item;
        const limit = item.maxStock || 99;
        return {
          ...item,
          quantity: Math.min(Math.max(1, nextQuantity), limit),
        };
      });
    });
  }, []);

  const removeItem = useCallback((id) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalItems = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      Math.round(
        items.reduce((sum, item) => sum + item.price * item.quantity, 0) * 100
      ) / 100,
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      isOpen,
      hydrated,
      totalItems,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    }),
    [
      items,
      isOpen,
      hydrated,
      totalItems,
      subtotal,
      openCart,
      closeCart,
      toggleCart,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
