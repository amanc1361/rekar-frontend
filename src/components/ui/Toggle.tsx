'use client';

import { cn } from '@/lib/utils';
import type { ReactNode } from 'react';

type ToggleProps = {
  pressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel: string;
  children?: ReactNode;
  className?: string;
};

const sizes = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-11 w-11',
};

export function Toggle({
  pressed = false,
  onPressedChange,
  size = 'md',
  ariaLabel,
  children,
  className,
}: ToggleProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={pressed}
      aria-label={ariaLabel}
      onClick={() => onPressedChange?.(!pressed)}
      className={cn(
        'inline-flex items-center justify-center rounded-md transition-colors',
        'text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
        'hover:bg-[var(--interactive-hover)]',
        'focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
        sizes[size],
        pressed && 'bg-[var(--bg-tertiary)] text-[var(--text-primary)]',
        className
      )}
    >
      {children}
    </button>
  );
}
