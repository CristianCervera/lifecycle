import { BookOpenCheck, ChevronDown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '../lib/cn';
import type { Bip, CycleDay, RuleCode } from '../lib/types';
import { Card, SectionTitle } from './ui/Card';

type RuleKey = 'r1' | 'r2' | 'r3' | 'r4' | 'peak';
export const RULE_KEYS: RuleKey[] = ['r1', 'r2', 'r3', 'r4', 'peak'];

/** Which rule of the list a day's rule belongs to. */
export const ruleGroup: Record<RuleCode, RuleKey | null> = {
  MENSTRUATION: 'r1',
  MENSTRUATION_LIGHT: 'r1',
  BIP_AVAILABLE: 'r2',
  BIP_ALTERNATE_WAIT: 'r2',
  CHANGE: 'r3',
  BLEEDING_CHANGE: 'r3',
  PEAK_SIGN: 'r3',
  CHANGE_COUNT: 'r4',
  PEAK: 'peak',
  PEAK_COUNT: 'peak',
  POST_PEAK: 'peak',
  NO_DATA: null,
};

export function useRuleText() {
  const { t } = useTranslation();
  return (day: Pick<CycleDay, 'rule' | 'peakCount' | 'changeCount'>) => {
    const count = day.changeCount ?? day.peakCount ?? undefined;
    return { title: t(`rules.day.${day.rule}.title`, { count }), text: t(`rules.day.${day.rule}.text`, { count }) };
  };
}

export function useBipLabel() {
  const { t } = useTranslation();
  return (bip: Bip) =>
    bip.sensation === 'DRY' && bip.mucus === 'NONE'
      ? t('rules.bipDry')
      : t('rules.bipDischarge', {
          sensation: t(`observation.sensation.${bip.sensation}.title`).toLowerCase(),
          mucus: t(`observation.mucus.${bip.mucus}.title`).toLowerCase(),
        });
}

/** The five rules of the method; the one that applies is highlighted. */
export function RulesList({ active }: { active?: RuleKey | null }) {
  const { t } = useTranslation();
  return (
    <ol className="flex flex-col gap-2">
      {RULE_KEYS.map((key) => (
        <li
          key={key}
          aria-current={active === key ? 'step' : undefined}
          className={cn('rounded-[1.25rem] p-3.5 transition-colors', active === key ? 'bg-primary-soft ring-2 ring-primary' : 'bg-ink/[0.04] dark:bg-white/[0.05]')}
        >
          <p className="flex flex-wrap items-center gap-2 text-sm font-bold">
            {t(`rules.list.${key}.title`)}
            {active === key && <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-on-primary">{t('rules.applies')}</span>}
          </p>
          <p className="mt-0.5 text-sm leading-relaxed text-muted">{t(`rules.list.${key}.text`)}</p>
        </li>
      ))}
    </ol>
  );
}

/** Rule that applies to the day being filled (live) + all the rules of the method. */
export function RulesPanel({ day, bip }: { day: CycleDay | null; bip?: Bip }) {
  const { t } = useTranslation();
  const ruleText = useRuleText();
  const bipLabel = useBipLabel();
  const current = day ? ruleText(day) : null;

  return (
    <Card aria-live="polite">
      <div className="mb-3 flex items-center justify-between gap-3">
        <SectionTitle>{t('rules.title')}</SectionTitle>
        <span className="text-[11px] text-muted">{t('rules.preview')}</span>
      </div>
      {current && (
        <div className="flex gap-3">
          <span className="glass-tint grid size-11 shrink-0 place-items-center rounded-full">
            <BookOpenCheck className="size-5" />
          </span>
          <div>
            <p className="font-display text-lg font-bold" data-testid="rule-title">
              {current.title}
            </p>
            <p className="text-sm leading-relaxed text-muted">{current.text}</p>
            {bip && <p className="mt-1 text-xs text-muted">{t('rules.bip', { bip: bipLabel(bip) })}</p>}
          </div>
        </div>
      )}
      <details className="group mt-3">
        <summary className="-mx-2 flex min-h-11 cursor-pointer list-none items-center gap-1 rounded-full px-2 text-sm font-bold text-primary">
          <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden="true" />
          {t('rules.all')}
        </summary>
        <div className="mt-2 flex flex-col gap-3">
          <RulesList active={day ? ruleGroup[day.rule] : null} />
          <p className="text-xs text-muted">{t('rules.goal')}</p>
        </div>
      </details>
    </Card>
  );
}
