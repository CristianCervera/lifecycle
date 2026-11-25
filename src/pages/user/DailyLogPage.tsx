import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';
import { CalendarDays, ChevronLeft, ChevronRight, Crown, Droplet, Heart, Lightbulb, Sparkles, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { MonthCalendar, type DayMark } from '../../components/chart/MonthCalendar';
import { Stamp } from '../../components/chart/Stamp';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { Card, SectionTitle } from '../../components/ui/Card';
import { ChoiceGroup, Toggle } from '../../components/ui/Choice';
import { suggestMucus, suggestSensation } from '../../lib/suggest';
import { TextArea } from '../../components/ui/Field';
import { SectionLoader } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { useCycles, useDeleteObservation, useObservation, useSaveObservation } from '../../hooks/queries';
import { useErrorMessage } from '../../hooks/useErrorMessage';
import { EMPTY_OBSERVATION, previewDay, previewStamp } from '../../lib/billings';
import { MUCUS_TYPES } from '../../lib/billings-engine';
import { RulesPanel } from '../../components/RulesPanel';
import { SymbolPicker } from '../../components/SymbolPicker';
import { symbolLabel } from '../../components/chart/Stamp';
import { cn } from '../../lib/cn';
import { formatDate, shiftIso, todayIso } from '../../lib/dates';
import type { Bleeding, Mucus, ObservationData, Sensation } from '../../lib/types';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Form state: sensation and appearance stay empty until written or chosen. */
type DayForm = Omit<ObservationData, 'sensation' | 'mucus'> & { sensation: Sensation | null; mucus: Mucus | null };
const EMPTY_FORM: DayForm = { ...EMPTY_OBSERVATION, sensation: null, mucus: null };
/** What is sent / interpreted: an empty appearance means «nothing seen». */
const toData = (f: DayForm): ObservationData => ({ ...f, sensation: f.sensation ?? 'DRY', mucus: f.mucus ?? 'NONE' });
const isFilled = (f: DayForm) => f.sensation !== null || f.bleeding !== 'NONE';

function DropLevel({ level }: { level: number }) {
  return (
    <span className="flex h-5 items-end gap-0.5" aria-hidden="true">
      {level === 0 ? (
        <span className="text-xs text-muted">—</span>
      ) : (
        Array.from({ length: level }, (_, i) => <Droplet key={i} className="size-4 fill-stamp-red text-stamp-red" />)
      )}
    </span>
  );
}

function SensationIcon({ value }: { value: Sensation }) {
  // A small "wave" whose amplitude grows with the wetness of the sensation.
  const amp = { DRY: 0, MOIST: 2, WET: 4, SLIPPERY: 6 }[value];
  return (
    <svg viewBox="0 0 40 20" className="h-5 w-10" aria-hidden="true">
      <path d={`M2 10 Q 8 ${10 - amp} 14 10 T 26 10 T 38 10`} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function DailyLogPage() {
  const { date = '' } = useParams();
  if (!ISO.test(date)) return <Navigate to={`/log/${todayIso()}`} replace />;
  return <DailyLogForm key={date} date={date} />;
}

function DailyLogForm({ date }: { date: string }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const today = todayIso();
  const existing = useObservation(date);
  const save = useSaveObservation();
  const remove = useDeleteObservation();
  const [form, setForm] = useState<DayForm>(EMPTY_FORM);
  const [showErrors, setShowErrors] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [periodOn, setPeriodOn] = useState(false);
  /** Whether the option was picked by hand (then typing only suggests, it does not change it). */
  const manual = useRef({ sensation: false, mucus: false });
  const sensationSuggestion = suggestSensation(form.sensationText ?? '');
  const mucusSuggestion = suggestMucus(form.mucusText ?? '');

  /** Own words typed: store them and, unless the option was picked by hand, select the suggested one. */
  const onOwnWords = (field: 'sensation' | 'mucus', text: string) => {
    const suggestion = field === 'sensation' ? suggestSensation(text) : suggestMucus(text);
    setForm((f) => ({
      ...f,
      [field === 'sensation' ? 'sensationText' : 'mucusText']: text,
      ...(suggestion && !manual.current[field] ? { [field]: suggestion } : {}),
    }));
  };
  const cycles = useCycles();

  // Recorded days, to paint the calendar with their stamps
  const marks = useMemo(() => {
    const map = new Map<string, DayMark>();
    for (const c of cycles.data?.cycles ?? [])
      for (const d of c.days) if (d.observation) map.set(d.date, { stamp: d.stamp, isPeak: d.isPeak, peakCount: d.peakCount });
    return map;
  }, [cycles.data]);

  const saved = useMemo<DayForm>(() => {
    if (!existing.data) return EMPTY_FORM;
    const { bleeding, sensation, mucus, peak, intercourse, notes, symbol, sensationText, mucusText } = existing.data;
    return { bleeding, sensation, mucus, peak, intercourse, notes: notes ?? '', symbol: symbol ?? null, sensationText: sensationText ?? '', mucusText: mucusText ?? '' };
  }, [existing.data]);
  const norm = (f: DayForm) => JSON.stringify({ ...f, notes: f.notes ?? '', sensationText: f.sensationText ?? '', mucusText: f.mucusText ?? '', symbol: f.symbol ?? null });
  const dirty = norm(form) !== norm(saved);

  // Live interpretation of the day with the method rules (same engine as the server)
  const preview = useMemo(() => previewDay(cycles.data, date, isFilled(form) ? toData(form) : null, today), [cycles.data, date, form, today]);
  const previewStampValue = isFilled(form) ? (preview?.stamp ?? previewStamp(toData(form))) : 'NONE';

  /** Moves to another day, asking first if there are unsaved changes. */
  const goTo = (target: string) => {
    setCalendarOpen(false);
    if (target === date) return;
    if (dirty && !window.confirm(t('log.unsavedConfirm'))) return;
    navigate(`/log/${target}`);
  };

  useEffect(() => {
    if (existing.data) {
      setForm(saved);
      setPeriodOn(saved.bleeding !== 'NONE');
      // The saved option only counts as a manual choice if it differs from what its saved text suggests.
      manual.current = {
        sensation: !!saved.sensationText && suggestSensation(saved.sensationText) !== saved.sensation,
        mucus: !!saved.mucusText && suggestMucus(saved.mucusText) !== saved.mucus,
      };
    }
  }, [existing.data, saved]);

  const set = <K extends keyof DayForm>(key: K, value: DayForm[K]) => setForm((f) => ({ ...f, [key]: value }));

  const onSave = () => {
    if (form.sensation === null) {
      setShowErrors(true);
      toast(t('observation.sensation.required'), 'error');
      return;
    }
    save.mutate(
      {
        date,
        data: { ...toData(form), notes: form.notes?.trim() || null, sensationText: form.sensationText?.trim() || null, mucusText: form.mucusText?.trim() || null },
      },
      {
        onSuccess: () => {
          toast(t('log.saveSuccess'));
          // Today → back home. Past days → stay, so several days can be filled in a row.
          if (date === today) navigate('/today');
        },
        onError: (err) => toast(errorMessage(err) ?? t('errors.generic'), 'error'),
      },
    );
  };

  const onDelete = () => {
    if (!window.confirm(t('log.deleteConfirm'))) return;
    remove.mutate(date, {
      onSuccess: () => {
        toast(t('log.deleted'));
        setForm(EMPTY_FORM);
        setPeriodOn(false);
      },
    });
  };

  const isFuture = date > today;
  const label = date === today ? t('common.today') : date === shiftIso(today, -1) ? t('common.yesterday') : null;

  return (
    <div className="pb-16 lg:pb-0">
      <header className="mb-6 flex items-center justify-between gap-3">
        <button
          onClick={() => goTo(shiftIso(date, -1))}
          className="glass-clear grid size-11 place-items-center rounded-full active:scale-105"
          aria-label={t('log.previousDay')}
        >
          <ChevronLeft className="size-5" />
        </button>
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{t('log.title')}</p>
          <h1 className="font-display text-2xl font-bold capitalize sm:text-3xl">
            <button
              type="button"
              onClick={() => setCalendarOpen(true)}
              aria-haspopup="dialog"
              aria-label={`${formatDate(date, 'PPPP', i18n.language)} · ${t('log.pickDate')}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 hover:bg-ink/5 active:scale-[1.03]"
            >
              {label ?? formatDate(date, 'EEEE', i18n.language)}
              <span className="font-sans text-base font-semibold text-muted">{formatDate(date, 'd MMM yyyy', i18n.language)}</span>
              <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
            </button>
          </h1>
        </div>
        <button
          onClick={() => goTo(shiftIso(date, 1))}
          disabled={date >= today}
          className="glass-clear grid size-11 place-items-center rounded-full active:scale-105 disabled:opacity-30"
          aria-label={t('log.nextDay')}
        >
          <ChevronRight className="size-5" />
        </button>
      </header>

      {existing.isLoading ? (
        <SectionLoader />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_300px] lg:items-start">
          <div className="flex flex-col gap-5">
            <RulesPanel day={preview} bip={cycles.data?.bip} />

            {/* Bleeding is only asked when the period / bleeding option is on */}
            <Card className="flex flex-col gap-4">
              <Toggle
                label={t('observation.bleeding.toggle')}
                hint={t('observation.bleeding.toggleHint')}
                checked={periodOn}
                onChange={(on) => {
                  setPeriodOn(on);
                  set('bleeding', on ? 'MODERATE' : 'NONE');
                }}
                icon={<Droplet className="size-5" />}
              />
              {periodOn && (
                <ChoiceGroup<Bleeding>
                  label={t('observation.bleeding.label')}
                  value={form.bleeding}
                  onChange={(v) => set('bleeding', v)}
                  columns={4}
                  compact
                  options={(['SPOTTING', 'LIGHT', 'MODERATE', 'HEAVY'] as const).map((v, i) => ({
                    value: v,
                    title: t(`observation.bleeding.${v}`),
                    icon: v === 'SPOTTING' ? <Stamp stamp="NONE" symbol="SPOTTING" size="xs" decorative /> : <DropLevel level={i} />,
                  }))}
                />
              )}
            </Card>

            <OwnWordsCard<Sensation>
              section={t('observation.sensation.label')}
              question={t('observation.sensation.question')}
              placeholder={t('observation.sensation.placeholder')}
              text={form.sensationText ?? ''}
              onText={(text) => onOwnWords('sensation', text)}
              value={form.sensation}
              suggestion={sensationSuggestion}
              onPick={(v) => {
                manual.current.sensation = true;
                set('sensation', v);
              }}
              error={showErrors && form.sensation === null ? t('observation.sensation.required') : null}
              columns={4}
              options={(['DRY', 'MOIST', 'WET', 'SLIPPERY'] as const).map((v) => ({
                value: v,
                title: t(`observation.sensation.${v}.title`),
                desc: t(`observation.sensation.${v}.desc`),
                icon: <SensationIcon value={v} />,
              }))}
            />

            <OwnWordsCard<Mucus>
              section={t('observation.mucus.label')}
              question={t('observation.mucus.question')}
              placeholder={t('observation.mucus.placeholder')}
              text={form.mucusText ?? ''}
              onText={(text) => onOwnWords('mucus', text)}
              value={form.mucus}
              suggestion={mucusSuggestion}
              onPick={(v) => {
                manual.current.mucus = true;
                set('mucus', v);
              }}
              emptyHint={t('observation.mucus.emptyHint')}
              columns={2}
              options={MUCUS_TYPES.map((v) => ({
                value: v,
                title: t(`observation.mucus.${v}.title`),
                desc: t(`observation.mucus.${v}.desc`),
              }))}
            />

            <SymbolPicker
              value={form.symbol}
              suggested={preview?.suggestedSymbol ?? null}
              onChange={(symbol) =>
                setForm((f) => ({
                  ...f,
                  symbol,
                  // «Cúspide» marks the Peak; leaving it unmarks the Peak it had set
                  peak: symbol === 'PEAK' ? true : f.symbol === 'PEAK' ? false : f.peak,
                }))
              }
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <Toggle label={t('observation.peak')} hint={t('observation.peakHint')} checked={form.peak} onChange={(v) => set('peak', v)} icon={<Crown className="size-5" />} />
              <Toggle label={t('observation.intercourse')} checked={form.intercourse} onChange={(v) => set('intercourse', v)} icon={<Heart className="size-5" />} />
            </div>

            <Card>
              <TextArea label={t('observation.notes')} placeholder={t('observation.notesPlaceholder')} value={form.notes ?? ''} maxLength={1000} onChange={(e) => set('notes', e.target.value)} />
            </Card>
          </div>

          {/* Preview + actions: sticky bar on mobile, side panel on desktop */}
          <aside
            className={cn(
              'glass-strong fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-30 flex items-center gap-3 rounded-full p-2',
              'lg:sticky lg:top-10 lg:inset-auto lg:flex-col lg:items-stretch lg:gap-5 lg:rounded-[2rem] lg:p-6',
            )}
          >
            <div className="flex items-center gap-3 lg:flex-col lg:text-center">
              <Stamp stamp={previewStampValue} symbol={preview?.symbol} isPeak={preview?.isPeak ?? form.peak} peakCount={preview?.peakCount} changeCount={preview?.changeCount} intercourse={form.intercourse} size="lg" className="lg:size-24 lg:text-3xl lg:rounded-3xl" />
              <div className="hidden lg:block">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{t('log.preview')}</p>
                <p className="font-display text-xl font-bold">{preview?.symbol ? symbolLabel(t, preview.symbol) : t(`stamps.${previewStampValue}.label`)}</p>
                <p className="text-sm text-muted">{t(`stamps.${previewStampValue}.desc`)}</p>
              </div>
            </div>
            <Button size="lg" className="flex-1" onClick={onSave} loading={save.isPending} disabled={isFuture}>
              {save.isPending ? t('common.saving') : t('common.save')}
            </Button>
            {existing.data && (
              <Button variant="danger" size="lg" onClick={onDelete} loading={remove.isPending} aria-label={t('log.deleteEntry')} className="px-4 lg:px-6">
                <Trash2 className="size-4.5" />
                <span className="hidden lg:inline">{t('log.deleteEntry')}</span>
              </Button>
            )}
            <p className="hidden items-start gap-2 rounded-2xl bg-ink/[0.04] p-3 text-xs text-muted lg:flex">
              <Lightbulb className="size-4 shrink-0 text-primary" /> {t('log.tip')}
            </p>
          </aside>
        </div>
      )}

      <Dialog open={calendarOpen} onClose={() => setCalendarOpen(false)} title={t('log.pickDate')}>
        <MonthCalendar value={date} max={today} marks={marks} onSelect={goTo} />
        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-xs text-muted">
            <span className="size-2 rounded-full bg-stamp-green" aria-hidden="true" /> {t('calendar.legend')}
          </p>
          <Button variant="soft" size="sm" onClick={() => goTo(today)}>
            {t('common.today')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

interface OwnWordsCardProps<T extends string> {
  section: string;
  question: string;
  placeholder: string;
  text: string;
  onText: (text: string) => void;
  value: T | null;
  suggestion: T | null;
  onPick: (value: T) => void;
  options: { value: T; title: string; desc?: string; icon?: React.ReactNode }[];
  columns: 2 | 4;
  error?: string | null;
  /** Shown while nothing is selected (e.g. «empty = nothing seen»). */
  emptyHint?: string;
}

/**
 * «Describe it in your own words». The options are hidden: only the one suggested from the
 * text (or chosen) is shown; «Change» opens the full list.
 */
function OwnWordsCard<T extends string>(props: OwnWordsCardProps<T>) {
  const { section, question, placeholder, text, onText, value, suggestion, onPick, options, columns, error, emptyHint } = props;
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const suggested = options.find((o) => o.value === suggestion);
  const pick = (v: T) => {
    onPick(v);
    setOpen(false);
  };

  return (
    <Card>
      <SectionTitle className="mb-1">{section}</SectionTitle>
      <TextArea
        compact
        label={question}
        placeholder={placeholder}
        value={text}
        maxLength={200}
        onChange={(e) => onText(e.target.value)}
        autoComplete="off"
        aria-invalid={error ? true : undefined}
      />
      <div className="mt-3" aria-live="polite">
        {selected ? (
          <div className="flex items-center gap-3 rounded-[1.25rem] bg-primary-soft p-3 ring-2 ring-primary" data-testid="selected-option">
            {selected.icon && <span className="text-primary">{selected.icon}</span>}
            <div className="min-w-0 flex-1">
              <p className="font-bold">{selected.title}</p>
              <p className="flex items-center gap-1 text-xs text-muted">
                {value === suggestion ? (
                  <>
                    <Sparkles className="size-3.5 text-primary" aria-hidden="true" /> {t('observation.suggestedFromText')}
                  </>
                ) : (
                  t('observation.chosenByYou')
                )}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              {t('observation.change')}
            </Button>
          </div>
        ) : (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
            {text.trim() ? t('observation.noSuggestion') : emptyHint ?? t('observation.ownWordsHint')}
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="-my-3 inline-flex min-h-11 items-center rounded-full px-2 font-bold text-primary hover:underline">
              {t('observation.chooseFromList')}
            </button>
          </p>
        )}
        {selected && suggested && value !== suggestion && (
          <p className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <Sparkles className="size-3.5 text-primary" aria-hidden="true" />
            {t('observation.suggestion', { option: suggested.title })}
            <button type="button" onClick={() => pick(suggested.value)} className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 font-bold text-primary hover:underline">
              {t('observation.useSuggestion')}
            </button>
          </p>
        )}
        {error && (
          <p role="alert" className="mt-2 text-xs font-semibold text-accent">
            {error}
          </p>
        )}
      </div>
      {open && (
        <div className="mt-3">
          <ChoiceGroup<T>
            label={section}
            value={value ?? ('' as T)}
            onChange={pick}
            columns={columns}
            options={options.map((o) => ({
              ...o,
              badge: o.value === suggestion ? <Sparkles className="size-3.5 text-primary" aria-label={t('observation.suggested')} /> : undefined,
            }))}
          />
        </div>
      )}
    </Card>
  );
}
