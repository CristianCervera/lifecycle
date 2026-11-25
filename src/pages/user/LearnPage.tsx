import { motion } from 'motion/react';
import { Eye, GraduationCap, PenLine, Repeat, Crown } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { StampLegend } from '../../components/chart/Stamp';
import { RulesList } from '../../components/RulesPanel';
import { Card, PageHeader, SectionTitle } from '../../components/ui/Card';

const STEPS = [
  { key: 'observe', icon: Eye },
  { key: 'record', icon: PenLine },
  { key: 'peak', icon: Crown },
  { key: 'count', icon: Repeat },
] as const;

export function LearnPage() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t('learn.title')} subtitle={t('learn.subtitle')} />
      <Card className="glass-tint">
        <p className="text-lg leading-relaxed">{t('learn.intro')}</p>
      </Card>

      <ol className="grid gap-4 sm:grid-cols-2">
        {STEPS.map((s, i) => (
          <motion.li key={s.key} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
            <Card className="h-full">
              <div className="mb-3 flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-2xl bg-primary-soft text-primary">
                  <s.icon className="size-5" />
                </span>
                <span className="font-display text-4xl font-bold text-line">{i + 1}</span>
              </div>
              <h3 className="font-display text-xl font-bold">{t(`learn.steps.${s.key}.title`)}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted">{t(`learn.steps.${s.key}.text`)}</p>
            </Card>
          </motion.li>
        ))}
      </ol>

      <Card>
        <SectionTitle className="mb-4">{t('rules.all')}</SectionTitle>
        <RulesList />
        <p className="mt-3 text-xs text-muted">{t('rules.goal')}</p>
      </Card>

      <Card>
        <SectionTitle className="mb-4">{t('learn.stampsTitle')}</SectionTitle>
        <StampLegend detailed />
      </Card>

      <Card className="flex gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-accent-soft text-accent">
          <GraduationCap className="size-6" />
        </span>
        <div>
          <h3 className="font-display text-xl font-bold">{t('learn.instructorTitle')}</h3>
          <p className="mt-1 text-sm text-muted">{t('learn.instructorText')}</p>
        </div>
      </Card>
      <p className="text-center text-xs text-muted">{t('common.disclaimer')}</p>
    </div>
  );
}
