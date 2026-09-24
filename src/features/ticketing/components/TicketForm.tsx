'use client';

import { useMemo, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Send, Lock } from 'lucide-react';
import { Alert, FormField, Input, Select, Textarea } from '@/components/ui';
import { FormSection, StickyFormActions } from '@/components/layout';
import { cn } from '@/lib/utils';
import { createTicketAction } from '../actions';
import { RELATED_TYPES, TICKET_PRIORITY_LABELS, TICKET_TYPE_LABELS } from '../helpers';
import type { TicketCategory, TicketDepartment, TicketPriority, TicketScope, TicketType } from '../types';

type Member = { user_id: string; full_name: string };

type Props = {
  tenantId: string;
  categories: TicketCategory[];
  departments: TicketDepartment[];
  members: Member[];
  currentUserId: string;
  /** از URL: ?type=...&scope=...&related_type=...&related_id=...&related_label=... */
  initial?: {
    type?: TicketType;
    scope?: TicketScope;
    relatedType?: string;
    relatedId?: string;
    relatedLabel?: string;
  };
};

const TYPES: TicketType[] = ['support', 'internal_request', 'user_message', 'complaint', 'violation_report'];

/**
 * TicketForm — ثبت تیکت جدید.
 *
 * نوع تیکت شکل فرم را تعیین می‌کند: «پیام به همکار» گیرنده می‌خواهد،
 * شکایت و گزارش تخلف خودکار محرمانه‌اند، و «پشتیبانی سامانه» (scope=platform)
 * به پشتیبانی خودِ ریکار می‌رود نه به کارشناسان شرکت.
 */
export function TicketForm({ tenantId, categories, departments, members, currentUserId, initial }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // پیش‌فرض: پشتیبانی ریکار — اغلب کاربران با «ارسال تیکت» منظورشان پشتیبانی نرم‌افزار است؛
  // قبلاً پیش‌فرض «داخل شرکت» بود و تیکت‌ها به‌اشتباه در شرکت می‌ماندند و به پنل پشتیبانی نمی‌رسید.
  const [scope, setScope] = useState<TicketScope>(initial?.scope ?? 'platform');
  const [type, setType] = useState<TicketType>(initial?.type ?? 'support');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [priority, setPriority] = useState<TicketPriority>('normal');
  const [categoryId, setCategoryId] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [recipientId, setRecipientId] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);
  const [relatedType, setRelatedType] = useState(initial?.relatedType ?? '');
  const [relatedId] = useState(initial?.relatedId ?? '');
  const [relatedLabel, setRelatedLabel] = useState(initial?.relatedLabel ?? '');

  const forcedPrivate = type === 'complaint' || type === 'violation_report';
  const isPlatform = scope === 'platform';
  const colleagues = useMemo(() => members.filter((m) => m.user_id !== currentUserId), [members, currentUserId]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (subject.trim().length < 3) { setError('عنوان باید دست‌کم ۳ حرف باشد'); return; }
    if (body.trim().length < 2) { setError('متن تیکت را بنویسید'); return; }
    if (type === 'user_message' && !recipientId) { setError('گیرنده‌ی پیام را انتخاب کنید'); return; }

    start(async () => {
      const r = await createTicketAction(tenantId, {
        scope,
        ticket_type: isPlatform ? 'support' : type,
        subject: subject.trim(),
        body: body.trim(),
        priority,
        category_id: !isPlatform && categoryId ? categoryId : null,
        department_id: !isPlatform && departmentId ? departmentId : null,
        recipient_id: !isPlatform && type === 'user_message' ? recipientId : null,
        related_type: relatedType,
        related_id: relatedId || null,
        related_label: relatedLabel.trim(),
        is_private: forcedPrivate || isPrivate || type === 'user_message',
      });
      if (r.status === 'success') {
        router.push(`/tenants/${tenantId}/ticketing/tickets/${r.data.id}`);
      } else {
        setError(r.message);
      }
    });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* مخاطب تیکت */}
      <FormSection title="این تیکت برای کیست؟">
        <div className="grid gap-2 sm:grid-cols-2">
          <ScopeCard
            active={isPlatform}
            onClick={() => setScope('platform')}
            title="پشتیبانی ریکار"
            hint="سؤال یا مشکل در نرم‌افزار — به تیم پشتیبانی ریکار ارسال می‌شود"
          />
          <ScopeCard
            active={!isPlatform}
            onClick={() => setScope('internal')}
            title="داخل شرکت"
            hint="فقط برای همکاران، واحدها یا کارشناسان شرکت خودتان — به ریکار ارسال نمی‌شود"
          />
        </div>

        {!isPlatform && (
          <div className="mt-3 grid gap-2 sm:grid-cols-3 lg:grid-cols-5" role="radiogroup" aria-label="نوع تیکت">
            {TYPES.map((tp) => (
              <button
                key={tp}
                type="button"
                role="radio"
                aria-checked={type === tp}
                onClick={() => setType(tp)}
                className={cn(
                  'rounded-lg border p-2.5 text-start transition-colors',
                  type === tp
                    ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
                    : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
                )}
              >
                <span className="block text-sm font-medium text-[var(--text-primary)]">{TICKET_TYPE_LABELS[tp].label}</span>
                <span className="mt-0.5 block text-[11px] leading-4 text-[var(--text-tertiary)]">{TICKET_TYPE_LABELS[tp].hint}</span>
              </button>
            ))}
          </div>
        )}
      </FormSection>

      <FormSection title="متن تیکت">
        <div className="grid gap-3 md:grid-cols-4">
          <FormField label="عنوان" required htmlFor="t_subject" className="md:col-span-3">
            <Input
              id="t_subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              maxLength={200}
              placeholder="خلاصه‌ی موضوع در یک جمله"
              required
            />
          </FormField>
          <FormField label="اولویت" htmlFor="t_prio">
            <Select id="t_prio" value={priority} onChange={(e) => setPriority(e.target.value as TicketPriority)}>
              {(Object.keys(TICKET_PRIORITY_LABELS) as TicketPriority[]).map((p) => (
                <option key={p} value={p}>{TICKET_PRIORITY_LABELS[p].label}</option>
              ))}
            </Select>
          </FormField>
        </div>

        {!isPlatform && type === 'user_message' && (
          <FormField label="گیرنده" required htmlFor="t_recipient">
            <Select id="t_recipient" value={recipientId} onChange={(e) => setRecipientId(e.target.value)}>
              <option value="">— انتخاب همکار —</option>
              {colleagues.map((m) => <option key={m.user_id} value={m.user_id}>{m.full_name}</option>)}
            </Select>
          </FormField>
        )}

        <FormField label="شرح" required htmlFor="t_body" hint="هرچه دقیق‌تر بنویسید، پاسخ سریع‌تر و درست‌تر می‌گیرید.">
          <Textarea id="t_body" value={body} onChange={(e) => setBody(e.target.value)} rows={7} required />
        </FormField>
      </FormSection>

      {!isPlatform && type !== 'user_message' && (
        <FormSection title="دسته‌بندی و ارجاع" description="اگر خالی بماند، تیکت به واحد پیش‌فرضِ دسته می‌رود.">
          <div className="grid gap-3 md:grid-cols-2">
            <FormField label="دسته" htmlFor="t_cat">
              <Select id="t_cat" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">— بدون دسته —</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </FormField>
            <FormField label="واحد" htmlFor="t_dept">
              <Select id="t_dept" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                <option value="">— خودکار از روی دسته —</option>
                {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </FormField>
          </div>
        </FormSection>
      )}

      <FormSection title="اتصال به رکورد مالی" description="اختیاری — مثلاً شماره‌ی فاکتوری که مشکل دارد.">
        <div className="grid gap-3 md:grid-cols-3">
          <FormField label="نوع رکورد" htmlFor="t_rtype">
            <Select id="t_rtype" value={relatedType} onChange={(e) => setRelatedType(e.target.value)}>
              <option value="">— ندارد —</option>
              {RELATED_TYPES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
            </Select>
          </FormField>
          <FormField label="شماره یا عنوان رکورد" htmlFor="t_rlabel" className="md:col-span-2">
            <Input
              id="t_rlabel"
              value={relatedLabel}
              onChange={(e) => setRelatedLabel(e.target.value)}
              disabled={!relatedType}
              placeholder="مثلاً فاکتور فروش ۱۲۴۵"
            />
          </FormField>
        </div>
      </FormSection>

      {!isPlatform && (
        <div className="flex items-center gap-2 text-sm">
          {forcedPrivate || type === 'user_message' ? (
            <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
              <Lock size={14} /> این تیکت محرمانه است و فقط افراد درگیر آن را می‌بینند.
            </span>
          ) : (
            <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
              <input type="checkbox" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
              <Lock size={14} /> محرمانه — فقط شرکت‌کنندگان ببینند
            </label>
          )}
        </div>
      )}

      <StickyFormActions
        pending={pending}
        primaryLabel="ثبت تیکت"
        pendingLabel="در حال ثبت…"
        primaryIcon={<Send size={14} />}
        secondaryLabel="انصراف"
        onSecondaryClick={() => router.back()}
      />
    </form>
  );
}

function ScopeCard({ active, onClick, title, hint }: { active: boolean; onClick: () => void; title: string; hint: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn(
        'rounded-lg border p-3 text-start transition-colors',
        active
          ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-500)]/5 ring-1 ring-[var(--color-brand-600)]'
          : 'border-[var(--border-primary)] hover:border-[var(--text-tertiary)]',
      )}
    >
      <span className="block text-sm font-semibold text-[var(--text-primary)]">{title}</span>
      <span className="mt-0.5 block text-xs text-[var(--text-tertiary)]">{hint}</span>
    </button>
  );
}
