'use client';

import { RotateCcw, Save } from 'lucide-react';
import { Button } from '@/components/ui';
import { toFa } from '@/lib/utils';

type Props = {
  /** تعداد ردیف‌های تغییرکرده */
  dirtyCount: number;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
};

/**
 * SaveBar — نوار «ذخیره‌ی همه‌ی تغییرات» صفحه‌های ادمین.
 *
 * همیشه دیده می‌شود (حتی وقتی تغییری نیست، به‌صورت غیرفعال) تا کاربر دنبال
 * دکمه‌ی ذخیره نگردد؛ به پایین صفحه می‌چسبد تا در جدول‌های بلند هم در دسترس بماند.
 */
export function SaveBar({ dirtyCount, saving, onSave, onReset }: Props) {
  const dirty = dirtyCount > 0;

  return (
    <div
      className="sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-[var(--bg-elevated)] px-4 py-3 shadow-lg"
      style={{ borderColor: dirty ? 'var(--warning)' : 'var(--border-primary)' }}
    >
      <span className="text-sm text-[var(--text-secondary)]">
        {dirty ? (
          <>
            <strong className="text-[var(--text-primary)]">{toFa(dirtyCount)}</strong> تغییر ذخیره‌نشده
          </>
        ) : (
          <span className="text-[var(--text-tertiary)]">تغییری ثبت نشده — مقادیر را ویرایش کنید</span>
        )}
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onReset}
          disabled={saving || !dirty}
          iconStart={<RotateCcw size={16} />}
        >
          انصراف
        </Button>
        <Button
          type="button"
          size="sm"
          loading={saving}
          disabled={!dirty}
          onClick={onSave}
          iconStart={<Save size={16} />}
        >
          ذخیره‌ی همه‌ی تغییرات
        </Button>
      </div>
    </div>
  );
}
