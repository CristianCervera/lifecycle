import { useState, type HTMLAttributes } from 'react';
import { apiUrl } from '../../lib/api';
import { cn } from '../../lib/cn';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('glass-card rounded-[1.75rem] p-5', className)}
      {...props}
    />
  );
}

export function SectionTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('text-xs font-bold uppercase tracking-[0.14em] text-muted', className)} {...props} />;
}

export function Badge({ className, tone = 'neutral', ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: 'neutral' | 'primary' | 'accent' | 'success' }) {
  const tones = {
    neutral: 'bg-ink/8 text-muted',
    primary: 'bg-primary-soft text-primary',
    accent: 'bg-accent-soft text-accent',
    success: 'bg-stamp-green/15 text-stamp-green',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone], className)} {...props} />;
}

export function Avatar({ name, src, className }: { name: string; src?: string | null; className?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');
  // Deterministic hue from the name for a playful but stable avatar.
  const hue = [...name].reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  const url = src ? apiUrl(src) : null;
  if (url && failed !== url)
    return (
      <img
        src={url}
        alt=""
        aria-hidden="true"
        draggable={false}
        onError={() => setFailed(url)}
        className={cn('size-11 shrink-0 rounded-2xl bg-primary-soft object-cover', className)}
      />
    );
  return (
    <span
      className={cn('grid size-11 shrink-0 place-items-center rounded-2xl font-bold text-white', className)}
      style={{ background: `linear-gradient(135deg, hsl(${hue} 55% 55%), hsl(${(hue + 40) % 360} 65% 62%))` }}
      aria-hidden="true"
    >
      {initials || '?'}
    </span>
  );
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1.5 text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
  );
}
