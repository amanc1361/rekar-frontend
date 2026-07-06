'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { Mail, Phone, Trash2, Check, Archive, Reply } from 'lucide-react';
import { Badge, Button } from '@/components/ui';
import {
  listAdminContactsAction, updateContactStatusAction, deleteContactAction,
} from '@/features/platform-admin/actions';
import { formatDate, toFa } from '@/lib/utils';
import type { ContactMessage, ContactStatus } from '@/features/platform-admin/types';

const STATUS_MAP: Record<ContactStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  new: { label: 'جدید', variant: 'warning' },
  read: { label: 'خوانده‌شده', variant: 'default' },
  replied: { label: 'پاسخ داده‌شده', variant: 'success' },
  archived: { label: 'بایگانی', variant: 'default' },
};

const FILTERS: { value: string; label: string }[] = [
  { value: '', label: 'همه' },
  { value: 'new', label: 'جدید' },
  { value: 'read', label: 'خوانده‌شده' },
  { value: 'replied', label: 'پاسخ داده‌شده' },
  { value: 'archived', label: 'بایگانی' },
];

export function ContactsList({
  initialItems, initialTotal,
}: { initialItems: ContactMessage[]; initialTotal: number }) {
  const [items, setItems] = useState(initialItems);
  const [total, setTotal] = useState(initialTotal);
  const [status, setStatus] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function reload(s: string) {
    setStatus(s);
    startTransition(async () => {
      const r = await listAdminContactsAction(s, 1);
      if (r.status === 'success') {
        setItems(r.data.data ?? []);
        setTotal(r.data.total);
      }
    });
  }

  function changeStatus(id: string, newStatus: ContactStatus) {
    startTransition(async () => {
      const r = await updateContactStatusAction(id, newStatus);
      if (r.status === 'success') {
        setItems((prev) => prev.map((m) => (m.id === id ? { ...m, status: newStatus } : m)));
      }
    });
  }

  async function remove(id: string) {
    if (!await confirmAction('این پیام حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteContactAction(id);
      if (r.status === 'success') {
        setItems((prev) => prev.filter((m) => m.id !== id));
        setTotal((t) => t - 1);
      }
    });
  }

  function toggle(id: string, currentStatus: ContactStatus) {
    setExpanded((prev) => (prev === id ? null : id));
    // وقتی یک پیام جدید باز می‌شود، خودکار «خوانده‌شده» شود
    if (expanded !== id && currentStatus === 'new') {
      changeStatus(id, 'read');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            onClick={() => reload(f.value)}
            className={`rounded-lg px-3 py-1.5 text-sm transition-colors ${
              status === f.value
                ? 'bg-[var(--brand-primary)] text-white'
                : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] py-12 text-center text-[var(--text-tertiary)]">
            {pending ? 'در حال بارگذاری...' : 'پیامی یافت نشد'}
          </div>
        ) : (
          items.map((m) => {
            const st = STATUS_MAP[m.status];
            const isOpen = expanded === m.id;
            return (
              <div
                key={m.id}
                className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-hidden"
              >
                <button
                  onClick={() => toggle(m.id, m.status)}
                  className="w-full flex items-center justify-between gap-3 p-4 text-right hover:bg-[var(--interactive-hover)] transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[var(--text-primary)]">{m.name}</span>
                      <Badge variant={st.variant} size="sm">{st.label}</Badge>
                    </div>
                    <p className="text-sm text-[var(--text-tertiary)] mt-1 truncate">
                      {m.subject || m.message}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--text-tertiary)] shrink-0">{formatDate(m.created_at)}</span>
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--border-secondary)] p-4 space-y-3 bg-[var(--bg-secondary)]">
                    <div className="flex flex-wrap gap-4 text-sm">
                      {m.email && (
                        <a href={`mailto:${m.email}`} className="flex items-center gap-1.5 text-[var(--brand-primary)] ltr-content">
                          <Mail size={14} /> {m.email}
                        </a>
                      )}
                      {m.phone && (
                        <a href={`tel:${m.phone}`} className="flex items-center gap-1.5 text-[var(--brand-primary)] ltr-content">
                          <Phone size={14} /> {toFa(m.phone)}
                        </a>
                      )}
                    </div>

                    {m.subject && (
                      <div className="text-sm">
                        <span className="text-[var(--text-tertiary)]">موضوع: </span>
                        <span className="text-[var(--text-primary)]">{m.subject}</span>
                      </div>
                    )}

                    <div className="rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-secondary)] p-3 text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-7">
                      {m.message}
                    </div>

                    <div className="flex gap-2 flex-wrap pt-2">
                      <Button size="sm" variant="outline" onClick={() => changeStatus(m.id, 'replied')} iconStart={<Reply size={13} />}>
                        پاسخ داده شد
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => changeStatus(m.id, 'read')} iconStart={<Check size={13} />}>
                        خوانده شد
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => changeStatus(m.id, 'archived')} iconStart={<Archive size={13} />}>
                        بایگانی
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(m.id)} iconStart={<Trash2 size={13} />} className="text-[var(--brand-danger)]">
                        حذف
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <p className="text-xs text-[var(--text-tertiary)]">مجموع: {toFa(total)} پیام</p>
    </div>
  );
}
