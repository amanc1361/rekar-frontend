"use client";
import { useCallback, useEffect, useState } from "react";
import type { ProductCard } from "./api";
export function useFavorites(sub: string) {
  const key = `rekar.favorites.${sub}`;
  const [products, setProducts] = useState<ProductCard[]>([]); const [ready, setReady] = useState(false);
  const read = useCallback(() => { try { const data = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(data) ? data as ProductCard[] : []; } catch { return []; } }, [key]);
  useEffect(() => { const load = () => { setProducts(read()); setReady(true); }; load(); window.addEventListener("rekar-favorites", load); window.addEventListener("storage", load); return () => { window.removeEventListener("rekar-favorites", load); window.removeEventListener("storage", load); }; }, [read]);
  const replace = useCallback((next: ProductCard[]) => { localStorage.setItem(key, JSON.stringify(next)); setProducts(next); window.dispatchEvent(new Event("rekar-favorites")); }, [key]);
  const toggle = (product: ProductCard) => { const current = read(); replace(current.some(item => item.id === product.id) ? current.filter(item => item.id !== product.id) : [product, ...current].slice(0, 100)); };
  return { products, ready, replace, toggle };
}
