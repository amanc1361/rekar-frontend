'use client';

import { useEffect, useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, ChevronRight, Layers, FolderTree, FileText,
  Check, Plus, Users, Sparkles,
} from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import {
  createAccountDirectAction,
  nextAccountCodeAction,
} from '@/features/accounting/actions';
import { cn, toFa } from '@/lib/utils';
import type { AccountTreeNode, AccountType } from '@/types/api';

type Props = {
  tenantId: string;
  tree: AccountTreeNode[];
};

/**
 * CreateAccountWizard — ویزارد ساخت حساب معین مطابق ساختار استاندارد ایران
 *
 * سلسله‌مراتب: گروه (۲ رقم) ← کل (۳ رقم) ← معین (۴ رقم) ← تفصیلی (شناور)
 *
 * مراحل:
 *  ۱. انتخاب گروه حساب (کارت‌های دسته‌بندی‌شده زیر طبقه‌های اصلی)
 *  ۲. انتخاب حساب کل زیر آن گروه — یا ساخت کل جدید
 *  ۳. مشخصات معین: نام، کد خودکار، تفصیلی‌های الزامی
 *
 * نوع و ماهیت حساب از والد به ارث می‌رسد — کاربر درگیر آن نمی‌شود.
 */

// تفصیلی‌های سیستمی قابل الزام روی معین
const DIMENSION_OPTIONS: { code: string; label: string; hint: string }[] = [
  { code: 'customer',     label: 'مشتری',       hint: 'مثل بدهکاران تجاری' },
  { code: 'supplier',     label: 'تأمین‌کننده',  hint: 'مثل بستانکاران تجاری' },
  { code: 'employee',     label: 'پرسنل',       hint: 'مثل وام کارکنان' },
  { code: 'bank_account', label: 'حساب بانکی',  hint: 'مثل بانک‌ها' },
  { code: 'cost_center',  label: 'مرکز هزینه',  hint: 'هزینه‌های تفکیکی' },
  { code: 'project',      label: 'پروژه',       hint: 'قراردادها و پروژه‌ها' },
  { code: 'shareholder',  label: 'سهامدار',     hint: 'جاری شرکا' },
];

export function CreateAccountWizard({ tenantId, tree }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [group, setGroup] = useState<AccountTreeNode | null>(null);
  const [kol, setKol] = useState<AccountTreeNode | null>(null);

  // حالت «کل جدید»
  const [newKolMode, setNewKolMode] = useState(false);
  const [newKolName, setNewKolName] = useState('');
  const [newKolCode, setNewKolCode] = useState('');

  // مرحله ۳ — معین
  const [moeinName, setMoeinName] = useState('');
  const [moeinCode, setMoeinCode] = useState('');
  const [moeinDesc, setMoeinDesc] = useState('');
  const [dims, setDims] = useState<string[]>([]);
  const [codeLoading, setCodeLoading] = useState(false);

  // طبقه‌های اصلی (level 0) و گروه‌های زیرشان (level 1)
  const classes = useMemo(
    () => tree.filter(n => n.level === 0),
    [tree],
  );

  // وقتی کل انتخاب/ساخته شد، کد معین بعدی را بگیر
  useEffect(() => {
    if (step !== 3) return;
    if (kol) {
      setCodeLoading(true);
      nextAccountCodeAction(tenantId, kol.id).then(r => {
        if (r.status === 'success') setMoeinCode(r.data);
        setCodeLoading(false);
      });
    } else if (newKolMode && newKolCode) {
      // کل هنوز ساخته نشده — کد معین = کد کل + 1
      setMoeinCode(newKolCode + '1');
    }
  }, [step, kol, newKolMode, newKolCode, tenantId]);

  // پیشنهاد کد کل جدید: بزرگ‌ترین کد ۳رقمی زیر گروه + 1
  const suggestNewKolCode = (g: AccountTreeNode): string => {
    const childCodes = g.children
      .map(c => parseInt(c.code, 10))
      .filter(n => !Number.isNaN(n));
    if (childCodes.length === 0) return g.code + '1';
    return String(Math.max(...childCodes) + 1);
  };

  const selectGroup = (g: AccountTreeNode) => {
    setGroup(g);
    setKol(null);
    setNewKolMode(false);
    setStep(2);
  };

  const selectKol = (k: AccountTreeNode) => {
    setKol(k);
    setNewKolMode(false);
    setStep(3);
  };

  const startNewKol = () => {
    if (!group) return;
    setKol(null);
    setNewKolMode(true);
    setNewKolCode(suggestNewKolCode(group));
    setStep(3);
  };

  const toggleDim = (code: string) => {
    setDims(d => (d.includes(code) ? d.filter(x => x !== code) : [...d, code]));
  };

  const submit = () => {
    if (!group) return;
    setError(null);
    startTransition(async () => {
      let parentId = kol?.id ?? null;

      // اگر «کل جدید» — اول کل را بساز
      if (newKolMode) {
        if (!newKolName.trim()) {
          setError('نام حساب کل را وارد کنید');
          return;
        }
        const kolRes = await createAccountDirectAction(tenantId, {
          parent_id: group.id,
          code: newKolCode,
          name: newKolName.trim(),
          account_type: group.account_type,
          nature: group.nature,
          is_postable: false,
        });
        if (kolRes.status === 'error') {
          setError('ساخت حساب کل: ' + kolRes.message);
          return;
        }
        parentId = kolRes.data.id;
      }

      if (!moeinName.trim()) {
        setError('نام حساب معین را وارد کنید');
        return;
      }

      const res = await createAccountDirectAction(tenantId, {
        parent_id: parentId,
        code: moeinCode,
        name: moeinName.trim(),
        description: moeinDesc,
        account_type: group.account_type,
        nature: group.nature,
        is_postable: true, // معین همیشه قابل ثبت سند است
        required_dimensions: dims,
      });
      if (res.status === 'error') {
        setError('ساخت حساب معین: ' + res.message);
        return;
      }
      router.push(`/tenants/${tenantId}/accounting/coa`);
      router.refresh();
    });
  };

  return (
    <div className="max-w-3xl">
      {/* نوار مراحل */}
      <StepBar
        step={step}
        groupName={group ? `${group.code} ${group.name}` : undefined}
        kolName={
          kol ? `${kol.code} ${kol.name}`
            : newKolMode ? `${newKolCode} ${newKolName || 'کل جدید'}` : undefined
        }
      />

      {error && <Alert variant="danger" className="mb-4">{error}</Alert>}

      {/* ─── مرحله ۱: انتخاب گروه ─── */}
      {step === 1 && (
        <div className="space-y-6">
          <p className="text-sm text-[var(--text-secondary)]">
            ابتدا مشخص کنید حساب جدید در کدام گروه قرار می‌گیرد. نوع و ماهیت
            حساب به‌صورت خودکار از گروه به ارث می‌رسد.
          </p>
          {classes.map(cls => (
            <div key={cls.id}>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold px-2 py-0.5 rounded bg-[var(--bg-tertiary)] text-[var(--text-secondary)] font-mono">
                  {toFa(cls.code)}
                </span>
                <h2 className="font-bold text-[var(--text-primary)]">{cls.name}</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(cls.children.length > 0 ? cls.children : [cls]).map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => selectGroup(g)}
                    className={cn(
                      'flex items-center justify-between text-right px-4 py-3 rounded-lg border transition-colors',
                      'border-[var(--border-primary)] bg-[var(--bg-elevated)]',
                      'hover:border-[var(--color-brand-500)] hover:bg-[var(--bg-secondary)]',
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Layers size={15} className="text-[var(--text-tertiary)] shrink-0" />
                      <span>
                        <span className="block text-sm font-medium text-[var(--text-primary)]">
                          {g.name}
                        </span>
                        <span className="block text-[11px] text-[var(--text-tertiary)] mt-0.5">
                          {toFa(g.children.length)} حساب کل · کد {toFa(g.code)}
                        </span>
                      </span>
                    </span>
                    <ChevronLeft size={15} className="text-[var(--text-tertiary)]" />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ─── مرحله ۲: انتخاب کل ─── */}
      {step === 2 && group && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">
            حساب کل را در گروه «{group.name}» انتخاب کنید — معین جدید زیر آن
            ساخته می‌شود.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {group.children.map(k => (
              <button
                key={k.id}
                type="button"
                onClick={() => selectKol(k)}
                className={cn(
                  'flex items-center justify-between text-right px-4 py-3 rounded-lg border transition-colors',
                  'border-[var(--border-primary)] bg-[var(--bg-elevated)]',
                  'hover:border-[var(--color-brand-500)] hover:bg-[var(--bg-secondary)]',
                )}
              >
                <span className="flex items-center gap-2.5">
                  <FolderTree size={15} className="text-[var(--text-tertiary)] shrink-0" />
                  <span>
                    <span className="block text-sm font-medium text-[var(--text-primary)]">
                      <span className="font-mono text-[var(--text-tertiary)] ms-1">{toFa(k.code)}</span>
                      {' '}{k.name}
                    </span>
                    <span className="block text-[11px] text-[var(--text-tertiary)] mt-0.5">
                      {toFa(k.children.length)} معین موجود
                    </span>
                  </span>
                </span>
                <ChevronLeft size={15} className="text-[var(--text-tertiary)]" />
              </button>
            ))}

            {/* کل جدید */}
            <button
              type="button"
              onClick={startNewKol}
              className={cn(
                'flex items-center gap-2.5 text-right px-4 py-3 rounded-lg border border-dashed transition-colors',
                'border-[var(--border-primary)] text-[var(--text-secondary)]',
                'hover:border-[var(--color-brand-500)] hover:text-[var(--color-brand-600)]',
              )}
            >
              <Plus size={15} />
              <span className="text-sm font-medium">حساب کل جدید در این گروه</span>
            </button>
          </div>

          <Button variant="ghost" onClick={() => setStep(1)}>
            <ChevronRight size={14} className="ms-1" />
            بازگشت به گروه‌ها
          </Button>
        </div>
      )}

      {/* ─── مرحله ۳: مشخصات معین ─── */}
      {step === 3 && group && (
        <div className="space-y-5">
          {newKolMode && (
            <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-4">
              <div className="flex items-center gap-2">
                <FolderTree size={15} className="text-[var(--text-tertiary)]" />
                <h3 className="text-sm font-bold text-[var(--text-primary)]">حساب کل جدید</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <FormField label="کد کل" htmlFor="kol_code" hint="پیشنهاد خودکار">
                  <Input
                    id="kol_code" dir="ltr" value={newKolCode}
                    onChange={e => setNewKolCode(e.target.value)}
                  />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="نام حساب کل" required htmlFor="kol_name">
                    <Input
                      id="kol_name" placeholder="مثال: سپرده‌های بانکی"
                      value={newKolName} onChange={e => setNewKolName(e.target.value)}
                    />
                  </FormField>
                </div>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 space-y-4">
            <div className="flex items-center gap-2">
              <FileText size={15} className="text-[var(--text-tertiary)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">حساب معین</h3>
              <span className="text-[11px] text-[var(--text-tertiary)]">
                (سند مستقیماً روی معین ثبت می‌شود)
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormField
                label="کد معین" htmlFor="moein_code"
                hint={codeLoading ? 'در حال محاسبه...' : 'خودکار — قابل ویرایش'}
              >
                <Input
                  id="moein_code" dir="ltr" value={moeinCode}
                  onChange={e => setMoeinCode(e.target.value)}
                />
              </FormField>
              <div className="md:col-span-2">
                <FormField label="نام حساب معین" required htmlFor="moein_name">
                  <Input
                    id="moein_name" placeholder="مثال: سپرده کوتاه‌مدت بانک ملت"
                    value={moeinName} onChange={e => setMoeinName(e.target.value)}
                  />
                </FormField>
              </div>
            </div>

            <FormField label="توضیحات" htmlFor="moein_desc" hint="اختیاری">
              <Input
                id="moein_desc" value={moeinDesc}
                onChange={e => setMoeinDesc(e.target.value)}
              />
            </FormField>
          </div>

          {/* تفصیلی‌های الزامی */}
          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4">
            <div className="flex items-center gap-2 mb-1">
              <Users size={15} className="text-[var(--text-tertiary)]" />
              <h3 className="text-sm font-bold text-[var(--text-primary)]">تفصیلی الزامی</h3>
            </div>
            <p className="text-xs text-[var(--text-tertiary)] mb-3">
              اگر انتخاب شود، هنگام ثبت سند روی این معین، انتخاب تفصیلی
              (مثلاً مشتری) اجباری می‌شود — برای گزارش گردش به تفکیک.
            </p>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {DIMENSION_OPTIONS.map(d => (
                <button
                  key={d.code}
                  type="button"
                  onClick={() => toggleDim(d.code)}
                  className={cn(
                    'flex items-center gap-2 px-3 py-2.5 rounded-md border text-right transition-colors',
                    dims.includes(d.code)
                      ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-500)]/10'
                      : 'border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]',
                  )}
                >
                  <span className={cn(
                    'w-4 h-4 rounded flex items-center justify-center border shrink-0',
                    dims.includes(d.code)
                      ? 'bg-[var(--color-brand-500)] border-[var(--color-brand-500)] text-white'
                      : 'border-[var(--border-primary)]',
                  )}>
                    {dims.includes(d.code) && <Check size={11} />}
                  </span>
                  <span>
                    <span className="block text-xs font-medium text-[var(--text-primary)]">{d.label}</span>
                    <span className="block text-[10px] text-[var(--text-tertiary)]">{d.hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)] mt-3 flex items-center gap-1">
              <Sparkles size={11} />
              خود تفصیلی‌ها (لیست مشتریان، پروژه‌ها و...) در بخش
              {' '}
              <Link
                href={`/tenants/${tenantId}/accounting/floating-subs`}
                className="text-[var(--color-brand-600)] hover:underline"
              >
                حساب‌های تفصیلی
              </Link>
              {' '}
              مدیریت می‌شوند — مشتری و تأمین‌کننده به‌صورت خودکار ساخته می‌شوند.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" onClick={() => { setStep(2); setNewKolMode(false); }} disabled={pending}>
              <ChevronRight size={14} className="ms-1" />
              بازگشت
            </Button>
            <Button variant="primary" onClick={submit} loading={pending}>
              ساخت حساب معین
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── نوار مراحل ───────────────────────────────────────────────────

function StepBar({
  step, groupName, kolName,
}: { step: 1 | 2 | 3; groupName?: string; kolName?: string }) {
  const items = [
    { n: 1, label: 'گروه حساب', value: groupName },
    { n: 2, label: 'حساب کل', value: kolName },
    { n: 3, label: 'حساب معین', value: undefined },
  ];
  return (
    <div className="flex items-center gap-2 mb-6 flex-wrap">
      {items.map((it, i) => (
        <div key={it.n} className="flex items-center gap-2">
          {i > 0 && <ChevronLeft size={13} className="text-[var(--text-tertiary)]" />}
          <div className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs',
            step === it.n
              ? 'bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)] font-bold'
              : step > it.n
                ? 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
                : 'text-[var(--text-tertiary)]',
          )}>
            <span className={cn(
              'w-4 h-4 rounded-full flex items-center justify-center text-[10px]',
              step > it.n ? 'bg-[var(--color-brand-500)] text-white' : 'border border-current',
            )}>
              {step > it.n ? <Check size={10} /> : toFa(it.n)}
            </span>
            {it.label}
            {it.value && step > it.n && (
              <span className="font-normal text-[var(--text-tertiary)] max-w-[140px] truncate">
                — {it.value}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
