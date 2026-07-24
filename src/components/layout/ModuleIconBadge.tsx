import type { CSSProperties } from 'react';
import type { LucideIcon } from 'lucide-react';
import { MODULE_ACCENTS, type ModuleAccentKey } from '@/constants/app';
import { cn } from '@/lib/utils';

export type ModuleIconBadgeProps = {
  accentKey: ModuleAccentKey;
  icon?: LucideIcon;
  active?: boolean;
  size?: 'sm' | 'md';
  className?: string;
};

export function ModuleIconBadge({
  accentKey,
  icon,
  active = false,
  size = 'md',
  className,
}: ModuleIconBadgeProps) {
  const accent = MODULE_ACCENTS[accentKey];
  const Icon = icon ?? accent.icon;
  const tint = active ? 16 : 10;

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-lg transition-colors',
        size === 'sm' ? 'h-7 w-7' : 'h-9 w-9',
        className,
      )}
      style={
        {
          color: accent.color,
          backgroundColor: `color-mix(in oklch, ${accent.color} ${tint}%, transparent)`,
        } as CSSProperties
      }
    >
      <Icon size={size === 'sm' ? 15 : 18} strokeWidth={active ? 2.25 : 2} />
    </span>
  );
}
