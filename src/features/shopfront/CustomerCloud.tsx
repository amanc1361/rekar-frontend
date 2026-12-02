"use client";
import { useCallback, useMemo } from "react";
import { useCart } from "./cart";
import { useFavorites } from "./favorites";
import { createGrowthAPI } from "./growth-client";
import { CloudSynchronizer, type CloudState } from "./GrowthUI";
export function CustomerCloud({ sub }: { sub: string }) {
  const cart = useCart(sub); const favorites = useFavorites(sub); const api = useMemo(() => createGrowthAPI(sub), [sub]);
  const restore = useCallback((state: CloudState) => { cart.replace(state.cart.map(line => ({ variant_id: line.variant_id, product_id: line.product_id, title: line.title, variant: "", image: line.image, price: Number(line.price || 0), max: Number(line.available), qty: Number(line.quantity) }))); favorites.replace(state.favorites); }, [cart.replace, favorites.replace]);
  return <CloudSynchronizer api={api} ready={cart.ready && favorites.ready} snapshot={{ cart: cart.lines.map(line => ({ variant_id: line.variant_id, quantity: String(line.qty) })), favorites: favorites.products.map(product => product.id) }} onRestore={restore} />;
}
