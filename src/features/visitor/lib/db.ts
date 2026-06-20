// Phase 4.4: Offline-first storage with Dexie/IndexedDB
//
// Strategy:
//   1) Cache tables: customers, products (read-through cache)
//   2) Outbox table: pending mutations to sync
//   3) Meta table: sync timestamps, agent info
//
// نکات:
//   - هر mutation اول local ذخیره می‌شود، سپس به outbox افزوده می‌شود
//   - sync در online event یا manual refresh اجرا می‌شود
//   - conflict: server data همیشه win (cache replace می‌شود)
//   - outbox فقط create operations را در نسخه فعلی هندل می‌کند

import Dexie, { type EntityTable } from 'dexie';
import type { VisitorProduct, VisitorVisit, VisitorCreateVisitInput, VisitorCreateCustomerInput } from '../api';
import type { Customer } from '@/types/api';

// ── Cached entities ─────────────────────────────────────────────

export type CachedCustomer = Customer & {
  _cached_at: number; // timestamp
};

export type CachedProduct = VisitorProduct & {
  _cached_at: number;
};

export type CachedVisit = VisitorVisit & {
  _cached_at: number;
};

// ── Outbox ──────────────────────────────────────────────────────

export type OutboxOpType = 'create_customer' | 'create_visit' | 'create_document';

export type OutboxItem = {
  id?: number; // auto-increment
  op_type: OutboxOpType;
  payload: unknown; // VisitorCreateCustomerInput | VisitorCreateVisitInput | ...
  client_id: string; // UUID generated client-side، برای deduplication
  attempts: number;
  last_error: string | null;
  created_at: number;
  last_attempt_at: number | null;
};

// ── Meta ────────────────────────────────────────────────────────

export type MetaRow = {
  key: string;
  value: unknown;
  updated_at: number;
};

// ── Database ────────────────────────────────────────────────────

class RekarVisitorDB extends Dexie {
  customers!: EntityTable<CachedCustomer, 'id'>;
  products!: EntityTable<CachedProduct, 'id'>;
  visits!: EntityTable<CachedVisit, 'id'>;
  outbox!: EntityTable<OutboxItem, 'id'>;
  meta!: EntityTable<MetaRow, 'key'>;

  constructor() {
    super('rekar_visitor_db');
    this.version(1).stores({
      // primary key first، indexes after
      customers: 'id, name, code, *_cached_at',
      products: 'id, name, code, *_cached_at',
      visits: 'id, customer_id, visit_date, *_cached_at',
      outbox: '++id, op_type, client_id, created_at',
      meta: 'key',
    });
  }
}

let dbInstance: RekarVisitorDB | null = null;

export function getDB(): RekarVisitorDB {
  if (typeof window === 'undefined') {
    // SSR: dummy instance never used (هیچ‌کدام از callها در server اجرا نمی‌شوند)
    throw new Error('IndexedDB not available on server');
  }
  if (!dbInstance) {
    dbInstance = new RekarVisitorDB();
  }
  return dbInstance;
}

// ── Meta helpers ─────────────────────────────────────────────────

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = getDB();
  await db.meta.put({ key, value, updated_at: Date.now() });
}

export async function getMeta<T>(key: string): Promise<T | null> {
  const db = getDB();
  const row = await db.meta.get(key);
  return row ? (row.value as T) : null;
}

// ── Pure UUID generation (for outbox client_id) ──────────────────

export function generateClientId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  // fallback
  return 'cid-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

// re-export types for convenience in other modules
export type { VisitorCreateCustomerInput, VisitorCreateVisitInput };
