'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff, LogIn, AlertCircle, Briefcase } from 'lucide-react';
import { visitorLogin } from '@/features/visitor/api';
import { setVisitorSession, isVisitorLoggedIn } from '@/features/visitor/lib/session';
import { getVisitorErrorMessage } from '@/features/visitor/lib/client';

export default function VisitorLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // redirect اگر قبلاً login کرده
  useEffect(() => {
    if (isVisitorLoggedIn()) {
      router.replace('/v/home');
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('نام کاربری و رمز عبور را وارد کنید');
      return;
    }
    setLoading(true);
    try {
      const result = await visitorLogin(username.trim().toLowerCase(), password);
      setVisitorSession(result.token, result.agent);
      router.replace('/v/home');
    } catch (e) {
      setError(getVisitorErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-5 py-8">
      <div className="w-full max-w-sm space-y-6">
        {/* Logo + Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[var(--primary)] text-white">
            <Briefcase size={28} />
          </div>
          <div>
            <h1 className="text-2xl font-bold">رکار ویزیتور</h1>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">
              ورود به پنل ثبت سفارش حضوری
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">نام کاربری</label>
            <input
              type="text"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              value={username}
              onChange={(e) => setUsername(e.target.value.toLowerCase())}
              placeholder="نام کاربری شما"
              dir="ltr"
              className="w-full h-12 px-4 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">رمز عبور</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="رمز عبور"
                dir="ltr"
                className="w-full h-12 px-4 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] text-base focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] p-1"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)] text-sm">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium text-base flex items-center justify-center gap-2 hover:opacity-90 active:scale-[0.98] transition disabled:opacity-50"
          >
            {loading ? (
              <span className="text-sm">در حال ورود...</span>
            ) : (
              <>
                <LogIn size={18} />
                ورود
              </>
            )}
          </button>
        </form>

        <p className="text-center text-xs text-[var(--text-tertiary)]">
          اگر اعتبار ورود ندارید، با مدیر شرکت تماس بگیرید
        </p>
      </div>
    </div>
  );
}
