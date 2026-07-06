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
import type { AccountTreeNode } from '@/types/api';

type Props = {
  tenantId: string;
  tree: AccountTreeNode[];
};

/**
 * CreateAccountWizard — ویزارد ساخت حساب مطابق ساختار استاندارد ایران
 *
 * سلسله‌مراتب: گروه (۱ رقم) ← کل (۲ رقم) ← معین (۳ رقم، قابل ثبت) ← تفصیلیِ شناور
 *
 * کاربر در ابتدا نوع سرفصلی که می‌سازد را انتخاب می‌کند:
 *
 *  • حساب کل — زیرمجموعهٔ یک گروه (غیرقابل ثبت سند). مراحل:
 *      ۱. انتخاب گروه   →   ۲. مشخصات کل (نام + کد) → ثبت
 *
 *  • حساب معین — قابل ثبت سند، زیر یک کل. مراحل:
 *      ۱. انتخاب گروه   →   ۲. انتخاب/ساخت کل   →   ۳. مشخصات معین + تفصیلی الزامی
 *
 * نوع و ماهیت حساب از گروهِ والد به ارث می‌رسد — کاربر درگیر آن نمی‌شود.
 */

type Kind = 'kol' | 'moein';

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

  const [kind, setKind] = useState<Kind>('moein');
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

  // گروه‌های اصلیِ حساب (level 0: دارایی، بدهی، حقوق مالکانه، درآمد، هزینه، ...)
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

  // پیشنهاد کد کل جدید: بزرگ‌ترین کد فرزندِ گروه + 1
  const suggestNewKolCode = (g: AccountTreeNode): string => {
    const childCodes = g.children
      .map(c => parseInt(c.code, 10))
      .filter(n => !Number.isNaN(n));
    if (childCodes.length === 0) return g.code + '1';
    return String(Math.max(...childCodes) + 1);
  };

  const selectKind = (k: Kind) => {
    if (k === kind) return;
    setKind(k);
    // ریست کامل انتخاب‌ها با تغییر نوع سرفصل
    setStep(1);
    setGroup(null);
    setKol(null);
    setNewKolMode(false);
    setNewKolName('');
    setNewKolCode('');
    setError(null);
  };

  const selectGroup = (g: AccountTreeNode) => {
    setGroup(g);
    setKol(null);
    setNewKolMode(false);
    if (kind === 'kol') {
      // مسیر کل: مستقیم به مشخصات کل
      setNewKolName('');
      setNewKolCode(suggestNewKolCode(g));
    }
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

  // ── ثبت حساب کل (مستقل) ──
  const submitKol = () => {
    if (!group) return;
    setError(null);
    if (!newKolName.trim()) {
      setError('نام حساب کل را وارد کنید');
      return;
    }
    if (!newKolCode.trim()) {
      setError('کد حساب کل را وارد کنید');
      return;
    }
    startTransition(async () => {
      const res = await createAccountDirectAction(tenantId, {
        parent_id: group.id,
        code: newKolCode.trim(),
        name: newKolName.trim(),
        account_type: group.account_type,
        nature: group.nature,
        is_postable: false, // کل، والدِ معین است و مستقیماً سند نمی‌پذیرد
      });
      if (res.status === 'error') {
        setError('ساخت حساب کل: ' + res.message);
        return;
      }
      router.push(`/tenants/${tenantId}/accounting/coa`);
      router.refresh();
    });
  };

  // ── ثبت حساب معین (در صورت لزوم، ابتدا کلِ جدید) ──
  const submitMoein = () => {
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

  const kolStepValue = kol
    ? `${kol.code} ${kol.name}`
    : newKolMode || kind === 'kol'
      ? `${newKolCode} ${newKolName || 'کل جدید'}`
      : undefined;

  return (
    <div className="max-w-3xl">
      {/* نوار مراحل */}
      <StepBar
        kind={kind}
        step={step}
        groupName={group ? `${group.code} ${group.name}` : undefined}
        kolName={kolStepValue}
      />

      {error && <Alert variant="danger" className="mb-4">{error}</Alert>}

      {/* ─── مرحله ۱: نوع سرفصل + انتخاب گروه ─── */}
      {step === 1 && (
        <div className="space-y-6">
          {/* انتخاب نوع سرفصل */}
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)] mb-2">
              چه نوع سرفصلی می‌سازید؟
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <KindOption
                active={kind === 'kol'}
                onClick={() => selectKind('kol')}
                icon={<FolderTree size={16} />}
                title="حساب کل"
                desc="زیرمجموعهٔ یک گروه — سرشاخهٔ معین‌ها (بدون ثبت مستقیم سند)"
              />
              <KindOption
                active={kind === 'moein'}
                onClick={() => selectKind('moein')}
                icon={<FileText size={16} />}
                title="حساب معین"
                desc="قابل ثبت سند — زیر یک حساب کل"
              />
            </div>
          </div>

          {/* انتخاب گروه */}
          <div className="space-y-3">
            <p className="text-sm text-[var(--text-secondary)]">
              {kind === 'kol'
                ? 'حساب کل جدید در کدام گروه قرار می‌گیرد؟ نوع و ماهیت از گروه به ارث می‌رسد.'
                : 'ابتدا مشخص کنید حساب جدید در کدام گروه قرار می‌گیرد. نوع و ماهیت حساب به‌صورت خودکار از گروه به ارث می‌رسد.'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {classes.map(cls => (
                <button
                  key={cls.id}
                  type="button"
                  onClick={() => selectGroup(cls)}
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
                        {cls.name}
                      </span>
                      <span className="block text-[11px] text-[var(--text-tertiary)] mt-0.5">
                        {toFa(cls.children.length)} حساب کل · کد {toFa(cls.code)}
                      </span>
                    </span>
                  </span>
                  <ChevronLeft size={15} className="text-[var(--text-tertiary)]" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── مسیر کل: مرحله ۲ = مشخصات کل ─── */}
      {step === 2 && kind === 'kol' && group && (
        <div className="space-y-5">
          <p className="text-sm text-[var(--text-secondary)]">
            حساب کل جدید در گروه «{group.name}» ساخته می‌شود. زیر آن می‌توانید
            بعداً حساب‌های معین تعریف کنید.
          </p>

          <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] p-4 space-y-4">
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

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" onClick={() => setStep(1)} disabled={pending}>
              <ChevronRight size={14} className="ms-1" />
              بازگشت به گروه‌ها
            </Button>
            <Button variant="primary" onClick={submitKol} loading={pending}>
              ساخت حساب کل
            </Button>
          </div>
        </div>
      )}

      {/* ─── مسیر معین: مرحله ۲ = انتخاب کل ─── */}
      {step === 2 && kind === 'moein' && group && (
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

      {/* ─── مسیر معین: مرحله ۳ = مشخصات معین ─── */}
      {step === 3 && kind === 'moein' && group && (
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <FormField
                label="کد معین" htmlFor="moein_code"
                hint={codeLoading ? 'در حال محاسبه...' : undefined}
              >
                <Input
                  id="moein_code" dir="ltr" value={moeinCode}
                  onChange={e => setMoeinCode(e.target.value)}
                />
              </FormField>
              <div className="md:col-span-2">
                <FormField label="نام حساب معین" required htmlFor="moein_name">
                  <Input
                    id="moein_name"
                    value={moeinName} onChange={e => setMoeinName(e.target.value)}
                  />
                </FormField>
              </div>
            </div>

            <FormField label="توضیحات" htmlFor="moein_desc">
              <Input
                id="moein_desc" value={moeinDesc} placeholder="اختیاری"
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
              سرفصل‌های تفصیلی در بخش
              {' '}
              <Link
                href={`/tenants/${tenantId}/accounting/floating-subs`}
                className="text-[var(--color-brand-600)] hover:underline"
              >
                حساب‌های تفصیلی
              </Link>
              {' '}
              مدیریت می‌شوند.
            </p>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="ghost" onClick={() => { setStep(2); setNewKolMode(false); }} disabled={pending}>
              <ChevronRight size={14} className="ms-1" />
              بازگشت
            </Button>
            <Button variant="primary" onClick={submitMoein} loading={pending}>
              ساخت حساب معین
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── انتخاب نوع سرفصل ─────────────────────────────────────────────

function KindOption({
  active, onClick, icon, title, desc,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'flex items-start gap-2.5 text-right px-4 py-3 rounded-lg border-2 transition-colors',
        active
          ? 'border-[var(--color-brand-500)] bg-[var(--color-brand-500)]/10'
          : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)]',
      )}
    >
      <span className={cn(
        'mt-0.5 shrink-0',
        active ? 'text-[var(--color-brand-600)]' : 'text-[var(--text-tertiary)]',
      )}>
        {icon}
      </span>
      <span>
        <span className="block text-sm font-bold text-[var(--text-primary)]">{title}</span>
        <span className="block text-[11px] text-[var(--text-tertiary)] mt-0.5 leading-5">{desc}</span>
      </span>
    </button>
  );
}

// ─── نوار مراحل ───────────────────────────────────────────────────

function StepBar({
  kind, step, groupName, kolName,
}: { kind: Kind; step: 1 | 2 | 3; groupName?: string; kolName?: string }) {
  const items = kind === 'kol'
    ? [
        { n: 1, label: 'گروه حساب', value: groupName },
        { n: 2, label: 'حساب کل', value: undefined },
      ]
    : [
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
