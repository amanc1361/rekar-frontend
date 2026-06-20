// Phase 4.4: Offline-aware data access
//
// روش کار:
//   - GET: stale-while-revalidate (یعنی cache نمایش، در background refresh)
//   - POST/PUT/DELETE: optimistic + outbox
//   - بازیابی هنگام sync: outbox از قدیمی‌ترین به جدیدترین

import { getDB, generateClientId, setMeta } from './db';
import type {
  OutboxItem,
  OutboxOpType,
  CachedCustomer,
  CachedProduct,
  CachedVisit,
  VisitorCreateCustomerInput,
  VisitorCreateVisitInput,
} from './db';
import type {
  VisitorProduct,
  VisitorVisit,
} from '../api';
import {
  visitorListCustomers,
  visitorListProducts,
  visitorListMyVisits,
  visitorCreateCustomer,
  visitorCreateVisit,
} from '../api';
import type { Customer } from '@/types/api';

// ════════════════════════════════════════════════════════════════
// Read with cache
// ════════════════════════════════════════════════════════════════

/**
 * getCustomersOffline — اول cache، سپس background refresh
 *
 * onUpdate: callback که با data جدید فراخوانی می‌شود وقتی sync تمام شد
 *
 * Returns: cached data (sync) برای immediate UI
 */
export async function getCustomersOffline(opts: {
  query?: string;
  onUpdate?: (customers: Customer[]) => void;
} = {}): Promise<Customer[]> {
  const db = getDB();

  // 1. cache fast read
  let cached = await db.customers.toArray();
  if (opts.query) {
    const q = opts.query.toLowerCase();
    cached = cached.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.phone.includes(q),
    );
  }

  // 2. background refresh
  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void (async () => {
      try {
        const fresh = await visitorListCustomers({ q: opts.query, limit: 200 });
        // replace cache
        await db.transaction('rw', db.customers, async () => {
          await db.customers.clear();
          await db.customers.bulkPut(
            fresh.map((c) => ({ ...c, _cached_at: Date.now() })),
          );
        });
        await setMeta('customers_last_sync', Date.now());
        opts.onUpdate?.(fresh);
      } catch {
        // offline یا error — cache نمایش می‌دهیم
      }
    })();
  }

  return cached;
}

export async function getProductsOffline(opts: {
  query?: string;
  onUpdate?: (products: VisitorProduct[]) => void;
} = {}): Promise<VisitorProduct[]> {
  const db = getDB();

  let cached = await db.products.toArray();
  if (opts.query) {
    const q = opts.query.toLowerCase();
    cached = cached.filter(
      (p) => p.name.toLowerCase().includes(q) || p.code.toLowerCase().includes(q),
    );
  }

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void (async () => {
      try {
        const fresh = await visitorListProducts({ q: opts.query, limit: 300 });
        await db.transaction('rw', db.products, async () => {
          await db.products.clear();
          await db.products.bulkPut(
            fresh.map((p) => ({ ...p, _cached_at: Date.now() })),
          );
        });
        await setMeta('products_last_sync', Date.now());
        opts.onUpdate?.(fresh);
      } catch {
        // ignore
      }
    })();
  }

  return cached;
}

export async function getVisitsOffline(opts: {
  fromDate?: string;
  toDate?: string;
  onUpdate?: (visits: VisitorVisit[]) => void;
} = {}): Promise<VisitorVisit[]> {
  const db = getDB();

  let cached = await db.visits.toArray();
  if (opts.fromDate) {
    cached = cached.filter((v) => v.visit_date >= opts.fromDate!);
  }
  if (opts.toDate) {
    cached = cached.filter((v) => v.visit_date <= opts.toDate!);
  }
  // sort desc
  cached.sort((a, b) => b.visit_date.localeCompare(a.visit_date));

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    void (async () => {
      try {
        const fresh = await visitorListMyVisits({
          from: opts.fromDate,
          to: opts.toDate,
          limit: 200,
        });
        await db.transaction('rw', db.visits, async () => {
          await db.visits.clear();
          await db.visits.bulkPut(
            fresh.map((v) => ({ ...v, _cached_at: Date.now() })),
          );
        });
        await setMeta('visits_last_sync', Date.now());
        opts.onUpdate?.(fresh);
      } catch {
        // ignore
      }
    })();
  }

  return cached;
}

// ════════════════════════════════════════════════════════════════
// Write with outbox
// ════════════════════════════════════════════════════════════════

async function enqueue(op_type: OutboxOpType, payload: unknown): Promise<string> {
  const db = getDB();
  const client_id = generateClientId();
  await db.outbox.add({
    op_type,
    payload,
    client_id,
    attempts: 0,
    last_error: null,
    created_at: Date.now(),
    last_attempt_at: null,
  });
  return client_id;
}

/**
 * createCustomerOffline — offline-safe customer create
 *
 * اگر آنلاین: مستقیم به server می‌فرستد و در cache می‌گذارد
 * اگر آفلاین: در outbox queue می‌کند، یک placeholder در cache می‌گذارد
 *
 * Returns: یک Customer object (یا واقعی یا local placeholder)
 */
export async function createCustomerOffline(
  input: VisitorCreateCustomerInput,
): Promise<Customer> {
  const db = getDB();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const created = await visitorCreateCustomer(input);
      await db.customers.put({ ...created, _cached_at: Date.now() });
      return created;
    } catch {
      // اگر network fail شد، به offline path برو
    }
  }

  // offline: outbox + placeholder
  const client_id = await enqueue('create_customer', input);
  const placeholder: CachedCustomer = {
    id: `local:${client_id}`,
    code: input.code ?? '',
    name: input.name,
    customer_type: 'person',
    phone: input.phone ?? '',
    email: input.email ?? '',
    address: input.address ?? '',
    postal_code: input.postal_code ?? '',
    city: '',
    national_id: input.national_id ?? '',
    tax_id: '',
    economic_code: input.economic_id ?? '',
    credit_limit: '0',
    payment_terms_days: 0,
    receivable_account_id: null,
    floating_sub_id: null,
    is_active: true,
    notes: input.notes ?? '',
    latitude: null,
    longitude: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    _cached_at: Date.now(),
  };
  await db.customers.put(placeholder);
  return placeholder;
}

/**
 * createVisitOffline — offline-safe visit create
 */
export async function createVisitOffline(
  input: VisitorCreateVisitInput,
  customerName: string,
): Promise<VisitorVisit> {
  const db = getDB();

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const created = await visitorCreateVisit(input);
      await db.visits.put({ ...created, _cached_at: Date.now() });
      return created;
    } catch {
      // fall through
    }
  }

  const client_id = await enqueue('create_visit', input);
  const placeholder: CachedVisit = {
    id: `local:${client_id}`,
    customer_id: input.customer_id,
    customer_name: customerName,
    visit_date: input.visit_date ?? new Date().toISOString().slice(0, 10),
    visit_time: input.visit_time ?? null,
    duration_minutes: input.duration_minutes ?? null,
    outcome: input.outcome,
    related_sales_doc_id: input.related_sales_doc_id ?? null,
    notes: input.notes ?? '',
    location_address: input.location_address ?? '',
    latitude: input.latitude ?? null,
    longitude: input.longitude ?? null,
    accuracy_meters: input.accuracy_meters ?? null,
    location_recorded_at: input.latitude && input.longitude ? new Date().toISOString() : null,
    created_at: new Date().toISOString(),
    _cached_at: Date.now(),
  };
  await db.visits.put(placeholder);
  return placeholder;
}

// ════════════════════════════════════════════════════════════════
// Sync (outbox flush)
// ════════════════════════════════════════════════════════════════

export type SyncResult = {
  attempted: number;
  succeeded: number;
  failed: number;
  errors: Array<{ client_id: string; op: OutboxOpType; error: string }>;
};

/**
 * syncOutbox — همه‌ی pending mutations را به‌ترتیب می‌فرستد
 *
 * نکته: ترتیب مهم است (مثلاً visit بعد از customer)
 * در نسخه‌ی فعلی به ترتیب id (FIFO) می‌فرستیم
 */
export async function syncOutbox(): Promise<SyncResult> {
  const db = getDB();
  const result: SyncResult = {
    attempted: 0,
    succeeded: 0,
    failed: 0,
    errors: [],
  };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return result;
  }

  const items = await db.outbox.orderBy('created_at').toArray();
  result.attempted = items.length;

  for (const item of items) {
    try {
      switch (item.op_type) {
        case 'create_customer': {
          const created = await visitorCreateCustomer(item.payload as VisitorCreateCustomerInput);
          // replace placeholder در cache
          await db.transaction('rw', db.customers, async () => {
            await db.customers.delete(`local:${item.client_id}`);
            await db.customers.put({
              ...created,
              _cached_at: Date.now(),
            } as CachedCustomer);
          });
          break;
        }
        case 'create_visit': {
          const created = await visitorCreateVisit(item.payload as VisitorCreateVisitInput);
          await db.transaction('rw', db.visits, async () => {
            await db.visits.delete(`local:${item.client_id}`);
            await db.visits.put({
              ...created,
              _cached_at: Date.now(),
            } as CachedVisit);
          });
          break;
        }
        case 'create_document': {
          // not implemented yet
          throw new Error('create_document sync not implemented');
        }
        default:
          throw new Error(`unknown op_type: ${item.op_type}`);
      }
      // success — remove from outbox
      await db.outbox.delete(item.id!);
      result.succeeded++;
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'sync failed';
      // update outbox row
      await db.outbox.update(item.id!, {
        attempts: item.attempts + 1,
        last_error: msg,
        last_attempt_at: Date.now(),
      });
      result.failed++;
      result.errors.push({ client_id: item.client_id, op: item.op_type, error: msg });

      // اگر بیش از 5 بار شکست خورد، آن را نگه می‌داریم اما در sync بعدی هم تلاش می‌کنیم
      // (در نسخه polished، می‌توان "permanent failure" flag گذاشت)
    }
  }

  await setMeta('last_sync_at', Date.now());
  return result;
}

/**
 * getPendingCount — تعداد آیتم‌های در انتظار sync
 */
export async function getPendingCount(): Promise<number> {
  const db = getDB();
  return db.outbox.count();
}

/**
 * clearAllCache — پاک‌کردن همه cache و outbox (برای logout)
 */
export async function clearAllCache(): Promise<void> {
  const db = getDB();
  await db.transaction(
    'rw',
    [db.customers, db.products, db.visits, db.outbox, db.meta],
    async () => {
      await db.customers.clear();
      await db.products.clear();
      await db.visits.clear();
      await db.outbox.clear();
      await db.meta.clear();
    },
  );
}
