'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Lock, Trash2, Save, AlertCircle, ShieldCheck, Eye, EyeOff, Smartphone, LogOut, Copy, Check } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import {
  createCredentialAction, updateCredentialAction, deleteCredentialAction,
  listAgentSessionsAction, revokeAgentSessionsAction,
} from '@/features/agents/actions';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { toFa, cn } from '@/lib/utils';
import type { SalesAgent, AgentCredential, AgentSession } from '@/types/api';

type Props = {
  tenantId: string;
  agent: SalesAgent;
  initialCredential: AgentCredential | null;
  initialSessions: AgentSession[];
};

export function CredentialsClient({
  tenantId, agent, initialCredential, initialSessions,
}: Props) {
  const router = useRouter();
  const [credential, setCredential] = useState<AgentCredential | null>(initialCredential);
  const [sessions, setSessions] = useState<AgentSession[]>(initialSessions);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Form state
  const [username, setUsername] = useState(initialCredential?.username ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isActive, setIsActive] = useState(initialCredential?.is_active ?? true);
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const isMarketer = agent.agent_type === 'marketer';

  const handleSave = () => {
    setError(null);
    setSuccess(null);
    if (!username.trim()) {
      setError('نام کاربری الزامی است');
      return;
    }
    if (!credential && !password) {
      setError('برای ساخت اعتبار جدید، رمز عبور الزامی است');
      return;
    }
    startTransition(async () => {
      const r = credential
        ? await updateCredentialAction(tenantId, agent.id, {
            username: username.trim().toLowerCase(),
            password: password || undefined,
            is_active: isActive,
          })
        : await createCredentialAction(tenantId, agent.id, {
            username: username.trim().toLowerCase(),
            password,
            is_active: isActive,
          });
      if (r.status === 'success') {
        setCredential(r.data);
        setPassword('');
        setSuccess(credential ? 'اعتبار به‌روزرسانی شد' : 'اعتبار ساخته شد');
        // refresh sessions (password change revoked them)
        if (password && credential) {
          const sr = await listAgentSessionsAction(tenantId, agent.id);
          if (sr.status === 'success') setSessions(sr.data);
        }
      } else {
        setError(r.message);
      }
    });
  };

  const handleDelete = async () => {
    if (!await confirmAction('اعتبار ورود این agent به‌طور دائم حذف می‌شود. ادامه می‌دهید؟')) return;
    startTransition(async () => {
      const r = await deleteCredentialAction(tenantId, agent.id);
      if (r.status === 'success') {
        setCredential(null);
        setUsername('');
        setSuccess('اعتبار حذف شد');
        setSessions([]);
      } else {
        setError(r.message);
      }
    });
  };

  const handleRevokeAll = async () => {
    if (!await confirmAction('همه session های فعال خارج می‌شوند. visitor مجبور به ورود مجدد خواهد بود. ادامه؟')) return;
    startTransition(async () => {
      const r = await revokeAgentSessionsAction(tenantId, agent.id);
      if (r.status === 'success') {
        const sr = await listAgentSessionsAction(tenantId, agent.id);
        if (sr.status === 'success') setSessions(sr.data);
        setSuccess('همه جلسات لغو شدند');
      } else {
        setError(r.message);
      }
    });
  };

  const generateRandom = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';
    let out = '';
    const arr = new Uint8Array(10);
    crypto.getRandomValues(arr);
    for (const x of arr) out += chars[x % chars.length];
    setPassword(out);
    setGeneratedPassword(out);
    setShowPassword(true);
  };

  const copyPassword = async () => {
    if (!generatedPassword) return;
    await navigator.clipboard.writeText(generatedPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isMarketer) {
    return (
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold">
            اعتبار ورود
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">{agent.full_name}</p>
        </div>
        <Alert variant="warning">
          <AlertCircle size={14} />
          بازاریاب‌ها نیاز به اعتبار ورود ندارند. آن‌ها فقط برای ارجاع مشتری در سیستم ثبت می‌شوند و دسترسی به PWA visitor ندارند.
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            اعتبار ورود به PWA
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {agent.full_name} <span className="text-[var(--text-tertiary)]">({agent.code})</span>
          </p>
        </div>
        <Button variant="ghost" onClick={() => router.back()}>
          بازگشت
        </Button>
      </div>

      {error && <Alert variant="danger"><AlertCircle size={12} />{error}</Alert>}
      {success && <Alert variant="success"><ShieldCheck size={12} />{success}</Alert>}

      {/* Credential form */}
      <Card>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              {credential ? 'ویرایش اعتبار' : 'ساخت اعتبار جدید'}
            </h2>
            {credential && (
              <Badge variant={credential.is_active ? 'success' : 'default'} size="sm">
                {credential.is_active ? 'فعال' : 'غیرفعال'}
              </Badge>
            )}
          </div>

          {credential?.is_locked && (
            <Alert variant="warning">
              <Lock size={12} />
              این حساب به‌خاطر تلاش‌های ناموفق متعدد قفل است
              {credential.locked_until && (
                <> — تا {formatIsoJalali(credential.locked_until.slice(0, 10))}</>
              )}
            </Alert>
          )}

          <FormField label="نام کاربری" hint="حروف انگلیسی، رقم، _ . - (۴-۳۰ کاراکتر)">
            <Input
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="مثلاً: ali.rezaei"
              dir="ltr"
              disabled={pending}
            />
          </FormField>

          <FormField
            label={credential ? 'رمز عبور جدید (اختیاری)' : 'رمز عبور'}
            hint={credential ? 'فقط در صورت تغییر' : 'حداقل ۶ کاراکتر'}
          >
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={credential ? '••••••••' : 'رمز جدید'}
                  dir="ltr"
                  disabled={pending}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute end-2 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                >
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={generateRandom} disabled={pending}>
                ایجاد رندوم
              </Button>
            </div>
            {generatedPassword && (
              <div className="mt-2 p-2 rounded-md bg-[var(--bg-secondary)]/40 text-xs flex items-center justify-between gap-2">
                <span className="text-[var(--text-secondary)]">
                  رمز ایجاد شد. حتماً ذخیره کنید و به visitor بدهید — دیگر قابل بازیابی نیست
                </span>
                <button
                  type="button"
                  onClick={copyPassword}
                  className="flex items-center gap-1 px-2 py-1 rounded bg-[var(--bg-primary)] hover:bg-[var(--bg-tertiary)] tabular-nums"
                  dir="ltr"
                >
                  {copied ? <Check size={11} /> : <Copy size={11} />}
                  {generatedPassword}
                </button>
              </div>
            )}
          </FormField>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={pending}
            />
            <span className="text-sm">حساب فعال است (visitor می‌تواند وارد شود)</span>
          </label>

          <div className="flex items-center justify-between pt-2 border-t border-[var(--border-primary)]">
            <Button
              variant="primary"
              iconStart={<Save size={12} />}
              onClick={handleSave}
              loading={pending}
            >
              {credential ? 'ذخیره تغییرات' : 'ساخت اعتبار'}
            </Button>
            {credential && (
              <Button
                variant="ghost"
                iconStart={<Trash2 size={12} />}
                onClick={handleDelete}
                disabled={pending}
              >
                حذف اعتبار
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Login info */}
      {credential && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck size={14} />
              اطلاعات ورود
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">آخرین ورود</div>
                <div className="font-medium">
                  {credential.last_login_at
                    ? formatIsoJalali(credential.last_login_at.slice(0, 10))
                    : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">IP آخرین ورود</div>
                <div className="font-medium tabular-nums" dir="ltr">
                  {credential.last_login_ip || '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">تلاش‌های ناموفق</div>
                <div className="font-medium">{toFa(credential.failed_attempts)}</div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-tertiary)]">تاریخ تغییر رمز</div>
                <div className="font-medium">
                  {formatIsoJalali(credential.password_changed_at.slice(0, 10))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Sessions */}
      {credential && (
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Smartphone size={14} />
                جلسه‌های فعال
                <Badge size="sm">{toFa(sessions.filter((s) => s.is_active).length)}</Badge>
              </h2>
              {sessions.some((s) => s.is_active) && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconStart={<LogOut size={11} />}
                  onClick={handleRevokeAll}
                  disabled={pending}
                >
                  خروج همه جلسات
                </Button>
              )}
            </div>

            {sessions.length === 0 ? (
              <p className="text-xs text-[var(--text-tertiary)] py-4 text-center">
                هیچ جلسه‌ای ثبت نشده — visitor هنوز وارد نشده
              </p>
            ) : (
              <div className="space-y-2">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className={cn(
                      'p-3 rounded-md border text-xs',
                      s.is_active
                        ? 'border-[var(--success,#15803d)]/30 bg-[var(--success-bg,#dcfce7)]/30'
                        : 'border-[var(--border-primary)] bg-[var(--bg-secondary)]/30 opacity-70',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex-1 min-w-0">
                        <div className="text-[var(--text-secondary)] truncate" title={s.device_info}>
                          {s.device_info || 'دستگاه ناشناخته'}
                        </div>
                        <div className="text-[var(--text-tertiary)] mt-0.5 tabular-nums" dir="ltr">
                          {s.ip_address || '—'} · {formatIsoJalali(s.last_used_at.slice(0, 10))}
                        </div>
                      </div>
                      <Badge variant={s.is_active ? 'success' : 'default'} size="sm">
                        {s.is_active ? 'فعال' : (s.revoked_reason || 'منقضی')}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* PWA link hint */}
      {credential && credential.is_active && !credential.is_locked && (
        <Alert variant="info">
          <Smartphone size={12} />
          visitor با مرورگر تبلت/گوشی به آدرس <code className="px-1 mx-1 rounded bg-[var(--bg-secondary)]" dir="ltr">/v/login</code> برود و وارد شود
        </Alert>
      )}
    </div>
  );
}
