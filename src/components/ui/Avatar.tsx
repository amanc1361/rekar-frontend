import { cn } from '@/lib/utils';

type AvatarProps = {
  src?: string | null;
  name: string;
  size?: number;
  className?: string;
};

export function Avatar({ src, name, size = 32, className }: AvatarProps) {
  // آیتم‌های حروف اول
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0])
    .join('')
    .toUpperCase();

  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        className={cn('rounded-full object-cover', className)}
      />
    );
  }

  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.4 }}
      className={cn(
        'rounded-full flex items-center justify-center',
        'bg-[var(--bg-tertiary)] text-[var(--text-secondary)] font-medium',
        'select-none shrink-0',
        className
      )}
      aria-label={name}
    >
      {initials || '؟'}
    </div>
  );
}
