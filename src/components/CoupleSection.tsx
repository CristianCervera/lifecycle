import { useState, type FormEvent } from 'react';
import { HeartHandshake } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useCouple, useCoupleActions } from '../hooks/queries';
import { useErrorMessage } from '../hooks/useErrorMessage';
import type { CoupleInfo, Relationship } from '../lib/types';
import { EMAIL_RE } from '../pages/auth/validation';
import { Button } from './ui/Button';
import { Avatar, Card, SectionTitle } from './ui/Card';
import { ChoiceGroup } from './ui/Choice';
import { TextField } from './ui/Field';
import { useToast } from './ui/Toast';

const fullName = (c: CoupleInfo) => (c.partner ? `${c.partner.firstName} ${c.partner.lastName}`.trim() : '—');

/** Link with a husband, wife or partner to share one chart (Settings → users). */
export function CoupleSection() {
  const { t } = useTranslation();
  const toast = useToast();
  const errorMessage = useErrorMessage();
  const state = useCouple();
  const actions = useCoupleActions();
  const [email, setEmail] = useState('');
  const [relationship, setRelationship] = useState<Relationship>('MARRIED');
  const [chartOwner, setChartOwner] = useState<'ME' | 'PARTNER'>('ME');
  const [touched, setTouched] = useState(false);
  const onError = (err: unknown) => toast(errorMessage(err)!, 'error');

  const couple = state.data?.couple;
  const incoming = state.data?.incoming ?? [];

  const send = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email.trim())) return;
    actions.request.mutate(
      { email: email.trim(), relationship, chartOwner },
      {
        onSuccess: () => {
          toast(t('couple.sent', { email: email.trim() }));
          setEmail('');
          setTouched(false);
        },
      },
    );
  };

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <span className="glass-tint grid size-10 shrink-0 place-items-center rounded-full">
          <HeartHandshake className="size-5" />
        </span>
        <div>
          <SectionTitle>{t('couple.title')}</SectionTitle>
          <p className="text-sm text-muted">{t('couple.subtitle')}</p>
        </div>
      </div>

      {incoming.map((req) => (
        <div key={req.id} className="flex flex-col gap-3 rounded-[1.25rem] bg-primary-soft p-4" role="region" aria-label={t('couple.incomingTitle', { name: fullName(req), relationship: t(`couple.${req.relationship}`).toLowerCase() })}>
          <div className="flex items-center gap-3">
            <Avatar name={fullName(req)} className="size-10 rounded-full text-sm" />
            <p className="text-sm font-semibold">{t('couple.incomingTitle', { name: fullName(req), relationship: t(`couple.${req.relationship}`).toLowerCase() })}</p>
          </div>
          <p className="text-xs text-muted">{req.ownsChart ? t('couple.incomingYours') : t('couple.incomingTheirs', { name: req.partner?.firstName })}</p>
          <div className="flex gap-2">
            <Button
              size="sm"
              loading={actions.accept.isPending}
              onClick={() => actions.accept.mutate(req.id, { onSuccess: () => toast(t('couple.accepted', { name: req.partner?.firstName })), onError })}
            >
              {t('couple.accept')}
            </Button>
            <Button size="sm" variant="ghost" loading={actions.decline.isPending} onClick={() => actions.decline.mutate(req.id, { onError })}>
              {t('couple.decline')}
            </Button>
          </div>
        </div>
      ))}

      {couple?.status === 'ACCEPTED' && (
        <div className="flex flex-col gap-3 rounded-[1.25rem] bg-ink/[0.04] p-4 dark:bg-white/[0.05]">
          <div className="flex items-center gap-3">
            <Avatar name={fullName(couple)} className="size-11 rounded-full text-sm" />
            <div>
              <p className="font-bold">{t('couple.linked', { name: fullName(couple) })}</p>
              <p className="text-xs text-muted">
                {t(`couple.${couple.relationship}`)} · {couple.ownsChart ? t('couple.linkedOwner') : t('couple.linkedPartner', { name: couple.partner?.firstName })}
              </p>
            </div>
          </div>
          <Button
            variant="danger"
            size="sm"
            className="self-start"
            loading={actions.leave.isPending}
            onClick={() => {
              if (!window.confirm(t('couple.leaveConfirm', { name: couple.partner?.firstName }))) return;
              actions.leave.mutate(undefined, { onSuccess: () => toast(t('couple.left')), onError });
            }}
          >
            {t('couple.leave')}
          </Button>
        </div>
      )}

      {couple?.status === 'PENDING' && (
        <div className="flex flex-col gap-3 rounded-[1.25rem] bg-ink/[0.04] p-4 dark:bg-white/[0.05]">
          <p className="text-sm">{t('couple.pending', { name: fullName(couple) })}</p>
          <Button variant="secondary" size="sm" className="self-start" loading={actions.leave.isPending} onClick={() => actions.leave.mutate(undefined, { onError })}>
            {t('couple.cancel')}
          </Button>
        </div>
      )}

      {!couple && incoming.length === 0 && !state.isLoading && (
        <form onSubmit={send} className="flex flex-col gap-4" noValidate>
          {actions.request.error ? (
            <p role="alert" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-semibold text-accent">
              {errorMessage(actions.request.error)}
            </p>
          ) : null}
          <TextField
            label={t('couple.email')}
            type="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            hint={t('couple.emailHint')}
            error={touched && !EMAIL_RE.test(email.trim()) ? t('errors.email') : null}
          />
          <div>
            <p className="mb-2 text-sm font-semibold">{t('couple.relationship')}</p>
            <ChoiceGroup<Relationship>
              label={t('couple.relationship')}
              value={relationship}
              onChange={setRelationship}
              compact
              options={[
                { value: 'MARRIED', title: t('couple.MARRIED') },
                { value: 'PARTNER', title: t('couple.PARTNER') },
              ]}
            />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold">{t('couple.whoCharts')}</p>
            <ChoiceGroup<'ME' | 'PARTNER'>
              label={t('couple.whoCharts')}
              value={chartOwner}
              onChange={setChartOwner}
              options={[
                { value: 'ME', title: t('couple.mine'), desc: t('couple.mineDesc') },
                { value: 'PARTNER', title: t('couple.theirs'), desc: t('couple.theirsDesc') },
              ]}
            />
          </div>
          <Button type="submit" loading={actions.request.isPending} className="self-start">
            {t('couple.send')}
          </Button>
        </form>
      )}
    </Card>
  );
}
