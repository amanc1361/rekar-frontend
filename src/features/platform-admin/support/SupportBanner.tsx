import { cookies } from 'next/headers';
import { SupportStopButton } from './SupportStopButton';
import { SUPPORT_MODE_LABEL_FA, isSupportMode } from './mode';

export async function SupportBanner({ name, userId }: { name?: string; userId?: string }) {
  const jar = await cookies();
  if (!jar.has('rekar_support')) return null;
  const mode = jar.get('rekar_support_mode')?.value;
  const modeText = isSupportMode(mode)
    ? mode === 'read_only'
      ? `حالت ${SUPPORT_MODE_LABEL_FA[mode]}؛ تغییر اطلاعات ممکن نیست`
      : `حالت ${SUPPORT_MODE_LABEL_FA[mode]}؛ عملیات روی اطلاعات واقعی انجام می‌شود`
    : 'حالت نشست از سرور اعلام نشده است؛ با احتیاط عمل کنید';
  return (
    <div
      dir="rtl"
      role="status"
      className="sticky top-0 z-[90] flex flex-wrap items-center justify-between gap-2 border-b border-amber-400 bg-amber-100 px-5 py-3 text-sm text-amber-950"
    >
      <span>
        حالت پشتیبانی{name ? ` — ${name}` : ''}؛ {modeText}. اعتبار نشست: ۳۰ دقیقه.
      </span>
      <SupportStopButton userId={userId} />
    </div>
  );
}
