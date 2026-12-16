import { useState, type FormEvent } from 'react';
import { FileDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/Field';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { downloadPdf } from '../../lib/pdf';
import { cn } from '../../lib/cn';

export const MAX_EXPORT_MONTHS = 24;
type Preset = 'cycle' | '3' | '6' | '12' | 'custom';

const thisMonth = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
/** YYYY-MM shifted by `delta` months. */
export function shiftMonth(ym: string, delta: number) {
  const i = Number(ym.slice(0, 4)) * 12 + Number(ym.slice(5, 7)) - 1 + delta;
  return `${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`;
}
export const monthsBetween = (from: string, to: string) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 + Number(to.slice(5, 7)) - Number(from.slice(5, 7)) + 1;

/** Exports the chart as a PDF (one page per month). `path` is the API endpoint. */
export function ExportChartButton({ path, currentCycleStart, className }: { path: string; currentCycleStart?: string | null; className?: string }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="soft" size="sm" className={className} onClick={() => setOpen(true)}>
        <FileDown className="size-4" aria-hidden="true" /> {t('exportPdf.button')}
      </Button>
      {open && <ExportDialog path={path} currentCycleStart={currentCycleStart ?? null} onClose={() => setOpen(false)} />}
    </>
  );
}

function ExportDialog({ path, currentCycleStart, onClose }: { path: string; currentCycleStart: string | null; onClose: () => void }) {
  const { t } = useTranslation();
  const errorMessage = useErrorMessage();
  const now = thisMonth();
  const [preset, setPreset] = useState<Preset>('cycle');
  const [from, setFrom] = useState(shiftMonth(now, -2));
  const [to, setTo] = useState(now);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const range = (): [string, string] => {
    if (preset === 'custom') return [from, to];
    if (preset === 'cycle') return [(currentCycleStart ?? `${now}-01`).slice(0, 7), now];
    return [shiftMonth(now, 1 - Number(preset)), now];
  };
  const [a, b] = range();
  const count = a && b ? monthsBetween(a, b) : 0;
  const invalid = !a || !b || count < 1 ? t('exportPdf.invalid') : count > MAX_EXPORT_MONTHS ? t('exportPdf.tooLong', { max: MAX_EXPORT_MONTHS }) : null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (invalid) return;
    setBusy(true);
    setError(null);
    try {
      await downloadPdf(`${path}?from=${a}&to=${b}`, `${t('exportPdf.filename')}-${a}${a !== b ? `_${b}` : ''}.pdf`);
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const presets: [Preset, string][] = [
    ['cycle', t('exportPdf.currentCycle')],
    ['3', t('exportPdf.lastMonths', { count: 3 })],
    ['6', t('exportPdf.lastMonths', { count: 6 })],
    ['12', t('exportPdf.lastMonths', { count: 12 })],
    ['custom', t('exportPdf.custom')],
  ];

  return (
    <Dialog open onClose={onClose} title={t('exportPdf.title')} description={t('exportPdf.text')}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <div role="radiogroup" aria-label={t('exportPdf.range')} className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {presets.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={preset === value}
              onClick={() => setPreset(value)}
              className={cn(
                'min-h-11 rounded-2xl border px-3 py-2 text-sm font-semibold transition',
                preset === value ? 'border-primary bg-primary text-white' : 'border-[var(--glass-edge)] bg-[var(--glass-bg-strong)] text-ink hover:border-primary',
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {preset === 'custom' && (
          <div className="grid grid-cols-2 gap-3">
            <TextField label={t('exportPdf.from')} type="month" value={from} max={now} onChange={(e) => setFrom(e.target.value)} />
            <TextField label={t('exportPdf.to')} type="month" value={to} max={now} onChange={(e) => setTo(e.target.value)} />
          </div>
        )}
        <p className={cn('text-sm', invalid ? 'font-semibold text-accent' : 'text-muted')} aria-live="polite">
          {invalid ?? t('exportPdf.pages', { count })}
        </p>
        {error ? (
          <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
            {errorMessage(error)}
          </p>
        ) : null}
        <Button type="submit" size="lg" block loading={busy} disabled={!!invalid}>
          <FileDown className="size-5" aria-hidden="true" /> {t('exportPdf.submit')}
        </Button>
      </form>
    </Dialog>
  );
}
