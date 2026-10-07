'use client';

import { useEffect, useState, useTransition } from 'react';
import { listRolesAction } from '@/features/rbac/actions/roles';
import { getRoleDisplayName } from '@/features/rbac/helpers';
import type { Role } from '@/types/api';
import { useRouter } from 'next/navigation';
import { UserPlus, X, Phone, Mail, CheckCircle2, Send, Copy, Check, Link2, KeyRound } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { cn } from '@/lib/utils';
import { inviteMemberAction, createMemberAction } from '@/features/tenant/actions';

type Props = {
  tenantId: string;
  open: boolean;
  onClose: () => void;
};

type Method = 'phone' | 'email';
type Mode = 'invite' | 'create';

export function InviteMemberDialog({ tenantId, open, onClose }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<Mode>('invite');
  const [method, setMethod] = useState<Method>('phone');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  // نقش کاربر — اجباری؛ «مالک» قابل اختصاص نیست
  const [roles, setRoles] = useState<Role[]>([]);
  const [roleIds, setRoleIds] = useState<string[]>([]);
  useEffect(() => {
    listRolesAction(tenantId).then((r) => r.status === 'success' && setRoles(r.data.filter((x) => !(x.is_system && x.name === 'owner'))));
  }, [tenantId]);
  const toggleRole = (id: string) => setRoleIds((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [result, setResult] = useState<
    | { kind: 'added'; message: string }
    | { kind: 'invited'; message: string; link: string; channel: string }
    | null
  >(null);

  if (!open) return null;

  const reset = () => {
    setPhone(''); setEmail(''); setFullName(''); setPassword('');
    setError(null); setResult(null); setCopied(false); setRoleIds([]);
  };
  const handleClose = () => { reset(); onClose(); };
  const handleDone = () => { reset(); router.refresh(); onClose(); };

  const copyLink = async (link: string) => {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // fallback برای مرورگرهای بدون clipboard API
      const ta = document.createElement('textarea');
      ta.value = link;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInvite = () => {
    setError(null); setResult(null);

    if (roleIds.length === 0) { setError('نقش کاربر را انتخاب کنید'); return; }
    const input: { phone?: string; email?: string; full_name?: string; channel?: 'sms' | 'email'; role_ids: string[] } = {
      role_ids: roleIds,
      full_name: fullName.trim() || undefined,
      channel: method === 'phone' ? 'sms' : 'email',
    };
    if (method === 'phone') {
      if (!phone.trim()) { setError('شماره موبایل الزامی است'); return; }
      input.phone = phone.trim();
    } else {
      if (!email.trim()) { setError('ایمیل الزامی است'); return; }
      input.email = email.trim();
    }

    startTransition(async () => {
      const res = await inviteMemberAction(tenantId, input);
      if (res.status === 'error') {
        setError(res.message ?? 'خطا در ارسال دعوت');
        return;
      }
      const data = res.data;
      if (data.kind === 'invited') {
        const acceptPath = data.invitation?.accept_path ?? '';
        const link = acceptPath ? `${window.location.origin}${acceptPath}` : '';
        setResult({
          kind: 'invited',
          message: data.message ?? 'دعوت‌نامه ارسال شد',
          link,
          channel: data.invitation?.channel === 'email' ? 'ایمیل' : 'پیامک',
        });
      } else {
        setResult({ kind: 'added', message: data.message ?? 'کاربر با موفقیت به شرکت اضافه شد' });
      }
    });
  };

  const handleCreate = () => {
    setError(null); setResult(null);

    if (!fullName.trim()) { setError('نام و نام خانوادگی الزامی است'); return; }
    if (method === 'phone' && !phone.trim()) { setError('شماره موبایل الزامی است'); return; }
    if (method === 'email' && !email.trim()) { setError('ایمیل الزامی است'); return; }
    if (password.length < 8) { setError('رمز عبور باید حداقل ۸ کاراکتر باشد'); return; }
    if (roleIds.length === 0) { setError('نقش کاربر را انتخاب کنید'); return; }

    const input = {
      role_ids: roleIds,
      full_name: fullName.trim(),
      password,
      phone: method === 'phone' ? phone.trim() : (phone.trim() || undefined),
      email: method === 'email' ? email.trim() : (email.trim() || undefined),
    };

    startTransition(async () => {
      const res = await createMemberAction(tenantId, input);
      if (res.status === 'error') {
        setError(res.message ?? 'خطا در ساخت کاربر');
        return;
      }
      setResult({ kind: 'added', message: 'کاربر با موفقیت ساخته و به شرکت اضافه شد' });
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'invite') handleInvite();
    else handleCreate();
  };

  if (result) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in" onClick={handleDone}>
        <Card className="w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
          <CardContent className="p-6 text-center">
            <div className={cn(
              'w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4',
              result.kind === 'added'
                ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                : 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)]'
            )}>
              {result.kind === 'added' ? <CheckCircle2 size={32} /> : <Send size={28} />}
            </div>
            <h3 className="text-lg font-bold mb-2">
              {result.kind === 'added' ? 'عضو اضافه شد' : 'دعوت‌نامه ساخته شد'}
            </h3>
            <p className="text-sm text-[var(--text-secondary)] mb-1">{result.message}</p>

            {result.kind === 'invited' && (
              <>
                <p className="text-xs text-[var(--text-tertiary)] mb-4">
                  لینک دعوت برای ۷ روز معتبر است. کاربر پس از کلیک روی لینک،
                  حساب خود را تکمیل می‌کند و خودکار عضو شرکت می‌شود.
                </p>

                {result.link && (
                  <div className="text-start mb-4">
                    <p className="text-xs font-medium text-[var(--text-secondary)] mb-1.5 flex items-center gap-1.5">
                      <Link2 size={13} /> لینک دعوت (برای ارسال دستی)
                    </p>
                    <div className="flex items-stretch gap-2">
                      <div className="flex-1 min-w-0 rounded-md border border-[var(--border-primary)] bg-[var(--bg-subtle,var(--bg-elevated))] px-3 py-2 text-xs text-[var(--text-secondary)] ltr-content truncate" dir="ltr" title={result.link}>
                        {result.link}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => copyLink(result.link)}
                        iconStart={copied ? <Check size={13} /> : <Copy size={13} />}
                      >
                        {copied ? 'کپی شد' : 'کپی لینک دعوت'}
                      </Button>
                    </div>
                    <p className="mt-2 text-[11px] text-[var(--text-tertiary)]">
                      این لینک از طریق {result.channel} نیز ارسال شد (در صورت پیکربندی سرویس).
                      می‌توانید آن را دستی هم برای کاربر بفرستید.
                    </p>
                  </div>
                )}
              </>
            )}

            <div className="flex gap-2">
              <Button variant="ghost" onClick={reset} className="flex-1">مورد دیگر</Button>
              <Button variant="primary" onClick={handleDone} className="flex-1">بستن</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in" onClick={handleClose}>
      <Card className="w-full max-w-md shadow-xl" onClick={(e) => e.stopPropagation()}>
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-5 border-b border-[var(--border-primary)]">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center text-white">
                <UserPlus size={16} />
              </div>
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">افزودن کاربر</h2>
                <p className="text-xs text-[var(--text-tertiary)]">دعوت‌نامه یا ساخت مستقیم حساب</p>
              </div>
            </div>
            <button type="button" onClick={handleClose} className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)] hover:text-[var(--text-primary)] transition-colors" aria-label="بستن">
              <X size={16} />
            </button>
          </div>

          {/* Mode tabs */}
          <div className="flex border-b border-[var(--border-primary)]">
            <button
              type="button"
              onClick={() => { setMode('invite'); setError(null); }}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 h-11 text-sm transition-colors',
                mode === 'invite'
                  ? 'text-[var(--color-brand-700)] font-semibold border-b-2 border-[var(--color-brand-500)] -mb-px'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <Send size={14} /> دعوت با لینک
            </button>
            <button
              type="button"
              onClick={() => { setMode('create'); setError(null); }}
              className={cn(
                'flex-1 flex items-center justify-center gap-2 h-11 text-sm transition-colors',
                mode === 'create'
                  ? 'text-[var(--color-brand-700)] font-semibold border-b-2 border-[var(--color-brand-500)] -mb-px'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              )}
            >
              <KeyRound size={14} /> ساخت مستقیم کاربر
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && <Alert variant="danger">{error}</Alert>}

            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setMethod('phone')}
                className={cn(
                  'relative flex items-center justify-center gap-2 h-10 rounded-md border-2 px-3 transition-all text-sm',
                  method === 'phone'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}>
                {method === 'phone' && <CheckCircle2 size={14} className="absolute end-2.5 text-[var(--color-brand-500)]" aria-hidden="true" />}
                <Phone size={14} />با موبایل
              </button>
              <button type="button" onClick={() => setMethod('email')}
                className={cn(
                  'relative flex items-center justify-center gap-2 h-10 rounded-md border-2 px-3 transition-all text-sm',
                  method === 'email'
                    ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
                    : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--border-secondary)]'
                )}>
                {method === 'email' && <CheckCircle2 size={14} className="absolute end-2.5 text-[var(--color-brand-500)]" aria-hidden="true" />}
                <Mail size={14} />با ایمیل
              </button>
            </div>

            <FormField label="نقش کاربر" required hint="دسترسی کاربر از نقش(های) انتخابی است؛ بعداً در «نقش‌ها» قابل تغییر است">
              <div className="flex flex-wrap gap-2" role="group" aria-label="نقش کاربر">
                {roles.map((r) => {
                  const on = roleIds.includes(r.id);
                  return (
                    <button key={r.id} type="button" onClick={() => toggleRole(r.id)} aria-pressed={on} title={r.description}
                      className={`rounded-full border px-3 py-1 text-xs transition-colors ${on
                        ? 'border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white'
                        : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]'}`}>
                      {getRoleDisplayName(r)}
                    </button>
                  );
                })}
                {roles.length === 0 && <span className="text-xs text-[var(--text-tertiary)]">در حال بارگذاری نقش‌ها…</span>}
              </div>
            </FormField>
            <FormField label={`نام و نام خانوادگی${mode === 'invite' ? ' (اختیاری)' : ''}`} required={mode === 'create'} htmlFor="i_name">
              <Input id="i_name" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="مثلاً: علی رضایی" maxLength={150} />
              {mode === 'invite' && (
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  اگر کاربر در سامانه نیست، این نام در فرم ثبت‌نام پیش‌نمایش می‌شود.
                </p>
              )}
            </FormField>

            {method === 'phone' ? (
              <FormField label="شماره موبایل" required htmlFor="i_phone">
                <Input id="i_phone" type="tel" inputMode="numeric" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09123456789" autoFocus />
                {mode === 'invite' && (
                  <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                    اگر کاربر در سامانه موجود باشد، فوراً اضافه می‌شود.
                    در غیر این صورت، لینک دعوت برای او پیامک می‌شود.
                  </p>
                )}
              </FormField>
            ) : (
              <FormField label="ایمیل" required htmlFor="i_email">
                <Input id="i_email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@example.com" autoFocus />
                {mode === 'invite' && (
                  <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                    اگر کاربر در سامانه موجود باشد، فوراً اضافه می‌شود.
                    در غیر این صورت، لینک دعوت به این ایمیل ارسال می‌شود.
                  </p>
                )}
              </FormField>
            )}

            {mode === 'create' && (
              <FormField label="رمز عبور" required htmlFor="i_password">
                <Input id="i_password" type="password" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="حداقل ۸ کاراکتر" autoComplete="new-password" />
                <p className="mt-1.5 text-xs text-[var(--text-tertiary)]">
                  کاربر بلافاصله ساخته و عضو شرکت می‌شود. رمز را به‌صورت امن به او تحویل دهید.
                </p>
              </FormField>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={handleClose} disabled={pending}>انصراف</Button>
              <Button type="submit" variant="primary" iconStart={<UserPlus size={14} />} loading={pending}>
                {mode === 'invite' ? 'ارسال دعوت' : 'ساخت کاربر'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
