'use client';

import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';

// رویداد beforeinstallprompt (نوع استاندارد در TS تعریف نشده)
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

const DISMISS_KEY = 'rekar:install-dismissed';
const INSTALLED_KEY = 'rekar:installed';

// پرامپت نصب PWA — وقتی مرورگر امکان نصب دارد، یک کارت کوچک پایین صفحه نشان می‌دهد.
// طراحی محافظه‌کارانه: اگر کاربر ببندد، تا ۳۰ روز دیگر نمایش داده نمی‌شود.
export function InstallPrompt() {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // نصب در مرورگر فعلی یا اجرای برنامه در حالت مستقل
    if (window.matchMedia('(display-mode: standalone)').matches) return;

    // اگر اخیراً بسته شده، نشان نده
    try {
      if (localStorage.getItem(INSTALLED_KEY) === 'true') return;
      const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || 0);
      if (dismissedAt && Date.now() - dismissedAt < 30 * 24 * 60 * 60 * 1000) return;
    } catch {
      // localStorage غیرقابل‌دسترس — بی‌خیال
    }

    const onPrompt = (e: Event) => {
      e.preventDefault();
      try {
        if (localStorage.getItem(INSTALLED_KEY) === 'true') return;
      } catch {
        // ذخیره‌سازی ممکن است در مرورگر غیرفعال باشد
      }
      setDeferred(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => {
      try {
        localStorage.setItem(INSTALLED_KEY, 'true');
      } catch {
        // ذخیره‌سازی ممکن است در مرورگر غیرفعال باشد
      }
      setDeferred(null);
      setVisible(false);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // نادیده بگیر
    }
  };

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice;
    if (choice.outcome === 'accepted') {
      try {
        localStorage.setItem(INSTALLED_KEY, 'true');
      } catch {
        // ذخیره‌سازی ممکن است در مرورگر غیرفعال باشد
      }
    }
    setDeferred(null);
    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="نصب اپلیکیشن ریکار"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-sm rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,#fff)] p-4 shadow-lg sm:inset-x-auto sm:end-4"
    >
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[var(--brand,#6366f1)] text-white">
          <Download size={20} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--text-primary)]">نصب اپلیکیشن ریکار</p>
          <p className="mt-0.5 text-xs text-[var(--text-muted)]">
            برای دسترسی سریع‌تر، ریکار را روی صفحه‌ی اصلی دستگاه خود نصب کنید.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <button
              onClick={install}
              className="rounded-md bg-[var(--brand,#6366f1)] px-3 py-1.5 text-xs font-medium text-white hover:opacity-90"
            >
              نصب
            </button>
            <button
              onClick={dismiss}
              className="rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"
            >
              بعداً
            </button>
          </div>
        </div>
        <button
          onClick={dismiss}
          aria-label="بستن"
          className="shrink-0 rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-secondary)]"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
