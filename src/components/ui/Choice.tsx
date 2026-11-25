import { motion } from 'motion/react';
import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

interface ChoiceOption<T extends string> {
  value: T;
  title: string;
  desc?: string;
  icon?: ReactNode;
  /** Small marker in the corner (e.g. «suggested»). */
  badge?: ReactNode;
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
              'glass-clear relative flex flex-col items-start gap-1 rounded-[1.35rem] p-3.5 text-left transition-transform cursor-pointer active:scale-[1.03]',
              compact && 'items-center p-3 text-center',
            )}
          >
            {selected && (
              <motion.span
                layoutId={`choice-${label}`}
                className="absolute inset-0 rounded-[1.35rem] bg-primary-soft ring-2 ring-primary"
                transition={{ type: 'spring', stiffness: 480, damping: 34 }}
              />
            )}
            {o.icon && <span className={cn('relative text-primary', compact && 'mb-0.5')}>{o.icon}</span>}
            <span className="relative text-sm font-bold">{o.title}</span>
            {o.desc && <span className="relative text-xs leading-snug text-muted">{o.desc}</span>}
            {o.badge && <span className="absolute right-2 top-2">{o.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Toggle({ label, hint, checked, onChange, icon }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void; icon?: ReactNode }) {
  return (
    <label className="glass-card flex cursor-pointer items-center gap-3 rounded-[1.35rem] p-3.5">
      {icon && <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">{icon}</span>}
      <span className="flex-1">
        <span className="block text-sm font-bold">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {/* iOS switch: the knob is a small glass drop that stretches while pressed */}
      <span className="relative h-8 w-[3.25rem] shrink-0 rounded-full bg-ink/12 shadow-[inset_0_1px_3px_rgba(0,0,0,0.12)] transition-colors peer-checked:bg-brand peer-focus-visible:ring-2 peer-focus-visible:ring-accent after:absolute after:left-0.5 after:top-0.5 after:h-7 after:w-7 after:rounded-full after:bg-white after:shadow-[0_2px_6px_rgba(0,0,0,0.25),inset_0_1px_0_#fff] after:transition-all after:duration-200 active:after:w-9 peer-checked:after:left-[calc(100%-1.875rem)] peer-checked:active:after:left-[calc(100%-2.375rem)]" />
    </label>
  );
}

export function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div role="radiogroup" aria-label={label} className="glass-clear inline-flex rounded-full p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'relative min-h-11 min-w-11 rounded-full px-4 text-sm font-semibold transition-colors cursor-pointer',
            o.value === value ? 'text-white' : 'text-muted hover:text-ink',
          )}
        >
          {o.value === value && <motion.span layoutId={`seg-${label}`} className="glass-tint absolute inset-0 rounded-full" transition={{ type: 'spring', stiffness: 480, damping: 34 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}
