import { useId } from 'react';
import { cn } from '../../lib/cn';

export function Logo({ className }: { className?: string }) {
  // Unique gradient id: several logos can be on the page (some hidden), and a shared id breaks rendering.
  const id = `lc-logo-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 64 64" className={cn('size-9', className)} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6d2e63" />
          <stop offset="1" stopColor="#e0607e" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill={`url(#${id})`} />
      <circle cx="32" cy="32" r="17" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="5" />
      <path d="M32 15a17 17 0 0 1 0 34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <circle cx="32" cy="15" r="4.5" fill="#fde7c8" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <Logo />
      <span className="font-display text-xl font-bold tracking-tight">Lifecycle</span>
    </span>
  );
}
