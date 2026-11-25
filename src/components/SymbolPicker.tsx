import { useState } from 'react';
import { Check, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { SymbolCode } from '../lib/billings-engine';
import { cn } from '../lib/cn';
import { Stamp, symbolLabel } from './chart/Stamp';
import { Button } from './ui/Button';
import { Card, SectionTitle } from './ui/Card';
import { Dialog } from './ui/Dialog';

const GROUPS: { key: 'basic' | 'afterChange' | 'afterPeak'; symbols: SymbolCode[] }[] = [
  { key: 'basic', symbols: ['BLEEDING', 'SPOTTING', 'DRY', 'DISCHARGE', 'FERTILE', 'FERTILE_SPOTTING', 'PEAK'] },
  { key: 'afterChange', symbols: ['DRY_1', 'DRY_2', 'DRY_3', 'DISCHARGE_1', 'DISCHARGE_2', 'DISCHARGE_3'] },
  { key: 'afterPeak', symbols: ['PEAK_DRY_1', 'PEAK_DRY_2', 'PEAK_DRY_3', 'PEAK_DISCHARGE_1', 'PEAK_DISCHARGE_2', 'PEAK_DISCHARGE_3'] },
];

interface SymbolPickerProps {
  /** Symbol chosen by the woman (null = use the suggested one). */
  value: SymbolCode | null | undefined;
  /** Symbol suggested by the rules for what has been filled in. */
  suggested: SymbolCode | null;
  onChange: (symbol: SymbolCode | null) => void;
}

/** «Símbolo» of the day: the official Billings stamps, with the one suggested by the rules. */
export function SymbolPicker({ value, suggested, onChange }: SymbolPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = value ?? suggested;
  const pick = (symbol: SymbolCode | null) => {
    onChange(symbol === suggested ? null : symbol);
    setOpen(false);
  };

  return (
    <Card>
      <SectionTitle className="mb-3">{t('symbols.title')}</SectionTitle>
      <div className="flex items-center gap-4">
        {current ? <Stamp stamp="NONE" symbol={current} size="lg" /> : <Stamp stamp="NONE" size="lg" />}
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold">{current ? symbolLabel(t, current) : '—'}</p>
          <p className="flex items-center gap-1 text-xs text-muted">
            {value ? t('symbols.chosen') : (
              <>
                <Sparkles className="size-3.5 text-primary" aria-hidden="true" /> {t('symbols.suggested')}
              </>
            )}
          </p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
          {t('symbols.change')}
        </Button>
        {value && suggested && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            {t('symbols.useSuggested')}
          </Button>
        )}
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title={t('symbols.pickTitle')} description={t('symbols.pickText')}>
        <div className="flex flex-col gap-5">
          {GROUPS.map((group) => (
            <section key={group.key} aria-label={t(`symbols.groups.${group.key}`)}>
              <h3 className="mb-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">{t(`symbols.groups.${group.key}`)}</h3>
              <div role="radiogroup" aria-label={t(`symbols.groups.${group.key}`)} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {group.symbols.map((symbol) => {
                  const selected = current === symbol;
                  return (
                    <button
                      key={symbol}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => pick(symbol)}
                      className={cn(
                        'glass-clear relative flex min-h-14 items-center gap-3 rounded-[1.25rem] p-2 pr-3 text-left text-sm font-semibold active:scale-[1.03]',
                        selected && 'ring-2 ring-primary',
                      )}
                    >
                      <Stamp stamp="NONE" symbol={symbol} size="md" decorative />
                      <span className="min-w-0 flex-1 leading-tight">{symbolLabel(t, symbol)}</span>
                      {symbol === suggested && <Sparkles className="size-4 shrink-0 text-primary" aria-label={t('symbols.suggested')} />}
                      {selected && <Check className="absolute right-1.5 top-1.5 size-3.5 text-primary" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </Dialog>
    </Card>
  );
}
