import Link from 'next/link';
import Image from 'next/image';
import { APP_BRAND, LOGO_SIZE_CLASSES } from '@/constants/app';
import { cn } from '@/lib/utils';

type LogoProps = {
  size?: 'sm' | 'md' | 'lg';
  href?: string | null;
  className?: string;
};

export function Logo({ size = 'md', href = '/', className }: LogoProps) {
  const { box, text } = LOGO_SIZE_CLASSES[size];

  const content = (
    <div className={cn('flex items-center gap-2', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center aspect-square overflow-hidden rounded-md',
          box
        )}
      >
        <Image
          src={APP_BRAND.logoSrc}
          alt=""
          fill
          sizes="40px"
          className="brand-logo-light object-contain"
          priority={size === 'lg'}
        />
        <Image
          src={APP_BRAND.logoDarkSrc}
          alt=""
          fill
          sizes="40px"
          className="brand-logo-dark object-contain"
          priority={size === 'lg'}
        />
      </div>
      <span className={cn('font-bold tracking-tight text-[var(--text-primary)]', text)}>
        {APP_BRAND.name}
      </span>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }
  return content;
}
