"use client";
import type { GrowthAPI } from "./GrowthUI";
export function createGrowthAPI(sub: string): GrowthAPI {
  return async <T>(resource: string, options: { method?: string; body?: unknown; query?: Record<string, string> } = {}) => {
    const query = new URLSearchParams({ ...options.query, sub });
    const response = await fetch(`/api/storefront/growth/${resource}?${query}`, { method: options.method || "GET", cache: "no-store", headers: options.body ? { "Content-Type": "application/json" } : undefined, body: options.body ? JSON.stringify(options.body) : undefined });
    const result = await response.json();
    if (!response.ok) throw Object.assign(new Error(typeof result.error === "string" ? result.error : result.error?.message || "انجام درخواست ممکن نشد"),{status:response.status});
    return result.data as T;
  };
}
