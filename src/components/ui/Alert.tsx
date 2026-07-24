import { cn } from '@/lib/utils';
import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';

type AlertVariant = 'info' | 'success' | 'warning' | 'danger';

const styles: Record<AlertVariant, { bg: string; text: string; Icon: typeof Info }> = {
  info: {
    bg: 'bg-[var(--info-bg)] border-[var(--info-border)]',
    text: 'text-[var(--info)]',
    Icon: Info,
  },
  success: {
    bg: 'bg-[var(--success-bg)] border-[var(--success-border)]',
    text: 'text-[var(--success)]',
    Icon: CheckCircle2,
  },
  warning: {
    bg: 'bg-[var(--warning-bg)] border-[var(--warning-border)]',
    text: 'text-[var(--warning)]',
    Icon: AlertTriangle,
  },
  danger: {
    bg: 'bg-[var(--danger-bg)] border-[var(--danger-border)]',
    text: 'text-[var(--danger)]',
    Icon: AlertCircle,
  },
};

type AlertProps = {
  variant?: AlertVariant;
  title?: string;
  children?: ReactNode;
  className?: string;
};

export function Alert({ variant = 'info', title, children, className }: AlertProps) {
  const { bg, text, Icon } = styles[variant];

  return (
    <div
      className={cn('flex gap-3 p-3.5 border rounded-lg', bg, className)}
      role={variant === 'danger' ? 'alert' : 'status'}
      aria-live={variant === 'danger' ? 'assertive' : 'polite'}
    >
      <Icon size={16} className={cn('shrink-0 mt-0.5', text)} />
      <div className="flex-1 text-sm leading-relaxed">
        {title && <p className={cn('font-semibold mb-0.5', text)}>{title}</p>}
        {children && <div className="text-[var(--text-primary)]">{children}</div>}
      </div>
    </div>
  );
}
