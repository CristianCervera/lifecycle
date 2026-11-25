import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ChoiceOption<T extends string> {
  value: T;
  title: string;
  desc?: string;
  icon?: ReactNode;
}

interface ChoiceGroupProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ChoiceOption<T>[];
  columns?: 2 | 3 | 4 | 5;
  compact?: boolean;
}

const cols = { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4', 5: 'grid-cols-3 sm:grid-cols-5' };

/** Accessible radio group rendered as tappable cards. */
export function ChoiceGroup<T extends string>({ label, value, onChange, options, columns = 2, compact }: ChoiceGroupProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-2.5', cols[columns])}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex flex-col items-start gap-1 overflow-hidden rounded-2xl border p-3.5 text-left transition-colors cursor-pointer',
              compact && 'items-center p-3 text-center',
              selected ? 'border-primary bg-primary-soft' : 'border-line bg-surface hover:border-primary/40',
            )}
          >
            {selected && (
              <motion.span layoutId={`choice-${label}`} className="absolute inset-0 rounded-2xl ring-2 ring-primary" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />
            )}
            {o.icon && <span className={cn('text-primary', compact && 'mb-0.5')}>{o.icon}</span>}
            <span className="text-sm font-bold">{o.title}</span>
            {o.desc && <span className="text-xs leading-snug text-muted">{o.desc}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange, icon }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; icon?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-surface p-3.5">
      {icon && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">{icon}</span>}
      <span className="flex-1">
        <span className="block text-sm font-bold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition peer-checked:bg-primary peer-focus-visible:ring-2 peer-focus-visible:ring-accent after:absolute after:left-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
    </label>
  );
}

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-full bg-surface-2 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'relative min-h-11 min-w-11 rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer',
            o.value === value ? 'text-on-primary' : 'text-muted hover:text-ink',
          )}
        >
          {o.value === value && <motion.span layoutId={`seg-${label}`} className="absolute inset-0 rounded-full bg-primary" transition={{ type: 'spring', stiffness: 500, damping: 35 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
