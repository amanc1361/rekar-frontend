'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles } from 'lucide-react';
import { Alert, Button, FormField, Input, Select } from '@/components/ui';
import {
  createAccountDirectAction,
  nextAccountCodeAction,
  searchAccountsAction,
} from '@/features/accounting/actions';
import { toFa } from '@/lib/utils';
import type { AccountType, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  open: boolean;
  /** متنی که کاربر تایپ کرده بود و نتیجه نداشت — نام پیشنهادی */
  initialName?: string;
  onClose: () => void;
  onCreated: (account: LedgerAccount) => void;
};

const TYPES: { value: AccountType; label: string }[] = [
  { value: 'asset', label: 'دارایی' },
  { value: 'liability', label: 'بدهی' },
  { value: 'equity', label: 'سرمایه' },
  { value: 'revenue', label: 'درآمد' },
  { value: 'expense', label: 'هزینه' },
];

/**
 * QuickAccountDialog — ساخت حساب بدون ترک فرم سند.
 *
 * حسابدار وسط زدن سند می‌بیند حسابی که لازم دارد تعریف نشده. به‌جای رها کردن
 * فرم (و از دست دادن ردیف‌های زده‌شده)، همین‌جا حساب را زیر یک معین موجود
 * می‌سازد و مستقیم به همان ردیف برمی‌گردد.
 *
 * کد به‌صورت خودکار از سرور پیشنهاد می‌شود (اولین کد خالی زیر والد)، ولی
 * قابل ویرایش است چون بعضی شرکت‌ها کدگذاری خاص خودشان را دارند.
 */
export function QuickAccountDialog({ tenantId, open, initialName = '', onClose, onCreated }: Props) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [parent, setParent] = useState<LedgerAccount | null>(null);
  const [parentQuery, setParentQuery] = useState('');
  const [parents, setParents] = useState<LedgerAccount[]>([]);
  const [accountType, setAccountType] = useState<AccountType>('asset');
  const [saving, setSaving] = useState(false);
  const [loadingCode, setLoadingCode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  // بازنشانی هنگام باز شدن
  useEffect(() => {
    if (!open) return;
    setName(initialName);
    setCode('');
    setParent(null);
    setParentQuery('');
    setParents([]);
    setError(null);
    setTimeout(() => nameRef.current?.focus(), 60);
  }, [open, initialName]);

  // جستجوی والد — فقط حساب‌های غیرقابل‌ثبت (گروه/کل/معین) می‌توانند والد باشند
  useEffect(() => {
    if (!open) return;
    const q = parentQuery.trim();
    if (q.length < 2) { setParents([]); return; }
    const t = setTimeout(async () => {
      const r = await searchAccountsAction(tenantId, q, false);
      if (r.status === 'success') {
        setParents(r.data.filter((a) => !a.is_postable));
      }
    }, 250);
    return () => clearTimeout(t);
  }, [parentQuery, open, tenantId]);

  // با انتخاب والد، کد بعدی و نوع حساب از والد گرفته می‌شود
  const pickParent = async (p: LedgerAccount) => {
    setParent(p);
    setParents([]);
    setParentQuery('');
    if (p.account_type) setAccountType(p.account_type as AccountType);
    setLoadingCode(true);
    try {
      const r = await nextAccountCodeAction(tenantId, p.id);
      if (r.status === 'success') setCode(r.data);
    } finally {
      setLoadingCode(false);
    }
  };

  const submit = async () => {
    const n = name.trim();
    if (!n) { setError('نام حساب را وارد کنید'); nameRef.current?.focus(); return; }
    if (!parent) { setError('حساب معین (والد) را انتخاب کنید'); return; }
    if (!code.trim()) { setError('کد حساب را وارد کنید'); return; }

    setSaving(true);
    setError(null);
    try {
      const r = await createAccountDirectAction(tenantId, {
        parent_id: parent.id,
        code: code.trim(),
        name: n,
        account_type: accountType,
        is_postable: true,
        // تفصیل‌های الزامی از والد به ارث می‌رسند
        required_dimensions: parent.required_dimensions ?? [],
      });
      if (r.status === 'success') {
        onCreated(r.data);
        onClose();
      } else {
        setError(r.message);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="ساخت حساب جدید">
      <div className="space-y-4">
        <p className="text-sm text-[var(--text-secondary)]">
          حساب زیر یک معین موجود ساخته می‌شود و مستقیم در همین ردیف سند قرار می‌گیرد.
        </p>

        <FormField label="نام حساب" required htmlFor="qa_name">
          <Input
            id="qa_name"
            ref={nameRef}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً فروشگاه احمدی"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                document.getElementById('qa_parent')?.focus();
              }
            }}
          />
        </FormField>

        <FormField label="زیرمجموعه‌ی کدام معین؟" required htmlFor="qa_parent">
          {parent ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-3 py-2">
              <span className="min-w-0 truncate text-sm">
                <span className="font-mono text-xs text-[var(--text-tertiary)]">{toFa(parent.code)}</span>
                <span className="mx-1.5">—</span>
                {parent.name}
              </span>
              <button
                type="button"
                onClick={() => { setParent(null); setCode(''); }}
                className="shrink-0 text-xs text-[var(--text-tertiary)] underline underline-offset-2"
              >
                تغییر
              </button>
            </div>
          ) : (
            <>
              <Input
                id="qa_parent"
                value={parentQuery}
                onChange={(e) => setParentQuery(e.target.value)}
                placeholder="جستجوی معین با کد یا نام…"
                autoComplete="off"
              />
              {parents.length > 0 && (
                <div className="mt-1 max-h-44 overflow-y-auto rounded-lg border border-[var(--border-primary)]">
                  {parents.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => pickParent(p)}
                      className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm hover:bg-[var(--bg-secondary)]"
                    >
                      <span className="font-mono text-xs text-[var(--text-tertiary)]">{toFa(p.code)}</span>
                      <span className="truncate">{p.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField label="کد حساب" required htmlFor="qa_code">
            <div className="relative">
              <Input
                id="qa_code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                dir="ltr"
                placeholder={parent ? '—' : 'ابتدا معین را انتخاب کنید'}
                disabled={!parent || loadingCode}
              />
              {loadingCode && (
                <Loader2 size={14} className="absolute top-1/2 -translate-y-1/2 end-3 animate-spin text-[var(--text-tertiary)]" />
              )}
            </div>
            {parent && !loadingCode && (
              <p className="mt-1 flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]">
                <Sparkles size={10} />
                کد خالی بعدی پیشنهاد شد — قابل ویرایش است
              </p>
            )}
          </FormField>

          <FormField label="ماهیت حساب" htmlFor="qa_type">
            <Select
              id="qa_type"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
              disabled={!!parent}
            >
              {TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </Select>
            {parent && (
              <p className="mt-1 text-[11px] text-[var(--text-tertiary)]">از معین والد گرفته شد</p>
            )}
          </FormField>
        </div>

        {(parent?.required_dimensions?.length ?? 0) > 0 && (
          <Alert variant="info">
            تفصیل‌های الزامی معین والد ({(parent?.required_dimensions ?? []).join('، ')}) روی این حساب هم اعمال می‌شوند.
          </Alert>
        )}

        {error && <Alert variant="danger">{error}</Alert>}

        <div className="flex gap-2">
          <Button onClick={submit} loading={saving} className="flex-1">
            ساخت و انتخاب
          </Button>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            انصراف
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** Modal — پوشش ساده‌ی مودال برای دیالوگ‌های داخل فرم */
function Modal({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-primary)] p-5 shadow-xl max-h-[90vh] overflow-y-auto">
        <h2 className="mb-4 text-lg font-semibold text-[var(--text-primary)]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
