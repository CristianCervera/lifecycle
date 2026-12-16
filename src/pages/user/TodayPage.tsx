import { Link } from 'react-router';
import { motion } from 'motion/react';
import { ArrowRight, Droplets, HeartHandshake, MessageCircle, PenLine, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NextAppointmentCard } from '../../components/appointments/NextAppointmentCard';
import { useAuth } from '../../auth/AuthProvider';
import { CycleRing } from '../../components/chart/CycleRing';
import { Stamp } from '../../components/chart/Stamp';
import { StatsGrid } from '../../components/chart/StatsGrid';
import { Button } from '../../components/ui/Button';
import { Card, SectionTitle } from '../../components/ui/Card';
import { useRuleText } from '../../components/RulesPanel';
import { SectionLoader } from '../../components/ui/Spinner';
import { useChat, useCouple, useCycles } from '../../hooks/queries';
import { formatDate, todayIso } from '../../lib/dates';
import type { CycleDay } from '../../lib/types';

function greetingKey() {
  const h = new Date().getHours();
  return h < 13 ? 'today.morning' : h < 20 ? 'today.afternoon' : 'today.evening';
}

function ObservationSummary({ day }: { day: CycleDay }) {
  const { t } = useTranslation();
  const o = day.observation!;
  return (
    <div className="flex items-center gap-4">
      <Stamp stamp={day.stamp} symbol={day.symbol} size="lg" isPeak={day.isPeak} peakCount={day.peakCount} changeCount={day.changeCount} intercourse={o.intercourse} />
      <dl className="grid flex-1 grid-cols-1 gap-1 text-sm">
        <div className="flex justify-between gap-2">
          <dt className="text-muted">{t('observation.sensation.label')}</dt>
          <dd className="text-right font-semibold">{o.sensationText || t(`observation.sensation.${o.sensation}.title`)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">{t('observation.mucus.label')}</dt>
          <dd className="text-right font-semibold">{o.mucusText || t(`observation.mucus.${o.mucus}.title`)}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-muted">{t('observation.bleeding.label')}</dt>
          <dd className="font-semibold">{t(`observation.bleeding.${o.bleeding}`)}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TodayPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const today = todayIso();
  const cycles = useCycles();
  const chat = useChat();

  const current = cycles.data?.cycles.find((c) => c.isCurrent);
  const todayDay = current?.days.find((d) => d.date === today);
  const unread = chat.data?.messages.filter((m) => !m.mine && !m.readAt) ?? [];
  const ruleText = useRuleText();
  const couple = useCouple();
  const sharedWith = couple.data?.couple?.status === 'ACCEPTED' ? couple.data.couple.partner?.firstName : null;
  const request = couple.data?.incoming[0];
  const rule = todayDay ? ruleText(todayDay) : null;

  return (
    <div className="flex flex-col gap-6">
      <header>
        <p className="text-sm font-semibold capitalize text-muted">{formatDate(today, 'EEEE, d MMMM', i18n.language)}</p>
        <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
          {t(greetingKey())}, <span className="text-gradient">{user?.firstName}</span>
        </h1>
        {sharedWith && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary">
            <HeartHandshake className="size-3.5" aria-hidden="true" /> {t('couple.sharedWith', { name: sharedWith })}
          </p>
        )}
      </header>

      {request?.partner && (
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 font-semibold">
            <HeartHandshake className="size-5 text-primary" aria-hidden="true" /> {t('couple.banner', { name: request.partner.firstName })}
          </p>
          <Link to="/settings">
            <Button size="sm">{t('couple.review')}</Button>
          </Link>
        </Card>
      )}

      <NextAppointmentCard />

      {cycles.isLoading ? (
        <SectionLoader />
      ) : !current ? (
        <Card className="flex flex-col items-center gap-4 py-12 text-center">
          <motion.span initial={{ scale: 0.6, rotate: -10 }} animate={{ scale: 1, rotate: 0 }} className="glass-tint grid size-20 place-items-center rounded-full">
            <Sparkles className="size-9" />
          </motion.span>
          <h2 className="font-display text-2xl font-bold">{t('today.noCycleTitle')}</h2>
          <p className="max-w-sm text-muted">{t('today.noCycleText')}</p>
          <Link to={`/log/${today}`}>
            <Button size="lg">
              {t('today.startCta')} <ArrowRight className="size-4" />
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_1fr]">
          <Card className="flex min-w-0 flex-col items-center gap-4 py-8">
            <CycleRing cycle={current} today={today}>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">{t('today.cycleDay')}</p>
                <p className="font-display text-7xl font-bold leading-none text-gradient">{todayDay?.dayOfCycle ?? current.length}</p>
                <p className="mt-2 text-sm font-semibold">{t(`fertility.${todayDay?.fertility ?? 'UNKNOWN'}.title`)}</p>
              </div>
            </CycleRing>
            <div className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
              {current.peakDay && (
                <span className="rounded-full bg-accent-soft px-3 py-1 text-accent">{t('today.peakConfirmed', { day: current.peakDay })}</span>
              )}
              {todayDay?.changeCount && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-primary">{t('rules.day.CHANGE_COUNT.title', { count: todayDay.changeCount })}</span>
              )}
              {todayDay?.peakCount && (
                <span className="rounded-full bg-primary-soft px-3 py-1 text-primary">{t('today.peakCount', { count: todayDay.peakCount })}</span>
              )}
            </div>
          </Card>

          <div className="flex min-w-0 flex-col gap-6">
            <Card className="relative overflow-hidden">
              <div className="absolute -right-10 -top-10 size-36 rounded-full bg-primary-soft blur-2xl" aria-hidden="true" />
              <div className="relative flex gap-4">
                <span className="glass-tint grid size-12 shrink-0 place-items-center rounded-full">
                  <Droplets className="size-6" />
                </span>
                <div>
                  <h2 className="font-display text-xl font-bold">{t(`fertility.${todayDay?.fertility ?? 'UNKNOWN'}.title`)}</h2>
                  {rule && <p className="mt-1 text-sm font-semibold text-primary">{rule.title}</p>}
                  <p className="mt-1 text-sm text-muted">{rule?.text ?? t(`fertility.${todayDay?.fertility ?? 'UNKNOWN'}.hint`)}</p>
                </div>
              </div>
            </Card>

            <Card>
              <div className="mb-4 flex items-center justify-between">
                <SectionTitle>{t('today.todayEntry')}</SectionTitle>
                {todayDay?.observation && (
                  <Link to={`/log/${today}`} className="-my-2 -mr-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-bold text-primary hover:underline">
                    <PenLine className="size-4" /> {t('today.editToday')}
                  </Link>
                )}
              </div>
              {todayDay?.observation ? (
                <ObservationSummary day={todayDay} />
              ) : (
                <div className="flex flex-col items-start gap-3">
                  <p className="text-muted">{t('today.notLogged')}</p>
                  <Link to={`/log/${today}`}>
                    <Button>
                      <PenLine className="size-4" /> {t('today.logToday')}
                    </Button>
                  </Link>
                </div>
              )}
            </Card>

            <Card>
              <div className="mb-3 flex items-center justify-between">
                <SectionTitle>{t('today.lastDays')}</SectionTitle>
                <Link to="/chart" className="-my-2 -mr-2 inline-flex min-h-11 items-center gap-1 rounded-full px-2 text-sm font-bold text-primary hover:underline">
                  {t('today.viewChart')} <ArrowRight className="size-4" />
                </Link>
              </div>
              <ol className="-mx-2 flex justify-between sm:mx-0 sm:gap-1">
                {current.days.slice(-7).map((d) => (
                  <li key={d.date}>
                    <Link to={`/log/${d.date}`} className="flex min-w-11 flex-col items-center gap-1 rounded-xl py-1 hover:bg-ink/[0.05] sm:p-1" aria-label={formatDate(d.date, 'PPPP', i18n.language)}>
                      <span className="text-[11px] font-semibold capitalize text-muted">{formatDate(d.date, 'EEEEEE', i18n.language)}</span>
                      <Stamp stamp={d.stamp} symbol={d.symbol} size="sm" className="sm:size-10 sm:rounded-xl sm:text-sm" isPeak={d.isPeak} peakCount={d.peakCount} changeCount={d.changeCount} intercourse={d.observation?.intercourse} decorative />
                      <span className="text-[11px] text-muted">{d.dayOfCycle}</span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      )}

      {unread.length > 0 && (
        <Card className="flex flex-col gap-3">
          <SectionTitle>{t('chat.newFromInstructor', { count: unread.length })}</SectionTitle>
          <p className="line-clamp-3 rounded-[1.25rem] bg-ink/[0.04] p-3 text-sm dark:bg-white/[0.05]">“{unread.at(-1)!.body}”</p>
          <Link to="/messages" className="self-start">
            <Button size="sm">
              <MessageCircle className="size-4" /> {t('chat.open')}
            </Button>
          </Link>
        </Card>
      )}

      {cycles.data && cycles.data.stats.completedCycles > 0 && (
        <section>
          <SectionTitle className="mb-3">{t('today.stats')}</SectionTitle>
          <StatsGrid stats={cycles.data.stats} />
        </section>
      )}
    </div>
  );
}
