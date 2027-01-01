'use client';

import { useState, useTransition, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  Save, Upload, User as UserIcon, Lock, Mail, Phone, Calendar, ShieldCheck, ShieldAlert,
} from 'lucide-react';
import {
  Alert, Avatar, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import {
  updateProfileAction, uploadAvatarAction, changePasswordAction,
} from '@/features/auth/actions';
import { formatDate, formatPhone } from '@/lib/utils';
import type { User } from '@/types/api';

type Msg = { type: 'success' | 'error'; text: string } | null;

export function ProfileClient({ user }: { user: User }) {
  const router = useRouter();

  // Avatar
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url);
  const [avatarMsg, setAvatarMsg] = useState<Msg>(null);
  const [avatarPending, startAvatar] = useTransition();
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Info
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email ?? '');
  const [infoMsg, setInfoMsg] = useState<Msg>(null);
  const [infoPending, startInfo] = useTransition();

  // Password
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwMsg, setPwMsg] = useState<Msg>(null);
  const [pwPending, startPw] = useTransition();

  function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setAvatarMsg({ type: 'error', text: 'حجم آواتار نباید بیشتر از ۲ مگابایت باشد' });
      return;
    }
    setAvatarMsg(null);
    startAvatar(async () => {
      const fd = new FormData();
      fd.append('avatar', file);
      const r = await uploadAvatarAction(fd);
      if (r.status === 'error') setAvatarMsg({ type: 'error', text: r.message });
      else {
        setAvatarUrl(r.data.avatar_url);
        setAvatarMsg({ type: 'success', text: 'آواتار به‌روزرسانی شد' });
        router.refresh();
      }
    });
  }

  function onSaveInfo(e: React.FormEvent) {
    e.preventDefault();
    setInfoMsg(null);
    startInfo(async () => {
      const r = await updateProfileAction({
        full_name: fullName.trim(),
        email: email.trim() || undefined,
      });
      if (r.status === 'error') setInfoMsg({ type: 'error', text: r.message });
      else {
        setInfoMsg({ type: 'success', text: 'اطلاعات ذخیره شد' });
        router.refresh();
      }
    });
  }

  function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ type: 'error', text: 'رمز جدید باید حداقل ۸ کاراکتر باشد' });
      return;
    }
    if (newPw !== confirmPw) {
      setPwMsg({ type: 'error', text: 'رمز جدید و تکرار آن یکسان نیستند' });
      return;
    }
    startPw(async () => {
      const r = await changePasswordAction({
        current_password: currentPw,
        new_password: newPw,
      });
      if (r.status === 'error') setPwMsg({ type: 'error', text: r.message });
      else {
        setCurrentPw(''); setNewPw(''); setConfirmPw('');
        if (r.data.requiresRelogin) {
          setPwMsg({ type: 'success', text: 'رمز عبور تغییر کرد و همه‌ی نشست‌ها باطل شدند؛ دوباره وارد شوید' });
          router.push('/login');
        } else {
          setPwMsg({
            type: 'success',
            text: r.data.sessionsRevoked !== null
              ? 'رمز عبور با موفقیت تغییر کرد و نشست‌های دیگر باطل شدند'
              : 'رمز عبور با موفقیت تغییر کرد',
          });
        }
      }
    });
  }

  return (
    <div className="space-y-6">
      {/* ─── هدر پروفایل + آواتار ─── */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Avatar name={user.full_name} src={avatarUrl} size={72} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold truncate">{user.full_name}</h2>
                {user.is_verified ? (
                  <Badge variant="success" size="sm">
                    <ShieldCheck size={11} /> تأیید شده
                  </Badge>
                ) : (
                  <Badge variant="warning" size="sm">
                    <ShieldAlert size={11} /> تأیید نشده
                  </Badge>
                )}
              </div>
              <p className="text-sm text-[var(--text-tertiary)] ltr-content tabular-nums mt-1">
                {formatPhone(user.phone)}
              </p>
              <div className="mt-2">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/gif,image/webp"
                  onChange={onAvatarChange}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileRef.current?.click()}
                  loading={avatarPending}
                  iconStart={<Upload size={13} />}
                >
                  تغییر آواتار
                </Button>
              </div>
            </div>
          </div>
          {avatarMsg && (
            <Alert variant={avatarMsg.type === 'success' ? 'success' : 'danger'} className="mt-3">
              {avatarMsg.text}
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* ─── اطلاعات حساب ─── */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <UserIcon size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-semibold">اطلاعات حساب</h2>
          </div>
          <form onSubmit={onSaveInfo} className="space-y-4">
            <FormField label="نام و نام خانوادگی" required>
              <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </FormField>
            <FormField label="ایمیل" hint="برای بازیابی حساب و اعلان‌ها">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                dir="ltr"
                placeholder="user@example.com"
              />
            </FormField>
            {infoMsg && (
              <Alert variant={infoMsg.type === 'success' ? 'success' : 'danger'}>
                {infoMsg.text}
              </Alert>
            )}
            <div className="flex justify-end pt-2 border-t border-[var(--border-secondary)]">
              <Button type="submit" loading={infoPending} iconStart={<Save size={14} />}>
                ذخیره اطلاعات
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* ─── اطلاعات سیستمی (readonly) ─── */}
      <Card>
        <CardContent className="p-5 space-y-3">
          <InfoRow icon={<Phone size={14} />} label="شماره موبایل" value={formatPhone(user.phone)} ltr />
          <InfoRow icon={<Mail size={14} />} label="ایمیل" value={user.email ?? '—'} ltr={!!user.email} />
          <InfoRow icon={<Calendar size={14} />} label="تاریخ عضویت" value={formatDate(user.created_at)} />
        </CardContent>
      </Card>

      {/* ─── تغییر رمز عبور ─── */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Lock size={16} className="text-[var(--text-muted)]" />
            <h2 className="font-semibold">تغییر رمز عبور</h2>
          </div>
          <form onSubmit={onChangePassword} className="space-y-4">
            <FormField label="رمز عبور فعلی" required>
              <Input
                type="password"
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                dir="ltr"
                required
              />
            </FormField>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <FormField label="رمز عبور جدید" required hint="حداقل ۸ کاراکتر">
                <Input
                  type="password"
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  dir="ltr"
                  required
                />
              </FormField>
              <FormField label="تکرار رمز جدید" required>
                <Input
                  type="password"
                  value={confirmPw}
                  onChange={(e) => setConfirmPw(e.target.value)}
                  dir="ltr"
                  required
                />
              </FormField>
            </div>
            {pwMsg && (
              <Alert variant={pwMsg.type === 'success' ? 'success' : 'danger'}>
                {pwMsg.text}
              </Alert>
            )}
            <div className="flex justify-end pt-2 border-t border-[var(--border-secondary)]">
              <Button type="submit" loading={pwPending} iconStart={<Lock size={14} />}>
                تغییر رمز عبور
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({
  icon, label, value, ltr,
}: { icon: React.ReactNode; label: string; value: string; ltr?: boolean }) {
  return (
    <div className="flex items-center justify-between border-b border-[var(--border-secondary)] last:border-0 pb-3 last:pb-0">
      <span className="text-sm text-[var(--text-tertiary)] flex items-center gap-2">
        {icon}
        {label}
      </span>
      <span className={`text-sm text-[var(--text-primary)] font-medium${ltr ? ' ltr-content tabular-nums' : ''}`}>
        {value}
      </span>
    </div>
  );
}
